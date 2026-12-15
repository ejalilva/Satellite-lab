import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createInterface } from 'node:readline'

const server = fileURLToPath(new URL('../classroom.mjs', import.meta.url))
const id = () => randomBytes(16).toString('hex')
const farms = '/class?scene=farms'

test('classroom on an isolated loopback server', { timeout: 30000 }, async t => {
  const dir = await mkdtemp(join(tmpdir(), 'satellite-test-'))
  const env = { ...process.env, CLASSROOM_DATA: dir, HOST: '127.0.0.1', PORT: '0' }
  delete env.CLASSROOM_AUTH
  let child, base
  async function stop() {
    if (!child || child.exitCode !== null || child.signalCode !== null) return
    const done = once(child, 'exit')
    child.kill()
    await done
  }
  t.after(async () => {
    await stop()
    await rm(dir, { recursive: true, force: true })
  })
  async function start() {
    child = spawn(process.execPath, [server], { env, stdio: ['ignore', 'pipe', 'inherit'] })
    for await (const line of createInterface({ input: child.stdout })) {
      const url = line.match(/http:\/\/127\.0\.0\.1:\d+\//)
      if (url) {
        base = url[0]
        return
      }
    }
    assert.fail('Server exited before listening')
  }

  execFileSync(process.execPath, [server, 'init'], { env })
  const accounts = JSON.parse(await readFile(join(dir, 'accounts.json'), 'utf8'))
  await start()

  async function request(cookie, path, body, status = 200) {
    const headers = { cookie }
    const options = { headers, method: 'GET' }
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json'
      headers['X-Classroom'] = '1'
      options.method = 'POST'
      options.body = JSON.stringify(body)
    }
    const response = await fetch(new URL(path, base), options)
    assert.equal(response.status, status, options.method + ' ' + path)
    const data = await response.json()
    if (path === '/api/login' && status === 200) {
      const cookies = response.headers.getSetCookie()
      assert.equal(cookies.length, 2)
      for (const cookie of cookies) assert.match(cookie, /HttpOnly/)
      return cookies.map(cookie => cookie.split(';')[0]).join('; ')
    }
    return data
  }
  const login = username => request('', '/api/login', { username, password: accounts[username] })
  await request('', farms, undefined, 401)
  await request('', '/api/login', { username: 'host', password: accounts.student }, 401)
  const owner = await login('owner')
  const host = await login('host')
  const students = await Promise.all(Array.from({ length: 50 }, () => login('student')))
  const student = students[0]

  await t.test('host and students see results, only owner can read logs and exports', async () => {
    for (const path of ['/api/log', '/api/export', '/api/labels?scene=farms']) {
      await request(host, path, undefined, 403)
      await request(student, path, undefined, 403)
      await request(owner, path)
    }
    assert.deepEqual((await request(host, farms)).people, [])
  })

  await t.test('50 simultaneous votes, changed vote, retried vote and incremental results', async () => {
    const votes = students.map((_, i) => ({ action: 'vote', id: id(), vote: i % 3 }))
    await Promise.all(students.map((cookie, i) => request(cookie, farms, votes[i])))
    const tally = people => [0, 1, 2].map(n => people.filter(person => person.vote === n).length)
    const { people, cursor } = await request(host, farms)
    assert.equal(new Set(people.map(p => p.id)).size, 50)
    assert.deepEqual(tally(people), [17, 17, 16])
    const changed = await request(student, farms, { action: 'vote', id: id(), vote: 2 })
    assert.equal(changed.vote, 2)
    assert.deepEqual(await request(student, farms, votes[0]), changed)
    const delta = await request(host, farms + '&since=' + cursor)
    assert.deepEqual(delta.people, [changed])
    assert.deepEqual(tally((await request(host, farms)).people), [16, 17, 17])
    assert.deepEqual((await request(host, '/class?scene=rain')).people, [])
    await request(student, farms, { action: 'vote', id: id(), vote: 3 }, 400)
  })

  const labels = { action: 'labels', id: id(), version: 0, runs: [[382, 2, 3], [512, 5, 1]] }
  await t.test('labels respect holdout and version, retries preserve labels and vote', async () => {
    for (const runs of [[[383, 2, 1]], [[896, 1, 0]], [[0, 2, 0], [1, 1, 1]]]) {
      await request(student, farms, { ...labels, id: id(), runs }, 400)
    }
    const saved = await request(student, farms, labels)
    assert.equal(saved.version, 1)
    assert.equal(saved.vote, 2)
    assert.deepEqual(saved.runs, labels.runs)
    assert.deepEqual(await request(student, farms, labels), saved)
    await request(student, farms, { ...labels, id: id(), runs: [] }, 409)
    const { people } = await request(owner, '/api/labels?scene=farms')
    assert.deepEqual(people.filter(person => person.runs.length), [saved])
  })

  await t.test('events keep approved fields, discard private text and deduplicate retries', async () => {
    const evt = {
      id: id(), type: 'range', scene: 'farms', step: 2, at: new Date().toISOString(),
      detail: { control: 'waveIn', value: 3.456, option: 'private text', password: 'discard' }
    }
    await Promise.all([1, 2].map(() => request(student, '/api/events', { events: [evt] })))
    const { events } = await request(owner, '/api/log')
    assert.deepEqual(events.filter(e => e.type === 'range').map(e => e.detail),
      [{ control: 'waveIn', value: 3.46 }])
  })

  await t.test('logout invalidates the session and restart preserves results and activity', async () => {
    await request(student, '/api/logout', {})
    await request(student, farms, undefined, 401)
    await stop()
    await start()
    await request(student, farms, undefined, 401)
    const { people } = await request(host, farms)
    assert.equal(people.length, 50)
    assert.deepEqual(people.find(p => p.runs.length)?.runs, labels.runs)
    const exported = await request(owner, '/api/export')
    const count = type => exported.filter(e => e.type === type).length
    assert.equal(count('vote'), 51)
    assert.equal(count('labels'), 1)
    assert.equal(count('range'), 1)
    assert.equal(count('logout'), 1)
  })
})

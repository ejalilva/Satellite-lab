import test from 'node:test'
import spectrumData from '../app/scripts/spectrum-data.js'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { spawn, execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

const server = fileURLToPath(new URL('../classroom.mjs', import.meta.url))
const id = () => randomBytes(16).toString('hex')
const guide = '/api/guide'
const target = { scene: 'farms', step: 2 }
const start = { action: 'start', mode: 'follow', target }
const ping = { action: 'ping', ...target, status: 'ready', active: true, help: '' }
const at = ({ room, revision }, change) => ({ room, revision, ...change })

test('guided classroom on an isolated server', { timeout: 30000 }, async t => {
  const dir = await mkdtemp(join(tmpdir(), 'satellite-guide-'))
  const env = { ...process.env, CLASSROOM_DATA: dir, HOST: '127.0.0.1', PORT: '0' }
  delete env.CLASSROOM_AUTH
  for (const role of ['OWNER', 'HOST', 'STUDENT']) delete env['CLASSROOM_' + role + '_PASSWORD']
  let child, base
  t.after(async () => {
    if (child && child.exitCode === null && child.signalCode === null) {
      const done = once(child, 'exit')
      child.kill()
      await done
    }
    await rm(dir, { recursive: true, force: true })
  })
  execFileSync(process.execPath, [server, 'init'], { env })
  const accounts = JSON.parse(await readFile(join(dir, 'accounts.json'), 'utf8'))
  child = spawn(process.execPath, [server], { env, stdio: ['ignore', 'pipe', 'inherit'] })
  for await (const line of createInterface({ input: child.stdout })) {
    base = line.match(/http:\/\/127\.0\.0\.1:\d+\//)?.[0]
    if (base) break
  }
  assert.ok(base, 'classroom server is listening')

  async function request(cookie, path = guide, body, status = 200) {
    const init = { headers: { cookie } }
    if (body !== undefined) {
      init.headers['Content-Type'] = 'application/json'
      init.headers['X-Classroom'] = '1'
      init.method = 'POST'
      init.body = JSON.stringify(body)
    }
    const response = await fetch(new URL(path, base), init)
    assert.equal(response.status, status, path + ' ' + (body?.action || init.method || 'GET'))
    const data = await response.json()
    if (path === '/api/login') {
      return response.headers.getSetCookie().map(c => c.split(';')[0]).join('; ')
    }
    return data
  }
  const login = username => request('', '/api/login', { username, password: accounts[username] })
  const host = await login('host')
  const owner = await login('owner')
  const students = await Promise.all(Array.from({ length: 36 }, () => login('student')))
  const student = students[0]
  const initial = await request(owner)
  assert.equal(initial.room, 'default')
  assert.equal(initial.mode, 'off')
  await request('', guide, undefined, 401)
  await request(student, guide, at(initial, start), 403)
  const live = await request(host, guide, at(initial, start))
  assert.notEqual(live.room, 'default')
  assert.equal(live.mode, 'follow')
  assert.equal(live.target.scene, target.scene)
  assert.equal(live.target.step, target.step)

  await t.test('only presenters control the room and stale edits cannot override it', async () => {
    const move = { action: 'move', mode: 'follow', target }
    for (const action of ['move', 'clearHelp', 'fallback', 'end']) {
      await request(student, guide, at(live, { ...move, action }), 403)
    }
    await request(owner, guide, at(initial, move), 409)
    await request(owner, guide, at(live, { ...move, mode: 'invalid' }), 400)
    await request(owner, guide, at(live, { ...move, target: { scene: 'unknown', step: 1 } }), 400)
    await request(owner, guide, at(live, { action: 'invalid' }), 400)
    await request(student, guide, at(live, { ...ping, help: 'invalid' }), 400)
    await request(host, guide, at(live, ping), 403)
    assert.equal((await request(host)).revision, live.revision)
  })

  await t.test('concurrent joins assign stable seats and only staff see readiness and help', async () => {
    const views = await Promise.all(students.map(cookie => request(cookie, guide, at(live, ping))))
    assert.deepEqual(views.map(v => v.seat).sort((a, b) => a - b), students.map((_, i) => i))
    for (const view of views) assert.equal(view.stats, undefined)
    const report = (index, update) => request(students[index], guide, at(live, { ...ping, ...update }))
    const again = await report(0, { status: 'error', help: 'stuck' })
    assert.equal(again.seat, views[0].seat)
    await report(1, { status: 'loading' })
    await report(2, { scene: 'start', step: 0 })
    await report(3, { help: 'slow', participated: true })
    await report(4, { help: 'explain' })
    await report(5, { status: 'photo' })
    await report(6, { active: false })
    const { stats } = await request(host)
    assert.equal(stats.total, students.length)
    assert.equal(stats.ready, students.length - 5)
    assert.equal(stats.error, 1)
    assert.equal(stats.loading, 1)
    assert.equal(stats.photo, 1)
    assert.equal(stats.away, 1)
    assert.equal(stats.participated, 1)
    assert.equal(stats.elsewhere, 1)
    assert.equal(stats.offline, 0)
    assert.deepEqual(stats.help, { stuck: 1, explain: 1, slow: 1 })
    const privateView = await request(student)
    assert.equal(privateView.stats, undefined)
    assert.equal(privateView.seat, views[0].seat)
    const cleared = await request(owner, guide, at(live, { action: 'clearHelp' }))
    assert.deepEqual(cleared.stats.help, { stuck: 0, explain: 0, slow: 0 })
    await report(0, { help: 'stuck', helpEpoch: live.helpEpoch })
    assert.equal((await request(owner)).stats.help.stuck, 0, 'a delayed ping cannot reopen cleared requests')
  })

  await t.test('exploration and spotlight reach the student without exposing presenter data', async () => {
    const current = await request(owner)
    const focus = { action: 'move', mode: 'spotlight',
      target: { ...target, view: { lat: 41.5, lon: -101, km: 10 }, rgb: [6, 2, 1], which: 'after' } }
    await request(owner, guide, at(current, { ...focus, target: { ...target, rgb: [99, 2, 1] } }), 400)
    const explore = await request(owner, guide, at(current, { action: 'move', mode: 'explore', target, seconds: 60 }))
    assert.equal(explore.mode, 'explore')
    assert.equal(explore.until - explore.serverNow, 60000)
    // Simulate an expired exploration period and a disconnected student without a real-time wait.
    const db = new DatabaseSync(join(dir, 'lab.sqlite'))
    try {
      db.exec('UPDATE lesson_guide SET until_time=1; UPDATE lesson_devices SET touched=1 WHERE seat=0')
    } finally { db.close() }
    const resumed = await request(host)
    assert.equal(resumed.mode, 'follow')
    assert.equal(resumed.until, 0)
    assert.equal(resumed.stats.offline, 1)
    await request(host, guide, at(current, focus), 409)
    const spotlight = await request(host, guide, at(resumed, focus))
    const studentView = await request(student)
    assert.equal(studentView.mode, 'spotlight')
    assert.deepEqual(studentView.target, focus.target)
    assert.equal(studentView.stats, undefined)
    const fallback = await request(host, guide, at(spotlight, { action: 'fallback' }))
    assert.equal(fallback.fallback, spotlight.fallback + 1)
  })

  await t.test('a class clear supersedes unsent strokes even when the server has no previous labels', async () => {
    const path = '/class?scene=farms&room=' + live.room
    const me = await request(student, path, { action: 'join', id: id() })
    assert.equal(me.clearSeq, 0)
    const stroke = { action: 'labels', actor: me.id, room: live.room, clearSeq: me.clearSeq,
      runs: [[128, 5, 1]], version: me.version }
    await request(students[1], path, { ...stroke, id: id() }, 409)
    await request(host, path, { action: 'moderate_labels', target: 'all', id: id() })
    await request(student, path, { ...stroke, id: id() }, 409)
    const patch = await request(student, path)
    assert.ok(patch.clearSeq > me.clearSeq)
    const fresh = await request(student, path, { ...stroke, clearSeq: patch.clearSeq, id: id() })
    assert.deepEqual(fresh.runs, stroke.runs)
    const joined = await request(student, path, { action: 'join', id: id() })
    assert.equal(joined.clearSeq, patch.clearSeq)
    assert.deepEqual(joined.runs, stroke.runs)
  })

  await t.test('new lessons begin with fresh seats, counts and labels', async () => {
    const current = await request(host)
    const off = await request(host, guide, at(current, { action: 'end' }))
    assert.equal(off.mode, 'off')
    const next = await request(owner, guide, at(off, start))
    assert.notEqual(next.room, live.room)
    assert.equal(next.stats.total, 0)
    await request(student, guide, at(live, ping), 409)
    await request(student, '/class?scene=farms&room=' + live.room, undefined, 409)
    assert.equal((await request(student, guide, at(next, ping))).seat, 0)
    const path = '/class?scene=farms&room=' + next.room
    assert.deepEqual((await request(student, path)).people, [])
    const me = await request(student, path, { action: 'join', id: id() })
    assert.equal(me.clearSeq, 0)
    assert.deepEqual(me.runs, [])
  })

  const intro = spectrum => ({ scene: 'start', step: 0, spectrum })
  const moveTo = async (target, status) => request(host, guide,
    at(await request(host), { action: 'move', mode: 'follow', target }), status)

  await t.test('the introduction puts one spectrum game between the eye and animal examples', async () => {
    const res = await fetch(base, { headers: { cookie: student } })
    assert.equal(res.status, 200)
    const page = await res.text()
    const intro = page.slice(page.indexOf('id="gcScience"'), page.indexOf('class="animalStory"'))
    assert.equal(page.match(/id="spectrumGame"/g)?.length, 1)
    assert.match(intro, /electromagnetic wave[\s\S]*Wavelength[\s\S]*Frequency[\s\S]*id="spectrumGame"/)
    assert.doesNotMatch(intro, /type="range"|id="playSpectrum"|id="waveExplorer"|id="devs"/)
    assert.match(page, /id="swipeRange"/)
  })

  await t.test('readiness tracks each spectrum question and ends with the recap', async () => {
    await moveTo(intro('unknown'), 400)
    await moveTo(intro('explorer'), 400)
    await moveTo({ ...target, spectrum: 'waveScreen' }, 400)
    const first = await moveTo(intro('waveScreen'))
    assert.deepEqual((await request(student)).target, intro('waveScreen'))
    await request(student, guide, at(first, { ...ping, ...intro('unknown') }), 400)
    await request(student, guide, at(first, { ...ping, ...intro('waveScreen'), participated: true }))
    assert.equal((await request(host)).stats.participated, 1)
    for (const spectrum of ['waveRemote', 'recap', undefined]) {
      const next = await moveTo(intro(spectrum))
      assert.equal(next.stats.ready, 0)
      assert.equal(next.stats.elsewhere, 1)
      assert.equal(next.stats.participated, 0)
      await request(student, guide, at(next, { ...ping, ...intro(spectrum) }))
      assert.equal((await request(host)).stats.ready, 1)
    }
  })

  await t.test('a class left on the old slider resumes at the spectrum recap', async () => {
    const db = new DatabaseSync(join(dir, 'lab.sqlite'))
    try {
      db.prepare('UPDATE lesson_guide SET target=? WHERE singleton=1').run(JSON.stringify(intro('explorer')))
    } finally { db.close() }
    const resumed = await request(student)
    assert.deepEqual(resumed.target, intro('recap'))
    await request(student, guide, at(resumed, { ...ping, ...intro('recap') }))
    assert.equal((await request(host)).stats.ready, 1)
    await moveTo(intro('waveCell'))
  })

  await t.test('spectrum questions keep private tallies, reject late votes and start empty in a new class', async () => {
    const screen = '/api/rounds?scene=waveScreen'
    const remote = '/api/rounds?scene=waveRemote'
    const { room } = await moveTo(intro('waveScreen'))
    const cmd = (action, vote, revision = 0) => ({ id: id(), action, room, revision, vote, scale:1000 })
    // Existing classrooms can have results from the old five-button version.
    const db = new DatabaseSync(join(dir, 'lab.sqlite'))
    try {
      db.prepare("INSERT INTO poll_rounds VALUES(?, 'waveScreen', 1, 1, 'revealed', 1, ?)").run(room, Date.now())
      db.prepare("INSERT INTO poll_choices VALUES(?, 'waveScreen', 1, 1, 'old', 4, ?)").run(room, Date.now())
    } finally { db.close() }
    assert.deepEqual((await request(student, screen)).totals, [0])
    await request(student, '/api/rounds?scene=recap', undefined, 400)
    await request(student, screen, { ...cmd('vote', 3), scale:undefined }, 400)
    await request(student, screen, { ...cmd('vote', 3), scale:100 }, 400)
    for (const value of [-1, 1001, 2.5, null, '17']) await request(student, screen, cmd('vote', value), 400)
    await request(student, remote, cmd('vote', 1), 409)
    await request(host, remote, cmd('reveal'), 409)
    const original = cmd('vote', 0)
    assert.equal((await request(student, screen, original)).choice, 0)
    const edited = await request(student, screen, cmd('vote', 1000))
    assert.equal(edited.choice, 1000)
    assert.equal((await request(student, screen, original)).choice, 1000)
    assert.equal(edited.counts, undefined)
    assert.equal(edited.positions, undefined)
    assert.deepEqual(edited.totals, [1])
    assert.equal((await request(host, screen)).counts, undefined)
    assert.equal((await request(host, screen)).positions, undefined)
    await request(student, screen + '&private=1', undefined, 403)
    const privateView = await request(host, screen + '&private=1')
    assert.deepEqual(privateView.counts, [[0, 0, 0, 0, 0, 0, 1]])
    assert.deepEqual(privateView.positions, [[1000]])
    await moveTo(intro('waveRemote'))
    await request(student, screen, cmd('vote', 1), 409)
    await request(host, screen, cmd('reset'), 409)
    assert.deepEqual((await request(student, remote)).totals, [0])
    await request(student, remote, cmd('vote', 1))
    await request(host, remote, cmd('reveal'))
    assert.deepEqual((await request(student, remote)).counts, [[1, 0, 0, 0, 0, 0, 0]])
    assert.deepEqual((await request(student, remote)).positions, [[1]])
    assert.equal((await request(student, screen)).counts, undefined)
    await moveTo(intro('waveScreen'))
    assert.equal((await request(student, screen)).choice, 1000)
    const events = (await request(owner, '/api/export')).filter(e => e.type === 'vote')
    assert.deepEqual(events.map(e => [e.scene, e.step, e.detail.option, e.detail.position, e.detail.scale]),
      [['waveScreen', 0, 0, 0, 1000], ['waveScreen', 0, 6, 1000, 1000], ['waveRemote', 0, 0, 1, 1000]])
    const ended = await request(host, guide, at(await request(host), { action: 'end' }))
    await request(host, guide, at(ended, { ...start, target: intro('waveRemote') }))
    const fresh = await request(student, remote)
    assert.equal(fresh.phase, 'open')
    assert.deepEqual(fresh.totals, [0])
    assert.equal(fresh.choice, null)
    await request(student, remote, cmd('vote', 0), 409)
  })

  await t.test('discussion keeps placements private and revoting preserves each round separately', async () => {
    const { room } = await moveTo(intro('waveRemote'))
    const poll = '/api/rounds?scene=waveRemote'
    const cmd = (action, revision, vote) => ({ id:id(), room, action, revision, vote, scale:1000 })
    await request(student, poll, cmd('vote', 0, 987))
    await request(students[1], poll, cmd('vote', 0, 24))
    const discussion = await request(host, poll, cmd('close', 0))
    assert.equal(discussion.positions, undefined)
    await request(student, poll, cmd('vote', 1, 987), 409)
    await request(host, poll, cmd('revote', 1))
    assert.equal((await request(student, poll)).choice, null)
    for (const person of students.slice(0, 2)) {
      const vote = await request(person, poll, cmd('vote', 2, 481))
      assert.equal(vote.positions, undefined)
    }
    const result = await request(host, poll, cmd('reveal', 2))
    assert.deepEqual(result.positions, [[24, 987], [481, 481]])
    assert.deepEqual(result.totals, [2, 2])
    await request(host, poll, cmd('reset', 3))
    const fresh = await request(host, poll+'&private=1')
    assert.deepEqual(fresh.positions, [[]])
    assert.deepEqual(fresh.totals, [0])
  })

  await t.test('a class of 36 can vote on every spectrum question in sequence', async () => {
    const { questions, bands } = spectrumData
    assert.equal(new Set(questions.map(q=>q.id)).size, questions.length)
    const placements = students.map((_, i) => Math.round(1000 * i / (students.length - 1)))
    const expected = Array(bands.length).fill(0)
    for (const position of placements) expected[spectrumData.bandAt(position)]++
    assert.ok(expected.every(n=>n>0))
    for (const question of questions) {
      const { room } = await moveTo(intro(question.id))
      const poll = '/api/rounds?scene=' + question.id
      assert.ok(bands[question.correct] && question.prompt && question.answer)
      const fresh = await request(student, poll)
      assert.deepEqual(fresh.totals, [0])
      const votes = await Promise.all(students.map((cookie, i) => request(cookie, poll, {
        action:'vote', vote:placements[i], scale:1000, room, revision:fresh.revision, id:id()
      })))
      assert.ok(votes.every((v,i)=>!v.counts && !v.positions && v.choice===placements[i]))
      const shared = await request(host, poll, { action:'reveal', room, revision:fresh.revision, id:id() })
      assert.deepEqual(shared.counts, [expected])
      assert.deepEqual(shared.positions, [placements])
      const publicResults = await request(student, poll)
      assert.deepEqual(publicResults.counts, shared.counts)
      assert.deepEqual(publicResults.positions, shared.positions)
    }
  })
})

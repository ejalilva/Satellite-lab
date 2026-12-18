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
import { DatabaseSync } from 'node:sqlite'
import { handle } from '../server/backend.mjs'

const server = fileURLToPath(new URL('../classroom.mjs', import.meta.url))
const id = () => randomBytes(16).toString('hex')
const farms = '/class?scene=farms'

test('classroom on an isolated loopback server', { timeout: 30000 }, async t => {
  const dir = await mkdtemp(join(tmpdir(), 'satellite-test-'))
  const env = { ...process.env, CLASSROOM_DATA: dir, HOST: '127.0.0.1', PORT: '0' }
  delete env.CLASSROOM_AUTH
  for(const role of ["OWNER","HOST","STUDENT"]) delete env["CLASSROOM_"+role+"_PASSWORD"]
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
  await t.test('anonymous links show only the sign-in screen and the public gallery', async () => {
    for (const path of ['/', '/index.html', '/classroom-preview.html']) {
      const res = await fetch(new URL(path, base))
      const html = await res.text()
      assert.equal(res.status, 200)
      assert.match(html, /data-mode="classroom"/)
      assert.match(html, /id="userField" hidden/)
      assert.match(html, /id="password" name="password" type="password"/)
      assert.match(html, /Request a temporary password/)
      assert.match(html, /<video id="pass"[^>]*\bloop\b/)
      assert.doesNotMatch(html, /data-landsat9|landsat9\.js/)
      assert.equal(html.match(/class="shot"/g)?.length, 4)
      assert.doesNotMatch(html, /Continue as guest|sunrise|id="swath"|window\.classRole|lessons\.js/i)
    }
    for (const path of ['/lessons.js','/landsat9.js','/api/me','/api/export','/lab.html','/lab.css','/media/careers.webp','/schema.sql','/classroom.mjs']) {
      assert.equal((await fetch(new URL(path, base))).status, 401, path)
    }
  })
  const login = username => request('', '/api/login', { username, password: accounts[username] })
  await request('', farms, undefined, 401)
  await request('', '/api/login', { username: 'host', password: accounts.student }, 401)
  const owner = await login('owner')
  const host = await login('host')
  const students = await Promise.all(Array.from({ length: 50 }, () => login('student')))
  const student = students[0]

  await t.test('students can open the Opportunities flyer and record a visit', async () => {
    const pdf = new URL('/media/space-club-2027.pdf', base)
    assert.equal((await fetch(pdf)).status, 401)
    const headers = {cookie: student}
    const flyer = await fetch(pdf, {headers})
    assert.equal(flyer.status, 200)
    assert.equal(flyer.headers.get('content-type'), 'application/pdf')
    assert.deepEqual(Buffer.from(await flyer.arrayBuffer()), await readFile(new URL('../media/space-club-2027.pdf', import.meta.url)))
    assert.equal((await fetch(new URL('/media/unknown.pdf', base), {headers})).status, 404)
    const visit = {id:id(), type:'step_view', scene:'end', step:8, at:new Date().toISOString(), detail:{}}
    await request(student, '/api/events', {events:[visit]})
    await request(student, '/api/events', {events:[{...visit,id:id(),step:9}]}, 400)
  })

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

  await t.test('presenters clear one or all contributors without erasing votes or other scenes', async () => {
    const scene = '/class?scene=fire'
    const paint = (cookie, version = 0) => request(cookie, scene,
      {action:'labels', id:id(), version, runs:[[128,3,1]]})
    await request(students[1], scene, {action:'vote', id:id(), vote:1})
    const a = await paint(students[1])
    const b = await paint(students[2])
    const clear = {action:'moderate_labels', id:id(), target:a.id}
    await request(students[2], scene, clear, 403)
    await request(host, scene, {...clear, target:[a.id]}, 400)
    await request(host, '/class?scene=leaf', {...clear, target:'all'}, 400)
    const {cursor} = await request(host, scene)
    await request(host, scene, clear)
    const delta = await request(host, scene+'&since='+cursor)
    assert.deepEqual(delta.people, [{...a, runs:[], version:2}])
    await request(students[1], scene, {action:'labels', id:id(), version:1, runs:a.runs}, 409)
    const repainted = await paint(students[1], 2)
    await request(host, scene, clear)
    await request(host, scene, {...clear, target:'all'})
    const before = await request(owner, scene)
    assert.deepEqual(before.people, [b, repainted])
    await request(owner, scene, {...clear, id:id(), target:'all'})
    const after = await request(host, scene+'&since='+before.cursor)
    assert.equal(after.people.length, 2)
    for (const person of [b, repainted]) {
      assert.deepEqual(after.people.find(p=>p.id===person.id), {...person, runs:[], version:person.version+1})
    }
    assert.deepEqual((await request(host, farms)).people.find(p=>p.runs.length).runs, labels.runs)
  })

  const passes = '/api/passes'
  const revoke = passes + '/revoke'
  const issue = oneUse => request(owner, passes, { minutes: 60, oneUse })
  const redeem = (password, cookie = '', status = 200) => request(cookie, '/api/login', { password }, status)
  const lookup = async id => (await request(owner, passes)).passes.find(p => p.id === id)
  await t.test('only the owner can manage temporary passwords, with validated lifetimes', async () => {
    for (const cookie of [host, students[1], '']) {
      const status = cookie ? 403 : 401
      await request(cookie, passes, undefined, status)
      await request(cookie, passes, { minutes: 15, oneUse: false }, status)
      await request(cookie, revoke, { id: id() }, status)
    }
    for (const minutes of [0, 10081, 2.5, '1']) {
      await request(owner, passes, { minutes, oneUse: true }, 400)
    }
    await request(owner, passes, { minutes: 15, oneUse: 'false' }, 400)
    await request(owner, revoke, { id: id() }, 404)
    await redeem(accounts.student, '', 401)
    assert.deepEqual(await request(owner, passes), { passes: [] })
  })

  await t.test('one-use passwords grant exactly one session under simultaneous logins', async () => {
    const { pass, password } = await issue(true)
    assert.match(password, /^[1-9][0-9]{3}$/)
    assert.equal(Date.parse(pass.expires) - Date.parse(pass.created), 3600000)
    assert.deepEqual(await lookup(pass.id), pass)
    await request('', '/api/login', { username: 'owner', password }, 401)
    const attempts = await Promise.all(Array.from({ length: 8 }, () =>
      fetch(new URL('/api/login', base), {
        method: 'POST', headers: { 'X-Classroom': '1', 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      })
    ))
    assert.deepEqual(attempts.map(r => r.status).sort(), [200, 401, 401, 401, 401, 401, 401, 401])
    const winner = attempts.find(r => r.ok)
    const cookie = winner.headers.getSetCookie().map(c => c.split(';')[0]).join('; ')
    await Promise.all(attempts.map(r => r.json()))
    assert.equal((await lookup(pass.id)).uses, 1)
    assert.equal((await request(cookie, '/api/me')).role, 'student')
    await request(cookie, passes, undefined, 403)
    await request(cookie, '/api/export', undefined, 403)
    await redeem(password, cookie, 401)
    await request(cookie, '/api/logout', {})
    await request(cookie, '/api/me', undefined, 401)
    await redeem(password, '', 401)
  })

  await t.test('shared passwords keep distinct student identities and revocation invalidates every session', async () => {
    const { pass, password } = await issue(false)
    const a = await redeem(password.toLowerCase().replaceAll('-', ' '))
    const b = await redeem(password)
    const home = async cookie => (await fetch(new URL('/', base), {headers:{cookie}})).text()
    const classroom = await home(b)
    assert.match(classroom, /window\.classRole="student"/)
    assert.match(classroom, /<script src="landsat9\.js">/)
    const spectrum = await fetch(new URL('/landsat9.js', base), {headers:{cookie:b}})
    assert.equal(spectrum.status, 200)
    assert.match(spectrum.headers.get('content-type'), /javascript/)
    assert.match(await spectrum.text(), /Your eye vs\. Landsat 9/)
    for (const file of ['edition.css','hazards.js','drought.js','observations.js']) {
      const asset = await fetch(new URL('/'+file, base), {headers:{cookie:b}})
      assert.equal(asset.status, 200, file)
    }
    const who = await request(a, '/api/me')
    assert.notEqual(who.id, (await request(b, '/api/me')).id)
    const again = await redeem(password, a)
    await request(a, '/api/me', undefined, 401)
    assert.deepEqual(await request(again, '/api/me'), who)
    await request(again, farms, { action: 'vote', id: id(), vote: 1 })
    await stop()
    await start()
    assert.deepEqual(await request(again, '/api/me'), who)
    assert.equal((await lookup(pass.id)).uses, 3)
    await request(owner, revoke, { id: pass.id })
    assert.equal((await lookup(pass.id)).revoked, true)
    for (const cookie of [b, again]) {
      await request(cookie, farms, undefined, 401)
      assert.match(await home(cookie), /data-mode="classroom"/)
    }
    await redeem(password, '', 401)
    await request(host, farms)
    const records = await request(owner, '/api/export')
    assert.deepEqual(records.filter(e => e.detail.passId === pass.id).map(e => e.type),
      ['pass_create', 'login', 'login', 'login', 'pass_revoke'])
    for (const data of [records, await request(owner, passes)]) {
      assert.ok(!JSON.stringify(data).includes('"'+password+'"'))
      assert.ok(!JSON.stringify(data).includes('password_hash'))
    }
  })

  await t.test('expiry blocks new sign-ins and existing sessions before any cleanup runs', async () => {
    const { pass, password } = await issue(false)
    const cookie = await redeem(password)
    // Move only this test pass into the past. The session itself remains unexpired.
    const db = new DatabaseSync(join(dir, 'lab.sqlite'))
    try {
      const row = db.prepare('SELECT * FROM classroom_passes WHERE id=?').get(pass.id)
      assert.match(row.password_hash, /^[a-f0-9]{64}$/)
      assert.ok(!JSON.stringify(row).includes('"'+password+'"'))
      const session = db.prepare('SELECT expires FROM pass_sessions WHERE pass_id=?').get(pass.id)
      assert.equal(session.expires, Date.parse(pass.expires))
      db.prepare('UPDATE classroom_passes SET expires=? WHERE id=?').run(Date.now() - 10, pass.id)
    } finally { db.close() }
    await request(cookie, '/api/me', undefined, 401)
    await redeem(password, '', 401)
  })

  await t.test('two guest sessions can jointly label a map without voting and resume after restart', async () => {
    const { password,pass } = await issue(false)
    const guests = await Promise.all([redeem(password), redeem(password)])
    const scene = '/class?scene=flood'
    const joined = await Promise.all(guests.map(c=>request(c,scene,{action:'join', id:id()})))
    assert.notEqual(joined[0].id,joined[1].id)
    const {cursor} = await request(owner,scene)
    const strokes = [[[2200,10,0],[3380,10,1]],[[253,10,0],[7200,10,1]]]
    await Promise.all(guests.map((c,i)=>request(c,scene,{action:'labels',id:id(),version:0,runs:strokes[i]})))
    const verify = async path => {
      for (const c of [owner,...guests]) {
        const {people} = await request(c,path)
        assert.equal(people.length,2)
        for (const [i,person] of joined.entries()) {
          const state = people.find(p=>p.id===person.id)
          assert.deepEqual(state.runs,strokes[i])
          assert.equal(state.vote,null)
        }
      }
    }
    await verify(scene+'&since='+cursor)
    await stop()
    await start()
    await verify(scene)
    await request(owner,revoke,{ id:pass.id })
    for(const c of guests) await request(c,scene,undefined,401)
  })

  await t.test('guest sign-ins require classroom headers and share the login rate limit', async () => {
    const attempt = extra => fetch(new URL('/api/login', base), {
      method: 'POST', headers: { 'Content-Type': 'application/json', ...extra },
      body: JSON.stringify({ password: 'invalid' })
    })
    for (const headers of [{}, { 'X-Classroom': '1', 'Sec-Fetch-Site': 'cross-site' }]) {
      const response = await attempt(headers)
      assert.equal(response.status, 403)
      await response.json()
    }
    // Allow for a possible 10-minute window boundary during this test.
    for (let i = 0; i < 52; i++) {
      const response = await attempt({ 'X-Classroom': '1' })
      await response.json()
      if (response.status === 429) return
      assert.equal(response.status, 401)
    }
    assert.fail('Invalid guest passwords did not trigger login throttling')
  })
})

test('public login media support full and partial requests, other images require a session', async () => {
  const data = Uint8Array.of(0, 1, 2, 3, 4, 5)
  const auth = Object.fromEntries(['host', 'owner', 'student'].map(key => [key, id() + id()]))
  const env = { DB: {}, CLASSROOM_AUTH: JSON.stringify(auth) }
  const get = (file, range) => handle(new Request('https://localhost/media/' + file,
    { headers: range ? { Range: range } : {} }), env, () => data)
  for (const file of ['orbit.jpg', 'b1.jpg', 'wadi.jpg', 'fireafter.jpg', 'floodafter.jpg']) {
    assert.equal((await get(file)).headers.get('Content-Type'), 'image/jpeg')
  }
  for (const name of ['careers.webp', 'other.mp4', 'sunrise.mp4', 'sunrise.jpg']) assert.equal((await get(name)).status, 401)
  for (const [range, status, contentRange, bytes] of [
    [null, 200, null, data], ['bytes=0-1', 206, 'bytes 0-1/6', data.slice(0, 2)],
    ['bytes=2-', 206, 'bytes 2-5/6', data.slice(2)], ['bytes=-2', 206, 'bytes 4-5/6', data.slice(4)],
    ['bytes=6-', 416, 'bytes */6', new Uint8Array()]
  ]) {
    {
      const response = await get('orbit.mp4', range)
      assert.equal(response.status, status)
      assert.equal(response.headers.get('Content-Type'), 'video/mp4')
      assert.equal(response.headers.get('Accept-Ranges'), 'bytes')
      assert.equal(response.headers.get('Content-Range'), contentRange)
      assert.deepEqual(new Uint8Array(await response.arrayBuffer()), bytes)
    }
  }
})

test('classroom scripts and styles stay behind sign-in', async () => {
  const auth = Object.fromEntries(['host', 'owner', 'student'].map(key => [key, id() + id()]))
  const env = { DB: {}, CLASSROOM_AUTH: JSON.stringify(auth) }
  for (const path of ['edition.css', 'edition.js', 'landsat9.js', 'lessons.js', 'observations.js', 'hazards.js', 'drought.js', 'prism.js', 'contributors.js', 'presenter.js', 'forest.css']) {
    const response = await handle(new Request('https://localhost/' + path), env, () => 'protected content')
    assert.equal(response.status, 401, path)
  }
})

test('phone rehearsal shares new polls and keeps presenter credentials off the guest service', {timeout:15000},async t=>{
  const child=spawn(process.execPath,[fileURLToPath(new URL('../rehearse.mjs',import.meta.url)),'--local'],{stdio:['ignore','pipe','inherit']})
  t.after(()=>child.kill())
  const lines=[]
  for await(const line of createInterface({input:child.stdout})){
    lines.push(line.trim().split(/\s+/).at(-1))
    if(lines.length===6)break
  }
  const [,desk,username,password,phone,pass]=lines
  assert.ok(desk&&phone&&desk!==phone)
  const post=(url,body,cookie='')=>fetch(url,{method:'POST',headers:{'X-Classroom':'1','Content-Type':'application/json',cookie},body:JSON.stringify(body)})
  const login=async(base,data)=>{
    const res=await post(base+'api/login',data)
    assert.equal(res.status,200)
    return res.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ')
  }
  assert.equal((await post(phone+'api/login',{username,password})).status,403)
  const host=await login(desk,{username,password}),student=await login(phone,{password:pass})
  assert.equal((await fetch(phone+'api/me',{headers:{cookie:host}})).status,403)
  const html=await (await fetch(desk,{headers:{cookie:host}})).text()
  assert.ok(html.includes('window.rehearsalOrigin='+JSON.stringify(phone)))
  assert.ok(!html.includes('"'+pass+'"')&&!html.includes('"'+password+'"'))
  for(const [name,vote] of [['lhasa',0],['drought',2],['farmFields',1],['farmNDVI',2]]){
    const path='class?scene='+name
    assert.equal((await post(phone+path,{id:id(),action:'vote',vote},student)).status,200)
    const state=await (await fetch(desk+path+'&since=0',{headers:{cookie:host}})).json()
    assert.deepEqual(state.people.map(p=>p.vote),[vote])
    assert.equal((await post(phone+path,{id:id(),action:'labels',version:0,runs:[[0,1,0]]},student)).status,400)
  }
})

test('hosted startup uses private credentials, SQLite on disk and HTTPS-only sessions', { timeout: 15000 }, async t => {
  const dir = await mkdtemp(join(tmpdir(), 'satellite-hosted-'))
  const env = {
    ...process.env, CLASSROOM_DATA: dir, HOST: '127.0.0.1', PORT: '0', CLASSROOM_HTTPS: '1',
    CLASSROOM_OWNER_PASSWORD: id(), CLASSROOM_HOST_PASSWORD: id(), CLASSROOM_STUDENT_PASSWORD: id()
  }
  delete env.CLASSROOM_AUTH
  const child = spawn(process.execPath, [server], { env, stdio: ['ignore','pipe','inherit'] })
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) {
      const done = once(child, 'exit')
      child.kill()
      await done
    }
    await rm(dir, { recursive:true, force:true })
  })
  const [line] = await once(child.stdout,'data')
  const base = line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0]
  assert.equal(await (await fetch(base+'/healthz')).text(),'ok')
  assert.equal((await fetch(base+'/api/me')).status,401)
  const login = await fetch(base+'/api/login',{
    method:'POST', headers:{'X-Classroom':'1','Content-Type':'application/json'},
    body:JSON.stringify({username:'owner',password:env.CLASSROOM_OWNER_PASSWORD})
  })
  assert.equal(login.status,200)
  const cookies = login.headers.getSetCookie()
  assert.equal(cookies.length,2)
  for(const cookie of cookies){
    assert.match(cookie,/^__Host-/)
    assert.match(cookie,/; Secure/)
    assert.match(cookie,/; HttpOnly/)
  }
  const headers = {cookie:cookies.map(c=>c.split(';')[0]).join('; ')}
  const me = await (await fetch(base+'/api/me',{headers})).json()
  assert.equal(me.role,'owner')
  const controls = await (await fetch(base+'/passes.js',{headers})).text()
  assert.match(controls,/Copy link/)
  assert.ok(!controls.includes(env.CLASSROOM_OWNER_PASSWORD))
  const db = new DatabaseSync(join(dir,'lab.sqlite'),{readOnly:true})
  try {assert.equal(db.prepare('SELECT COUNT(*) AS n FROM access_sessions').get().n,1)}
  finally {db.close()}
})

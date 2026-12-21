import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash,randomUUID} from 'node:crypto'
import {once} from 'node:events'

test('guest and account lockouts, concurrency, owner reporting and expiry',async t=>{
 const secrets={owner:randomUUID(),student:randomUUID(),host:randomUUID()}
 process.env.CLASSROOM_AUTH=JSON.stringify(Object.fromEntries(Object.entries(secrets).map(([role,s])=>[role,createHash('sha256').update(s).digest('hex')])))
 const {classServer}=await import('../classroom.mjs')
 const server=classServer().listen(0,'127.0.0.1')
 t.after(()=>server.close())
 await once(server,'listening')
 const request=(path,body,cookie='')=>fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{
   method:body?'POST':'GET',headers:{cookie,'X-Classroom':'1','Content-Type':'application/json'},
   body:JSON.stringify(body)})
 const login=body=>request('login',body)
 const session=async role=>{
   const r=await login({username:role,password:secrets[role]})
   assert.equal(r.status,200)
   return r.headers.getSetCookie()[0].split(';')[0]
 }
 const owner=await session('owner'), staff=await session('host')
 const alerts=async()=> (await (await request('login-alerts',undefined,owner)).json()).alerts
 assert.equal((await request('login-alerts')).status,401)
 assert.equal((await request('login-alerts',undefined,staff)).status,403)
 const {password}=await (await request('passes',{minutes:60,oneUse:false},owner)).json()
 assert.ok(password)
 const wrong={password:'0000'}
 for(let i=0;i<4;i++)assert.equal((await login(wrong)).status,401)
 assert.deepEqual(await alerts(),[])
 const fifth=await login(wrong)
 assert.equal(fifth.status,429)
 assert.ok(Number(fifth.headers.get('retry-after'))>=599)
 assert.equal((await login({password})).status,429)
 await session('owner')
 const attempts=await Promise.all(Array.from({length:12},()=>login({username:'owner',password:'invalid'})))
 assert.equal(attempts.filter(r=>r.status===401).length,4)
 assert.equal(attempts.filter(r=>r.status===429).length,8)
 assert.equal((await login({username:'owner',password:secrets.owner})).status,429)
 const rows=await alerts()
 assert.deepEqual(rows.map(r=>r.kind),['Account password','Guest code'])
 assert.equal(rows[0].source,rows[1].source)
 assert.equal(rows[1].until-rows[1].at,600000)
 assert.equal(rows[1].failures,5)
 const now=Date.now()
 t.mock.method(Date,'now',()=>now+601000)
 assert.equal((await login({password})).status,200)
 await session('owner')
 assert.equal((await login(wrong)).status,401)
 assert.equal((await alerts()).length,2)
})

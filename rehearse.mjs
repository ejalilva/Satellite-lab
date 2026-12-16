// Opt-in, one-hour rehearsal with disposable roles, guest password and in-memory data.
// The presenter remains on loopback. Only the guest service listens on Wi-Fi.
import {networkInterfaces} from 'node:os'
import {randomBytes,createHash} from 'node:crypto'
import {once} from 'node:events'
import {isIPv4} from 'node:net'
const local='127.0.0.1'
let ip=process.argv[2]
if(ip==='--local')ip=local
else {
  const privateIP=value=>isIPv4(value)&&/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(value)
  let choices=[]
  try{
    choices=Object.entries(networkInterfaces()).flatMap(([name,addresses])=>
      addresses.filter(a=>!a.internal&&privateIP(a.address)).map(a=>[name,a.address]))
  }catch{}
  if(!ip&&choices.length===1)ip=choices[0][1]
  if(!ip||!privateIP(ip)){
    console.error('Select a private Wi-Fi address assigned to this computer.')
    for(const [name,address] of choices)console.error('  '+name+'   node rehearse.mjs '+address)
    if(!choices.length)console.error('Example for a computer with Wi-Fi address 192.168.1.23   node rehearse.mjs 192.168.1.23')
    console.error('For a private test on this computer only, run node rehearse.mjs --local')
    process.exit(1)
  }
}
const keys=Object.fromEntries(['owner','student','host'].map(r=>[r,randomBytes(18).toString('base64url')]))
process.env.CLASSROOM_AUTH=JSON.stringify(Object.fromEntries(Object.entries(keys).map(([r,k])=>[r,createHash('sha256').update(k).digest('hex')])))
delete process.env.CLASSROOM_HTTPS
const {classServer}=await import('./classroom.mjs')
async function listen(server,host){
  server.listen(0,host)
  await once(server,'listening')
  return 'http://'+host+':'+server.address().port+'/'
}
const phone=await listen(classServer({guestOnly:true}),ip)
const desk=await listen(classServer({phone}),local)
async function post(path,data,cookie=''){
  const res=await fetch(desk+path,{method:'POST',headers:{'Content-Type':'application/json','X-Classroom':'1',cookie},body:JSON.stringify(data)})
  if(!res.ok)throw Error('Unable to initialize rehearsal')
  return res
}
const session=await post('api/login',{username:'owner',password:keys.owner})
const cookie=session.headers.getSetCookie().map(s=>s.split(';')[0]).join('; ')
const pass=await (await post('api/passes',{minutes:60,oneUse:false},cookie)).json()
await post('api/logout',{},cookie)
console.log('Satellite Lab · One-hour rehearsal · Keep this terminal private')
console.log('Presenter  '+desk)
console.log('Username   host')
console.log('Password   '+keys.host)
console.log('Guests     '+phone)
console.log('Guest pass '+pass.password)
console.log(ip===local?'This computer only. Open the guest link in a different browser profile.':'Only use this HTTP rehearsal on a trusted private Wi-Fi network. For a public class use the HTTPS server.')
console.log('Control+C ends the session and discards its activity, votes and labels.')
setTimeout(()=>process.exit(0),3600000)

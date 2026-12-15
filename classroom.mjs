// Single-process, in-memory classroom for a trusted local network. No accounts.
import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {networkInterfaces} from 'node:os'
import {randomBytes,createHash} from 'node:crypto'
const port=Number(process.env.PORT||8080)
const room=randomBytes(8).toString('hex')
const classes={farms:4,fire:3,flood:2,bloom:3,rain:3,gravity:3,trees:3,et:3}
const scenes=new Map()
const types={html:'text/html',js:'text/javascript',jpg:'image/jpeg',png:'image/png',css:'text/css'}
const event=data=>'data: '+JSON.stringify(data)+'\n\n'
const server=http.createServer(async(req,res)=>{
 const end=(code,msg='')=>{res.writeHead(code);res.end(msg)}
 try{
 const url=new URL(req.url,'http://local'),path=url.pathname
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Cache-Control','no-store')
 if(path==='/'){
   res.writeHead(302,{Location:'/classroom-preview.html?room='+room});return res.end()
 }
 if(path==='/class'){
   const scene=url.searchParams.get('scene')
   if(url.searchParams.get('room')!==room||!Object.hasOwn(classes,scene))return end(403)
   if(!scenes.has(scene))scenes.set(scene,{people:new Map(),clients:new Set()})
   const {people,clients}=scenes.get(scene)
   if(req.method==='GET'){
     if(clients.size>=150)return end(503)
     res.writeHead(200,{'Content-Type':'text/event-stream','X-Accel-Buffering':'no'})
     res.write(event({snapshot:[...people.values()]}))
     clients.add(res)
     const timer=setInterval(()=>res.write(': alive\n\n'),15000)
     res.on('close',()=>{clearInterval(timer);clients.delete(res)})
     return
   }
   if(req.method!=='POST'||req.headers['content-type']!=='application/json'||req.headers['sec-fetch-site']==='cross-site')return end(403)
   let body=''
   for await(const chunk of req){body+=chunk;if(body.length>3200000)return end(413)}
   const {key,labels,vote}=JSON.parse(body)
   if(!/^[a-f0-9]{32}$/.test(key)||typeof key!=='string')return end(400)
   const id=createHash('sha256').update(room+scene+key).digest('hex').slice(0,16)
   if(!people.has(id)&&people.size>=128)return end(429)
   const person=people.get(id)||{id,name:'Student '+(people.size+1),labels:[]}
   const patch={id,name:person.name}
   if(labels!==undefined){
     if(!Array.isArray(labels)||labels.length>196608||!labels.every(t=>Array.isArray(t)&&t.length===2&&t.every(Number.isInteger)&&t[0]>=0&&t[0]<262144&&t[0]%512<384&&t[1]>=0&&t[1]<classes[scene]))return end(400)
     patch.labels=labels
   }
   if(vote!==undefined){
     if(!Number.isInteger(vote)||vote<0||vote>2)return end(400)
     patch.vote=vote
   }
   Object.assign(person,patch);people.set(id,person)
   if(labels!==undefined||vote!==undefined){
     const payload=event(patch)
     for(const c of clients)if(c.writableLength>5000000)c.destroy();else c.write(payload)
   }
   return end(200,JSON.stringify(person))
 }
 if(!/^\/(classroom-preview\.html|advice\.html|(?:qr|lessons|live|observations|scales|nisar-data)\.js|lab\.css|(?:photos|media|scenes)\/[\w-]+\.(?:jpg|png))$/.test(path))return end(404)
 const file=await readFile(new URL('.'+path,import.meta.url))
 res.setHeader('Content-Type',types[path.split('.').pop()]+'; charset=utf-8')
 if(/\.(png|jpg)$/.test(path))res.setHeader('Cache-Control','private, max-age=3600')
 res.end(file)
 }catch{end(400)}
})
server.listen(port,'0.0.0.0',()=>{
 console.log('Open a Wi-Fi address below on the projector. Phones need the same reachable network.')
 console.log("Local test only http://localhost:"+port+"/")
 let interfaces={}
 try{interfaces=networkInterfaces()}catch{}
 for(const info of Object.values(interfaces).flat())if(info.family==='IPv4'&&!info.internal)console.log('http://'+info.address+':'+port+'/')
})

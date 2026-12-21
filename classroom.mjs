// Node 22.13+ adapter. The hosted Worker and this local server use the same request handler.
import {isIP} from 'node:net'
import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {Readable} from 'node:stream'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {createHash,randomBytes} from 'node:crypto'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const main=process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url
import {homedir} from 'node:os'
import {handle} from './server/backend.mjs'
const dir=process.env.CLASSROOM_DATA||join(homedir(),'.satellite-classroom')
if(main)await mkdir(dir,{recursive:true,mode:0o700})
const accounts=join(dir,'accounts.json')
if(main&&process.argv[2]==='init'){
 const keys=Object.fromEntries(['owner','host','student'].map(k=>[k,randomBytes(18).toString('base64url')]))
 await writeFile(accounts,JSON.stringify(keys,null,2),{mode:0o600,flag:'wx'})
 console.log('Private generated credentials saved to '+accounts)
 process.exit(0)
}
let CLASSROOM_AUTH=process.env.CLASSROOM_AUTH
if(!CLASSROOM_AUTH){
 const roles=['owner','host','student']
 const secrets=roles.map(role=>process.env['CLASSROOM_'+role.toUpperCase()+'_PASSWORD'])
 const hosted=secrets.some(value=>value!==undefined)
 if(hosted&&(!process.env.CLASSROOM_DATA||process.env.CLASSROOM_HTTPS!=='1')){
   throw Error('Hosted classroom needs CLASSROOM_DATA and HTTPS.')
 }
 const source=hosted ? Object.fromEntries(roles.map((role,i)=>[role,secrets[i]])) :
   JSON.parse(await readFile(accounts,'utf8').catch(()=>{throw Error('Run node classroom.mjs init before starting the server.')}))
 const passwords=roles.map(role=>source[role])
 if(passwords.some(p=>typeof p!=='string'||p.length<20||p.length>200)||new Set(passwords).size!==3)throw Error('Three unique, randomly generated passwords are required.')
 CLASSROOM_AUTH=JSON.stringify(Object.fromEntries(Object.entries(source).map(([k,v])=>[k,createHash('sha256').update(v).digest('hex')])))
}
const db=new DatabaseSync(main?join(dir,'lab.sqlite'):':memory:')
db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;')
db.exec(await readFile(new URL('./server/schema.sql',import.meta.url),'utf8'))
const DB={
 prepare(query){
   const s=db.prepare(query)
   let args=[]
   return {
     bind(...params){args=params;return this},
     run(){return {meta:s.run(...args)}},
     all(){return {results:s.all(...args)}},
     first(){return s.get(...args)}
   }
 },
 batch(commands){
   db.exec('BEGIN IMMEDIATE')
   try{const results=commands.map(c=>c.run());db.exec('COMMIT');return results}
   catch(e){db.exec('ROLLBACK');throw e}
 }
}
// Preserve the public URLs used by the classroom and the offline tour.
function assetPath(file){
 if(file.endsWith('.js'))return 'app/scripts/'+file
 if(file.endsWith('.css'))return 'app/styles/'+file
 if(file==='login.html'||file==='classroom-preview.html')return 'app/'+file
 return file
}
// Share the immutable public film across concurrent range requests.
let film
async function asset(file){
 if(file==='media/orbit.mp4'){
   film??=readFile(new URL(file,import.meta.url)).catch(()=>{film=null;return null})
   return film
 }
 try{return await readFile(new URL(assetPath(file),import.meta.url),file.endsWith('html')?'utf8':undefined)}
 catch{return null}
}
const port=Number(process.env.PORT||8080)
const host=process.env.HOST||'127.0.0.1'
export function classServer({guestOnly=false,phone=null}={}){
 return createServer(async(req,res)=>{
 if(!main&&req.headers.host!==req.socket.localAddress+':'+req.socket.localPort){
   res.writeHead(400);res.end();return
 }
 try{
   if(req.url==='/healthz'&&req.method==='GET'){
     try{
       db.prepare('SELECT 1 FROM classroom_state LIMIT 1').get()
       res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'});res.end('ok')
     }catch{res.writeHead(503);res.end()}
     return
   }
   if(!req.url.startsWith('/')||req.url.startsWith('//')){res.writeHead(400);res.end();return}
   const url=new URL(req.url,process.env.CLASSROOM_HTTPS==='1'?'https://localhost':'http://localhost')
   const request=new Request(url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:Readable.toWeb(req),duplex:'half'}:{})})
   const page=async file=>{
     const data=await asset(file)
     if(file==='classroom-preview.html'&&phone)return data.replace('/*SESSION_ROLE*/','/*SESSION_ROLE*/window.rehearsalOrigin='+JSON.stringify(phone)+';')
     if(file==='login.html'&&guestOnly)return data.replace('</head>','<style>#back{display:none!important}</style></head>')
     return data
   }
   // Only use the edge-provided client address on the hosted Render service.
   const client=main&&process.env.RENDER==='true'&&process.env.CLASSROOM_HTTPS==='1'
     ? req.headers['cf-connecting-ip'] : undefined
   const address=isIP(client||'')?client:req.socket.remoteAddress
   const reply=await handle(request,{DB,CLASSROOM_AUTH,guestOnly},page,address)
   const headers=Object.fromEntries(reply.headers)
   if(headers['set-cookie'])headers['set-cookie']=reply.headers.getSetCookie()
   res.writeHead(reply.status,headers)
   if(reply.body)Readable.fromWeb(reply.body).on('error',()=>res.destroy()).pipe(res)
   else res.end()
 }catch{res.writeHead(400);res.end()}
})
}
if(main){
 const server=classServer()
 server.listen(port,host,()=>console.log('Satellite Lab listening on http://'+host+':'+server.address().port+'/'))
}

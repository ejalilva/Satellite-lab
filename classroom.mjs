// Node 22.13+ adapter. The hosted Worker and this local server use the same request handler.
import {createServer} from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {Readable} from 'node:stream'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {createHash,randomBytes} from 'node:crypto'
import {join} from 'node:path'
import {homedir} from 'node:os'
import {handle} from './backend.mjs'
const dir=process.env.CLASSROOM_DATA||join(homedir(),'.satellite-classroom')
await mkdir(dir,{recursive:true,mode:0o700})
const accounts=join(dir,'accounts.json')
if(process.argv[2]==='init'){
 const keys=Object.fromEntries(['owner','host','student'].map(k=>[k,randomBytes(18).toString('base64url')]))
 await writeFile(accounts,JSON.stringify(keys,null,2),{mode:0o600,flag:'wx'})
 console.log('Private generated credentials saved to '+accounts)
 process.exit(0)
}
let CLASSROOM_AUTH=process.env.CLASSROOM_AUTH
if(!CLASSROOM_AUTH){
 const source=JSON.parse(await readFile(accounts,'utf8').catch(()=>{throw Error('Run node classroom.mjs init before starting the server.')}))
 const passwords=Object.values(source)
 if(passwords.some(p=>p.length<20)||new Set(passwords).size!==3)throw Error('Three unique, randomly generated passwords are required.')
 CLASSROOM_AUTH=JSON.stringify(Object.fromEntries(Object.entries(source).map(([k,v])=>[k,createHash('sha256').update(v).digest('hex')])))
}
const db=new DatabaseSync(join(dir,'lab.sqlite'))
db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;')
db.exec(await readFile(new URL('./schema.sql',import.meta.url),'utf8'))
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
async function asset(file){
 try{return await readFile(new URL(file,import.meta.url),file.endsWith('html')?'utf8':undefined)}
 catch{return null}
}
const port=Number(process.env.PORT||8080)
const host=process.env.HOST||'127.0.0.1'
const server=createServer(async(req,res)=>{
 try{
   const url=new URL(req.url,process.env.CLASSROOM_HTTPS==='1'?'https://localhost':'http://localhost')
   const request=new Request(url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:Readable.toWeb(req),duplex:'half'}:{})})
   const reply=await handle(request,{DB,CLASSROOM_AUTH},asset,req.socket.remoteAddress)
   const headers=Object.fromEntries(reply.headers)
   if(headers['set-cookie'])headers['set-cookie']=reply.headers.getSetCookie()
   res.writeHead(reply.status,headers)
   if(reply.body)Readable.fromWeb(reply.body).on('error',()=>res.destroy()).pipe(res)
   else res.end()
 }catch{res.writeHead(400);res.end()}
})
server.listen(port,host,()=>console.log('Satellite Lab listening on http://'+host+':'+server.address().port+'/'))

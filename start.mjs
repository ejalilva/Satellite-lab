// Run with node start.mjs. Keep rehearsal credentials and state outside the project.
import {spawn,execFileSync} from 'node:child_process'
import {readFileSync,mkdirSync,lstatSync,existsSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createInterface} from 'node:readline'

const [major,minor]=process.versions.node.split('.').map(Number)
if(major<22 || (major===22 && minor<13)){
  console.error('Satellite Lab needs Node.js 22.13 or newer.')
  process.exit(1)
}
process.umask(0o077)
const dir=join(homedir(),'.satellite-lab-server-test')
const accounts=join(dir,'accounts.json')
const server=fileURLToPath(new URL('./classroom.mjs',import.meta.url))
const env={...process.env,CLASSROOM_DATA:dir,HOST:'127.0.0.1',PORT:'0'}
delete env.CLASSROOM_AUTH
delete env.CLASSROOM_HTTPS
function checkPrivate(path,isDir){
  const stat=lstatSync(path)
  if(!(isDir?stat.isDirectory():stat.isFile()) ||
      (process.platform!=='win32' && (stat.uid!==process.getuid() || (stat.mode&0o077)))){
    throw new Error('The rehearsal data must be private to this user. Check '+path)
  }
}
mkdirSync(dir,{recursive:true,mode:0o700})
checkPrivate(dir,true)
if(!existsSync(accounts))execFileSync(process.execPath,[server,'init'],{env,stdio:'pipe'})
checkPrivate(accounts,false)
const keys=JSON.parse(readFileSync(accounts,'utf8'))
const child=spawn(process.execPath,[server],{env,stdio:['ignore','pipe','inherit']})
createInterface({input:child.stdout}).on('line',line=>{
  const url=line.match(/^Satellite Lab listening on (http:\/\/127\.0\.0\.1:\d+\/)$/)?.[1]
  if(!url)return
  console.log('\n  Satellite Lab  |  Private rehearsal\n\n  '+url+'\n')
  console.log('  Sign in as owner. Keep this window off the projector.\n')
  console.log('  Username      Password')
  for(const role of ['owner','host','student'])console.log('  '+role.padEnd(14)+keys[role])
  console.log('\n  Keep Terminal open. Press Control+C here to stop.\n')
  if(process.platform==='darwin'){
    const browser=spawn('/usr/bin/open',[url],{stdio:'ignore'})
    browser.on('error',()=>console.log('Open the link above in your browser.'))
    browser.unref()
  }
})
let stopping=false
function stop(){stopping=true;child.kill('SIGTERM')}
for(const signal of ['SIGINT','SIGTERM','SIGHUP'])process.once(signal,stop)
child.on('exit',code=>{process.exitCode=stopping?0:(code??1)})

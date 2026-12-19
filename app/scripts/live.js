// Session identity is assigned by the server. QR codes contain only the mission and step.
const GC={source:'all',grid:true,maps:{},votes:{},names:{},busy:false}
let GC_NAMES=[],stream=null,session=0,writing=Promise.resolve(),refreshTimer
const actionID=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
const waitFor=ms=>new Promise(r=>setTimeout(r,ms))
function gcActive(){return !!missions[S.id]&&!missions[S.id].focus&&S.step===4}
function gcKeys(source){return source==='mine'?[GC.who]:source==='single'?[$('#baseline').value]:GC_NAMES}
function gcPaint(p,c){const m=GC.maps[GC.who];if(c<0)m.delete(p);else m.set(p,c)}
function statusText(msg){for(const el of $$('.connection'))el.textContent=msg}
function gcPoll(){
 window.renderClassPoll()
}
function encodeRuns(map){
 const runs=[]
 let last=null
 for(const p of Array.from(map.keys()).sort((a,b)=>a-b)){
   const c=map.get(p)
   if(last&&last[2]===c&&p===last[0]+last[1])last[1]++
   else runs.push(last=[p,1,c])
 }
 return runs
}
function decodeRuns(runs){
 const m=new Map()
 for(const [p,n,c] of runs)for(let i=0;i<n;i++)m.set(p+i,c)
 return m
}
function receive(person,force=false){
 const id=person.id
 if(!GC.maps[id]){
   GC_NAMES.push(id);GC.maps[id]=new Map()
   GC.names[id]=person.name
   $('#baseline').add(new Option(person.name,id))
 }
 if(person.vote!=null&&(!GC.savingVote||id!==GC.who||force))GC.votes[id]=person.vote
 if(person.version<=(GC.versions[id]??-1)&&!force)return false
 if(id===GC.who&&(GC.pending||GC.drawing)&&!force)return false
 const changed=person.version>0||GC.maps[id].size>0
 GC.maps[id]=decodeRuns(person.runs)
 GC.versions[id]=person.version
 return changed
}
async function moderateLabels(target){
 if(!window.classHost||!gcActive()||!GC.who||S.training||GC.moderating)return
 const all=target==='all'
 const who=all?'everyone':GC.names[target]
 if(!who)return
 const message='Clear all labels from '+who+' on the '+S.id+' map? This cannot be undone. Poll votes and other maps will stay unchanged.'
 if(!confirm(message))return
 const serial=session
 GC.moderating=true
 try{
   await submit(GC.url,{action:'moderate_labels',target})
   if(serial===session)GC.failure=''
 }catch{
   if(serial===session)alert('Could not confirm the change. Check the map before trying again.')
 }finally{GC.moderating=false}
}
if(window.classHost){
 const clear=document.createElement('button')
 clear.type='button'
 clear.className='btn sm'
 clear.textContent='Clear all class labels'
 clear.onclick=()=>moderateLabels('all')
 document.getElementById('clearLab').after(clear)
}
function updateClass(changed=true){
 gcPoll()
 if(changed)GC.stale=true
 if(!gcActive()||!GC.stale)return
 clearTimeout(refreshTimer)
 if(S.training||GC.drawing){refreshTimer=setTimeout(()=>updateClass(false),180);return}
 gcSync(true);syncModel()
}
let reloading=false
async function classroomAPI(url,body){
 const controller=new AbortController()
 const timeout=setTimeout(()=>controller.abort(),10000)
 try{
   const result=await fetch(url,{signal:controller.signal,cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json','X-Classroom':'1'},body:JSON.stringify(body)}:{})})
   if(result.status===401&&!reloading){reloading=true;location.reload()}
   if(!result.ok)throw Object.assign(Error('Classroom unavailable'),{status:result.status})
   return result.json()
 }finally{clearTimeout(timeout)}
}
async function submit(url,data){
 const body={id:actionID(),...data}
 for(let i=0;;i++){
   try{return await classroomAPI(url,body)}
   catch(e){if(i>=2||e.status<500)throw e;await waitFor(400*2**i)}
 }
}
function reportConnection(){
 if(GC.failure)statusText(GC.failure)
 else if(GC.disconnected)statusText('Connection lost · retrying…')
 else if(GC.who)statusText((GC.pending||GC.savingVote?'Saving…':'Live')+' · '+GC.names[GC.who])
}
async function gcVote(vote){
 if(!GC.who||GC.savingVote||!missions[S.id])return
 const serial=session
 GC.savingVote=true;GC.failure='';gcPoll();reportConnection()
 try{
   const result=await submit(GC.url,{action:'vote',vote})
   if(serial===session)GC.votes[GC.who]=result.vote
 }catch{
   if(serial===session)GC.failure='Vote unconfirmed. Check your connection and vote again.'
 }finally{if(serial===session){GC.savingVote=false;gcPoll();reportConnection()}}
}
// Keep the exact in-flight request for safe retries and at most one newer
// full snapshot per map. Each tab has its own outbox, including across reloads.
const mapDrafts=new Map()
const draftKey=(scene,actor,room)=>['satlab.labels',room,actor,scene].join('/')
const mapRoom=()=>window.labRoom||'default'
const mapURL=(scene,room)=>'/class?scene='+encodeURIComponent(scene)+'&room='+encodeURIComponent(room)
const sceneReady=new Promise(resolve=>{
 if(document.readyState!=='loading')resolve()
 else document.addEventListener('DOMContentLoaded',()=>resolve(),{once:true})
}).then(()=>window.labRoomReady)
function storeDraft(d){
 try{
   sessionStorage.setItem(d.key,JSON.stringify({request:d.request,next:d.next,at:Date.now()}))
   d.stored=true
 }catch{d.stored=false}
}
function findDraft(scene,actor,room){
 const key=draftKey(scene,actor,room)
 if(mapDrafts.has(key))return mapDrafts.get(key)
 try{
   const item=sessionStorage.getItem(key)
   if(!item)return
   const {request,next,at}=JSON.parse(item)
   if(request.actor!==actor||request.room!==room||request.action!=='labels'||Date.now()-at>12*3600000){
     sessionStorage.removeItem(key)
     return
   }
   const d={key,scene,request,next,stored:true}
   mapDrafts.set(key,d)
   return d
 }catch{}
}
function currentDraft(d){
 return GC.who===d.request.actor&&S.id===d.scene&&GC.room===d.request.room&&GC.room===mapRoom()
}
function sendDraft(d){
 if(!d||d.sending||mapDrafts.get(d.key)!==d||d.request.room!==mapRoom())return
 clearTimeout(d.timer)
 d.sending=true
 const operation=(async()=>{
   try{
     while(d.request.room===mapRoom()){
       const req=d.request
       const result=await classroomAPI(mapURL(d.scene,req.room),req)
       // A host clear or a newer write can supersede a successful but unacknowledged request.
       if(result.id!==req.actor||result.version!==req.version+1)throw Object.assign(Error('Labels changed'),{status:409})
       if(currentDraft(d))GC.versions[req.actor]=result.version
       if(!d.next)break
       d.request={...req,id:actionID(),runs:d.next,version:result.version}
       d.next=null
       storeDraft(d)
     }
     if(d.request.room!==mapRoom())return
     if(currentDraft(d)){GC.pending=0;GC.failure=''}
   }catch(e){
     if(!e.status||e.status>=500||e.status===408||e.status===429){
       if(currentDraft(d))GC.failure=d.stored?'Labels saved in this tab · retrying…':'Keep this tab open · retrying labels…'
       d.delay=Math.min((d.delay||600)*2,15000)
       d.timer=setTimeout(()=>sendDraft(d),d.delay)
       return
     }
     // Rejected drafts must never be rebased onto a later instructor clear.
     if(currentDraft(d)){
       GC.pending=0;GC.resync=true
       GC.failure=e.status===409?'Class labels changed. Refreshing the map…':'Labels rejected. Reloading the saved map…'
     }
   }finally{
     d.sending=false
     if(currentDraft(d))reportConnection()
   }
   mapDrafts.delete(d.key)
   try{sessionStorage.removeItem(d.key)}catch{}
 })()
 writing=Promise.all([writing,operation]).then(()=>{})
}
function gcSave(){
 const actor=GC.who,scene=S.id,room=GC.room
 if(!actor||!GC.maps[actor]||!gcActive()||GC.resync||room!==mapRoom())return
 const runs=encodeRuns(GC.maps[actor])
 let d=findDraft(scene,actor,room)
 if(d)d.next=runs
 else{
   const request={id:actionID(),action:'labels',actor,room,runs,version:GC.versions[actor]||0,clearSeq:GC.clearSeq}
   d={key:draftKey(scene,actor,room),scene,request}
   mapDrafts.set(d.key,d)
 }
 storeDraft(d)
 GC.pending=1;GC.failure='';reportConnection()
 sendDraft(d)
}
function resumeDrafts(actor,room){
 if(!actor||room!==mapRoom())return
 for(const scene of ['farms','fire','flood'])sendDraft(findDraft(scene,actor,room))
}
window.addEventListener('online',()=>resumeDrafts(GC.who,mapRoom()))
window.addEventListener('pagehide',()=>{if(GC.drawing)gcSave()})
// Restore outstanding requests even if a refreshed lesson now opens on a different step.
sceneReady.then(async()=>{
 try{
   if(Object.keys(sessionStorage).some(k=>k.startsWith('satlab.labels/'))){
     const me=await classroomAPI('/api/me')
     resumeDrafts(me.id,mapRoom())
   }
 }catch{} // Joining a map will also resume that actor's pending saves.
})
async function joinScene(id){
 contributionReview.reset()
 const serial=++session
 stream?.close();clearTimeout(refreshTimer)
 GC_NAMES=[]
 Object.assign(GC,{maps:{},names:{},versions:{},votes:{},who:null,drawing:false,source:'all',pending:0,resync:false,savingVote:false,stale:true,failure:'',disconnected:false})
 $('#baseline').replaceChildren();$('#gcSource').value='all'
 if(!missions[id])return
 showLesson(id)
 statusText('Connecting to class…')
 await sceneReady
 if(serial!==session)return
 GC.room=mapRoom()
 const url=GC.url=missions[id].focus?'/class?scene='+encodeURIComponent(id):mapURL(id,GC.room)
 let cursor=0,timer,joined=false,retries=0
 stream={close(){clearTimeout(timer)}}
 const join={id:actionID(),action:'join'}
 async function poll(){
   if(serial!==session)return
   try{
     if(!joined){
       const me=await classroomAPI(url,join)
       if(serial!==session)return
       GC.who=me.id;GC.clearSeq=me.clearSeq||0;receive(me,true);joined=true
       const d=findDraft(id,me.id,GC.room)
       if(d){
         // An aborted response may still have committed the first snapshot.
         const sent=d.request
         const sameCommit=me.version===sent.version+1&&JSON.stringify(me.runs)===JSON.stringify(sent.runs)
         if(sent.clearSeq===GC.clearSeq&&(me.version===sent.version||sameCommit)){
           GC.maps[me.id]=decodeRuns(d.next||sent.runs)
           GC.pending=1
         }else if(!d.sending){
           // A clear or another tab superseded this whole draft while away.
           clearTimeout(d.timer)
           mapDrafts.delete(d.key)
           try{sessionStorage.removeItem(d.key)}catch{}
         }else GC.resync=true
       }
       resumeDrafts(me.id,GC.room)
       updateClass()
     }
     if(GC.resync&&!GC.pending&&!GC.drawing){
       const me=await classroomAPI(url,join)
       if(serial!==session)return
       GC.clearSeq=me.clearSeq||0;receive(me,true)
       GC.resync=false;GC.failure=''
       updateClass()
     }
     const patch=await classroomAPI(url+'&since='+cursor)
     if(serial!==session)return
     let changed=false
     for(const person of patch.people){
       if(GC.resync&&person.id===GC.who)continue
       changed=receive(person)||changed
     }
     // Re-read any updates deferred while a stroke was in progress.
     if(!GC.pending&&!GC.drawing&&!GC.resync){
       cursor=patch.cursor
       GC.clearSeq=patch.clearSeq??GC.clearSeq
     }
     if(patch.people.length)updateClass(changed)
     GC.disconnected=false;retries=0
   }catch{
     if(serial!==session)return
     GC.disconnected=true;retries++
   }
   reportConnection()
   timer=setTimeout(poll,retries?Math.min(10000,600*2**retries):document.hidden?5000:1100)
 }
 poll()
}
async function exportLabels(){
 if(window.classRole!=='owner'||!gcActive())return
 const sc=S.scene,scene=S.id
 try{
   await writing
   const {people}=await classroomAPI('/api/labels?scene='+scene+'&room='+encodeURIComponent(GC.room))
   gcDownload('geoclub-'+scene+'.json',{scene,item:sc.after.item,bbox:bboxOf(sc),size:SIZE,classes:sc.classes,
    maps:Object.fromEntries(people.map(p=>[p.name,[...decodeRuns(p.runs)]])),votes:Object.fromEntries(people.map(p=>[p.name,p.vote]))})
 }catch{statusText('Export failed. Check your connection and try again.')}
}
function codeFor(el,id,step){
 el.replaceChildren()
 if(!window.classHost)return
 const a=activityCode(id,step)
 const copy=document.createElement('div')
 const action=document.createElement('button')
 action.className='textLink'
 action.type='button'
 action.textContent='Show map QR ↗'
 action.onclick=()=>openCodes(id,step)
 const info=document.createElement('div')
 info.textContent=joiningHint()
 copy.append(action,info)
 el.append(a,copy)
}
// Map each zoomed pixel to its fixed position on the original classroom grid.
function sharedGrid(sc,v){
 if(v.grid)return v.grid
 const a=bboxOf(v),b=bboxOf(sc)
 const x0=(a[0]-b[0])*SIZE/(b[2]-b[0]),y0=(b[3]-a[3])*SIZE/(b[3]-b[1])
 const dx=(a[2]-a[0])/(b[2]-b[0]),dy=(a[3]-a[1])/(b[3]-b[1])
 const grid=new Uint32Array(N)
 for(let y=0;y<SIZE;y++){
   const row=SIZE*Math.min(SIZE-1,Math.max(0,Math.floor(y0+(y+.5)*dy)))
   for(let x=0;x<SIZE;x++)grid[y*SIZE+x]=row+Math.min(SIZE-1,Math.max(0,Math.floor(x0+(x+.5)*dx)))
 }
 return v.grid=grid
}
function gcCanonical(p){return S.view?sharedGrid(S.scene,S.view)[p]:p}
function magnify(sc,v,base){
 const grid=sharedGrid(sc,v)
 const expand=band=>Uint8Array.from(grid,p=>band[p])
 const valid=expand(base.valid)
 return {...base,valid,nv:valid.reduce((a,b)=>a+b,0),raw:base.raw.map(expand),cache:{},lab:null,fresh:null,magnified:true}
}

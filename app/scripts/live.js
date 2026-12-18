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
 for(const button of $$('#gcPoll [data-vote]'))button.disabled=!!GC.savingVote||!GC.who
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
function gcSave(){
 const id=GC.who
 if(!id||!GC.maps[id]||!gcActive()||GC.resync)return
 const url=GC.url,serial=session,versions=GC.versions,runs=encodeRuns(GC.maps[id])
 GC.pending++;GC.failure='';reportConnection()
 writing=writing.then(async()=>{
   try{
     // Discard queued snapshots from before a conflicting clear.
     if(versions[id]===-1)return
     const version=versions[id]||0
     const result=await submit(url,{action:'labels',runs,version})
     if(result.version!==version+1)throw Object.assign(Error('Labels changed'),{status:409})
     versions[id]=result.version
   }catch(e){
     if(e.status===409)versions[id]=-1
     if(serial===session){
       GC.resync=e.status===409
       GC.failure=GC.resync?'Class labels changed. Refreshing the map…':'Labels not confirmed. Make another stroke to retry.'
     }
   }finally{if(serial===session){GC.pending--;reportConnection()}}
 })
}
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
 const url=GC.url='/class?scene='+encodeURIComponent(id)
 let cursor=0,timer,joined=false,retries=0
 stream={close(){clearTimeout(timer)}}
 const join={id:actionID(),action:'join'}
 async function poll(){
   if(serial!==session)return
   try{
     if(!joined){
       const me=await classroomAPI(url,join)
       if(serial!==session)return
       GC.who=me.id;receive(me,true);joined=true
       updateClass()
     }
     if(GC.resync&&!GC.pending&&!GC.drawing){
       const me=await classroomAPI(url,join)
       if(serial!==session)return
       receive(me,true)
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
     if(!GC.pending&&!GC.drawing)cursor=patch.cursor
     if(patch.people.length)updateClass(changed)
     GC.disconnected=false;retries=0
   }catch{
     if(serial!==session)return
     GC.disconnected=true;retries++
   }
   reportConnection()
   timer=setTimeout(poll,retries?Math.min(10000,600*2**retries):document.hidden?5000:1100)
 }
 await writing
 poll()
}
async function exportLabels(){
 if(window.classRole!=='owner'||!gcActive())return
 const sc=S.scene,scene=S.id
 try{
   await writing
   const {people}=await classroomAPI('/api/labels?scene='+scene)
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

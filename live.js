const room=new URLSearchParams(location.search).get('room')
const GC={source:'all',grid:true,maps:{},votes:{},busy:false}
let GC_NAMES=[],stream,session=0,writing=Promise.resolve(),refreshTimer
const keyBytes=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
const liveKey='satellite:'+room
let key=keyBytes()
try{
 const storage=room?localStorage:sessionStorage
 key=storage.getItem(liveKey)||key
 storage.setItem(liveKey,key)
}catch{}
function gcActive(){return !!missions[S.id]&&!missions[S.id].focus&&S.step===4}
function gcKeys(source){return source==='mine'?[GC.who]:source==='single'?[$('#baseline').value]:GC_NAMES}
function gcPaint(p,c){const m=GC.maps[GC.who];if(c<0)m.delete(p);else m.set(p,c)}
function statusText(msg){
 for(const el of $$('.connection'))el.textContent=msg
}
function receive(person,own=false){
 const id=person.id
 if(!GC.maps[id]){
   GC_NAMES.push(id)
   GC.maps[id]=new Map()
   GC.names[id]=person.name
   $('#baseline').add(new Option(person.name,id))
 }
 if(person.vote!=null)GC.votes[id]=person.vote
 if(person.labels&&(own||id!==GC.who))GC.maps[id]=new Map(person.labels)
}
function updateClass(){
 clearTimeout(refreshTimer)
 gcPoll()
 if(!gcActive())return
 if(S.training||GC.drawing){refreshTimer=setTimeout(updateClass,180);return}
 gcSync(true)
}
function localRead(){
 try{
 for(let i=0;i<localStorage.length;i++){
   const k=localStorage.key(i)
   if(!k.startsWith(GC.prefix))continue
   const p=JSON.parse(localStorage.getItem(k))
   if(/^[a-f0-9]{32}$/.test(p.id))receive({...p,name:'Student '+p.id.slice(0,4)},true)
 }
 }catch{statusText('Storage unavailable · this tab only')}
}
addEventListener('storage',e=>{if(GC.prefix&&e.key?.startsWith(GC.prefix)){localRead();updateClass()}})
async function post(url,payload){
 const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key,...payload})})
 if(!res.ok)throw Error('Classroom unavailable')
 return res.json()
}
function gcSave(voting=false){
 const id=GC.who,labels=[...GC.maps[id]],vote=GC.votes[id]
 if(!room){
   try{localStorage.setItem(GC.prefix+id,JSON.stringify({id,labels,vote}))}catch{statusText('Unable to save. Export your labels.')}
   return
 }
 const url=GC.url,serial=session
 writing=writing.then(()=>post(url,voting?{vote}:{labels})).catch(()=>{
   if(serial===session)statusText('Update failed. Check Wi-Fi and submit your vote or stroke again.')
 })
}
async function joinScene(id){
 const serial=++session
 stream?.close();clearTimeout(refreshTimer)
 GC_NAMES=[]
 Object.assign(GC,{maps:{},names:{},votes:{},who:null,prefix:null,drawing:false,source:'all'})
 $('#baseline').replaceChildren()
 $('#gcSource').value='all'
 if(!missions[id])return
 showLesson(id)
 if(!room){
   GC.who=key;GC.prefix='orbit-v3:'+id+':'
   localRead()
   receive({id:key,name:'Student '+key.slice(0,4)})
   statusText('Practice mode · votes and labels stay in this browser. Start classroom.mjs and open its Wi-Fi address to display live QR codes.')
   updateClass()
   return
 }
 statusText('Connecting to class…')
 const url=GC.url='/class?'+new URLSearchParams({room,scene:id})
 try{
   await writing
   const me=await post(url,{})
   if(serial!==session)return
   GC.who=me.id
   receive(me,true)
   stream=new EventSource(url)
   stream.onerror=()=>{if(serial===session)statusText('Connection lost · reconnecting…')}
   stream.onmessage=e=>{
     if(serial!==session)return
     const msg=JSON.parse(e.data)
     if(msg.snapshot){
       msg.snapshot.forEach(p=>receive(p))
       statusText('Live · '+me.name+' · same room on all devices')
     }else receive(msg)
     if(msg.snapshot||msg.labels&&msg.id!==GC.who)updateClass()
     else gcPoll()
   }
 }catch{if(serial===session)statusText('Could not join. Open the address printed by classroom.mjs.')}
}
function gcPoll(){
 const lesson=missions[S.id]
 if(!lesson)return
 const votes=Object.values(GC.votes)
 $('#gcPoll').innerHTML=lesson.options.map((opt,i)=>{
   const count=votes.filter(v=>v===i).length
   return '<button class="btn sm" data-vote="'+i+'" aria-pressed="'+(GC.votes[GC.who]===i)+'"><span>'+opt+'</span><b>'+count+'</b></button><div class="gc-track"><i style="width:'+100*count/Math.max(1,votes.length)+'%"></i></div>'
 }).join('')
 $('#voteCount').textContent=votes.length+(votes.length===1?' response':' responses')+' · change your vote anytime'
}
function codeFor(el,id,step){
 el.replaceChildren()
 if(!room)return
 const target=new URL(location.href)
 target.search='?room='+encodeURIComponent(room)
 target.hash=id+'/'+step
 const qr=qrcode(0,'M');qr.addData(target.href);qr.make()
 const a=document.createElement('a')
 a.href=target.href;a.innerHTML=qr.createSvgTag(4,16)
 a.title='Join this activity'
 el.append(a,document.createTextNode(step===4?'Scan to label this map':'Scan to vote'))
 if(['localhost','127.0.0.1'].includes(location.hostname))el.append(' · Use the Wi-Fi address for phones')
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

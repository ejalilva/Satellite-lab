// The projector publishes checkpoints. The separate console never publishes its own URL.
// Students fetch the latest checkpoint instead of replaying intermediate moves.
;(()=>{
 if (!window.classRole || window.standalonePreview) return
 const staff=window.classHost
 const remote=staff && new URLSearchParams(location.search).has('presenter')
 const id=k=>document.getElementById(k)
 const optical=['farms','fire','flood']
 const topics={start:'Welcome',farms:'Agriculture',fire:'Wildfire',flood:'Floods',trees:'GEDI',et:'OpenET',gravity:'GRACE',bloom:'PACE',rain:'IMERG',lhasa:'Landslides',end:'Closing'}
 const steps=['Opening poll','Look','Lenses','Indices','Train AI','Sensors','Careers','Saved maps','Opportunities']
 const spectrum=window.labSpectrum
 const questions=spectrum?.questions||[]
 const waveOrder=questions.length?[...questions.map(q=>q.id),'recap','explorer']:[]
 const nextWave=t=>t.scene==='start'?waveOrder[waveOrder.indexOf(t.spectrum)+1]:undefined
 const waveTarget=spectrum=>({scene:'start',step:0,spectrum})
 function name(t){
   if(t.spectrum==='recap')return 'Spectrum recap'
   if(t.spectrum==='explorer')return 'Explore wavelengths'
   const i=waveOrder.indexOf(t.spectrum)
   if(i>=0)return 'Spectrum '+(i+1)+' / '+questions.length+' · '+questions[i].name
   return t.scene==='start'||t.scene==='end'?steps[t.step]:topics[t.scene]+(optical.includes(t.scene)?' · '+steps[t.step]:'')
 }
 const spot=t=>optical.includes(t.scene)&&t.step<=4
 const here=()=>S.step===0?waveTarget(spectrum?.current()):{scene:S.step>=6?'end':S.id,step:S.step}
 const same=(a,b)=>a.scene===b.scene&&a.step===b.step&&a.spectrum===b.spectrum
 const send=data=>classroomAPI('/api/guide',data)
 const text=(key,value)=>{const el=id(key);if(el&&el.textContent!==String(value))el.textContent=value}
 const key=t=>t.scene+'/'+t.step+(t.spectrum?'/'+t.spectrum:'')
 let g, timer, operating=false, syncing=false, help='',participated=false, firstReady
 let observed='', lastRoute='', applyToken=0, followPending=false, delay=0, clock=0, down=false
 window.labRoom='default'
 window.labSeat=null
 window.labRoomReady=new Promise(resolve=>{firstReady=resolve})
 // The presenter and projector may be two tabs. Send only refresh hints.
 // The server remains authoritative, including on separate devices.
 if(staff && window.BroadcastChannel){
   const channel=new BroadcastChannel('satellite-lab-presenter')
   channel.onmessage=({data})=>{
     if(data==='guide')soon()
     else if(data==='poll')window.dispatchEvent(new Event('lab-refresh-poll'))
   }
   window.addEventListener('lab-change-poll',()=>channel.postMessage('poll'))
   window.addEventListener('lab-change-guide',()=>channel.postMessage('guide'))
 }
 const strip=document.createElement('div')
 strip.id='lessonBar'
 strip.hidden=true
 function build(){
   if(remote){
     document.title='Presenter · Satellite Lab'
     document.body.classList.add('labConsole')
     const pane=document.createElement('div')
     pane.id='lessonConsole'
     pane.innerHTML=`
      <div class="guideTop"><div><span class="gc-tag">Satellite Lab / Presenter only</span><h1>Classroom</h1></div>
       <a class="btn sm" target="_blank" rel="noopener" href="/">Open projector ↗</a></div>
      <div id="guideMsg" role="status"></div>
      <div id="guideSummary" hidden></div>
      <div class="guideGrid"><div>
       <section class="guideBox"><div class="guideTop"><span class="gc-tag">Lesson</span><span id="guideState"></span></div>
        <h2 id="guideTitle">Connecting…</h2>
        <label for="guideDest">Activity</label><select id="guideDest"></select>
        <div class="guideRow"><button class="btn go" id="guideGo">Start class</button><button class="btn sm" id="guideGather">Bring everyone here</button>
         <button class="btn sm" id="guideWaveNext" hidden></button></div>
        <div id="guidePacing"><div class="guideRow"><select id="guideTime" aria-label="Exploration time"><option value="0">No time limit</option><option value="30">30 seconds</option><option selected value="60">1 minute</option><option value="120">2 minutes</option><option value="180">3 minutes</option></select><button class="btn sm" id="guideExplore">Explore</button></div>
        <p class="small">Use Spotlight on the projector to share your zoom and bands.</p></div>
        <p id="guideIntro" class="small">Start a fresh class for everyone signed in to this classroom. Polls and map labels start empty.</p>
       </section>
       <section class="guideBox" id="guidePeople">
        <div class="guideTop"><span class="gc-tag">Devices</span><span id="guideTotal"></span></div>
        <h2 id="guideReady"></h2><div id="guideWarning" role="status" hidden></div><div id="guideMeter" aria-hidden="true"></div>
        <div id="guideCounts"></div>
        <div class="guideRow"><button class="btn sm" id="guidePhoto">Offer still image</button></div>
        <p class="small" id="guideEngaged"></p><p id="guideTraining" hidden></p>
       </section>
      </div><div>
       <section class="guideBox" id="guidePollBox"><span class="gc-tag">Private poll results</span><div id="guidePoll"></div></section>
       <section class="guideBox" id="guideFeedback">
        <div class="guideTop"><span class="gc-tag">Private help requests</span><button class="btn sm" id="guideReset">Clear signals</button></div>
        <div id="guideHelp"></div>
       </section>
       <button class="btn sm" id="guideEnd">End guided class</button>
      </div></div>`
     document.body.append(pane)
     const option=t=>id('guideDest').add(new Option(name(t),key(t)))
     for(const scene of Object.keys(topics)){
       const list=scene==='start'?[0]:scene==='end'?[6,7,8]:optical.includes(scene)?[1,2,3,4,5]:[1]
       list.forEach(step=>option({scene,step}))
       if(scene==='start')waveOrder.forEach(wave=>option(waveTarget(wave)))
     }
     id('guideGo').disabled=true
     id('guideGo').onclick=()=>{
       const [scene,step,spectrum]=id('guideDest').value.split('/')
       command(g.mode==='off'?'start':'move','follow',{scene,step:+step,spectrum})
     }
     id('guideWaveNext').onclick=()=>command('move','follow',waveTarget(nextWave(g.target)))
     id('guideGather').onclick=()=>command('move','follow',g.target)
     id('guideExplore').onclick=()=>command('move','explore',g.target,+id('guideTime').value)
     id('guideReset').onclick=()=>command('clearHelp')
     id('guidePhoto').onclick=()=>command('fallback')
     id('guideEnd').onclick=()=>{if(confirm('End the guided class for everyone? Students will return to independent browsing.'))command('end')}
     const pairs={ready:'Ready',photo:'Still image',loading:'Loading',error:'Map error',elsewhere:'Elsewhere',away:'Tab hidden',offline:'No recent signal'}
     for(const [k,label] of Object.entries(pairs)){
       id('guideCounts').insertAdjacentHTML('beforeend','<div><i class="g-'+k+'"></i>'+label+'<b id="guide-'+k+'">0</b></div>')
       id('guideMeter').insertAdjacentHTML('beforeend','<i class="g-'+k+'" id="meter-'+k+'"></i>')
     }
     for(const [k,label] of Object.entries({stuck:'Page problem',explain:'Explain again',slow:'Slow down'})){
       id('guideHelp').insertAdjacentHTML('beforeend','<div>'+label+'<b id="help-'+k+'">0</b></div>')
     }
     return
   }
   strip.innerHTML=staff?`
     <div class="guideInner"><span id="guideState"></span>
      <button id="guideStart" class="btn sm go">Guide class</button>
      <button class="btn sm" id="gFollow">Follow me</button>
      <button class="btn sm" id="gExplore">Explore 60s</button>
      <button class="btn sm" id="gSpot">Spotlight</button>
      <a class="btn sm" id="guideOpen" href="/?presenter=1" target="_blank" rel="noopener">Presenter controls ↗</a>
     </div>`:`
     <div class="guideInner"><span id="guideState"></span>
       <button class="btn sm" id="gRejoin">Rejoin class</button>
       <button class="btn sm" id="gHelp" aria-expanded="false" aria-controls="signalList">Help</button>
       <div id="signalList" hidden><span class="small">Private signal to your presenter</span>
       <button data-signal="stuck">Page isn’t working</button>
       <button data-signal="explain">Explain again</button>
       <button data-signal="slow">Slow down</button>
       <button data-signal="">Clear my signal</button></div>
     </div>`
   strip.insertAdjacentHTML('beforeend','<div id="guideMsg" role="status"></div>')
   document.querySelector('header.top').append(strip)
   if(staff){
     const instructions=document.querySelector('.password-desk header + p')
     if(instructions){
       const note=document.createElement('p')
       note.id='guideInviteHint'
       note.textContent='Teaching live? Start Guide class before sharing this code. A new guided lesson starts with empty polls and maps.'
       instructions.after(note)
     }
     id('guideStart').onclick=()=>command('start','follow',here())
     id('gFollow').onclick=()=>command('move','follow',here())
     id('gExplore').onclick=()=>command('move','explore',here(),60)
     id('gSpot').onclick=()=>command('move','spotlight',snapshot())
     window.labGuideSpectrum=async wave=>{
       if(g&&g.mode!=='off'&&await command('move','follow',waveTarget(wave)))await apply(true)
     }
   }else{
     id('gRejoin').onclick=()=>{if(g?.mode!=='off')apply(true);soon()}
     const toggle=on=>{id('signalList').hidden=!on;id('gHelp').setAttribute('aria-expanded',String(on))}
     id('gHelp').onclick=()=>toggle(id('signalList').hidden)
     id('signalList').onclick=e=>{
       if(!e.target.hasAttribute('data-signal'))return
       help=e.target.dataset.signal
       toggle(false);id('gHelp').focus();draw();soon()
     }
     document.addEventListener('keydown',e=>{if(e.key==='Escape')toggle(false)})
     document.addEventListener('click',e=>{if(!strip.contains(e.target))toggle(false)})
     const record=e=>{if(e.isTrusted&&e.target.closest('main')&&!strip.contains(e.target))participated=true}
     document.addEventListener('click',record,true)
     document.addEventListener('input',record,true)
   }
 }
 function draw(){
   if(!g)return
   const active=g.mode!=='off', t=g.target
   const left=g.until?Math.max(0,Math.ceil((g.until-Date.now()-clock)/1000)):0
   const label=({off:'Independent',follow:'Following',spotlight:'Spotlight',explore:'Explore'})[g.mode]+(left?' · '+left+'s':'')
   text('guideState',down?'Reconnecting…':label+(!staff&&!same(t,here())?' · '+name(t):''))
   if(!remote){
     if(staff&&id('guideInviteHint'))id('guideInviteHint').hidden=active
     strip.hidden=!staff&&!active
     if(staff){
       id('guideStart').hidden=active
       for(const [k,m] of [['gFollow','follow'],['gExplore','explore'],['gSpot','spotlight']]){
         id(k).hidden=!active||k==='gSpot'&&!spot(here())
         id(k).setAttribute('aria-pressed',String(g.mode===m))
       }
     }else{
       text('gHelp',help?'Signal on':'Help')
       for(const el of strip.querySelectorAll('[data-signal]'))el.setAttribute('aria-pressed',String(help===el.dataset.signal))
     }
     return
   }
   id('guideGo').disabled=down
   text('guideTitle',active?name(t):'Ready to start')
   text('guideGo',active?'Go to activity':'Start class')
   const next=nextWave(t)
   id('guideWaveNext').hidden=!active||!next
   id('guideWaveNext').disabled=down
   if(next)text('guideWaveNext',!t.spectrum?'Start spectrum game':next==='recap'?'Show recap':next==='explorer'?'Explore wavelengths':'Next question →')
   for(const k of ['guidePeople','guideFeedback','guidePacing','guideGather','guideEnd'])id(k).hidden=!active
   id('guideIntro').hidden=active
   const s=g.stats
   id('guideSummary').hidden=!active
   const requests=s.help.stuck+s.help.slow+s.help.explain
   text('guideSummary',s.ready+' / '+s.total+' ready · '+requests+' help request'+(requests===1?'':'s')+' · '+s.error+' map error'+(s.error===1?'':'s'))
   text('guideTotal',s.total+' joined')
   text('guideReady',s.ready+' of '+s.total+' ready')
   for(const k of ['ready','loading','elsewhere','error','photo','away','offline']){
     text('guide-'+k,s[k])
     id('meter-'+k).style.width=(s.total?100*s[k]/s.total:0)+'%'
   }
   for(const k of Object.keys(s.help))text('help-'+k,s.help[k])
   text('guideEngaged',s.participated+' interacted with this activity. A missing signal can mean a sleeping device.')
   const warnings=[]
   if(s.error>=2)warnings.push('Several maps failed to load. Try a still image.')
   if(s.help.stuck)warnings.push(s.help.stuck+' reporting a page problem.')
   if(g.mode!=='explore'&&s.elsewhere>=3)warnings.push(s.elsewhere+' on other activities. Bring them back when ready.')
   id('guideWarning').hidden=!warnings.length
   text('guideWarning',warnings.join(' '))
   id('guideTraining').hidden=t.step!==4
   text('guideTraining',s.labeled+' contributed labels · '+s.trained+' ran a model')
   id('guidePhoto').hidden=!spot(t)||!(s.error+s.loading)
   const poll=t.spectrum?questions.find(q=>q.id===t.spectrum)?.id:
     t.scene==='start'?'leafGreen':t.scene==='farms'&&t.step===3?'farmNDVI':t.scene==='farms'&&t.step===4?'farmAI':t.step===1?t.scene:null
   id('guidePollBox').hidden=!poll
   window.labPollControls?.(id('guidePoll'),poll)
 }
 function snapshot(){
   const t=here()
   if(!spot(t))return t
   t.which=curWhich()
   if(S.view)t.view={lat:S.view.lat,lon:S.view.lon,km:S.view.km}
   if([2,4].includes(t.step))t.rgb=[...S.rgb]
   if(S.ix&&t.step===3){
     const {a,b,dir,thr}=S.ix
     t.index={a,b,dir,thr,hl:S.hl}
   }
   return t
 }
 function signature(){return JSON.stringify(g?.mode==='spotlight'?snapshot():here())}
 function state(){
   const t=here()
   if(t.spectrum&&!spectrum.ready())return 'loading'
   if(t.step===1 && missions[S.id]?.focus){
     const load=id('obsLoad')
     if(load&&!load.hidden)return load.textContent.includes('unavailable')?'error':'loading'
     if(S.id==='et'&&!id('compareET')?.etSummary?.())return id('fieldKey')?.textContent.includes('did not load')?'error':'loading'
   }
   if(!optical.includes(t.scene)||t.step>4)return 'ready'
   if(window.labFallbackActive?.())return 'photo'
   if(!id('fail').hidden)return 'error'
   if(!id('busy').hidden||!S.scene?._after||!curImg()||t.step===4&&!GC.who)return 'loading'
   return 'ready'
 }
 function report(){
   const t=here()
   const known=Object.hasOwn(topics,t.scene)
   return {action:'ping',room:g.room,revision:g.revision,scene:known?t.scene:'start',step:known?t.step:0,spectrum:t.spectrum,
     status:state(),active:!document.hidden,help,helpEpoch:g.helpEpoch,participated,trained:t.step===4&&!!(Object.keys(S.models).length||!id('gcMaps').hidden)}
 }
 async function apply(force=false){
   if(remote||!g||g.mode==='off')return
   if(GC.drawing||S.training){followPending=true;return}
   // Never let a presenter-only results dialog cover a new projected activity.
   if(!same(here(),g.target))document.querySelector('dialog.poll-screen[open]')?.close()
   followPending=false
   const token=++applyToken,t=g.target,mode=g.mode
   syncing=true
   try{
     const changed=!same(here(),t)
     if(changed||force){
       document.body.classList.remove('voteOnly')
       if(t.spectrum){
         if(S.step!==0)setStep(0)
         spectrum?.show(t.spectrum)
       }else if(t.step===0||t.step>=6)setStep(t.step)
       else if(S.id!==t.scene||force&&state()==='error'||force&&!S.scene?._after&&optical.includes(t.scene)){
         if(S.id===t.scene&&missions[S.id]?.focus)stopObservation()
         await start(t.scene,t.step)
       }
       else setStep(t.step)
     }
     if(token!==applyToken||mode!=='spotlight'||!spot(t)||!S.scene?._after||!same(t,here()))return
     const sc=S.scene
     if(t.which!==curWhich()&&sc.before){
       S.view=null
       await setWhich(t.which)
       if(token!==applyToken||!same(t,here()))return
     }
     const v=t.view?clampView(sc,t.view.lat,t.view.lon,Math.min(t.view.km,sc.km)):null
     if(v && !hasImg(sc,v,curWhich())){
       // A synchronized close-up must also work on school networks without external tile access.
       const source=sc['_'+curWhich()]
       if(!source)return
       sc.zoom??={}
       const pair=sc.zoom[viewKey(v)]??={}
       pair[curWhich()]=magnify(sc,v,source)
     }
     if((v?viewKey(v):'')!==(S.view?viewKey(S.view):''))await zoomTo(v)
     if(token!==applyToken||!same(t,here()))return
     if(t.rgb){
       S.rgb=t.rgb.slice()
       S.lens=Object.keys(LENSES).find(k=>LENSES[k].rgb.join()===t.rgb.join())||null
       S.single=new Set(t.rgb).size===1?t.rgb[0]:null
       if(t.step===4){S.showPred=false;S.groups=false;syncGroups()}
       syncLens()
     }
     if(t.index){
       id('ixA').value=t.index.a;id('ixB').value=t.index.b
       customIndex()
       Object.assign(S.ix,{dir:t.index.dir,thr:t.index.thr})
       S.hl=t.index.hl
       syncIndex(false)
     }
     refresh()
   }finally{if(token===applyToken){syncing=false;observed=signature();draw()}}
 }
 function accept(data,local=false){
   if(g&&data.revision<g.revision)return
   const prev=g, changed=!g||g.room!==data.room, moved=!g||g.revision!==data.revision
   clock=data.serverNow-Date.now()
   g=data
   if(g.mode==='off'&&g.target.spectrum)g.target={scene:'start',step:0}
   down=false
   if(changed||prev.helpEpoch!==g.helpEpoch)help=''
   if(changed||window.labSeat!==(g.seat??null)){
     window.labRoom=g.room;window.labSeat=g.seat??null
     if(changed&&prev&&!remote){
       ++applyToken;syncing=false;followPending=false;farmReturn=null
       if(spectrum?.current())spectrum.show()
       if(S.training){S.token++;S.training=GC.busy=false}
       dropModels()
       id('gcMaps').hidden=true
       if(S.id&&missions[S.id])joinScene(S.id)
       if(gcActive())syncModel()
     }
     window.dispatchEvent(new CustomEvent('lab-room',{detail:{room:g.room,seat:window.labSeat}}))
   }
   if(remote&&(!prev||!same(prev.target,g.target)))id('guideDest').value=key(g.target)
   if(moved&&!remote&&g.mode!=='off'){
     const onlySignal=prev&&!changed&&(prev.helpEpoch!==g.helpEpoch||prev.fallback!==g.fallback)&&same(prev.target,g.target)&&prev.mode===g.mode
     if(changed&&g.target.spectrum)apply(true)
     else if(!local&&!onlySignal&&(g.mode!=='explore'||!prev||changed||!same(g.target,prev.target)))apply()
     if(!staff&&prev&&!changed&&g.fallback!==prev.fallback&&same(here(),g.target)&&['error','loading'].includes(state()))window.labPhotoFallback?.()
   }
   if(local||!observed)observed=signature()
   draw()
 }
 async function command(action,mode,target,seconds=0){
   if(!staff||!g||operating)return
   if(target&&!Object.hasOwn(topics,target.scene)){
     text('guideMsg','Personal locations stay private. Choose a classroom mission.');return
   }
   const sent=JSON.stringify(mode==='spotlight'?snapshot():here())
   operating=true
   try{
     const data=await send({room:g.room,revision:g.revision,action,mode,target,seconds})
     accept(data,true)
     window.dispatchEvent(new Event('lab-change-guide'))
     // A rapid lens change may have landed while the previous update was in flight.
     if(!remote && (action==='start'||action==='move'))observed=sent
     text('guideMsg','')
     return true
   }catch(e){
     text('guideMsg',e.status===409?'The class moved elsewhere. Refreshing controls…':'Could not update the class. Check the connection and retry.')
     soon()
   }finally{operating=false}
 }
 function soon(){clearTimeout(timer);timer=setTimeout(tick,80)}
 let reading=false
 async function tick(){
   if(reading){delay=1;return}
   reading=true
   try{
     let data=await send(!staff&&g&&g.mode!=='off'?report():undefined)
     if(!staff&&data.mode!=='off'&&data.seat==null){
       data=await send({action:'ping',room:data.room,revision:data.revision,scene:'start',step:0,status:'loading',active:!document.hidden,help:'',helpEpoch:data.helpEpoch})
     }
     if(!operating)accept(data)
   }catch(e){
     if(e.status===409){try{accept(await send())}catch{down=true}}
     else down=true
     draw()
   }finally{
     if(g){firstReady();firstReady=()=>{}}
     reading=false
     clearTimeout(timer)
     const ms=delay?100:document.hidden?5800:!g||g.mode==='off'?2900:staff?1100:1700
     delay=0
     timer=setTimeout(tick,ms)
   }
 }
 document.addEventListener('DOMContentLoaded',()=>{
   build()
   tick()
   addEventListener('online',soon)
   document.addEventListener('visibilitychange',soon)
   setInterval(()=>{
     if(!g)return
     if(g.until)draw()
     if(remote)return
     const route=key(here())
     if(route!==lastRoute){lastRoute=route;participated=false;draw();if(!staff)soon()}
     if(followPending&&!GC.drawing&&!S.training)apply()
     if(staff&&g.mode!=='off'&&!syncing&&!operating&&!document.hidden&&signature()!==observed){
       if(!Object.hasOwn(topics,here().scene)){observed=signature();text('guideMsg','Personal locations stay private.');return}
       if(g.mode==='explore'){observed=signature();return}
       const spotlight=g.mode==='spotlight'&&spot(here())
       command('move',spotlight?'spotlight':'follow',spotlight?snapshot():here())
     }
   },400)
 },{once:true})
})()

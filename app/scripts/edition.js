// Use the same reflectance bands and color stretches as the three mapping labs.
(() => {
  const id=name=>document.getElementById(name)
  if(!id('swipeMap'))return
  // Compare three recipes on identical pixels and date.
  const pairs={
    farms:['cir','Near IR','Drag across a field. Healthy plants reflect near infrared, so they stand out in red.'],
    swir:['swir','Shortwave IR','Look for green crops next to pink or tan soil. Water absorbs shortwave infrared, so wetter surfaces tend to reflect less of it.'],
    edge:['edge','Red edge','Compare neighboring circles. The red edge catches a sharp rise in leaf reflectance just beyond red. Differences can reveal changes in leaf cover.']
  }
  const slider=id('swipeRange'), swipe=id('swipeMap')
  let selected='farms', version=0
  function split(){
    swipe.style.setProperty('--split',slider.value+'%')
    const a='Natural color', b=pairs[selected][1]
    slider.setAttribute('aria-valuetext',a+' '+slider.value+'%, '+b+' '+(Math.round((100-slider.value)*10)/10)+'%')
  }
  slider.oninput=split
  // A range thumb can be a few pixels wide, even when the visible handle is large.
  // Capture the pointer on the whole image. Only clipping changes as it moves.
  function draggable(surface,input,read){
    let pointer=null,frame=0,x=0,box,initial
    function paint(){
      frame=0
      const pos=Math.min(1,Math.max(0,(x-box.left)/box.width))
      const v=read(pos)
      if(+input.value===v)return
      input.value=v
      input.dispatchEvent(new Event('input',{bubbles:true}))
    }
    function move(e){
      if(e.pointerId!==pointer)return
      x=e.clientX
      if(!frame)frame=requestAnimationFrame(paint)
    }
    surface.addEventListener('pointerdown',e=>{
      if(e.button!==0||!e.isPrimary||pointer!==null)return
      e.preventDefault()
      initial=input.value
      pointer=e.pointerId
      box=surface.getBoundingClientRect()
      surface.setPointerCapture(pointer)
      input.focus({preventScroll:true})
      x=e.clientX
      paint()
    })
    function end(e){
      if(e.pointerId!==pointer)return
      if(frame)cancelAnimationFrame(frame)
      if(e.type==='pointerup')x=e.clientX
      paint()
      pointer=null
      if(input.value!==initial)input.dispatchEvent(new Event('change',{bubbles:true}))
    }
    surface.addEventListener('pointermove',move)
    for(const name of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(name,end)
  }
  draggable(swipe,slider,t=>Math.round(t*1000)/10)
  draggable(id('waveSvg'),id('waveIn'),t=>Math.round((t*WAVE.W-WAVE.x0)*1000/(WAVE.x1-WAVE.x0)))

  async function show(name){
    const token=++version
    selected=name
    const sc=SCENES.farms, [lens,right,prompt]=pairs[name], left='Natural color', location='Nebraska · 3 Jul 2026'
    const status=id('swipeStatus')
    status.textContent='Loading the scene…'
    status.hidden=false
    swipe.classList.add('waiting')
    for(const button of document.querySelectorAll('[data-pair]'))button.setAttribute('aria-pressed',String(name===button.dataset.pair))
    id('leftLabel').textContent=left
    id('rightLabel').textContent=right
    id('placeStamp').textContent='Sentinel-2 · '+location
    id('swipeQuestion').textContent=prompt
    const bands=['Blue','Green','Red','Red edge',null,null,'Near IR',null,'Shortwave IR']
    const channel=LENSES[lens].rgb.map(i=>bands[i])
    id('colorRecipe').innerHTML='<small>Right side · screen color ← satellite band</small>'+channel.map((c,i)=>'<span><b>'+'RGB'[i]+'</b>'+c+'</span>').join('')
    slider.value=48
    split()
    try{
      await ensureAfter(sc)
      if(token!==version)return
      const draw=(key,image,lens)=>{
        const c=id(key).getContext('2d'), f=c.createImageData(SIZE,SIZE)
        paintComposite(image,LENSES[lens].rgb,false,f.data)
        c.putImageData(f,0,0)
      }
      draw('baseShot',sc._after,lens)
      draw('coverShot',sc._after,'nat')
      status.hidden=true
      swipe.classList.remove('waiting')
    }catch{
      if(token===version)status.textContent='Scene unavailable. Select a scene below to try again.'
    }
  }
  id('swipeScenes').onclick=e=>{
    const k=e.target.dataset.pair
    if(!k)return
    window.logActivity?.('choice',{control:'swipeScenes',index:Object.keys(pairs).indexOf(k)})
    show(k)
  }
  id('studyView').onclick=()=>start('farms',1)
  id('missionNav').onclick=()=>{
    if(S.step!==0)setStep(0)
    id('catalog').scrollIntoView()
  }
  id('jumpJobs').onclick=()=>id('jobPicker').scrollIntoView()
  // Keep archived lessons available by direct URL and in related lessons.
  const archived = new Set(['lhasa'])
  id('missionFilter').onclick=e=>{
    const filter=e.target.dataset.filter
    if(!filter)return
    for(const b of document.querySelectorAll('[data-filter]'))b.setAttribute('aria-pressed',String(b.dataset.filter===filter))
    id('cards').dataset.filter=filter
    for(const el of document.querySelectorAll('#cards [data-scene]')){
      const observe=!!missions[el.dataset.scene].focus
      el.hidden=archived.has(el.dataset.scene)||(filter!=='all'&&observe!==(filter==='observe'))
    }
    id('cards').querySelector('.place').hidden=filter!=='all'
    window.logActivity?.('choice',{control:'missionFilter',index:['all','observe','train','indices'].indexOf(filter)})
  }
  // Keep the question the student typed on this page only.
  id('chaseForm').addEventListener('submit',()=>{
    id('myQuestion').textContent=id('chaseIn').value.trim()
    id('myQuestion').hidden=!id('myQuestion').textContent
  })
  const missionNames={farms:'Agriculture',flood:'Floods',fire:'Wildfire',bloom:'PACE',et:'OpenET',rain:'IMERG',lhasa:'LHASA',drought:'Drought Monitor',gravity:'GRACE-FO',trees:'GEDI'}
  for(const card of document.querySelectorAll('#cards [data-scene]')){
    const name=card.dataset.scene
    const label=document.createElement('span')
    label.className='missionID'
    label.textContent=missionNames[name]
    ;(card.querySelector('.sceneIntro')||card).prepend(label)
    card.hidden=archived.has(name)
    for(const button of card.querySelectorAll('[data-lesson]')){
      button.setAttribute('aria-label',button.textContent+' · '+missionNames[name])
    }
  }
  if(S.step===0)show('farms')
  else id('swipeStatus').textContent=''
  new MutationObserver(()=>{
    if(!id('pick').hidden&&!version)show('farms')
  }).observe(id('pick'),{attributes:true,attributeFilter:['hidden']})
})()

// Each lesson can contribute one view to the closing discussion.
// Snapshots stay in DOM canvases. Only the control names go into the activity log.
;(() => {
  const byId=name=>document.getElementById(name)
  const keep=byId('collect')
  if(!keep)return
  const views=new Map()
  const jump=element=>element.scrollIntoView({block:'start'})
  byId('tipLinks').onclick=e=>{
    const number=Number(e.target.dataset.tip)
    if(!number)return
    jump(byId('tip'+number))
    window.logActivity?.('navigation',{control:'tipLinks',index:number})
  }
  byId('seeViews').onclick=()=>jump(byId('fieldNotes'))
  byId('printViews').onclick=()=>{
    document.body.classList.add('printingViews')
    window.print()
  }
  addEventListener('afterprint',()=>document.body.classList.remove('printingViews'))
  function renderNotes(){
    byId('keptViews').replaceChildren(...views.values())
    byId('fieldNotes').hidden=byId('seeViews').hidden=views.size===0
    byId('seeViews').textContent='Your views ('+views.size+') ↓'
  }
  function drawET(canvas,c){
    const map=byId('compareET'),panels=map.querySelectorAll('canvas')
    if(!map.etSummary())throw Error()
    const split=Number(byId('splitET').value)
    const period=byId('etPeriod').selectedOptions[0].textContent
    const w=panels[0].width,h=panels[0].height
    canvas.width=w;canvas.height=(h+54)*2
    c.fillStyle='#06121f';c.fillRect(0,0,canvas.width,canvas.height)
    c.fillStyle='#fff';c.font='bold 23px sans-serif'
    const names=['OpenET · mm/day','Surface temperature · °C · '+period]
    panels.forEach((p,i)=>{
      const y=i*(h+54)
      c.fillText(split===0?'NDVI':names[i]+(split===100?'':' (left) / NDVI (right)'),12,y+36)
      c.drawImage(p,0,y+54)
    })
    return 'Sacramento Valley · July 2018 · '+(split===0?'NDVI':split+'% revealed · '+period)
  }
  function copyCanvas(canvas,c,source){
    canvas.width=source.width;canvas.height=source.height
    c.fillStyle='#06121f';c.fillRect(0,0,canvas.width,canvas.height)
    c.drawImage(source,0,0)
  }
  keep.onclick=()=>{
    const key=S.id, message=byId('captureMessage'),mission=missions[key]
    if(!mission)return
    const canvas=document.createElement('canvas'),c=canvas.getContext('2d')
    let stamp,detail='',source
    try{
      if(key==='et'){
        stamp=drawET(canvas,c)
        detail=byId('compareET').etSummary()
        source='USGS Landsat 7/8 · OpenET SSEBop · gridMET'
      }else if(key==='drought'){
        const map=byId('droughtMap')
        if(!map?.naturalWidth||!map.complete)throw Error()
        canvas.width=map.naturalWidth; canvas.height=map.naturalHeight
        c.drawImage(map,0,0)
        stamp=byId('droughtStamp').textContent
        detail=byId('droughtDetail').textContent
        source=window.droughtCredit
      }else if(key==='lhasa'){
        const map=byId('lhasaMap')
        stamp=byId('lhasaStamp').textContent
        if(!map||!stamp||/loading/i.test(stamp))throw Error()
        copyCanvas(canvas,c,map)
        detail=byId('lhasaSummary').textContent
        source='NASA LHASA · Jamaica, October 2025 · Historical model estimates'
      }else if(mission.focus){
        if(!byId('obsLoad')?.hidden)throw Error()
        copyCanvas(canvas,c,byId('obsCanvas'))
        stamp=byId('obsStamp').textContent
        const sample=byId('sample').textContent
        if(sample.includes(' · '))detail=sample
        if(key==='trees')stamp+=(byId('forestTracks')?.getAttribute('aria-pressed')==='true'?' · mapped pixels':' · '+byId('amount').value+' m cutoff')+' · 2019–2023'
        if(key==='gravity'){
          stamp+=' · total water storage anomaly relative to the 2004–09 mean'
          detail=[detail,'Red = below average · Blue = above average · cm of equivalent water'].filter(Boolean).join(' · ')
        }
        if(key==='rain')stamp+=' · 30-minute rate'
        if(key==='bloom')stamp+=' · Lake Erie, 2024'
        source='NASA GIBS · '+S.scene.instrument
      }else{
        if(!curImg()||!byId('busy').hidden||!byId('fail').hidden)throw Error()
        copyCanvas(canvas,c,byId('view'))
        const sc=S.scene
        const layer=S.step===1?(key==='fire'?'Shortwave infrared':'Natural color'):
          S.step===2?(S.single!=null?BANDS[S.single].name:LENSES[S.lens]?.label||'Custom bands'):
          S.step===3?(S.ix?.label||'Custom index')+(S.hl?' · threshold '+S.ix.dir+' '+S.ix.thr.toFixed(2):''):
          S.groups?'Pixel groups':S.showPred&&S.model?'Model predictions':'Training labels'
        stamp=sc.place+' · '+sc[S.which].date+' · '+layer
        if(S.step===2)detail=[...byId('samples').children].map(n=>n.textContent).join(' / ')
        if(S.step===3)detail='Cutoff comparison · '+byId('idxRead').innerText.split('Move the line')[0].trim()
        source='Modified Copernicus Sentinel-2 · Microsoft Planetary Computer'
      }
      const note=document.createElement('article'),topic=document.createElement('h3')
      topic.textContent=S.scene.q
      canvas.setAttribute('role','img')
      canvas.setAttribute('aria-label',stamp)
      note.append(canvas,topic)
      for(const text of [stamp,detail,source]){
        if(!text)continue
        const n=document.createElement(text===source?'small':'p')
        n.textContent=text
        note.append(n)
      }
      const remove=document.createElement('button')
      remove.className='textLink'
      remove.textContent='Remove view'
      remove.onclick=()=>{
        views.delete(key)
        renderNotes()
        window.logActivity?.('control',{control:'removeView',target:key})
      }
      note.append(remove)
      const existed=views.has(key)
      views.set(key,note)
      renderNotes()
      message.textContent=(existed?'Replaced':'Saved')+' · '+views.size+' in Advice'
    }catch{
      message.textContent='Wait for the image to load, then try again.'
    }
  }
})()

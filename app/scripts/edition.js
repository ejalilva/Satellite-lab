// Use the same reflectance bands and color stretches as the three mapping labs.
(() => {
  const id=name=>document.getElementById(name)
  if(!id('swipeMap'))return
  const pairs={
    farms:['Natural color','Color infrared','Nebraska · 3 Jul 2026','Drag across a circle. The two images show the same field on the same day. The right side displays near infrared as red.'],
    flood:['10 Jun 2022','28 Sep 2022','Sindh · Pakistan','Trace the river before the monsoon. Drag across the floodplain. Which farms disappeared under water?'],
    fire:['28 Jun 2021','1 Sep 2022','Dixie Fire · California','Follow the western shore of Lake Almanor. Which patches were dark before the fire? Which changed color?']
  }
  const slider=id('swipeRange'), swipe=id('swipeMap')
  let selected='farms', version=0
  function split(){
    swipe.style.setProperty('--split',slider.value+'%')
    const [a,b]=pairs[selected]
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
    const sc=SCENES[name], [left,right,location,prompt]=pairs[name]
    const status=id('swipeStatus')
    status.textContent='Loading the scene…'
    status.hidden=false
    swipe.classList.add('waiting')
    for(const button of document.querySelectorAll('[data-pair]'))button.setAttribute('aria-pressed',String(name===button.dataset.pair))
    id('leftLabel').textContent=left
    id('rightLabel').textContent=right
    id('placeStamp').textContent='Sentinel-2 · '+location
    id('swipeQuestion').textContent=prompt
    id('compareTitle').textContent=({farms:'Why do green fields turn red?',flood:'How far did the river spread?',fire:'Which dark patch is new?'})[name]
    const channel=name==='farms'?['Near infrared','Red','Green']:['Shortwave IR','Near infrared','Red']
    id('colorRecipe').innerHTML='<small>'+(name==='farms'?'False color on the right':'Both dates in false color')+'</small>'+channel.map((c,i)=>'<span><b>'+'RGB'[i]+'</b>'+c+'</span>').join('')
    slider.value=48
    split()
    try{
      await Promise.all([ensureAfter(sc), sc.before?getImg(sc,null,'before'):Promise.resolve()])
      if(token!==version)return
      const draw=(key,image,lens)=>{
        const c=id(key).getContext('2d'), f=c.createImageData(SIZE,SIZE)
        paintComposite(image,LENSES[lens].rgb,false,f.data)
        c.putImageData(f,0,0)
      }
      draw('baseShot',sc._after,name==='farms'?'cir':'swir')
      draw('coverShot',sc._before||sc._after,name==='farms'?'nat':'swir')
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
  id('studyView').onclick=()=>start(selected,1)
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
    const a=byId('compareET').querySelector('img'),b=byId('etImage')
    if(!a.naturalWidth||!b.naturalWidth)throw Error()
    const w=canvas.width=700, h=canvas.height=Math.round(w*a.naturalHeight/a.naturalWidth)
    const k=Math.round(w*Number(byId('splitET').value)/100)
    c.drawImage(a,0,0,w,h)
    c.save()
    c.beginPath(); c.rect(0,0,k,h); c.clip()
    c.drawImage(b,0,0,w,h)
    c.restore()
    if(k&&k<w){c.fillStyle='#fff';c.fillRect(k-1,0,2,h)}
    c.textAlign='center';c.font='bold 20px sans-serif'
    for(const [letter,x,y] of [['A',.4604,.583],['B',.3849,.8064]]){
      c.beginPath();c.arc(w*x,h*y,16,0,2*Math.PI)
      c.fillStyle='#06121f';c.fill()
      c.fillStyle='white';c.fillText(letter,w*x,h*y+7)
    }
    return (k===0?'Landsat NDVI · July 22':k===w?'OpenET · July':'OpenET (left) / NDVI (right)')+' · Louisiana, 2026'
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
        detail='A and B are sample patches. Blue on the ET map means more water returned to the air.'
        source='NASA / Ross Walter · OpenET and USGS Landsat'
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
        if(key==='gravity')stamp+=' · total storage anomaly'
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

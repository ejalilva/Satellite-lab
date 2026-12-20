// Guided play uses one live poll per object. Individual play keeps all the
// placements on one board, in memory, until the student chooses to start over.
;(() => {
  const {questions,bands,bandAt}=window.labSpectrumData
  const el=id=>document.getElementById(id)
  const game=el('spectrumGame')
  const guided=()=>!!window.labRoom && window.labRoom!=='default'
  const clamp=(x,min,max)=>Math.min(max,Math.max(min,x))
  const icons={
    phone:'<g stroke="#142e47" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(-9 24 34)"><rect x="9" y="8" width="30" height="51" rx="7" fill="#99b5ce"/><rect x="13" y="13" width="22" height="39" rx="3" fill="#23bc97" stroke-width="2"/><path d="M15 39V16H33Z" fill="#56deaf" stroke="none"/><path d="M21 16h6M22 55.5h4" stroke-width="2.5"/><path fill="white" stroke="none" d="M17 25q0-3 4-3l3 6-2.5 2a15 15 0 006 7l2-2 4 4q-1 5-5 4Q18 38 17 25"/></g><path d="M45 9q8 5 7 15M49 3q12 7 10 22M42 15q4 3 3 7" fill="none" stroke="#1374ce" stroke-width="4"/></g>',
    screen:'<g stroke="#142e47" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="13" y="3" width="38" height="58" rx="8" fill="#a2bed3"/><rect x="17" y="8" width="30" height="44" rx="4" fill="#a76bea" stroke-width="2"/><g stroke="none"><path fill="#277ee9" d="M18 23h28v11L18 49Z"/><path fill="#18cda0" d="M18 15h28v12L18 42Z"/><path fill="#ffdb53" d="M18 12h28v8L18 35Z"/><path fill="#ff8a39" d="M18 12h28v1L18 28Z"/><path fill="#fa526d" d="M18 21V12q0-3 4-3h19Z"/><path d="M18 13q0-4 4-4h20L18 46Z" fill="white" opacity=".25"/></g><path d="M27 10h10M29 56h6"/></g>',
    remote:'<g stroke="#142e47" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(21 32 32)"><rect x="19" y="4" width="26" height="56" rx="7" fill="#40516a"/><path d="M23 55V12q0-4 4-4h13" fill="none" stroke="#7788a0" stroke-width="2.5"/><circle cx="32" cy="15" r="5.7" fill="#ff4b59" stroke-width="2"/><path d="M32 11.5v3M29 14.5a3 3 0 106 0" stroke="white" stroke-width="1.6" fill="none"/><circle cx="32" cy="30" r="7.3" fill="#d0e0ef" stroke-width="2"/><circle cx="32" cy="30" r="3" fill="#6385a5" stroke-width="1.5"/><path d="M27 43h2m6 0h2m-10 7h2m6 0h2" stroke="white" stroke-width="4"/></g></g>',
    oven:'<g stroke="#142e47" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="58" height="40" rx="6" fill="#bdcede"/><path d="M8 15h47" stroke="#f4f9ff" stroke-width="3"/><rect x="8" y="18" width="34" height="27" rx="3" fill="#365672"/><path d="M10 20h19L10 41Z" stroke="none" fill="#537b9e"/><path d="M29 32h4q6 4-1 7h-2" fill="none" stroke="#ffd278"/><path fill="#ff9e52" stroke="none" d="M18 30h12v9q0 3-3 3h-6q-3 0-3-3Z"/><path d="M21 26l2-4m3 4 2-4" stroke="white" stroke-width="2.5"/><rect x="47" y="19" width="9" height="6" rx="1.5" fill="#69e7b5" stroke-width="2"/><circle cx="51.5" cy="37" r="5" fill="white" stroke-width="2.5"/><path d="M9 54h6m34 0h6" stroke-width="4"/></g>',
    wifi:'<g stroke="#142e47" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 38V20m48 18V20" stroke-width="4.5"/><rect x="3" y="36" width="58" height="19" rx="6" fill="#b6cfdf"/><path d="M8 41h48" stroke="white" stroke-width="3"/><path d="M11 48h15" stroke-width="4"/><circle cx="37" cy="48" r="3.5" fill="#34db96" stroke-width="1.5"/><circle cx="48" cy="48" r="3.5" fill="#20a4fa" stroke-width="1.5"/><path d="M13 14q19-16 38 0M20 21q12-10 24 0" stroke="#1277d3" stroke-width="6" fill="none"/><circle cx="32" cy="28" r="4" stroke="none" fill="#1277d3"/></g>',
    body:'<g stroke="#142e47" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path fill="#fa6641" d="M9 57v-6q0-11 15-14v-6C13 18 20 6 32 6s19 12 8 25v6q15 3 15 14v6Z"/><path fill="#ffac43" stroke="none" d="M17 55v-5q0-6 11-9l1-13Q22 15 32 11q12 4 3 17l1 13q11 3 11 9v5Z"/><ellipse cx="32" cy="20" rx="7.5" ry="9" fill="#ffdb5f" stroke="none"/><path d="M25 54q-6-11 7-9 13-2 7 9Z" stroke="none" fill="#ffdf66"/><path d="M6 33c8-7-6-11 1-19M13 31c7-6-5-10 0-16M58 33c-8-7 6-11-1-19M51 31c-7-6 5-10 0-16" fill="none" stroke="#e4442c" stroke-width="3.5"/></g>',
    sun:'<g stroke="#142e47" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path fill="#ff9d32" d="M32 2l7 11 14-2-2 14 11 7-11 7 2 14-14-2-7 11-7-11-14 2 2-14-11-7 11-7-2-14 14 2Z"/><circle cx="32" cy="32" r="17.5" fill="#ffda47"/><path fill="#ffaf25" stroke="none" d="M20 42q25 1 23-21c11 15-7 35-23 21"/><path d="M22 30q1-7 9-8" stroke="white" stroke-width="4" fill="none"/></g>',
    satellite:'<g stroke="#142e47" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><g transform="rotate(-32 32 32)"><path d="M14 30h36" stroke-width="6"/><path d="M3 18h16v24H3zM45 18h16v24H45z" fill="#338bdf"/><path d="M11 20v20m42-20v20M5 26h12m30 0h12M5 34h12m30 0h12" stroke="#a8eeff" stroke-width="2"/><rect x="22" y="16" width="20" height="24" rx="4" fill="#ffb344"/><path d="M27 21h10" stroke="#fff4a7" stroke-width="3"/><path d="M29 30h6M32 40v6" stroke-width="4"/><path fill="#cfe4ef" d="M16 54a16 11 0 0132 0Z"/><path d="M28 54l4 6 4-6" fill="none" stroke-width="2.4"/></g></g>',
    radio:'<g stroke="#142e47" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M47 23L19 5" stroke-width="3.5"/><circle cx="19" cy="5" r="3" fill="#bed9ed" stroke-width="2"/><rect x="3" y="20" width="58" height="37" rx="6" fill="#fa6b4e"/><path d="M9 24h46" stroke="#ffb290" stroke-width="2.5"/><circle cx="21" cy="39" r="12" fill="#3a506a"/><circle cx="21" cy="39" r="6" fill="#9ebcd1" stroke-width="2.4"/><rect x="37" y="28" width="18" height="9" rx="2" fill="#fff1b9" stroke-width="2.5"/><path d="M48 30v5" stroke="#e44d32" stroke-width="2.5"/><circle cx="40" cy="46" r="4" fill="#f2f8ff" stroke-width="2.4"/><circle cx="52" cy="46" r="4" fill="#f2f8ff" stroke-width="2.4"/></g>',
    xray:'<g stroke="#142e47" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="5" width="46" height="54" rx="5" fill="#21578c"/><path d="M12 8h40L12 53Z" fill="#3081bd" stroke="none"/><path d="M15 12h6m-6 0v6m28 34h6m0 0v-6" fill="none" stroke="#8bdcf5" stroke-width="2.5"/><g transform="rotate(37 32 32)"><path fill="#f3ffff" stroke="#103454" stroke-width="2" d="M28 23c-11 1-8-15 4-10 12-5 15 11 4 10v18c11-1 8 15-4 10-12 5-15-11-4-10Z"/><path stroke="#87d5f4" stroke-width="3" d="M32 23v18"/></g></g>',
    gamma:'<g stroke="#142e47" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="32" r="28" fill="#493884"/><circle cx="32" cy="32" r="18" fill="#9857dd" stroke="none"/><path d="M16 20L3 7M48 44l13 13M47 19l6-6M17 45l-6 6" stroke="#e99535" stroke-width="4"/><path fill="#ffd34f" d="M32 10l4 13 11-7-6 12 15 4-15 4 6 12-11-7-4 13-4-13-11 7 6-12-15-4 15-4-6-12 11 7Z" stroke-width="2.4"/><circle cx="32" cy="32" r="6.5" fill="white" stroke="none"/><path d="M23 13h.1m-10 27h.1m37-16h.1M41 51h.1" stroke="white" stroke-width="3"/></g>'
  }
  const icon=q=>`<svg viewBox="0 0 64 64" aria-hidden="true">${icons[q.icon]}</svg>`
  const color=['#fa706a','#ffab46','#f1d24f','#4fdaac','#55c6ff','#8d96ff','#ce8afb']
  const gradient=['#fa706a','#ffab46','#f1d24f','#ff5447','#fff149','#3ae18a','#48b6ff','#9268ff','#55c6ff','#8d96ff','#ce8afb']
  const stops=[0,21,39,43,46,50,53,57,64,81,100]
  const middle=i=>Math.round((i+.5)*1000/bands.length)
  const label=i=>i===3?'Visible light':bands[i]
  const set=(node,s)=>{if(node.textContent!==s)node.textContent=s}
  // Increasing phase derivative gives a single smooth wave across every boundary.
  const amplitude=p=>Math.sin(2*Math.PI*.88*Math.expm1(3.18*p/1000))
  const curve=Array.from({length:2001},(_,i)=>(i?'L':'M')+i/2+','+(50-43*amplitude(i/2)).toFixed(2)).join('')
  const wave=`<svg class="sp-wave" aria-hidden="true" viewBox="0 0 1000 100" preserveAspectRatio="none">
      <defs><linearGradient id="spLight">${gradient.map((c,i)=>`<stop offset="${stops[i]}%" stop-color="${c}"/>`).join('')}</linearGradient></defs>
      <path d="${curve}" fill="none" stroke="url(#spLight)" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
    </svg>`

  let current, room, connected=true, cleanup
  // Keep the opening poll active and the page still until a presenter
  // explicitly opens a spectrum vote.
  function show(id){
    cleanup?.()
    window.labSpectrumPoll()
    room=window.labRoom||'default'
    current=guided()?id:undefined
    connected=true
    cleanup=board(current)
    if(current){
      el('spectrumQuestion').focus({preventScroll:true})
      // Include the explanation on the first question when it fits above
      // the board. On small screens keep the voting surface within reach.
      const lesson=el('spectrumLesson')
      const header=document.querySelector('header.top')
      const fits=lesson.offsetHeight+(header?.offsetHeight||0)+16<=window.innerHeight
      scrollBelowHeader(current===questions[0].id&&fits?lesson:game)
    }
  }

  function board(id){
    const recap=id==='recap', practice=!guided(), live=!practice&&!recap
    const waiting=live&&!id
    const index=id?questions.findIndex(q=>q.id===id):0
    const presenter=guided()&&window.classHost
    const active=questions[index]||questions[0], next=questions[index+1]
    const objects=live?[active]:questions
    const choices=new Map()
    let selected=active, checked=false, key=recap, allow=practice
    let pointer, preview, act, poll, pending, lastRender, vertical=false
    const card=q=>`<button type="button" class="sp-piece" data-object="${q.id}" title="${q.name}" aria-label="${q.name}" aria-pressed="false"><span>${icon(q)}</span><b>${q.name}</b></button>`
    game.innerHTML=`
      <div class="sp-meta"><b>Electromagnetic spectrum</b><span id="spCount"></span></div>
      <header class="sp-heading">
        ${live?`<div class="sp-tray">${card(active)}</div>`:''}
        <div><h3 id="spectrumQuestion" tabindex="-1">${live?active.prompt:recap?'Where the signals belong':'Match the signals'}</h3>
        <p id="spInstruction"></p></div>
      </header>
      ${live?'':`<div class="sp-tray" role="group" aria-label="Objects to place">${questions.map(card).join('')}</div>
      <p id="spPrompt"></p>`}
      <div class="sp-axis">
        <span><b></b>Lower frequency</span>
        <small>Illustration · not to scale</small>
        <span><b></b>Higher frequency</span>
      </div>
      <div class="sp-track" role="slider" aria-label="Place an object on the spectrum" aria-describedby="spInstruction spKeys" tabindex="0" aria-valuemin="0" aria-valuemax="1000" aria-valuenow="500">
        <div class="sp-glow"></div>
        ${wave}
        <div class="sp-ribbon">${bands.map((b,i)=>`<span style="--tone:${color[i]}">${b}</span>`).join('')}</div>
        <div class="sp-marks"></div>
        <div class="sp-dots" aria-hidden="true"></div>
        <div class="sp-cursor" hidden></div>
      </div>
      <span id="spKeys" hidden>Use the arrow keys to change regions or press 1 through 7, from radio to gamma rays.</span>
      <p id="spectrumStatus" role="status"></p>
      <div class="sp-answer" aria-live="polite" hidden></div>
      <div class="sp-actions">
        <button class="btn go" type="button" id="spectrumReveal" hidden>${practice?'Check placements':waiting?'Open voting':'Close & reveal'}</button>
        <button class="btn go" type="button" id="spectrumNext" hidden>${next?'Next question →':'Show recap'}</button>
        <button class="btn sm" type="button" id="spKey" hidden>Show answers</button>
        <button class="btn sm" type="button" id="spClear" hidden>Start over</button>
      </div>`
    const track=game.querySelector('.sp-track'), ribbon=track.querySelector('.sp-ribbon')
    const marks=track.querySelector('.sp-marks'), dots=track.querySelector('.sp-dots')
    const line=track.querySelector('.sp-wave'), cursor=track.querySelector('.sp-cursor')
    const pieces=[...game.querySelectorAll('.sp-piece')], status=el('spectrumStatus')
    const feedback=game.querySelector('.sp-answer'), instruction=el('spInstruction')
    const reveal=el('spectrumReveal'), advance=el('spectrumNext'), reset=el('spClear'), answerKey=el('spKey')
    const ghost=document.createElement('div')
    ghost.className='sp-ghost'
    ghost.hidden=true
    game.append(ghost)
    const byId=id=>objects.find(q=>q.id===id)
    const bandName=p=>label(bandAt(p))
    const right=q=>bandAt(choices.get(q))===q.correct
    const countCorrect=()=>questions.filter(right).length
    const coordinate=(axis,cross)=>vertical?[cross,axis]:[axis,cross]

    // Pin stems end at the exact drop coordinate, even when several icons
    // need to be staggered to keep them individually draggable.
    function paint(pins,positions){
      const box=track.getBoundingClientRect()
      const {width:w,height:h}=box
      if(!w||!h)return
      const signature=JSON.stringify([w,h,vertical,pins.map(p=>[p.q.id,p.pos,p.kind]),positions,selected.id])
      if(signature===lastRender)return
      lastRender=signature
      const length=vertical?h:w
      const size=vertical?34:(w<880?39:46)
      const taken=[]
      const center=line.getBoundingClientRect()
      const slot=(pos,radius,used,lanes)=>{
        const axis=clamp(pos*length/1000,radius,length-radius)
        for(let step=0;step<=length;step+=radius){
          for(const delta of step?[step,-step]:[0]){
            const a=axis+delta
            if(a<radius||a>length-radius)continue
            for(let lane=0;lane<lanes;lane++){
              if(used.every(p=>p.lane!==lane||Math.abs(p.a-a)>=2*radius-0.1)){
                used.push({a,lane})
                return [a,lane]
              }
            }
          }
        }
        return [axis,0]
      }
      let stems='',badges=''
      for(const {q,pos,kind} of pins){
        const [a,lane]=slot(pos,size/2+2,taken,2)
        const [x,y]=coordinate(a,vertical?w-(size/2+6+lane*(size+4)):size/2+7+lane*(size+4))
        const offset=vertical?center.left-box.left+center.width*(.5+.43*amplitude(pos)):
          center.top-box.top+center.height*(.5-.43*amplitude(pos))
        const [tx,ty]=coordinate(clamp(pos*length/1000,2,length-2),offset)
        const highlight=kind==='answer'||kind==='right'?'var(--accent)':kind==='miss'?'var(--sp-miss)':'var(--ink)'
        stems+=`<g stroke="${highlight}"><path d="M${x} ${y} L${tx} ${ty}" stroke-width="1.6" fill="none"/><circle cx="${tx}" cy="${ty}" r="4" stroke-width="2.5" fill="var(--paper)"/></g>`
        badges+=`<span class="sp-pin ${kind}${q===selected?' selected':''}" data-object="${q.id}" data-pos="${pos}" title="${q.name} · ${bandName(pos)}" style="left:${x}px;top:${y}px;width:${size}px;height:${size}px">${icon(q)}</span>`
      }
      marks.innerHTML=`<svg width="100%" height="100%" aria-hidden="true">${stems}</svg>`+badges
      // Pack coincident votes within their own band. Never spread a cluster
      // across a boundary into a region the students did not choose.
      const lanes=vertical?7:8, width=length/bands.length
      const totals=bands.map((_,i)=>positions.filter(pos=>bandAt(pos)===i).length)
      const step=Math.min(vertical?8:10,width/Math.ceil(Math.max(1,...totals)/lanes))
      const cols=Math.floor(width/step+1e-6), r=step/2
      const occupied=new Map()
      dots.innerHTML=positions.map(pos=>{
        const band=bandAt(pos), start=band*width
        const target=pos*length/1000
        const ideal=clamp(Math.floor((target-start)*cols/width),0,cols-1)
        let col=ideal
        for(let k=1;k<2*cols&&(occupied.get(band*cols+col)||0)>=lanes;k++){
          const offset=Math.ceil(k/2)*(k%2?1:-1)
          col=clamp(ideal+offset,0,cols-1)
        }
        const key=band*cols+col, lane=occupied.get(key)||0
        occupied.set(key,lane+1)
        const a=start+(col+.5)*width/cols
        const [x,y]=coordinate(a,vertical?center.left-box.left-7-lane*step:center.bottom-box.top+7+lane*step)
        return `<i style="left:${x}px;top:${y}px;width:${r*1.6}px;height:${r*1.6}px;background:${color[bandAt(pos)]}"></i>`
      }).join('')
    }

    function render(){
      const revealed=live&&poll?.phase==='revealed'
      const round=poll?.round, total=poll?.totals[round-1]
      const mine=choices.get(selected)
      const reviewing=key||revealed||(checked&&mine!=null)
      allow=practice?!key:live&&!presenter&&poll?.phase==='open'&&!pending
      track.dataset.editable=String(!!allow)
      track.setAttribute('aria-disabled',String(!allow))
      track.tabIndex=allow?0:-1
      track.setAttribute('aria-label','Place '+selected.name+' on the spectrum')
      track.setAttribute('aria-valuenow',key?selected.position:mine??500)
      track.setAttribute('aria-valuetext',key?label(selected.correct):mine==null?'Unplaced':bandName(mine))
      set(el('spCount'),live?`Signal ${index+1} / ${questions.length}`:recap?'Recap':key?'Answer key':`${choices.size} / ${questions.length} placed`)
      set(instruction,recap||key?'Choose an icon to find out how it uses light.':
        waiting?'Which part of the wave would you choose?':
        revealed?'Each dot represents one class vote.':
        live&&poll?.phase==='discuss'?'Compare your reasoning with a neighbor.':
        presenter?'Place the icon on your own device.':
        'Drag an icon onto the wave, or select it and tap a spot.')
      if(!live)set(el('spPrompt'),selected.name+' · '+selected.prompt)
      pieces.forEach((piece,i)=>{
        const q=objects[i]
        piece.setAttribute('aria-pressed',String(selected===q))
        piece.classList.toggle('placed',choices.has(q)&&!key)
        piece.disabled=live&&!allow
        piece.dataset.result=checked&&!key&&choices.has(q)?right(q)?'right':'miss':''
        piece.setAttribute('aria-label',q.name+(choices.has(q)&&!key?' · '+bandName(choices.get(q)):''))
      })
      const pins=[]
      if(key){
        for(const q of questions)pins.push({q,pos:q.position,kind:'answer'})
      }else{
        for(const [q,pos] of choices)pins.push({q,pos,kind:reviewing?right(q)?'right':'miss':'pick'})
        if(revealed&&(mine==null||!right(selected)))pins.push({q:selected,pos:selected.position,kind:'answer'})
      }
      const positions=revealed?poll.positions[round-1]:[]
      track.classList.toggle('sp-results',positions.length>0)
      track.classList.toggle('sp-single',pins.length===1)
      paint(pins,positions)
      for(let i=0;i<bands.length;i++){
        const cell=ribbon.children[i]
        cell.classList.toggle('sp-right',reviewing&&selected.correct===i)
        cell.classList.toggle('sp-picked',!key&&mine!=null&&bandAt(mine)===i)
      }
      let note=''
      if(live){
        if(waiting)note=presenter?'Open voting when the class is ready.':'Your presenter will open voting.'
        else if(!poll)note='Connecting to the class…'
        else if(revealed){
          const correct=poll.counts[round-1][active.correct]
          note=(mine!=null?'Your pick · '+bandName(mine)+'   /   ':'')+correct+' of '+total+' matched'+(round===2?' · First vote '+poll.counts[0][active.correct]+' of '+poll.totals[0]:'')
        }else if(poll.phase==='discuss')note='Voting closed. What made you choose that spot?'
        else if(pending)note='Saving your placement…'
        else note=(round===2?'Second vote · ':'')+(mine!=null?'Vote saved · '+bandName(mine)+' · Move the icon to change it.':total+(total===1?' vote':' votes')+' · Voting open')
      }else if(key)note='The pin marks an example within each region. Microwaves are short radio waves.'
      else if(checked){
        const count=countCorrect()
        const tip=mine==null?'Tap the wave to place '+selected.name+'.':'Select an icon to review it or move it to try again.'
        note=count+' of '+choices.size+' placed correctly. '+(count===questions.length?'All matched!':tip)
      }
      else note=mine==null?selected.name+' selected. Tap the wave to place it.':selected.name+' · '+bandName(mine)+' · Move it or choose another icon.'
      set(status,note)
      feedback.hidden=!reviewing
      if(reviewing){
        const content=`<strong>${label(selected.correct)} · ${selected.wavelength}</strong><p>${selected.answer}</p>`
        if(feedback.innerHTML!==content)feedback.innerHTML=content
      }else feedback.replaceChildren()
      reveal.hidden=practice ? key||checked : !presenter||recap||(!waiting&&!poll)||revealed
      reveal.disabled=practice?!choices.size:!!pending
      advance.hidden=!presenter||!revealed
      advance.disabled=!!pending
      answerKey.hidden=!practice||(!checked&&!key)
      set(answerKey,key?'My placements':'Show answers')
      reset.hidden=!practice||!choices.size
    }

    function choose(q){
      selected=q
      render()
    }
    function place(pos){
      if(!allow)return
      if(practice){
        choices.set(selected,pos)
        checked=false
        render()
      }else if(pos!==poll.choice){
        choices.set(selected,pos)
        act('vote',pos)
      }
    }
    function drag(e){
      if(!pointer||pointer.id!==e.pointerId)return
      const rect=track.getBoundingClientRect()
      const inside=e.clientX>=rect.left&&e.clientX<=rect.right&&e.clientY>=rect.top&&e.clientY<=rect.bottom
      preview=inside?Math.round(1000*(vertical?(e.clientY-rect.top)/rect.height:(e.clientX-rect.left)/rect.width)):null
      cursor.hidden=!inside
      if(inside){
        cursor.style.setProperty('--where',preview/10+'%')
        cursor.dataset.label=bandName(preview)
        cursor.classList.toggle('sp-end',preview>500)
      }
      ghost.hidden=false
      ghost.style.left=e.clientX+'px'
      ghost.style.top=e.clientY+'px'
    }
    function stop(){
      pointer=null
      preview=null
      ghost.hidden=cursor.hidden=true
    }
    function start(e){
      if(!allow||!e.isPrimary||e.button!==0||pointer)return
      const item=e.target.closest('[data-object]')
      // Capture on the stable parent before selection redraws a pin.
      game.setPointerCapture(e.pointerId)
      pointer={id:e.pointerId,x:e.clientX,y:e.clientY,pin:!!item?.classList.contains('sp-pin')}
      if(item)choose(byId(item.dataset.object))
      ghost.innerHTML=icon(selected)
      drag(e)
    }
    function finish(e){
      if(pointer?.id!==e.pointerId)return
      drag(e)
      // A staggered icon can sit away from its anchor. Tapping it selects
      // that object without moving the student's original placement.
      const tap=pointer.pin&&Math.hypot(e.clientX-pointer.x,e.clientY-pointer.y)<5
      const pos=tap?null:preview
      stop()
      if(pos!=null)place(pos)
    }
    function keyboard(e){
      if(!allow)return
      const here=choices.get(selected)
      const i=here==null?-1:bandAt(here)
      const forward=e.key==='ArrowRight'||e.key==='ArrowDown'
      const backward=e.key==='ArrowLeft'||e.key==='ArrowUp'
      let target
      if(forward||backward)target=middle(clamp(i<0?(forward?0:6):i+(forward?1:-1),0,6))
      else if(e.key==='Home')target=0
      else if(e.key==='End')target=1000
      else if(/^[1-7]$/.test(e.key))target=middle(+e.key-1)
      else if(e.key==='Enter'||e.key===' ')target=here??500
      else return
      e.preventDefault()
      place(target)
    }
    pieces.forEach((piece,i)=>{
      piece.onpointerdown=start
      piece.onclick=()=>choose(objects[i])
    })
    track.onpointerdown=start
    track.onkeydown=keyboard
    track.onclick=e=>{
      const pin=e.target.closest('[data-object]')
      if(!allow&&pin)choose(byId(pin.dataset.object))
    }
    game.onpointermove=drag
    game.onpointerup=finish
    game.onpointercancel=game.onlostpointercapture=stop
    reveal.onclick=()=>{
      if(waiting)return window.labGuideSpectrum(active.id)
      if(!practice)return act('reveal')
      checked=true
      if(!choices.has(selected))selected=choices.keys().next().value
      render()
    }
    advance.onclick=()=>window.labGuideSpectrum(next?.id||'recap')
    answerKey.onclick=()=>{key=!key;render()}
    reset.onclick=()=>{key=checked=false;choices.clear();choose(questions[0])}

    function fit(){
      vertical=window.matchMedia('(max-width:680px)').matches
      track.dataset.vertical=String(vertical)
      track.setAttribute('aria-orientation',vertical?'vertical':'horizontal')
      line.setAttribute('viewBox',vertical?'0 0 100 1000':'0 0 1000 100')
      line.querySelector('path').setAttribute('transform',vertical?'matrix(0 1 -1 0 100 0)':'translate(0)')
      const ends=game.querySelectorAll('.sp-axis b')
      set(ends[0],vertical?'↑ Longer waves':'← Longer wavelength')
      set(ends[1],vertical?'Shorter waves ↓':'Shorter wavelength →')
      render()
    }
    fit()
    const observer=new ResizeObserver(fit)
    observer.observe(track)
    if(live&&!waiting)window.labSpectrumPoll(active.id,(data,saving,message,send)=>{
      act=send
      if(poll?.revision!==data?.revision)stop()
      poll=data
      pending=saving
      connected=!!data&&!message
      if(!saving){
        choices.clear()
        if(data?.choice!=null)choices.set(active,data.choice)
      }
      render()
      if(message)set(status,message)
    })
    return ()=>{
      observer.disconnect()
      game.onpointermove=game.onpointerup=game.onpointercancel=game.onlostpointercapture=null
      stop()
    }
  }
  window.labSpectrum={questions,current:()=>current,ready:()=>connected,show}
  window.addEventListener('lab-room',()=>{
    if(room!==window.labRoom)show()
  })
  show()
})()

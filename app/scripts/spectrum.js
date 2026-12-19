// One question at a time, in the lesson itself. A guided room uses the same
// vote and reveal protocol as the mission polls. Solo practice stays local.
;(() => {
  const {questions,bands}=window.labSpectrumData
  const find=id=>document.getElementById(id)
  const game=find('spectrumGame'), explorer=find('waveExplorer')
  const launch=find('spectrumLaunch'), play=find('playSpectrum')
  const guided=()=>!!window.labRoom && window.labRoom!=='default'
  const host=()=>guided() && window.classHost
  const move=id=>guided()?window.labGuideSpectrum?.(id):show(id)
  const icons={
    phone:'<rect x="12" y="3" width="24" height="42" rx="5"/><path d="M20 8h8M22 40h4"/><rect x="16" y="13" width="16" height="22" rx="2" fill="currentColor" opacity=".18"/>',
    eye:'<path d="M2 24Q24-5 46 24Q24 53 2 24Z"/><circle cx="24" cy="24" r="9"/><circle cx="24" cy="24" r="3" fill="currentColor"/>',
    router:'<rect x="3" y="30" width="42" height="11" rx="3"/><path d="M8 30V16m32 14V16M10 36h2m5 0h2M12 11q12-11 24 0M17 17q7-6 14 0M22 23q2-2 4 0"/>',
    remote:'<g transform="rotate(25 24 24)"><rect x="15" y="3" width="18" height="42" rx="5"/><circle cx="24" cy="12" r="3"/><path d="M20 22h2m4 0h2m-8 6h2m4 0h2m-8 6h2m4 0h2"/></g>',
    tv:'<rect x="3" y="10" width="42" height="27" rx="3"/><path d="M16 42h16M24 37v5M10 17h17m-17 5h9"/>',
    person:'<circle cx="24" cy="14" r="10"/><path d="M6 44v-4a18 13 0 0 1 36 0v4Z"/>',
    camera:'<path d="M5 13h8l4-6h14l4 6h8q2 0 2 2v23q0 2-2 2H5q-2 0-2-2V15q0-2 2-2Z"/><circle cx="24" cy="25" r="9"/><path d="M37 18h2"/>',
    tower:'<path d="M12 45l12-31 12 31M16 36h16M12 4a16 16 0 0 0 0 21M36 4a16 16 0 0 1 0 21M17 9a8 8 0 0 0 0 11M31 9a8 8 0 0 1 0 11"/><circle cx="24" cy="14" r="2.5"/>',
    oven:'<rect x="2" y="8" width="44" height="32" rx="4"/><rect x="7" y="13" width="24" height="21" rx="2"/><circle cx="38" cy="18" r="2"/><path d="M36 26h4m-4 5h4M9 40v3m30-3v3"/>',
    bowl:'<path d="M3 23h42c-6 25-36 25-42 0ZM15 42h18M14 17c7-5-6-8 0-13m10 13c7-5-6-8 0-13m10 13c7-5-6-8 0-13"/>',
    sun:'<circle cx="24" cy="24" r="11"/><path d="M24 2v5m0 34v5M2 24h5m34 0h5M8 8l4 4m24 24 4 4M8 40l4-4m24-24 4-4"/>',
    soil:'<path d="M3 31q11-5 21 0t21 0M3 40q11-5 21 0t21 0M24 31V18C24 8 34 5 42 5c-1 10-6 16-18 14C22 12 14 10 6 11c2 9 8 13 18 12"/>',
    satellite:'<g transform="rotate(-35 24 24)"><rect x="17" y="15" width="14" height="18" rx="2"/><path d="M17 24h-4m18 0h4M3 17h10v14H3zM35 17h10v14H35zM8 17v14m32-14v14M18 10q6 8 12 0ZM24 5v5M24 33v7"/></g>'
  }
  const icon=k=>`<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${icons[k]}</svg>`
  function wave(index){
    // Illustrate increasing wavelength. The equal-width choices are schematic.
    const path=[]
    for(let x=0;x<=200;x++)path.push((x?'L':'M')+x+','+(22-14*Math.sin(Math.PI*x*(6-index)/100)).toFixed(1))
    return `<svg viewBox="0 0 200 44" aria-hidden="true" preserveAspectRatio="none"><path d="${path.join('')}" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>`
  }
  let current, connected=true
  function updateLaunch(){
    launch.hidden=guided()&&!window.classHost
    play.textContent=host()?'Start spectrum game':'Play the spectrum game'
  }
  play.onclick=()=>move(questions[0].id)
  updateLaunch()
  window.addEventListener('lab-room',updateLaunch)

  function show(id){
    window.labSpectrumPoll()
    current=id
    connected=true
    const index=questions.findIndex(q=>q.id===id)
    game.replaceChildren()
    game.hidden=index<0 && id!=='recap'
    explorer.hidden=!game.hidden
    if(game.hidden){
      if(id==='explorer'){
        buildWave()
        scrollBelowHeader(explorer)
      }
      return
    }
    if(id==='recap') recap()
    else question(index)
    const title=find('spectrumQuestion')
    title.tabIndex=-1
    title.focus({preventScroll:true})
    scrollBelowHeader(game)
  }

  function recap(){
    game.innerHTML=`<div class="sp-meta"><b>Where on the spectrum?</b> Summary</div>
      <h2 id="spectrumQuestion">Same phone. Different waves.</h2>
      <p class="sp-hint">Your screen sends visible light to your eyes. Your phone sends microwaves to the router.</p>
      <div class="sp-recap">${bands.map((band,i)=>`<div data-band="${i}">
        ${wave(i)}<strong>${band}</strong>
        ${questions.filter(q=>q.correct===i).sort((a,b)=>a.nm-b.nm).map(q=>`<div>${icon(q.from)}<span>${q.name}<small>${q.wavelength}</small></span></div>`).join('')}
      </div>`).join('')}</div>
      <p class="sp-hint">If you could see one of these invisible signals, what would you notice in this room?</p>`
    if(!guided()||host()){
      const done=document.createElement('button')
      done.type='button'
      done.className='btn go'
      done.textContent='Explore wavelengths'
      done.onclick=()=>move('explorer')
      game.append(done)
    }
  }

  function question(index){
    const q=questions[index], practice=!guided(), presenter=host()
    const next=questions[index+1]
    game.innerHTML=`<div class="sp-meta"><b>Where on the spectrum?</b>
       <span>${practice?'Practice · ':''}${index+1} / ${questions.length}</span></div>
      <div class="sp-heading">
        <h2 id="spectrumQuestion">${q.prompt}</h2>
        <div class="sp-link" aria-hidden="true">${icon(q.from)}<i></i>→${icon(q.to)}</div>
      </div>
      <div class="sp-axis"><span>Shorter waves</span><small>Selected bands · spacing simplified</small><span>Longer waves</span></div>
      <div class="sp-bands" role="group" aria-labelledby="spectrumQuestion">
        ${bands.map((band,i)=>`<button type="button" data-band="${i}" data-vote="${i}" disabled>
            ${wave(i)}<strong>${band}</strong><span class="sp-mark"></span>
            <span class="sp-tally"></span><span class="sp-dots" aria-hidden="true"></span>
            <small class="sp-first"></small>
          </button>`).join('')}
      </div>
      <p id="spectrumStatus" role="status"></p>
      <div class="sp-answer" hidden aria-live="polite"></div>
      <div class="sp-actions">
        <button type="button" class="btn go" id="spectrumReveal" hidden>${presenter?'Close & reveal':'Check answer'}</button>
        <button type="button" class="btn go" id="spectrumNext" hidden>${next?'Next question →':'Show recap'}</button>
        <button type="button" class="btn sm" id="spectrumExit" ${practice||presenter?'':'hidden'}>Back to wavelengths</button>
      </div>`
    const rows=[...game.querySelectorAll('[data-band]')]
    const feedback=game.querySelector('.sp-answer'), status=find('spectrumStatus')
    const reveal=find('spectrumReveal'), advance=find('spectrumNext')
    find('spectrumExit').onclick=()=>move('explorer')
    advance.onclick=()=>move(next?.id||'recap')
    let act
    rows.forEach((row,i)=>{row.onclick=()=>act('vote',i)})
    reveal.onclick=()=>act('reveal')
    const set=(el,text)=>{if(el.textContent!==text)el.textContent=text}
    function draw(data,saving,message,send){
      act=send
      connected=!!data&&!message
      const open=data?.phase==='open', revealed=data?.phase==='revealed'
      const mine=data?.choice, round=data?.round, n=data?.totals[round-1]
      const tally=revealed?data.counts[round-1]:null
      rows.forEach((row,i)=>{
        const picked=mine===i, correct=revealed && q.correct===i
        row.disabled=presenter||!open||!!saving
        row.setAttribute('aria-pressed',String(picked))
        row.classList.toggle('sp-right',correct)
        set(row.querySelector('.sp-mark'),correct?(picked?'✓ Your match':'✓ Match'):picked?'Your pick':'')
        const count=tally?.[i]||0
        set(row.querySelector('.sp-tally'),revealed?String(count):'')
        set(row.querySelector('.sp-first'),revealed&&round===2?'First vote · '+data.counts[0][i]:'')
        const dots=row.querySelector('.sp-dots')
        if(dots.childElementCount!==count)dots.innerHTML='<i></i>'.repeat(count)
      })
      let note='Connecting to the class…'
      if(data){
        const total=n+(n===1?' vote':' votes')
        if(practice)note=revealed?'Practice · One dot marks your guess.':mine==null?'Tap a band to make your prediction.':'You can change your guess before checking.'
        else if(revealed)note=total+' · One dot per vote'+(round===2?' in the second round':'')
        else if(open)note=(round===2?'Second vote · ':'')+total+' · '+(presenter?'Voting open':mine==null?'Tap a band to vote.':'Vote saved. Tap another band to change it.')
        else note=total+' · Voting closed. What made you choose that band?'
      }
      set(status,message||(saving?'Saving…':note))
      reveal.hidden=!(practice||presenter)||!data||revealed
      reveal.disabled=!!saving||(practice&&mine==null)
      advance.hidden=!(practice||presenter)||!revealed
      advance.disabled=!!saving
      if(revealed&&feedback.hidden){
        feedback.innerHTML=`<strong>${bands[q.correct]} · ${q.wavelength}</strong><p>${q.answer}</p>`
      }else if(!revealed)feedback.replaceChildren()
      feedback.hidden=!revealed
    }
    if(practice){
      const data={round:1,totals:[0],choice:null,phase:'open'}
      function practiceAction(action,i){
        if(action==='vote'){
          data.choice=i
          data.totals=[1]
        }else if(data.choice!=null){
          data.phase='revealed'
          data.counts=[bands.map((_,j)=>Number(j===data.choice))]
        }
        draw(data,false,'',practiceAction)
      }
      draw(data,false,'',practiceAction)
    }else window.labSpectrumPoll(q.id,draw)
  }
  window.labSpectrum={questions,current:()=>current,ready:()=>connected,show}
})()

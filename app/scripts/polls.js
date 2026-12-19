// One editable answer per browser and round. A public slide never includes
// the private tally, even if the teacher is presenting from a staff account.
window.renderClassPoll = (() => {
  const byId = id => document.getElementById(id)
  const live = () => typeof classroomAPI === 'function' && !window.standalonePreview
  const polls = new Map()
  let control, mission, presenter, timer, spectrum
  function node(tag, cls, text) {
    const el = document.createElement(tag)
    el.className = cls
    if (text !== undefined) el.textContent = text
    if (tag==='button') el.type='button'
    return el
  }
  function setText(el,text) {
    if (el.textContent!==text) el.textContent=text
  }
  const first = {
    prompt:byId('leafQuestion').textContent,
    options:['Because it’s green. Next question!', 'It absorbs mostly green light.', 'It reflects more green light.']
  }
  function getPoll(scene) {
    if (scene==='farms') scene='farmFields'
    const wave=window.labSpectrumData?.questions.find(q=>q.id===scene)
    const lesson = wave?{...wave,options:window.labSpectrumData.bands}:scene==='leafGreen'?first:scene==='farmFields'?missions.farms:
      scene==='farmNDVI'?thresholdLesson:scene==='farmAI'?trainingLesson:missions[scene]
    if (!lesson?.options) return null
    if (!polls.has(scene)) polls.set(scene,{scene,lesson,token:0})
    return polls.get(scene)
  }
  const status = data => {
    if (!data) return 'Connecting to the class…'
    const n=data.totals[data.round-1]
    const phase=data.phase==='open'?'Voting open':data.phase==='discuss'?'Discuss with a neighbor':'Results'
    return 'Round '+data.round+' · '+phase+' · '+n+(n===1?' response':' responses')
  }
  const letter = i=>String.fromCharCode(65+i)
  // One stable button per option so data refreshes never move keyboard focus.
  function chart(p,root,total,interactive) {
    root.setAttribute('role','group')
    root.setAttribute('aria-label',interactive?'Choose your answer':'Class poll')
    total.setAttribute('role','status')
    const rows=p.lesson.options.map((option,i)=>{
      const row=node(interactive?'button':'div','poll-option')
      if (interactive) {
        row.dataset.vote=i
        row.onclick=e=>{e.stopPropagation();vote(p,i)}
      }
      const n=node('b','poll-number'), percent=node('span','poll-percent')
      const dots=node('span','poll-dots'), prior=node('span','poll-before')
      dots.setAttribute('aria-hidden','true')
      row.append(node('span','poll-letter',letter(i)),node('span','poll-answer',option),n,percent,dots,prior)
      return {row,n,percent,dots,prior}
    })
    root.replaceChildren(...rows.map(r=>r.row))
    return ()=>{
      const d=p.data, revealed=d?.phase==='revealed', counts=revealed?d.counts:null
      const current=counts?.[d.round-1], totalNow=d?.totals[d.round-1]
      const chosen=p.practice??d?.choice
      rows.forEach(({row,n,percent,dots,prior},i)=>{
        if (interactive) {
          row.disabled=live()&&(d?.phase!=='open'||!!p.saving)
          row.setAttribute('aria-pressed',String(i===chosen))
        }
        n.hidden=percent.hidden=dots.hidden=!revealed
        prior.hidden=!revealed||d.round!==2
        const value=current?.[i]||0
        setText(n,revealed?String(value):'')
        setText(percent,revealed?Math.round(100*value/(totalNow||1))+'%':'')
        setText(prior,prior.hidden?'':'First vote · '+counts[0][i]+' of '+d.totals[0])
        while(dots.childElementCount>value)dots.lastChild.remove()
        while(dots.childElementCount<value)dots.append(node('i','poll-dot'))
      })
      let text=live()?status(d):'Practice poll'
      if (interactive && chosen!=null) {
        text+=p.practice!=null?' · Practice only':' · Your vote was saved'
      }
      if (interactive && p.saving) text+=' · Saving…'
      setText(total,text)
    }
  }

  function draw(p) {
    p.inline?.()
    if (spectrum?.poll===p) spectrum.draw()
    if (p.status) setText(p.status,p.message||'')
    if (presenter?.poll===p) presenter.draw()
    if (control?.poll===p) control.draw()
    if (p.scene==='leafGreen')byId('leafAnswer').hidden=live()?p.data?.phase!=='revealed':p.practice==null
    if (p.scene==='farmAI')byId('aiExplain').hidden=p.data?.phase!=='revealed'
    if (p.scene==='farmNDVI'||(p.scene==='farmFields' && S.id==='farms')||p.scene===S.id) {
      const info=p.scene==='farmNDVI'?byId('thresholdDiscussion').closest('details'):byId('reveal')
      info.hidden=live()&&window.labRoom && window.labRoom!=='default' && p.data?.phase!=='revealed'
      if (info.hidden) info.open=false
    }
  }
  function url(p) {
    return '/api/rounds?scene='+p.scene+(control?.poll===p?'&private=1':'')
  }
  function accept(p,d) {
    if (window.labRoom && d.room!==window.labRoom) return
    if (d.revision!==p.data?.revision||d.room!==p.data?.room) p.practice=null
    p.data=d
    p.message=''
    draw(p)
  }
  async function refresh(p) {
    if (!live()||p.saving||p.reading) return
    const token=++p.token
    p.reading=true
    try {
      const data=await classroomAPI(url(p))
      if (token===p.token) accept(p,data)
    } catch {
      if (token===p.token) {
        p.message='Reconnecting to the poll…'
        draw(p)
      }
    } finally {
      if (token===p.token) p.reading=false
    }
  }
  async function send(p,action,value) {
    if (!p.data||p.saving) return
    const token=++p.token
    p.saving=true
    p.reading=false
    p.message=''
    draw(p)
    try {
      const result=await submit(url(p),{action,vote:value,scale:p.lesson.position!=null?1000:undefined,revision:p.data.revision,room:p.data.room})
      if (token===p.token) {
        accept(p,result)
        if (window.classHost) window.dispatchEvent(new Event('lab-change-poll'))
      }
    } catch (e) {
      if (token===p.token) p.message=e.status===409?'Poll changed. Updating…':'Change unconfirmed. Check your connection and try again.'
    } finally {
      if (token===p.token) {
        p.saving=false
        draw(p)
        if (p.message) refresh(p)
      }
    }
  }
  function vote(p,i) {
    if (!live() || window.classHost) {
      p.practice=i
      draw(p)
    } else if (p.data?.phase==='open' && p.data.choice!==i) send(p,'vote',i)
  }
  function mount(p,root,total,message) {
    p.root=root
    p.status=message
    p.inline=chart(p,root,total,true)
    draw(p)
    if (root.getClientRects().length) refresh(p)
  }
  function tick() {
    clearTimeout(timer)
    for(const p of polls.values()){
      const privatePanel=control?.poll===p&&control.container.getClientRects().length
      if (privatePanel || presenter?.poll===p || spectrum?.poll===p || p.root?.getClientRects().length) refresh(p)
    }
    timer=setTimeout(tick,document.hidden?5000:1800)
  }
  window.addEventListener('lab-refresh-poll',()=>{
    const p=control?.poll||spectrum?.poll
    if (p) refresh(p)
  })
  window.addEventListener('lab-room',()=>{
    for (const p of polls.values()) {
      Object.assign(p,{token:p.token+1,data:null,practice:null,saving:false,reading:false,message:''})
      draw(p)
    }
    tick()
  })
  document.addEventListener('DOMContentLoaded',()=>{
    for (const [prefix,scene] of [['leaf','leafGreen'],['field','farmFields'],['threshold','farmNDVI'],['ai','farmAI']]) {
      const p=getPoll(scene)
      mount(p,byId(prefix+'Poll'),byId(prefix+'Total'),byId(prefix+'Status'))
      if (window.classHost && prefix!=='leaf') {
        const button=node('button','btn sm poll-present','Present poll')
        button.id=prefix+'Results'
        button.setAttribute('aria-haspopup','dialog')
        button.onclick=()=>openPresentation(p)
        p.root.before(button)
      }
    }
    byId('aiPrompt').textContent=trainingLesson.prompt
    byId('aiDiscussion').textContent=trainingLesson.answer
    byId('thresholdPrompt').textContent=thresholdLesson.prompt
    byId('thresholdDiscussion').textContent=thresholdLesson.answer
    if (live()) {
      document.addEventListener('visibilitychange',tick)
      window.addEventListener('online',tick)
      tick()
    }
  },{once:true})

  // Subscribe only to the question on screen. Late replies update their
  // own poll, never the next object's visualization.
  window.labSpectrumPoll=(scene,render)=>{
    spectrum=null
    if (!scene) return
    const p=getPoll(scene)
    if (!p) return
    const act=(action,i)=>action==='vote'?vote(p,i):send(p,action)
    spectrum={poll:p,draw(){render(p.data,p.saving,p.message,act)}}
    // A previously visited question may have been reset from the console.
    p.data=null
    p.message=''
    spectrum.draw()
    refresh(p)
  }

  // The presenter console supplies a separate, private surface for controls.
  window.labPollControls=(container,scene)=>{
    const p=window.classHost&&live()?getPoll(scene):null
    if (p && control?.container===container && control.poll===p && container.contains(control.heading)) return
    control=null
    container.replaceChildren()
    if (!p) return
    const heading=node('h4','',p.lesson.prompt)
    const stats=node('p','small')
    stats.setAttribute('role','status')
    const tally=node('div','poll-private')
    const actions=node('div','poll-actions')
    const buttons={}
    for(const [action,name] of Object.entries({close:'Close & discuss',revote:'Open second vote',reveal:'Close & reveal',reset:'New poll'})) {
      const btn=buttons[action]=node('button','btn sm',name)
      btn.dataset.pollAction=action
      btn.onclick=()=>{
        if (action==='reset' && !confirm('Clear the displayed results and start a fresh vote for this question?')) return
        send(p,action)
      }
      actions.append(btn)
    }
    container.append(heading,stats,tally,actions)
    let previous=''
    control={container,poll:p,heading,draw(){
      const d=p.data
      setText(stats,p.message || status(d)+(d?.phase==='revealed'?' · Shared':' · Private'))
      buttons.close.hidden=d?.phase!=='open'
      buttons.revote.hidden=d?.phase!=='discuss'||d.round!==1
      buttons.reveal.hidden=!d||d.phase==='revealed'
      setText(buttons.reveal,d?.phase==='discuss'?'Reveal results':'Close & reveal')
      for(const btn of Object.values(buttons))btn.disabled=!d||!!p.saving
      const key=JSON.stringify(d?.counts)
      if (previous===key) return
      previous=key
      tally.replaceChildren()
      if (!d?.counts) return
      p.lesson.options.forEach((option,i)=>{
        const row=node('div','')
        row.append(node('span','',letter(i)+' · '+option),node('b','',d.counts.map(r=>r[i]).join(' → ')))
        tally.append(row)
      })
    }}
    control.draw()
    refresh(p)
  }

  function openPresentation(p) {
    if (presenter) return
    const dialog=node('dialog','poll-screen')
    dialog.setAttribute('aria-label',p.lesson.prompt)
    const bar=node('div','poll-top')
    const close=node('button','btn sm','Close')
    close.id='closePollResults'
    bar.append(node('strong','gc-tag','Satellite Lab · Class poll'),close)
    const body=node('div','poll-layout'), art=node('div','poll-poster')
    const photo=node('img','poll-photo')
    photo.alt=''
    photo.src=document.querySelector('#cards [data-scene="'+S.id+'"] img')?.src||'media/'+p.lesson.photo+'.jpg'
    art.append(photo)
    const content=node('div','poll-stage'), graph=node('div','poll-chart'), total=node('p','poll-total')
    const answer=node('details','poll-explanation')
    answer.append(node('summary','','Discuss the evidence'),node('p','',p.lesson.answer))
    content.append(bar,node('h2','poll-question',p.lesson.prompt),graph,total,answer)
    body.append(art,content)
    dialog.append(body)
    document.body.append(dialog)
    close.onclick=()=>dialog.close()
    dialog.onclose=()=>{
      dialog.remove()
      if (presenter?.dialog===dialog) presenter=null
    }
    const update=chart(p,graph,total,false)
    presenter={dialog,poll:p,scene:S.id,step:S.step,draw(){
      update()
      answer.hidden=live() && p.data?.phase!=='revealed'
      if(answer.hidden)answer.open=false
    }}
    presenter.draw()
    dialog.showModal()
  }

  return function renderClassPoll(){
    if (presenter && (presenter.scene!==S.id || presenter.step!==S.step)) presenter.dialog.close()
    if (mission && mission.scene!==S.id) {
      mission.inline=mission.root=mission.status=null
      mission=null
    }
    if (!missions[S.id] || S.id==='farms' || mission) return
    mission=getPoll(S.id)
    const root=byId('gcPoll')
    const message=byId('pollConnection')||node('p','small')
    message.id='pollConnection'
    message.setAttribute('role','status')
    byId('voteCount').after(message)
    mount(mission,root,byId('voteCount'),message)
    if (window.classHost && !byId('presentPollResults')) {
      const button=node('button','btn sm poll-present','Present poll')
      button.id='presentPollResults'
      button.setAttribute('aria-haspopup','dialog')
      button.onclick=()=>openPresentation(mission)
      root.before(button)
    }
  }
})()

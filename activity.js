// Classroom analytics. Defer until the lesson is initialized. The server records
// authentication, votes and saved labels separately. Never copy arbitrary DOM
// text, input strings, coordinates, link targets or error messages into events.
(() => {
  'use strict'
  const scenes = new Set(['farms','flood','fire','bloom','et','gravity','trees','rain','lhasa','drought','myplace'])
  const types = new Set([
    'page_open','page_hide','page_resume','step_view','tab_visibility',
    'navigation','control','choice','range','panel','link','form','image_mode',
    'timeline','map_inspect','map_zoom','globe_rotate','et_compare','stroke',
    'model_train','model_result','class_result','model_compare','model_stress',
    'video','client_error','load_error','events_dropped'
  ])
  const controlIDs = new Set([
    'gcOverlap','gcTie','gcNext','gcUnpin','forestExample','forestTracks','lhasaRain','qrDeck','closeCodes','printCodes','copyLesson','openVote',
    'collect','printViews','seeViews','tipLinks','stageJump','removeView',
    'swipeScenes','swipeRange','studyView','missionNav','missionFilter','comparePixels','nirDemo','dimLight','resetLight','jumpJobs','careerJob','careerStage','gcLearn','gcNasaOpen','naLoad','naPlus','naMinus','naCase','naDate',
    'geo','retry','together','waveIn','chR','chG','chB','redDemo','ixA','ixB',
    'vScore','vMine','thr','dBelow','dAbove','gcSource','gcRgb','gcCir','gcSwir',
    'gcGrid','gcReset','vLabels','vMap','clearLab','baseline','gcAlg','gcEqual',
    'stFew','stBad','stOff','kmBtn','checkBtn','home','next','again','back',
    'presentPollResults','closePollResults','classSignOut','openActivityLog','closeActivityLog',
    'refreshActivityLog','autoRefreshLog','exportActivityLog','amount','frameIndex','delay','etDepth','etArea','splitET','infoBee','infoViper'
  ])
  const options = new Set([
    ...controlIDs, ...scenes,
    'lin','rf','nn','few','bad','all','mine','wave','device','place','goal',
    'rgb','cir','swir','nat','edge','ndvi','water','burn','algae',
    'sun','radar','heat','soil','pace','before','after','play','pause','ended',
    'seeked','volumechange','ratechange','error','keyboard','drag','tap',
    'archive','optical','observation','explanation','poll','training','labels',
    'date','band','lens','index','instrument','model','layer','animal',
    'image','video','script','rejection','uncaught','map','form','panel',
    'show','hide','in','out','target','cancel','source','catalog','step','advice'
  ])
  const allowedFields = new Set([
    'control','option','target','action','algorithm','mode','source','class',
    'value','enabled','open','index','frame','visible','seconds','sampled','fit',
    'equal','single','pooled','singleFit','pooledFit','agreement','count','stress'
  ])
  function clean(detail) {
    const result = {}
    for (const [k, v] of Object.entries(detail || {})) {
      if (!allowedFields.has(k)) continue
      if (options.has(v) || typeof v === 'boolean' || v === null) result[k] = v
      if (Number.isFinite(v) && Math.abs(v) <= 1000000) result[k] = Math.round(v * 100) / 100
    }
    return result
  }
  function context() {
    const step = S.step
    const scene = step === 0 ? 'start' : scenes.has(S.id) ? S.id : 'end'
    return {scene, step}
  }

  // One stable ID per action, including when a request is retried after a lost
  // response. Keep pending records in memory only, scoped to this signed-in page.
  const queue = [], batchSize = 24, maxQueue = 192
  let activeCount = 0, inFlight = null, retry = 0, timer, lost = 0, expired = false, lastStatus
  function signal(status) {
    if (lastStatus === status) return
    lastStatus = status
    window.dispatchEvent(new CustomEvent('logstatus',{detail:status}))
  }
  function schedule(ms) {
    if (timer || inFlight || expired || !queue.length) return
    timer = setTimeout(flush, ms)
  }
  function record(type, detail = {}, where = context()) {
    if (expired || !types.has(type)) return
    if (queue.length >= maxQueue) {
      lost++
      signal('offline')
      return
    }
    const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), n=>n.toString(16).padStart(2,'0')).join('')
    queue.push({id,type,...where,detail:clean(detail),at:new Date().toISOString()})
    schedule(650)
  }
  window.logActivity = (type, detail) => record(type, detail)
  async function send(events) {
    const controller = new AbortController()
    const timeout = setTimeout(()=>controller.abort(), 12000)
    try {
      return await fetch('/api/events',{
        method:'POST', headers:{'Content-Type':'application/json','X-Classroom':'1'},
        credentials:'same-origin', referrerPolicy:'no-referrer', keepalive:true,
        body:JSON.stringify({events}), signal:controller.signal
      })
    } finally { clearTimeout(timeout) }
  }
  async function flush() {
    clearTimeout(timer)
    timer = null
    if (inFlight || expired || !queue.length) return
    const batch = queue.slice(0,batchSize)
    activeCount=batch.length
    try {
      inFlight = send(batch)
      const response = await inFlight
      if (response.status === 401 || response.status === 403 || response.redirected) {
        expired = true
        queue.length = 0
        signal('offline')
        return
      }
      if (!response.ok) throw Error()
      queue.splice(0,batch.length)
      retry = 0
      if (lost) {
        record('events_dropped',{count:lost})
        lost = 0
      }
      signal('ok')
    } catch {
      retry = Math.min(30000, retry ? retry*2 : 1000)
      signal('offline')
    } finally {
      inFlight = null
      schedule(retry || 100)
    }
  }
  // On sign-out, give outstanding writes a chance to finish before the
  // session ends. A network outage must never prevent a user signing out.
  window.flushClassActivity = async () => {
    const drain = async () => {
      while (queue.length && !expired) {
        if (inFlight) await inFlight.catch(()=>{})
        else await flush()
        if (retry) break
      }
    }
    await Promise.race([drain(),new Promise(resolve=>setTimeout(resolve,1500))])
  }
  window.addEventListener('online',flush)
  window.addEventListener('pagehide',()=>{
    record('page_hide')
    // Requests in flight already have keepalive. Drain the remaining tail
    // without awaiting navigation or depending on a timer after pagehide.
    const tail = queue.slice(inFlight ? activeCount : 0)
    let bytes = 0
    for (let i=0; i<tail.length; i+=batchSize) {
      const batch = tail.slice(i,i+batchSize)
      bytes += JSON.stringify(batch).length + 20
      if (bytes > 53000) break
      send(batch).catch(()=>signal('offline'))
    }
  })
  window.addEventListener('pageshow',e=>{if(e.persisted){record('page_resume');flush()}})
  document.addEventListener('visibilitychange',()=>{
    record('tab_visibility',{visible:!document.hidden})
    if (document.hidden) flush()
  })

  const byID = id=>document.getElementById(id)
  let page = ''
  function stepChanged() {
    const {scene,step} = context(), key = scene+'/'+step
    if (key === page) return
    page = key
    record('step_view')
  }
  // Observing the current step covers direct links, change of mission at
  // the same step, browser navigation, and asynchronously loaded places.
  new MutationObserver(stepChanged).observe(document.querySelector('.steps'),{
    subtree:true, attributes:true, attributeFilter:['aria-current']
  })
  const trained = new WeakSet()
  new MutationObserver(()=>{
    if (S.training) return
    for (const [models,stress] of [[S.models,null],[S.stress?.models,S.stress?.type]]) {
      for (const [algorithm,model] of Object.entries(models || {})) {
        if (!model || trained.has(model)) continue
        trained.add(model)
        record('model_result',{algorithm,stress,fit:model.fit,sampled:model.n})
      }
    }
  }).observe(byID('trainBtn'),{childList:true})
  new MutationObserver(()=>{
    if (!byID('fail').hidden) record('load_error',{target:'map'})
  }).observe(byID('fail'),{attributes:true,attributeFilter:['hidden']})

  function click(event) {
    const el = event.target.closest('button,a,summary,[data-b],#waveSvg')
    if (!el || el.disabled || el.hasAttribute('data-vote')) return
    const {id,dataset:d} = el
    if (el.tagName==='SUMMARY') {
      const node=el.parentElement
      record('panel',{target:node.id==='reveal'?'explanation':node.closest('#evidence')?'video':'panel',
        index:[...document.querySelectorAll('details')].indexOf(node),open:!node.open})
      return
    }
    if (el.matches('a')) {
      if (el.hasAttribute('download')) return
      const section = el.closest('#evidence,#joinPoll,#joinLabels,#gcNasaLab,article,section,footer')
      if (section) record('link',{index:[...section.querySelectorAll('a')].indexOf(el),
        target:el.closest('#joinPoll')?'poll':el.closest('#joinLabels')?'labels':
          el.closest('#gcNasaLab')?'archive':'source'})
      return
    }
    if (d.go !== undefined) return record('navigation',{target:+d.go})
    if (d.scene) return record('navigation',{target:d.scene})
    if (id==='home'||id==='back'||id==='next'||id==='again'||id==='together')
      return record('navigation',{control:id})
    if (id==='waveSvg') return record('control',{control:'wave'})
    if (d.show) return record('image_mode',{control:'animal',value:+d.nm})
    if (el.matches('.ibtn')) return record('panel',{control:el.getAttribute('aria-controls'),open:el.getAttribute('aria-expanded')!=='true'})
    if (el.matches('.dev')) return record('choice',{control:'device',index:+d.i})
    if (el.closest('#hits')) return record('choice',{control:'place'})
    if (d.choice !== undefined) return record('choice',{control:'layer',index:+d.choice})
    if (d.b !== undefined) return record('choice',{control:'band',value:+d.b})
    if (d.c !== undefined) return record('choice',{control:'labels',class:+d.c})
    for (const [key,control] of [['mode','archive'],['lens','lens'],['ix','index'],['eye','instrument'],['w','date'],['kind','model']]) {
      if (d[key]) return record('choice',{control,option:d[key]})
    }
    if (id==='runFrames') return record('timeline',{action:observation?.timer?'pause':'play',frame:+byID('frameIndex').value})
    if (id==='gcCompare') return record('model_compare',{mode:'training',algorithm:byID('gcAlg').value,equal:byID('gcEqual').checked})
    if (id==='cmpBtn') return record('model_compare',{mode:'all'})
    if (id==='trainBtn') return record('model_train',{algorithm:S.kind})
    if (['stFew','stBad','stOff'].includes(id)) return record('model_stress',{control:id})
    if (id==='zIn'||id==='zOut') return record('map_zoom',{action:id==='zOut'?'out':S.zoomPick?'cancel':'in'})
    if (controlIDs.has(id)) return record('control',{control:id})
    // Buttons with inline navigation are covered by step_view. Log the
    // standalone NDVI shortcut, without reading executable attributes.
    if (el.closest('[data-step="3"] .gc-panel')) record('choice',{control:'index',option:'ndvi'})
  }
  document.addEventListener('click',click,true)
  document.addEventListener('auxclick',event=>{if(event.button===1) click(event)})
  document.addEventListener('change',event=>{
    const el=event.target, id=el.id
    if (!controlIDs.has(id)) return
    if (el.type==='range') record('range',{control:id,value:el.valueAsNumber})
    if (el.type==='checkbox') record('control',{control:id,enabled:el.checked})
    if (el.tagName==='SELECT') {
      // Never include a participant identifier or a place name.
      if (id==='baseline') record('choice',{control:id})
      else if (id==='gcAlg'||id==='gcSource') record('choice',{control:id,option:el.value})
      else record('choice',{control:id,index:el.selectedIndex})
    }
  })
  document.addEventListener('submit',e=>{
    if (e.target.id==='placeForm') record('form',{target:'place'})
    if (e.target.id==='chaseForm') record('form',{target:'goal'})
  })
  // Sample a gesture only when it completes. Screen coordinates are used
  // transiently to distinguish taps from drags and never leave the browser.
  let gesture
  document.addEventListener('pointerdown',e=>{
    const el=e.target.closest('#view,#obsCanvas,#naCanvas,#compareET')
    if (!e.isPrimary || !el) return
    gesture={id:el.id,pointer:e.pointerId,x:e.clientX,y:e.clientY,zoom:S.zoomPick,where:context()}
  },true)
  function finishGesture(e) {
    const g=gesture
    if (!g || e.pointerId!==g.pointer) return
    gesture=null
    if (e.type==='pointercancel') return
    const drag=Math.hypot(e.clientX-g.x,e.clientY-g.y)>=4
    if (g.id==='compareET') return record('et_compare',{action:drag?'drag':'tap',value:+byID('splitET')?.value},g.where)
    if (g.id==='view'&&g.zoom) return record('map_zoom',{action:'target'},g.where)
    if (g.id==='view'&&g.where.step===4) {
      // The shared server records accepted labels. Only local maps need this extra event.
      if (g.where.scene==='myplace') record('stroke',{class:S.cls},g.where)
      return
    }
    if (g.id==='obsCanvas'&&g.where.scene==='gravity'&&drag) return record('globe_rotate',{action:'drag'},g.where)
    record('map_inspect',{target:g.id==='obsCanvas'?'observation':g.id==='naCanvas'?'archive':'optical'},g.where)
  }
  document.addEventListener('pointerup',finishGesture,true)
  document.addEventListener('pointercancel',finishGesture,true)
  document.addEventListener('keydown',e=>{
    if(e.repeat)return
    if(e.target.id==='obsCanvas'&&S.id==='gravity'&&e.key.startsWith('Arrow'))record('globe_rotate',{action:'keyboard'})
    if(e.target.matches('[data-b]')&&['Enter',' '].includes(e.key))record('choice',{control:'band',value:+e.target.dataset.b})
  })
  for (const action of ['play','pause','ended','seeked','ratechange','error']) {
    document.addEventListener(action,e=>{
      if (e.target.tagName==='VIDEO') record('video',{action,seconds:Math.floor(e.target.currentTime)})
    },true)
  }
  window.addEventListener('error',()=>record('client_error',{target:'uncaught'}))
  window.addEventListener('unhandledrejection',()=>record('client_error',{target:'rejection'}))
  record('page_open')
  stepChanged()
})()

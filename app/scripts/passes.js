// The server decides access. Recheck even on pages without a live poll.
(() => {
  'use strict'
  if (!window.classRole) return
  const checkSession = async () => {
    if (document.hidden) return
    try {
      const r = await fetch('/api/me',{cache:'no-store'})
      if (r.status===401 || (r.ok && (await r.json()).role !== window.classRole)) location.reload()
    } catch { /* Existing sync controls report connectivity. */ }
  }
  setInterval(checkSession, 20000)
  document.addEventListener('visibilitychange',checkSession)
  if (window.classRole!=='owner') return

  const open = document.createElement('button')
  open.type='button'
  open.className='btn sm'
  open.textContent='Invite people'
  open.setAttribute('aria-haspopup','dialog')
  document.querySelector('.class-tools').before(open)
  const dialog = document.createElement('dialog')
  dialog.className='password-desk'
  dialog.setAttribute('aria-labelledby','passTitle')
  dialog.innerHTML=`
    <header><h2 id="passTitle">Invite people</h2><button class="btn sm" id="passClose">Close</button></header>
    <details id="loginAlerts">
      <summary>Sign-in alerts</summary>
      <p>Last 50 blocks in 30 days. A network ID can represent several people on shared Wi-Fi. Each block lasts 10 minutes.</p>
      <div aria-live="polite">Checking for sign-in alerts…</div>
    </details>
    <p>Share the link and send the code privately.</p>
    <form>
      <label>Access
        <select id="audience"><option value="once">One sign-in</option><option value="many" selected>Group · multiple sign-ins</option></select>
      </label>
      <label>Valid for
        <select id="duration"><option value="15">15 minutes</option><option value="60">1 hour</option><option value="120" selected>2 hours</option><option value="1440">1 day</option><option value="10080">7 days</option></select>
      </label>
      <button class="btn go" type="submit">Create code</button>
    </form>

    <section hidden id="issued">
      <b>Your four-digit code</b>
      <div><code></code><button class="btn sm" id="passCopy">Copy</button></div>
      <p></p>
    </section>
    <section class="map-invite">
      <label for="mapMission">Where should they start?</label>
      <div>
        <select id="mapMission">
          <option value="">Start page</option><option value="farms">Agriculture</option>
          <option value="flood">Floods</option>
          <option value="fire">Wildfire</option>
        </select>
        <button type="button" class="btn sm" id="mapCopy">Copy link</button>
      </div>
      <input readonly id="mapInvite" aria-label="Satellite Lab link without password">
      <div id="inviteQR" style="display:block;width:min(100%,240px);margin:12px auto"></div>
      <p>Scan or open the link, then enter the four-digit code.</p>
    </section>
    <p role="status"></p>
    <details><summary>Manage codes</summary><p>Sessions last up to 12 hours. Revoke a code to end access immediately.</p><header><button id="passRefresh" class="btn sm">Refresh</button></header>
    <ul></ul></details>`
  document.body.append(dialog)
  const find = s=>dialog.querySelector(s)
  const status=find('[role=status]'), issued=find('#issued'), code=find('code'), form=find('form')
  const expires=p=>new Date(p.expires).toLocaleString([], {month:'short', day:'numeric',hour:'numeric',minute:'2-digit'})
  const label=p=>(p.oneUse?'One sign-in':'Group')+' · '+p.id.slice(0,6)+' · Expires '+expires(p)
  const alerts=find('#loginAlerts'), historyBox=alerts.querySelector('div')
  const date=ms=>new Date(ms).toLocaleString([], {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
  let seen=0, newest=0, checking=false
  try{seen=Number(localStorage.getItem('lab.lastBlock'))||0}catch{}
  function acknowledge(){
    if(!dialog.open||!alerts.open||!newest)return
    seen=newest
    try{localStorage.setItem('lab.lastBlock',String(seen))}catch{}
    open.textContent='Invite people'
  }
  alerts.ontoggle=acknowledge
  async function refreshAlerts(){
    if(document.hidden||checking)return
    checking=true
    try{
      const response=await fetch('/api/login-alerts',{cache:'no-store',signal:AbortSignal.timeout(15000)})
      if(!response.ok)throw Error()
      const {alerts:rows}=await response.json()
      newest=rows[0]?.id||0
      const unread=rows.filter(r=>r.id>seen).length
      open.textContent=unread?'Invite people · '+unread+' alert'+(unread===1?'':'s'):'Invite people'
      alerts.querySelector('summary').textContent='Sign-in alerts ('+rows.length+')'
      historyBox.replaceChildren()
      if(!rows.length)historyBox.textContent='No recent blocks.'
      for(const row of rows){
        const p=document.createElement('p')
        p.textContent=date(row.at)+' · '+row.kind+' · '+row.failures+' failures · Network '+row.source+
          (row.until>Date.now()?' · Blocked until '+date(row.until):' · Block expired')
        historyBox.append(p)
      }
      acknowledge()
    }catch{historyBox.textContent='Could not load sign-in alerts. Reopen to retry.'}
    finally{checking=false}
  }
  refreshAlerts()
  setInterval(refreshAlerts,20000)
  document.addEventListener('visibilitychange',refreshAlerts)
  let generation=0, busy=false
  function forget(){
    code.textContent=''
    issued.hidden=true
    delete issued.dataset.id
    find('#passCopy').textContent='Copy'
  }
  async function api(route,body) {
    const response=await fetch('/api/passes'+route,{cache:'no-store',signal:AbortSignal.timeout(15000),
      ...(body?{method:'POST',headers:{'Content-Type':'application/json','X-Classroom':'1'},body:JSON.stringify(body)}:{})})
    if(response.status===401)location.reload()
    if(!response.ok)throw Error()
    return response.json()
  }
  async function render(g){
    const {passes}=await api('')
    if(g!==generation)return
    const list=find('ul')
    list.replaceChildren()
    const active=passes.filter(p=>!p.revoked && Date.parse(p.expires)>Date.now())
    if(!active.length)list.textContent='No active codes.'
    if(!active.some(p=>p.id===issued.dataset.id))forget()
    for(const p of active){
      const li=document.createElement('li'), button=document.createElement('button')
      button.className='btn sm'
      button.textContent='Revoke'
      button.onclick=()=>{
        if(!confirm('End all sessions for '+label(p)+'?'))return
        run(async g=>{
          await api('/revoke',{id:p.id})
          if(g!==generation)return
          if(issued.dataset.id===p.id)forget()
          status.textContent='Access revoked.'
        })
      }
      const count=p.oneUse?(p.uses?'Used':'Unused'):p.uses+' sign-in'+(p.uses===1?'':'s')
      li.append(label(p)+' · '+count,button)
      list.append(li)
    }
  }
  async function run(action){
    if(busy)return
    const g=generation
    busy=true
    status.textContent=''
    form.querySelector('button').disabled=true
    try{
      if(action)await action(g)
      if(g===generation)await render(g)
    }catch{
      if(g===generation)status.textContent='Could not confirm the update. Refresh the list before trying again.'
    }finally{
      if(g===generation){form.querySelector('button').disabled=false;busy=false}
    }
  }
  form.onsubmit=e=>{
    e.preventDefault()
    run(async g=>{
      forget()
      const result=await api('',{minutes:+find('#duration').value,oneUse:find('#audience').value==='once'})
      if(g!==generation || !dialog.open)return
      code.textContent=result.password
      issued.dataset.id=result.pass.id
      find('#issued p').textContent=label(result.pass)
      issued.hidden=false
    })
  }
  find('#passCopy').onclick=async()=>{
    try{await navigator.clipboard.writeText(code.textContent);find('#passCopy').textContent='Copied'}
    catch{status.textContent='Select the password and copy it manually.'}
  }
  const mapLink=find('#mapInvite'), mission=find('#mapMission'), copyMap=find('#mapCopy')
  function updateLink(){
    mapLink.value=(window.rehearsalOrigin||location.origin).replace(/\/$/,'')+'/' + (mission.value?'#'+mission.value+'/4':'')
    const holder=find('#inviteQR')
    holder.replaceChildren()
    if(typeof qrcode==='function'){
      const qr=qrcode(0,'M')
      qr.addData(mapLink.value)
      qr.make()
      holder.innerHTML=qr.createSvgTag(7,28)
      const svg=holder.querySelector('svg')
      svg.style.cssText='display:block;width:100%;height:auto;background:white'
      svg.setAttribute('role','img')
      svg.setAttribute('aria-label','Scan to open Satellite Lab')
    }
    copyMap.textContent='Copy link'
  }
  mission.onchange=updateLink
  copyMap.onclick=async()=>{
    const url=mapLink.value
    try{
      await navigator.clipboard.writeText(url)
      if(mapLink.value===url)copyMap.textContent='Link copied'
    }catch{
      mapLink.focus();mapLink.select()
      status.textContent='Copy the selected map link manually.'
    }
  }
  find('#passClose').onclick=()=>dialog.close()
  find('#passRefresh').onclick=()=>run()
  dialog.onclose=()=>{generation++;busy=false;forget();find('ul').replaceChildren()}
  open.onclick=()=>{
    alerts.open=newest>seen
    refreshAlerts()
    mission.value=''
    updateLink();dialog.showModal();run()
  }
})()

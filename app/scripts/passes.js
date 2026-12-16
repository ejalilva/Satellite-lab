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
  open.textContent='Guest passwords'
  open.setAttribute('aria-haspopup','dialog')
  document.querySelector('#openActivityLog').before(open)
  const dialog = document.createElement('dialog')
  dialog.className='password-desk'
  dialog.setAttribute('aria-labelledby','passTitle')
  dialog.innerHTML=`
    <header><h2 id="passTitle">Guest passwords</h2><button class="btn sm" id="passClose">Close</button></header>
    <p>Guests can vote and label maps. Keep this window off the projector.</p>
    <form>
      <label>Who can join?
        <select id="audience"><option value="once">One guest · one sign-in</option><option value="many">Class · multiple sign-ins</option></select>
      </label>
      <label>Valid for
        <select id="duration"><option value="15">15 minutes</option><option value="60">1 hour</option><option value="120" selected>2 hours</option><option value="1440">1 day</option><option value="10080">7 days</option></select>
      </label>
      <button class="btn go" type="submit">Create password</button>
    </form>
    <p>Sessions end at expiry, at revocation or after 12 hours, whichever comes first.</p>
    <section hidden id="issued">
      <b>Copy now. This password is shown only once.</b>
      <div><code></code><button class="btn sm" id="passCopy">Copy</button></div>
      <p></p>
    </section>
    <section class="map-invite">
      <label for="mapMission">Share a classification map</label>
      <div>
        <select id="mapMission">
          <option value="farms">Agriculture</option>
          <option value="flood">Floods</option>
          <option value="fire">Wildfire</option>
        </select>
        <button type="button" class="btn sm" id="mapCopy">Copy map link</button>
      </div>
      <input readonly id="mapInvite" aria-label="Map link without password">
      <p>Send the link and password separately. Choose <strong>Class</strong> above for multiple testers. Everyone in this classroom shares each map.</p>
    </section>
    <p role="status"></p>
    <header><h3>Current passwords</h3><button id="passRefresh" class="btn sm">Refresh</button></header>
    <ul></ul>`
  document.body.append(dialog)
  const find = s=>dialog.querySelector(s)
  const status=find('[role=status]'), issued=find('#issued'), code=find('code'), form=find('form')
  const expires=p=>new Date(p.expires).toLocaleString([], {month:'short', day:'numeric',hour:'numeric',minute:'2-digit'})
  const label=p=>(p.oneUse?'One guest':'Class')+' · '+p.id.slice(0,6)+' · Expires '+expires(p)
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
    if(!active.length)list.textContent='No current passwords.'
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
    mapLink.value=new URL('/#'+mission.value+'/4',location.origin).href
    copyMap.textContent='Copy map link'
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
    if(typeof S!=='undefined'&&['farms','flood','fire'].includes(S.id))mission.value=S.id
    updateLink();dialog.showModal();run()
  }
})()

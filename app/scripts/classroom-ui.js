// Only the authenticated server supplies a role. The server separately authorizes every request.
(() => {
  'use strict'
  const role = window.classRole
  const label = {owner:'Presenter',host:'Presenter',student:'Student'}[role]
  if (!label) return

  function create(tag, cls, text) {
    const el = document.createElement(tag)
    el.className = cls
    if (text !== undefined) el.textContent = text
    return el
  }
  function action(id, text) {
    const el = create('button','btn sm',text)
    el.id = id
    el.type = 'button'
    return el
  }
  const bar = create('div', 'class-session wrap')
  const logStatus = create('span', 'class-status')
  const error = create('span', 'class-error')
  logStatus.setAttribute('role','status')
  error.setAttribute('role','alert')
  const signOut = action('classSignOut','Sign out')
  bar.append(create('strong', 'class-role',label),logStatus,error)
  if (role === 'owner') mountLog()
  bar.append(signOut)
  document.querySelector('header.top').after(bar)
  window.addEventListener('logstatus',event => {
    const offline = event.detail === 'offline'
    logStatus.classList.toggle('class-error',offline)
    logStatus.textContent = offline ? 'Activity log offline. Check your connection or sign in again.' : ''
  })
  signOut.onclick = async () => {
    error.textContent = ''
    signOut.disabled = true
    signOut.textContent = 'Signing out…'
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15000)
    try {
      // Give the final controls a chance to sync, even on a shared computer.
      await Promise.race([Promise.resolve().then(() => window.flushClassActivity?.()).catch(()=>{}),
        new Promise(resolve => setTimeout(resolve,2200))])
      const result = await fetch('/api/logout', {
        method:'POST', credentials:'same-origin', headers:{'X-Classroom':'1'},
        cache:'no-store', redirect:'error', signal:controller.signal
      })
      if (!result.ok && result.status !== 401) throw Error()
      location.reload()
    } catch {
      error.textContent = 'Sign-out unconfirmed. Check your connection and try again.'
      signOut.disabled = false
      signOut.textContent = 'Sign out'
    } finally {clearTimeout(timeout)}
  }
  // Never restore a stale signed-in page directly from browser history.
  window.addEventListener('pageshow',event => {if (event.persisted) location.reload()})

  function mountLog() {
    const open = action('openActivityLog','Activity log')
    open.setAttribute('aria-haspopup','dialog')
    const more=create('details','class-tools')
    more.append(create('summary','','More'),open)
    bar.append(more)
    const modal = create('dialog','class-log')
    const top = create('div','class-log-top')
    const title = create('h2','','Activity log')
    title.id = 'classLogHeading'
    modal.setAttribute('aria-labelledby',title.id)
    const close = action('closeActivityLog','Close')
    top.append(title,close)
    const actions = create('div','class-log-actions')
    const refresh = action('refreshActivityLog','Refresh')
    const autoLabel = create('label','')
    const auto = create('input','')
    auto.type = 'checkbox'
    auto.id = 'autoRefreshLog'
    auto.checked = true
    autoLabel.append(auto,' Refresh every 10 seconds')
    const download = create('a','btn sm go','Download all · JSON')
    download.id = 'exportActivityLog'
    download.href = '/api/export'
    download.download = 'satellite-lab-activity.json'
    actions.append(refresh,autoLabel,download)
    const status = create('p','class-log-status')
    status.setAttribute('role','status')
    const viewport = create('div','class-log-scroll')
    viewport.tabIndex = 0
    viewport.setAttribute('role','region')
    viewport.setAttribute('aria-label','Recent classroom activity')
    const table = create('table','')
    const header = table.createTHead().insertRow()
    for (const col of ['Time · local','Participant','Activity','Mission','Step','Details']) {
      const cell = create('th','',col)
      cell.scope = 'col'
      header.append(cell)
    }
    const body = table.createTBody()
    viewport.append(table)
    modal.append(top,create('p','class-log-note','Latest 100 events · The download includes the full 30-day history.'),actions,status,viewport)
    document.body.append(modal)
    const stamp = new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'})
    const friendly = value => String(value ?? '—').replaceAll('_',' ')
    const scenes = {rain:'IMERG',gravity:'GRACE',trees:'GEDI',bloom:'PACE',et:'OpenET',farms:'Agriculture',flood:'Flood',fire:'Wildfire',myplace:'My place'}
    function render(events) {
      const rows = document.createDocumentFragment()
      for (const item of events) {
        const date = new Date(item.ts)
        const detail = Object.entries(item.detail || {}).map(([key,v]) =>
          friendly(key) + ' ' + (typeof v === 'object' ? JSON.stringify(v) : friendly(v))).join(' · ')
        const values = [Number.isFinite(+date) ? stamp.format(date) : '—', item.person,
          friendly(item.type), scenes[item.scene] || friendly(item.scene), item.step, detail]
        const row = create('tr','')
        values.forEach(value => row.insertCell().textContent = value === '' ? '—' : String(value ?? '—'))
        rows.append(row)
      }
      body.replaceChildren(rows)
    }
    let timer, pending
    function schedule() {
      clearTimeout(timer)
      if (modal.open && auto.checked && !document.hidden) timer = setTimeout(update,10000)
    }
    async function update() {
      if (pending || !modal.open) return
      clearTimeout(timer)
      const current = new AbortController()
      pending = current
      const timeout = setTimeout(() => current.abort(),12000)
      refresh.disabled = true
      try {
        const response = await fetch('/api/log?limit=100', {
          credentials:'same-origin', headers:{'X-Classroom':'1'}, cache:'no-store',
          signal:current.signal, redirect:'error'
        })
        if (current !== pending) return
        if (response.status === 401 || response.status === 403) {
          body.replaceChildren()
          auto.checked = false
          throw Error()
        }
        if (!response.ok) throw Error()
        const {events} = await response.json()
        if (current !== pending) return
        if (!Array.isArray(events)) throw Error()
        render(events)
        status.classList.remove('class-error')
        status.textContent = events.length ? events.length + (events.length === 1 ? ' event' : ' events') +
          ' · Updated ' + new Date().toLocaleTimeString() : 'No activity recorded yet.'
      } catch {
        if (current === pending) {
          status.classList.add('class-error')
          status.textContent = 'Unable to refresh. Check your connection or sign in again.'
        }
      } finally {
        clearTimeout(timeout)
        if (current === pending) {
          pending = null
          refresh.disabled = false
          schedule()
        }
      }
    }
    open.onclick = () => {
      status.textContent = 'Loading activity…'
      modal.showModal()
      update()
    }
    close.onclick = () => modal.close()
    modal.onclose = () => {
      clearTimeout(timer)
      pending?.abort()
      pending = null
      body.replaceChildren()
      refresh.disabled = false
    }
    refresh.onclick = update
    auto.onchange = schedule
    document.addEventListener('visibilitychange',schedule)
  }
})()

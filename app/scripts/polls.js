// One dot per participant's current response. Keys stay in memory, off the projector.
window.renderClassPoll = (() => {
  let mission, inline, presenter, hostButton

  function node(tag, cls, text) {
    const el = document.createElement(tag)
    el.className = cls
    if (text !== undefined) el.textContent = text
    return el
  }

  function setText(el, value) {
    if (el.textContent !== value) el.textContent = value
  }

  function buildChart(root, totals, options, interactive, identity = () => GC.who) {
    const dots = new Map()
    const rows = options.map((option, i) => {
      const row = node(interactive ? 'button' : 'div', 'poll-option')
      const count = node('b', 'poll-number')
      const percent = node('span', 'poll-percent')
      const pile = node('span', 'poll-dots')
      const letter = node('span', 'poll-letter', String.fromCharCode(65 + i))
      if (interactive) {
        row.type = 'button'
        row.dataset.vote = i
      } else {
        row.setAttribute('role', 'group')
      }
      pile.setAttribute('aria-hidden', 'true')
      row.append(letter, node('span', 'poll-answer', option), count, percent, pile)
      return {row, count, percent, pile, option}
    })
    root.replaceChildren(...rows.map(({row}) => row))
    root.setAttribute('role', 'group')
    root.setAttribute('aria-label', interactive ? 'Choose your answer' : 'Class results')
    totals.setAttribute('role', 'status')
    totals.setAttribute('aria-atomic', 'true')
    return votes => {
      // Keep buttons and existing dots in place so updates preserve keyboard focus.
      for (const [id, dot] of dots) {
        if (!votes.has(id)) {
          dot.remove()
          dots.delete(id)
        }
      }
      for (const [id, choice] of votes) {
        const dot = dots.get(id) || node('i', 'poll-dot')
        const pile = rows[choice].pile
        if (dot.parentElement !== pile) {
          pile.append(dot)
          dots.set(id, dot)
        }
      }
      const summaries = []
      rows.forEach(({row, count, percent, pile, option}, i) => {
        const n = pile.childElementCount
        const share = (votes.size ? Math.round(n * 100 / votes.size) : 0) + '%'
        setText(count, String(n))
        setText(percent, share)
        const label = option + ', ' + n + (n === 1 ? ' vote' : ' votes') + ', ' + share
        row.setAttribute('aria-label', label)
        if (interactive) {
          row.setAttribute('aria-pressed', String(votes.get(identity()) === i))
        }
        summaries.push(label)
      })
      const total = votes.size + (votes.size === 1 ? ' response' : ' responses')
      const note = interactive && votes.has(identity()) ? ' · Change your vote anytime' : ''
      const summary = summaries.join('. ')
      if (totals.dataset.summary !== summary) {
        totals.replaceChildren(document.createTextNode(total + ' · One dot per vote'),
          node('span', 'poll-sr', '. ' + summary))
        totals.dataset.summary = summary
      }
      if (interactive) {
        let hint = totals.querySelector('.poll-hint')
        if (!hint) {
          hint = node('span', 'poll-hint')
          totals.append(hint)
        }
        setText(hint, note)
      }
    }
  }

  // The opening question has its own participants, independent of the active map.
  document.addEventListener('DOMContentLoaded', () => {
    const root = document.getElementById('leafPoll')
    if (!root) return
    const status = document.getElementById('leafStatus')
    const url = '/class?scene=leaf'
    const live = typeof classroomAPI === 'function'
    const votes = new Map()
    let me = live ? null : 'local', cursor = 0, saving = false
    const chart = buildChart(root, document.getElementById('leafTotal'), [
      'Because it’s green. Next question!',
      'It absorbs mostly green light.',
      'It reflects more green light.'
    ], true, () => me)
    const draw = () => {
      chart(votes)
      for (const button of root.querySelectorAll('button')) button.disabled = !me || saving
    }
    draw()
    root.onclick = async event => {
      const button = event.target.closest('[data-vote]')
      if (!button || !me || saving) return
      const vote = Number(button.dataset.vote)
      saving = true
      draw()
      try {
        if (live) await submit(url, {action:'vote', vote})
        votes.set(me, vote)
        status.textContent = live ? '' : 'Practice vote on this device'
      } catch {
        status.textContent = 'Vote unconfirmed. Please try again.'
      } finally {
        saving = false
        draw()
      }
    }
    if (!live) return
    async function refresh() {
      if (!document.hidden && !document.getElementById('pick').hidden && !saving) {
        try {
          if (!me) {
            const person = await submit(url, {action:'join'})
            me = person.id
            if (person.vote != null) votes.set(me, person.vote)
            draw()
          }
          const patch = await classroomAPI(url+'&since='+cursor)
          for (const person of patch.people) {
            if (person.id !== me && person.vote != null) votes.set(person.id, person.vote)
          }
          cursor = patch.cursor
          if (status.textContent.startsWith('Connecting')) status.textContent = ''
          if (patch.people.length) draw()
        } catch {
          status.textContent = 'Connecting to the class…'
        }
      }
      setTimeout(refresh, 2200)
    }
    refresh()
  }, {once:true})

  function openPresentation(lesson) {
    if (presenter) return
    const dialog = node('dialog', 'poll-screen')
    const bar = node('div', 'poll-top')
    const close = node('button', 'btn sm', 'Close')
    close.type = 'button'
    close.id = 'closePollResults'
    bar.append(node('strong', 'gc-tag', 'Satellite Lab · Class poll'), close)
    const question = node('h2', 'poll-question', lesson.prompt)
    question.id = 'pollQuestion'
    dialog.setAttribute('aria-labelledby', question.id)
    const body = node('div', 'poll-layout')
    const chart = node('div', 'poll-chart')
    const totals = node('p', 'poll-total')
    const art = node('div','poll-poster')
    const photo = node('img','poll-photo')
    photo.alt = ''
    photo.src = document.querySelector('#cards [data-scene="'+S.id+'"] img').src
    art.append(photo)
    body.append(art)
    const code = document.querySelector('#joinPoll svg, #joinPoll img, #joinPoll canvas')
    if (code) {
      const qr = node('div', 'poll-qr')
      const copy = code.cloneNode(true)
      if (code.tagName === 'CANVAS') copy.getContext('2d').drawImage(code, 0, 0)
      copy.setAttribute('aria-hidden', 'true')
      qr.append(copy, node('strong', '', 'Scan to vote'))
      qr.append(node('small','',joiningHint()))
      art.append(qr)
    } else art.append(node('strong','poll-local','Individual preview · Live QR codes are in the classroom'))
    const content=node('div','poll-stage')
    const row=node('div','poll-bottom')
    const show=node('button','btn sm','Reveal answer')
    show.type='button'
    const answer=node('p','poll-explanation',lesson.answer)
    answer.hidden=true
    show.setAttribute('aria-expanded','false')
    show.onclick=()=>{
      answer.hidden=!answer.hidden
      show.textContent=answer.hidden?'Reveal answer':'Hide answer'
      show.setAttribute('aria-expanded',String(!answer.hidden))
      if(!answer.hidden)answer.scrollIntoView({block:'nearest'})
      window.logActivity?.('panel',{target:'explanation',open:!answer.hidden})
    }
    row.append(totals,show)
    content.append(bar,question,chart,row,answer)
    body.append(content)
    dialog.append(body)
    document.body.append(dialog)
    close.onclick = () => dialog.close()
    dialog.onclose = () => {
      dialog.remove()
      if (presenter?.dialog === dialog) presenter = null
    }
    presenter = {dialog, update: buildChart(chart, totals, lesson.options, false)}
    window.renderClassPoll()
    dialog.showModal()
  }

  return function renderClassPoll() {
    const lesson = missions[S.id]
    if (presenter && (!lesson || mission !== lesson || window.classHost !== true)) {
      presenter.dialog.close()
      presenter = null
    }
    if (!lesson) return
    const root = document.getElementById('gcPoll')
    const totals = document.getElementById('voteCount')
    if (mission !== lesson) {
      mission = lesson
      inline = buildChart(root, totals, lesson.options, true)
    }
    if (window.classHost === true && !hostButton) {
      hostButton = node('button', 'btn sm poll-present', 'Present results')
      hostButton.type = 'button'
      hostButton.id = 'presentPollResults'
      hostButton.setAttribute('aria-haspopup', 'dialog')
      hostButton.onclick = () => openPresentation(mission)
      root.before(hostButton)
    }
    if (hostButton) hostButton.hidden = window.classHost !== true

    const votes = new Map(Object.entries(GC.votes).filter(([, i]) =>
      Number.isInteger(i) && i >= 0 && i < lesson.options.length))
    inline(votes)
    presenter?.update(votes)
  }
})()

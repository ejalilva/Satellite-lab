// Build the QR locally. Only an activity address goes on the projector.
function studentOrigin(){return window.rehearsalOrigin||location.origin}
function joiningHint(){
  const {hostname}=new URL(studentOrigin())
  if(['localhost','127.0.0.1','[::1]'].includes(hostname))return 'This computer only · Run node rehearse.mjs for phone testing.'
  return window.rehearsalOrigin?'Same Wi-Fi · Enter the guest password':'Scan and enter the guest password'
}
function activityCode(id,step){
  const target=new URL('/',studentOrigin())
  if(step)target.hash=id+'/'+step+(step===1?'/vote':'')
  const qr=qrcode(0,'M')
  qr.addData(target.href)
  qr.make()
  const a=document.createElement('a')
  a.href=target.href
  a.target='_blank'
  a.rel='noreferrer'
  a.innerHTML=qr.createSvgTag(7,28)
  a.setAttribute('aria-label','Open this activity in another tab')
  return a
}
function openCodes(id=S.id,step=S.step){
  if(!window.classHost)return
  const entries=[
    ['start',0,'Welcome · Start here'],
    ...Object.entries(missions).map(([k])=>[k,1,'Poll · '+SCENES[k].q]),
    ['farms',3,'Poll · Choose an NDVI threshold'],
    ...Object.keys(missions).filter(k=>!missions[k].focus).map(k=>[k,4,'Label · '+SCENES[k].q]),
    ['end',6,'Careers · Follow the loop'],['end',7,'Advice · Four things']
  ]
  const dialog=document.createElement('dialog')
  dialog.className='qrGuide'
  dialog.setAttribute('aria-labelledby','deckTitle')
  dialog.innerHTML=`<div class="qrGuideBar"><h2 id="deckTitle">Class QR codes</h2><button class="btn sm" id="closeCodes" autofocus>Close</button></div>
    <div class="qrPick"><div id="bigQr"></div><div class="qrPickSide">
    <label for="codeLesson" class="gc-tag">Choose an activity</label>
    <select id="codeLesson"></select><h3 id="codeTitle"></h3>
    <p id="codeHint"></p>
    <input id="codeURL" aria-label="Link for students" readonly>
    <div class="row"><button class="btn sm" id="copyLesson">Copy link</button>
    <button class="btn go" id="openVote">Open activity</button>
    <button class="btn sm" id="printCodes">Print all codes</button></div>
    <small>Passwords are always shared separately.</small></div></div>`
  const find=selector=>dialog.querySelector(selector),menu=find('select')
  const deck=document.createElement('section')
  deck.className='codePrint'
  entries.forEach(([k,n,title],i)=>{
    menu.add(new Option(title,i))
    const item=document.createElement('div')
    const name=document.createElement('b')
    name.textContent=title
    item.append(activityCode(k,n),name)
    deck.append(item)
  })
  function renderCode(){
    const [k,n]=entries[menu.selectedIndex]
    const a=activityCode(k,n)
    find('#bigQr').replaceChildren(a)
    find('#codeURL').value=a.href
    find('#codeHint').textContent=joiningHint()
    find('#copyLesson').textContent='Copy link'
    find('#codeTitle').textContent=n===1?missions[k].prompt:n===4?'Add your labels to the class map':entries[menu.selectedIndex][2]
    find('#openVote').textContent=n===1||n===3?'Present poll':'Open activity'
  }
  menu.selectedIndex=Math.max(0,entries.findIndex(([k,n])=>n===step&&(n>=6||k===id)))
  menu.onchange=renderCode
  find('#closeCodes').onclick=()=>dialog.close()
  find('#printCodes').onclick=()=>{
    document.body.classList.add('printingCodes')
    window.print()
  }
  const endPrint=()=>document.body.classList.remove('printingCodes')
  window.addEventListener('afterprint',endPrint)
  dialog.onclose=()=>{
    endPrint()
    window.removeEventListener('afterprint',endPrint)
    dialog.remove()
    deck.remove()
  }
  find('#copyLesson').onclick=async()=>{
    const field=find('#codeURL')
    try{await navigator.clipboard.writeText(field.value);find('#copyLesson').textContent='Copied'}
    catch{field.focus();field.select();find('#copyLesson').textContent='Select and copy'}
  }
  find('#openVote').onclick=()=>{
    const [k,n]=entries[menu.selectedIndex]
    dialog.close()
    if(n===1||n===3||n===4)start(k,n)
    else setStep(n)
    if(n===1||n===3)document.getElementById(n===3?'thresholdResults':k==='farms'?'fieldResults':'presentPollResults').click()
  }
  document.body.append(dialog,deck)
  renderCode()
  dialog.showModal()
}
document.addEventListener('DOMContentLoaded',()=>{
  if(!window.classHost)return
  const b=document.createElement('button')
  b.type='button'
  b.id='qrDeck'
  b.className='btn sm'
  b.setAttribute('aria-haspopup','dialog')
  b.textContent='QR codes'
  b.onclick=()=>openCodes()
  const more=document.querySelector('.class-tools')
  if(more)more.append(b)
  else document.querySelector('.class-session .class-role').after(b)
})

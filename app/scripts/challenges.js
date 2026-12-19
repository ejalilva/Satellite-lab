// The farm challenge is scoped to a guided lesson. All coordinates are on the
// original 512 × 512 grid, even when a student zooms in to paint.
window.labChallenge=(()=>{
  const byId=id=>document.getElementById(id)
  const active=()=>!!window.labRoom && window.labRoom!=='default' && S.id==='farms' && gcActive()
  const tileOf=p=>Math.floor(p/SIZE/128)*3+Math.floor(p%SIZE/128)
  const tileName=t=>'ABC'[t%3]+(1+Math.floor(t/3))
  const mine=()=>GC.maps[GC.who]
  const tile=()=>!window.classHost && Number.isInteger(window.labSeat) && window.labSeat>=0 ? window.labSeat%12 : -1
  let room, reveal=false, inspected=null, reference=null, first=new Map()
  const solo=()=>active() && !window.classHost && !reveal
  const outside=p=>solo() && tile()>=0 && tileOf(p)!==tile()
  const grid=[...byId('gcTiles').children], defaultNames=grid.map(cell=>cell.textContent)
  const budget=320

  // Draw in rounds across contributors. Keep a single majority label per
  // pixel, distribute each actor's draws across classes, and never take a tie.
  function balanced(source){
    if(!active())return null
    if(solo())source='mine'
    const valid=S.scene._after.valid, winners=classroomMerge(source).out
    const draws=new Map(), counts=new Uint16Array(12), rnd=rng(37)
    const queues=gcKeys(source).slice().sort().map(id=>{
      const groups=S.scene.classes.map(()=>[])
      for(const [p,c] of GC.maps[id]){
        if(p%SIZE<384 && valid[p] && winners.get(p)===c)groups[c].push(p)
      }
      for(const group of groups){
        group.sort((a,b)=>a-b)
        for(let i=group.length-1;i>0;i--){
          const j=Math.floor(rnd()*(i+1))
          ;[group[i],group[j]]=[group[j],group[i]]
        }
      }
      return {groups,n:0}
    })
    function take(q,c){
      if(q.n>=budget)return false
      const group=q.groups[c]
      while(group.length){
        const p=group.pop(), t=tileOf(p)
        if(draws.has(p)||counts[t]>=budget)continue
        draws.set(p,c)
        counts[t]++
        q.n++
        return true
      }
      return false
    }
    // Preserve the last pixel of a rare category even in an overfull tile.
    const k=S.scene.classes.length
    for(let c=0;c<k;c++)queues.some(q=>take(q,c))
    for(let round=0;round<budget;round++){
      let added=false
      for(const q of queues){
        for(let i=0;i<k;i++){
          if(take(q,(round+i)%k)){added=true;break}
        }
      }
      if(!added)break
    }
    return draws
  }
  function sample(sc){
    const labels=balanced(GC.source), img=sc._after, n=labels.size
    return finishSample({K:sc.classes.length,imgs:[img],base:img,n,total:n,si:new Int32Array(n),
      sp:Int32Array.from(labels.keys()),y:Uint8Array.from(labels.values())})
  }

  const panel=document.createElement('section')
  panel.id='fieldMission'
  panel.hidden=true
  panel.setAttribute('aria-label','Farm classification challenge')
  panel.innerHTML=`
    <ol id="missionProgress"><li>1 · Train</li><li>2 · Inspect</li><li>3 · Improve</li></ol>
    <h3 id="fieldGoal"></h3>
    <p id="fieldTask"></p>
    <div class="row">
      <button type="button" class="btn sm" id="findTile">Find my tile</button>
      <button type="button" class="btn sm" id="shareTile">Compare class labels</button>
      <button type="button" class="btn sm" id="inspectField">Inspect the east side</button>
    </div>
    <p class="small" id="tileReport" role="status"></p>
    <p id="inspection" role="status" hidden></p>
    <p id="referenceScore" role="status" hidden></p>
    <details>
      <summary>What counts toward training?</summary>
      <p>One label per person per pixel. The most popular label wins. Ties are skipped. Each person and each tile can supply up to 320 training pixels. The shaded right quarter stays out of training.</p>
      <p>A change in the map or a better fit to the training examples does not prove the model improved. To check it, use separate observations collected independently.</p>
    </details>
    <details id="referenceBox" hidden>
      <summary>Check against independent observations</summary>
      <p>Load verified land cover observations for the shaded east quarter. The file stays on this device. Only you can verify that its source is independent of the training data.</p>
      <p>Use one row per point in the template. Each row is [column, row, class] with columns 384–511, rows 0–511 and zero-based coordinates from the upper left. Use 0 for green crops, 1 for water, 2 for town and roads, 3 for grass and dry fields.</p>
      <div class="row"><button type="button" class="btn sm" id="refTemplate">Download template</button>
        <button type="button" class="btn sm" id="refClear" hidden>Remove observations</button></div>
      <label>Reference JSON <input id="refFile" type="file" accept=".json,application/json"></label>
      <p id="refFeedback" role="status"></p>
    </details>`
  byId('trainingTools').before(panel)
  const marker=document.createElement('span')
  marker.id='inspectMarker'
  marker.hidden=true
  marker.setAttribute('aria-hidden','true')
  byId('gcTiles').after(marker)

  function displayGrid(){
    for(const [i,cell] of grid.entries()){
      const t=3*Math.floor(i/4)+i%4, hold=i%4===3
      const name=!active()?defaultNames[i]:hold?'Check':tileName(t)
      if(cell.firstElementChild.textContent!==name)cell.firstElementChild.textContent=name
      cell.classList.toggle('myField',active()&&!hold&&tile()===t)
    }
    document.body.classList.toggle('fieldSolo',solo())
    document.body.classList.toggle('fieldActive',active())
    panel.hidden=!active()
    byId('aiVote').hidden=!active()
    marker.hidden=!active()||inspected==null||!!S.view
  }
  function teamReport(){
    if(!mine())return 'Connecting to the class…'
    const t=tile()
    if(solo()){
      const count=mine().size
      return count ? count.toLocaleString()+' pixels marked. Compare when ready.' :
        'Paint at least one example before comparing with the class.'
    }
    const counts=new Map()
    let students=0, agree=0, split=0
    for(const id of GC_NAMES){
      let marked=false
      for(const [p,c] of GC.maps[id]){
        if(t>=0 && tileOf(p)!==t)continue
        marked=true
        const prior=counts.get(p)
        if(prior===undefined)counts.set(p,{label:c,n:1})
        else{
          if(prior.label!==c)prior.label=-1
          prior.n++
        }
      }
      if(marked)students++
    }
    for(const {label,n} of counts.values())if(n>1){if(label===-1)split++;else agree++}
    const scope=t<0?'Class':'Tile '+tileName(t)
    return scope+' · '+students+' contributor'+(students===1?'':'s')+' · '+
      (split+agree?agree.toLocaleString()+' shared pixels agree, '+split.toLocaleString()+' differ.':'No overlapping marks yet.')
  }
  function checkReference(){
    const field=byId('referenceScore'), base=first.get(S.kind)
    field.hidden=!reference||!base||!S.model||!!S.stress||S.training
    if(field.hidden)return
    const score=m=>{
      const out=predict(S.scene._after,m).out
      return reference.points.reduce((n,[p,c])=>n+(out[p]===c),0)
    }
    const n=reference.points.length, a=score(base), b=score(S.model)
    const change=(b-a)*100/n
    field.textContent=KINDS[S.kind].name+' · Observations matched on the east side · '+a+'/'+n+
      (base===S.model?'':' → '+b+'/'+n+' ('+(change>0?'+':'')+change.toFixed(1)+' percentage points)')+
      '. This checks only the supplied points. Source · '+reference.source
  }
  function update(){
    displayGrid()
    if(!active())return
    const trained=S.model && !S.training && !S.stress && S.models[S.kind]===S.model
    if(trained && !first.has(S.kind))first.set(S.kind,S.model)
    const t=tile(), base=first.get(S.kind), inspectedOnce=inspected!=null && !!base
    const stage=!base?0:inspectedOnce?2:1
    ;[...byId('missionProgress').children].forEach((li,i)=>{
      if(i===stage)li.setAttribute('aria-current','step')
      else li.removeAttribute('aria-current')
    })
    byId('fieldGoal').textContent=[
      t<0?'Can the class tell crops from grass?':'Your tile · '+tileName(t),
      'Where might the model be wrong?',
      'Can you improve the prediction?'
    ][stage]
    byId('fieldTask').textContent=[
      solo()?'Label the surface under the ring. Try a second land cover if you can. Your labels save to the class as you paint. Other answers stay hidden here until you compare.':
        'Train with at least two categories. Try examples of green crops and grass. Can the computer tell them apart?',
      'Check a spot in the right quarter. Compare the prediction with the original image. Which examples might be missing?',
      'Add a different example on the left, then train the same model again. Check what changed at your spot.'
    ][stage]
    byId('tileReport').textContent=teamReport()
    byId('findTile').hidden=t<0
    byId('shareTile').hidden=!solo()
    byId('shareTile').disabled=!mine()?.size||S.training
    byId('inspectField').hidden=!base
    byId('inspectField').disabled=S.training
    byId('referenceBox').hidden=window.classRole!=='owner'
    byId('inspection').hidden=!inspectedOnce||!trained
    if(inspectedOnce&&trained){
      const answer=model=>S.scene.classes[predict(S.scene._after,model).out[inspected]]
      byId('inspection').textContent='Column '+(inspected%SIZE+1)+', row '+(Math.floor(inspected/SIZE)+1)+
        ' · '+KINDS[S.kind].name+' · '+answer(base)+(S.model===base?'':' → '+answer(S.model))
    }
    checkReference()
  }

  function inspect(p){
    if(!S.scene._after.valid[p])return
    inspected=p
    marker.style.left=((p%SIZE+.5)/SIZE*100)+'%'
    marker.style.top=((Math.floor(p/SIZE)+.5)/SIZE*100)+'%'
    update()
  }
  byId('view').addEventListener('pointerdown',e=>{
    if(!active() || !S.scene._after || S.zoomPick || S.training || !mine())return
    const r=e.currentTarget.getBoundingClientRect()
    const x=Math.floor((e.clientX-r.left)/r.width*SIZE), y=Math.floor((e.clientY-r.top)/r.height*SIZE)
    if(x<0||y<0||x>=SIZE||y>=SIZE)return
    const p=gcCanonical(y*SIZE+x)
    if(p%SIZE>=384 && S.model){inspect(p);return}
    if(outside(p)){
      e.stopImmediatePropagation()
      byId('tileReport').textContent='Start inside the highlighted tile '+tileName(tile())+'.'
    }
  },true)
  byId('findTile').onclick=()=>{
    GC.grid=true
    zoomTo(null)
    byId('well').scrollIntoView({block:'center'})
  }
  byId('shareTile').onclick=()=>{
    if(!active()||!mine()?.size)return
    reveal=true
    GC.source=byId('gcSource').value='all'
    gcSync(true,false)
  }
  byId('inspectField').onclick=()=>{
    if(!active()||!S.model)return
    GC.grid=true
    zoomTo(null)
    let p=SIZE*256+446
    if(!S.scene._after.valid[p])p=S.scene._after.valid.findIndex((v,i)=>v && i%SIZE>=384)
    if(p>=0)inspect(p)
    byId('well').scrollIntoView({block:'center'})
  }
  function clearRef(){
    reference=null
    byId('refFeedback').textContent=''
    byId('refClear').hidden=true
    byId('refFile').value=''
    byId('referenceScore').hidden=true
  }
  byId('refTemplate').onclick=()=>gcDownload('farm-reference.json',{item:SCENES.farms.after.item,source:'',points:[]})
  byId('refClear').onclick=clearRef
  byId('refFile').onchange=async e=>{
    const file=e.target.files[0], atRoom=window.labRoom, img=SCENES.farms._after
    if(!file||!img||!active()||window.classRole!=='owner')return
    clearRef()
    try{
      if(file.size>1000000)throw Error()
      const data=JSON.parse(await file.text())
      if(!active()||window.labRoom!==atRoom)return
      if(data.item!==SCENES.farms.after.item || typeof data.source!=='string' || !data.source.trim() ||
        data.source.length>300 || !Array.isArray(data.points) || !data.points.length)throw Error()
      const unique=new Set()
      const points=data.points.map(row=>{
        if(!Array.isArray(row)||row.length!==3||!row.every(Number.isInteger))throw Error()
        const [x,y,c]=row, p=y*SIZE+x
        if(x<384||x>=SIZE||y<0||y>=SIZE||c<0||c>3||!img.valid[p]||unique.has(p))throw Error()
        unique.add(p)
        return [p,c]
      })
      reference={points,source:data.source.trim()}
      byId('refClear').hidden=false
      byId('refFeedback').textContent=points.length+' points loaded. Train again to compare with the first model of the same kind.'
      checkReference()
    }catch{
      byId('refFeedback').textContent='Check the scene ID, source and unique east-side points. Use the template and keep the file under 1 MB.'
    }
  }
  window.addEventListener('lab-room',()=>{
    if(room!==window.labRoom){
      room=window.labRoom
      reveal=false
      inspected=null
      first=new Map()
      clearRef()
    }
    displayGrid()
    if(gcActive()&&mine()&&S.scene._after)gcSync(true,false)
  })
  new MutationObserver(displayGrid).observe(document.querySelector('.steps'),{
    subtree:true,attributes:true,attributeFilter:['aria-current']
  })
  return {active,solo,outside,balanced,sample,update}
})()

// Each person's Map contains at most one current label per original scene pixel.
// The same tally drives the training sample and the read-only overlap inspector.
function classroomMerge(source) {
  const counts=new Map(), out=new Map(), classes=S.scene.classes.length
  for(const id of gcKeys(source)){
    for(const [p,c] of GC.maps[id]){
      let row=counts.get(p)
      if(!row)counts.set(p,row=new Array(classes).fill(0))
      row[c]++
    }
  }
  let ties=0
  for(const [p,row] of counts){
    const high=Math.max(...row), winner=row.indexOf(high)
    if(row.lastIndexOf(high)!==winner)ties++
    else out.set(p,winner)
  }
  return {out,ties,counts}
}

const contributionReview=(()=>{
  const byId=id=>document.getElementById(id)
  const colors=['#6eeaff','#b7ff76','#ffb448','#ff5aae']
  const titles=['One contributor','Agree','Split, winner','Tied, skipped']
  const fmt=n=>n.toLocaleString()
  let review, summary, base, scene, map, selected=null, keys=[], disputes=[], ties=[]
  function install(){
    const room=byId('gcRoom')
    summary=document.createElement('button')
    summary.type='button'
    summary.id='gcOverlap'
    byId('well').after(summary)
    review=document.createElement('section')
    review.id='gcReview'
    review.tabIndex=-1
    review.setAttribute('aria-label','Class map of overlapping labels')
    review.innerHTML=`
      <h4>Where did we agree?</h4>
      <p>Tap near a mark to check the closest painted pixel. This map always includes everyone, even in “Just me”.</p>
      <div class="gc-grid-review">
        <canvas id="gcFootprint" width="512" height="512" role="img" aria-label="Full scene colored by label agreement"></canvas>
        <div>
          <div id="gcLegend">${titles.map((label,i)=>'<div><i style="background:'+colors[i]+'"></i>'+label+' <b>0</b></div>').join('')}</div>
          <div class="gc-seek">
            <button class="btn sm" type="button" id="gcNext">Next spot</button>
            <button class="btn sm" type="button" id="gcTie">Find a tie</button>
          </div>
        </div>
      </div>
      <div id="gcDecision" role="status"></div>
      <p>One person gets one vote per pixel. Repainting changes your vote. The most popular label counts once in the class map. A tie leaves that pixel out until someone breaks it.</p>
      <h4>Pixels by contributor</h4>
      <p>Each row counts that person’s marks, including overlaps. Leaving the page keeps the marks. Clear all your labels to leave the count.</p>`
    if(window.standalonePreview){
      review.querySelector('p').textContent='Tap near a mark to read the closest painted pixel. Open the hosted classroom on separate devices to try overlapping marks.'
      review.querySelector('p:last-child').textContent='This preview counts only your own marks. They disappear on reload.'
    }
    room.querySelector('.gc-metrics').after(review)
    const footnote=room.lastElementChild
    if(footnote.matches('p.small'))footnote.textContent='Neighboring pixels can all come from one field. How many different places did we sample?'
    summary.onclick=()=>{
      review.focus({preventScroll:true})
      review.scrollIntoView({block:'start'})
    }
    // Inspect without changing the label or zoom on the training map.
    byId('gcFootprint').onclick=e=>{
      const r=e.currentTarget.getBoundingClientRect()
      const x=(e.clientX-r.left)*SIZE/r.width-.5,y=(e.clientY-r.top)*SIZE/r.height-.5
      let best=Infinity
      for(const p of keys){
        const distance=(p%SIZE-x)**2+(Math.floor(p/SIZE)-y)**2
        if(distance<best){best=distance;selected=p}
      }
      describe()
    }
    byId('gcNext').onclick=()=>cycle(disputes.length?disputes:keys)
    byId('gcTie').onclick=()=>cycle(ties)
  }
  function cycle(list){
    if(!list.length)return
    // Jump between strokes where possible rather than stepping through adjacent pixels.
    const index=list.indexOf(selected)
    let next=list[(index+1)%list.length]
    if(index!==-1){
      for(let j=1;j<list.length;j++){
        const p=list[(index+j)%list.length]
        if(Math.abs(p%SIZE-selected%SIZE)>10 || Math.abs(Math.floor(p/SIZE)-Math.floor(selected/SIZE))>10){next=p;break}
      }
    }
    selected=next
    describe()
  }
  function describe(){
    const ctx=byId('gcFootprint').getContext('2d')
    ctx.putImageData(map,0,0)
    const out=byId('gcDecision')
    if(selected==null){
      out.textContent='Paint on the large map to add your first label.'
      return
    }
    const x=selected%SIZE,y=Math.floor(selected/SIZE)
    ctx.beginPath()
    ctx.arc(x+.5,y+.5,16,0,2*Math.PI)
    ctx.strokeStyle='#071323';ctx.lineWidth=9;ctx.stroke()
    ctx.strokeStyle='white';ctx.lineWidth=4;ctx.stroke()
    const label=scene.classes[review.pool.out.get(selected)]
    const title=document.createElement('strong')
    title.textContent=label?'Class label · '+label:'Tie · left out of class training'
    const votes=review.pool.counts.get(selected)
      .map((count,i)=>count?scene.classes[i]+' × '+count:null).filter(Boolean)
    out.replaceChildren(title,document.createTextNode('Column '+(x+1)+' · Row '+(y+1)+'   /   '+votes.join(' · ')))
  }
  function reset(){
    scene=null;selected=null;map=null;base=null
    keys=[];disputes=[];ties=[]
    if(!review)return
    review.pool=null
    summary.hidden=review.hidden=true
    byId('gcProgress').replaceChildren()
    for(const id of ['gcTotal','gcContributors','gcConflicts'])byId(id).textContent='–'
  }
  function render(pool){
    if(!review)install()
    if(scene!==S.scene){
      scene=S.scene;selected=null
      base=new ImageData(SIZE,SIZE)
      paintComposite(scene._after,[2,1,0],false,base.data)
      for(let i=0;i<base.data.length;i+=4){
        const shade=base.data[i]*.1+base.data[i+1]*.18+base.data[i+2]*.04
        base.data[i]=shade; base.data[i+1]=shade+12; base.data[i+2]=shade+22
      }
    }
    const people=GC_NAMES.filter(id=>GC.maps[id].size).sort((a,b)=>GC.maps[b].size-GC.maps[a].size)
    review.pool=pool
    summary.hidden=review.hidden=false
    keys=[];disputes=[];ties=[]
    const counts=[0,0,0,0],palette=colors.map(hex)
    map=new ImageData(new Uint8ClampedArray(base.data),SIZE,SIZE)
    for(const [p,v] of pool.counts){
      keys.push(p)
      const winner=pool.out.get(p)
      let group
      if(winner==null){group=3;ties.push(p)}
      else if(v.some((n,i)=>i!==winner&&n)){group=2;disputes.push(p)}
      else group=v[winner]>1?1:0
      counts[group]++
      map.data.set(palette[group],4*p)
    }
    if(!pool.counts.has(selected))selected=ties[0]??disputes[0]??keys[0]??null
    byId('gcLegend').querySelectorAll('b').forEach((b,i)=>b.textContent=fmt(counts[i]))
    byId('gcNext').textContent=disputes.length?'Find a split':'Next spot'
    byId('gcNext').disabled=!keys.length
    byId('gcTie').disabled=!ties.length
    const n=people.length
    summary.textContent=n+' contributor'+(n===1?'':'s')+' · '+fmt(ties.length)+' tied   /   Inspect overlaps ↓'
    describe()
    const rows=byId('gcProgress')
    const max=people.length?GC.maps[people[0]].size:1
    rows.innerHTML=people.map(id=>'<div class="gc-progress-line"><span>'+esc(GC.names[id])+
      (id===GC.who&&!window.standalonePreview?' (you)':'')+'</span><div class="gc-track"><i style="width:'+
      (100*GC.maps[id].size/max)+'%"></i></div><span>'+fmt(GC.maps[id].size)+'</span></div>').join('')
    if(window.classHost)people.forEach((id,i)=>{
      const clear=document.createElement('button')
      clear.type='button'
      clear.className='btn sm'
      clear.textContent='Clear'
      clear.setAttribute('aria-label','Clear labels from '+GC.names[id])
      clear.onclick=()=>moderateLabels(id)
      rows.children[i].style.gridTemplateColumns='minmax(0,1fr) 1fr auto auto'
      rows.children[i].append(clear)
    })
  }
  return {render,reset}
})()
function renderContributions(pool){ contributionReview.render(pool) }

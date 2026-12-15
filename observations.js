// Each atlas preserves the exact GIBS palette. Read the unblended pixel to report the source interval.
let observation=null
const datasets={
 gravity:{k:'g',title:'Where is water being stored?',w:720,h:360,cols:4,unit:'cm',legend:['−30','−15','0','+15','+30'],note:'Equivalent water thickness · difference from the 2004–09 average. Blue means less mass, red means more. Ice and snow count too.',hint:'Drag the globe or use arrow keys. Tap land to track a region through the seasons.',length:24,start:5},
 rain:{k:'r',title:'Track the rain bands',w:440,h:440,cols:5,unit:'mm/h',legend:['0.1','0.5','2','10','53+'],note:'Half-hour rain rate sampled every two hours. Clear areas have no displayed rain estimate above the map threshold.',hint:'Tap the map. Watch the local rate change as Helene moves north.',length:19,start:10},
 trees:{k:'t',title:'Find the tallest canopies',w:480,h:480,cols:3,unit:'m',legend:['0','10','20','30','45+'],note:'GEDI L3 · mean RH100 in 1 km cells, April 2019 to March 2023. Dark gaps have no observations.',hint:'Select a region and tap a cell. Raise the height cutoff to isolate taller canopy.'},
 bloom:{k:'p',title:'Follow the Lake Erie bloom',w:768,h:384,cols:1,unit:'mg/m³',legend:['0.01','0.1','1','5','20+'],note:'PACE OCI · chlorophyll a, logarithmic scale. Red indicates high concentrations. Gaps can reflect clouds, viewing geometry or retrieval limits.',hint:'Tap the lake to sample chlorophyll. Compare the western basin with the eastern end.',length:3,start:1}
}
const monthName=(i)=>new Date(Date.UTC(2020,i,1)).toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'})
const stormTime=i=>new Date(Date.UTC(2024,8,26,i*2)).toISOString().slice(5,16).replace('09-','Sep ').replace('T',', 2024 · ')+' UTC'
function stopObservation(){
 if(observation){clearInterval(observation.timer);cancelAnimationFrame(observation.raf)}
 observation=null
 // A superseded image request exits before it can release this shared panel.
 $('#fieldStage').inert=false
}
function loadLayer(file){
 return new Promise((resolve,reject)=>{
   const im=new Image()
   im.onload=()=>resolve(im)
   im.onerror=()=>reject(Error(file))
   im.src='media/'+file
 })
}
function bitmap(image,w=image.width,h=image.height,sx=0,sy=0){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 const ctx=c.getContext('2d')
 ctx.drawImage(image,sx,sy,w,h,0,0,w,h)
 return ctx.getImageData(0,0,w,h)
}
function observationTabs(items,id='layerTabs'){
 return '<div class="obsTabs" id="'+id+'">'+items.map((name,i)=>'<button type="button" class="btn sm" data-choice="'+i+'">'+name+'</button>').join('')+'</div>'
}
function chooseTab(id,n,fn){
 const el=$('#'+id)
 const mark=i=>[...el.children].forEach((e,j)=>e.setAttribute('aria-pressed',i===j))
 mark(n)
 el.onclick=e=>{
   const target=e.target.closest('button')
   if(!target)return
   const i=+target.dataset.choice
   mark(i);fn(i)
 }
 return mark
}
function openET(){
 $('#fieldStage').innerHTML=`<h2>Same green, different water use?</h2>
 <p class="obsInfo">Rayne and Crowley, Louisiana · July 2026</p>
 ${observationTabs(['NDVI · July 22','Compare','OpenET · July'])}
 <div class="fields" id="compareET"><img src="media/ndvi.jpg" alt="Greenness from Landsat 8">
 <img id="etImage" src="media/july.jpg" alt="OpenET monthly evapotranspiration"><i></i>
 <b style="left:46.04%;top:58.3%">A</b><b style="left:38.49%;top:80.64%">B</b></div>
 <label class="obsControl">OpenET coverage <input id="splitET" type="range" min="0" max="100" value="0"><output id="pctET"></output></label>
 <p id="fieldKey"></p><p class="obsInfo">Drag to reveal monthly evapotranspiration over the same patches. Compare their colors at equal area.</p>`
 const r=$('#splitET')
 const update=v=>{
   r.value=v;$('#pctET').textContent=v+'%'
   $('#etImage').style.clipPath='inset(0 '+(100-v)+'% 0 0)'
   const edge=$('#compareET i');edge.style.left=v+'%';edge.hidden=v===0||v===100
   $('#fieldKey').textContent=v?'OpenET · beige → green → deep blue means increasing monthly ET (about 30–190 mm).':'Landsat NDVI · darker green means greener cover. A ≈ 0.66 and B ≈ 0.68.'
 }
 const mark=chooseTab('layerTabs',0,i=>update(i*50))
 const set=v=>{mark(v===0?0:v===100?2:1);update(v)}
 r.oninput=()=>set(+r.value)
 const box=$('#compareET')
 const drag=e=>{const b=box.getBoundingClientRect();set(Math.max(0,Math.min(100,Math.round(100*(e.clientX-b.left)/b.width))))}
 box.onpointerdown=e=>{box.setPointerCapture(e.pointerId);drag(e)}
 box.onpointermove=e=>{if(box.hasPointerCapture(e.pointerId))drag(e)}
 update(0)
}
async function openObservation(id){
 const state=observation={timer:0,raf:0}
 if(id==='et')return openET()
 const d=datasets[id],{k,w,h,cols,unit}=d
 const globe=k==='g',trees=k==='t',pace=k==='p',rain=k==='r'
 let index=d.start||0,opacity=globe?76:100,cutoff=0,mode=0,lat=-5,lon=-62,pin=null
 const tabs=globe?['Amazon','N. India','California','Greenland']:trees?['Chesapeake','Pacific coast','Amazon']:pace?['Chlorophyll a','True color','Blend']:[]
 const panel=$('#fieldStage')
 panel.innerHTML=`<h2>${d.title}</h2>
 <p class="obsInfo">${d.hint}</p>
 ${tabs.length?observationTabs(tabs):''}
 <div class="obsMap ${globe?'planet':''}"><canvas tabindex="0" id="obsCanvas" aria-label="${d.title}" width="${globe?560:w}" height="${globe?560:h}"></canvas>
 <span id="obsStamp"></span><span id="obsLoad">Loading NASA observations…</span></div>
 <div class="obsKey"><div id="obsColors"></div><div class="obsTicks">${d.legend.map(s=>'<span>'+s+'</span>').join('')}<strong>${unit}</strong></div></div>
 <output id="sample">Select a location on the map</output>
 ${d.length?`<div class="obsControl"><button id="runFrames" class="btn sm">Play</button><input id="frameIndex" type="range" min="0" max="${d.length-1}" value="${index}" aria-label="Observation date"><output id="frameDate"></output></div>`:''}
 ${trees||globe?`<label class="obsControl">${trees?'Minimum height':'Overlay'}<input id="amount" type="range" min="0" max="${trees?45:100}" value="${trees?cutoff:opacity}"><output id="amountLabel"></output></label>`:''}
 <p class="obsInfo">${d.note}</p><small>Source · NASA GIBS ${globe?' / JPL Tellus GRACE-FO':trees?' / GEDI':pace?' / PACE':' / GPM IMERG'}</small>`
 const canvas=$('#obsCanvas'),ctx=canvas.getContext('2d')
 const palette=colorScales[k].slice(rain?2:1,rain?112:undefined)
 const values=new Map(palette.map(([rgb,str])=>[rgb.join(),str]))
 const dates=[9,13,26]
 const date=()=>globe?monthName(index):rain?stormTime(index):pace?'Aug '+dates[index]+', 2024':tabs[index]
 const progress=()=>{if(d.length)$('#frameDate').textContent=date()}
 progress()
 const labelAmount=()=>{if(trees||globe)$('#amountLabel').textContent=trees?cutoff+' m':opacity+'%'}
 labelAmount()
 $('#obsColors').style.background='linear-gradient(to right,'+palette.map(([c])=>'rgb('+c+')').join(',')+')'
 const stops=d.legend.map(v=>parseFloat(v.replace('−','-')))
 const ticks=$$('.obsTicks span')
 ticks.forEach((el,i)=>{
   const fraction=pace||rain?Math.log(stops[i]/stops[0])/Math.log(stops.at(-1)/stops[0]):(stops[i]-stops[0])/(stops.at(-1)-stops[0])
   el.style.left=(100*fraction)+'%'
   el.style.transform='translateX('+(i===0?0:i===ticks.length-1?-100:-50)+'%)'
 })
 panel.inert=true
 try{
 const [atlas,...images]=await Promise.all([k+'-grid.png',...(globe?['b0.jpg','continents.png']:rain?['b1.jpg']:pace?['b2.jpg','c9.jpg','c13.jpg','c26.jpg']:[])].map(loadLayer))
 if(state!==observation)return
 panel.inert=false;$('#obsLoad').hidden=true
 let data,selected=-1
 const layer=document.createElement('canvas');layer.width=w;layer.height=h
 const paint=layer.getContext('2d')
 const base=globe?bitmap(images[0]).data:null,land=globe?bitmap(images[1]).data:null
 const rad=Math.PI/180,size=canvas.width,center=size/2,R=center-5
 const pixelLabel=i=>data[i+3]?values.get(data[i]+','+data[i+1]+','+data[i+2]):null
 function prepare(){
   if(index===selected)return
   selected=index
   const frame=bitmap(atlas,w,h,(index%cols)*w,Math.floor(index/cols)*h)
   data=frame.data
   if(trees&&cutoff){
     const filtered=paint.createImageData(w,h)
     filtered.data.set(data)
     for(let i=0;i<data.length;i+=4){
       const label=pixelLabel(i)
       if(label&&parseFloat(label.replace('>',''))<cutoff)filtered.data[i+3]=40
     }
     paint.putImageData(filtered,0,0)
   }else paint.putImageData(frame,0,0)
 }
 // Inverse orthographic projection. The two textures share the same geographic coordinates.
 function sphere(){
   const out=ctx.createImageData(size,size),pixels=out.data
   const sin=Math.sin(lat*rad),cos=Math.cos(lat*rad)
   for(let y=0;y<size;y++){
     const v=(center-y)/R
     for(let x=0;x<size;x++){
       const u=(x-center)/R,z2=1-u*u-v*v
       if(z2<0)continue
       const z=Math.sqrt(z2)
       const gx=((lon+540+Math.atan2(u,cos*z-sin*v)/rad)%360)*4|0
       const gy=Math.min(719,Math.max(0,(90-Math.asin(Math.max(-1,Math.min(1,cos*v+sin*z)))/rad)*4|0))
       const a=(gy*1440+gx)*4,b=((gy>>1)*720+(gx>>1))*4,o=(y*size+x)*4
       const mix=land[a]&&data[b+3]?opacity/100:0,shade=.66+.34*Math.sqrt(z)
       for(let j=0;j<3;j++)pixels[o+j]=shade*((1-mix)*base[a+j]+mix*data[b+j])
       pixels[o+3]=255
     }
   }
   ctx.putImageData(out,0,0)
 }
 function readPin(){
   if(!pin)return
   const {x,y}=pin,i=(y*w+x)*4,reading=pixelLabel(i)
   let px=x,py=y
   if(globe){
     const f=pin.lat*rad,a=(pin.lon-lon)*rad,t=lat*rad
     px=center+R*Math.cos(f)*Math.sin(a)
     py=center-R*(Math.sin(f)*Math.cos(t)-Math.cos(f)*Math.cos(a)*Math.sin(t))
     if(Math.sin(f)*Math.sin(t)+Math.cos(f)*Math.cos(a)*Math.cos(t)<0)px=-50
   }
   ctx.beginPath();ctx.arc(px,py,7,0,2*Math.PI)
   ctx.lineWidth=5;ctx.strokeStyle='#031526';ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='white';ctx.stroke()
   const coord=(v,pos,neg)=>Math.abs(v).toFixed(1)+'°'+(v>=0?pos:neg)
   $('#sample').textContent=coord(pin.lat,'N','S')+'  '+coord(pin.lon,'E','W')+'   ·   '+(reading?reading+' '+unit:rain?'No mapped rate':'No retrieval here')
 }
 function draw(){
   prepare()
   ctx.clearRect(0,0,canvas.width,canvas.height)
   if(globe)sphere()
   else{
     if(!trees)ctx.drawImage(images[pace&&mode?index+1:0],0,0,w,h)
     ctx.globalAlpha=pace&&mode===2?.58:1
     if(!pace||mode!==1)ctx.drawImage(layer,0,0)
     ctx.globalAlpha=1
   }
   $('#obsStamp').textContent=(globe?'GRACE-FO':pace?'PACE · '+tabs[mode]:trees?'GEDI':'IMERG')+'  /  '+date()
   progress();readPin()
 }
 function redraw(){cancelAnimationFrame(state.raf);state.raf=requestAnimationFrame(()=>{if(state===observation)draw()})}
 const resetPin=()=>{pin=null;$('#sample').textContent=pace&&mode===1?'Tap to check the matching chlorophyll retrieval':'Select a location on the map'}
 if(d.length){
   const r=$('#frameIndex'),play=$('#runFrames')
   function stop(){clearInterval(state.timer);state.timer=0;play.textContent='Play'}
   r.oninput=()=>{stop();index=+r.value;draw()}
   play.onclick=()=>{
     if(state.timer)return stop()
     play.textContent='Pause'
     state.timer=setInterval(()=>{index=(index+1)%d.length;r.value=index;draw()},pace?1600:700)
   }
 }
 if(trees||globe)$('#amount').oninput=e=>{
   if(trees){cutoff=+e.target.value;selected=-1}else opacity=+e.target.value
   labelAmount();redraw()
 }
 const mark=tabs.length?chooseTab('layerTabs',0,i=>{
   if(globe)[lat,lon]=[[-5,-62],[28,79],[37,-120],[68,-44]][i]
   if(trees)index=i
   if(pace)mode=i
   resetPin();draw()
 }):null
 function inspect(e){
   const rect=canvas.getBoundingClientRect(),a=(e.clientX-rect.left)/rect.width,b=(e.clientY-rect.top)/rect.height
   if(globe){
     const u=(a*size-center)/R,v=(center-b*size)/R,z2=1-u*u-v*v
     if(z2<0)return
     const t=lat*rad,z=Math.sqrt(z2)
     const phi=Math.asin(Math.cos(t)*v+Math.sin(t)*z)/rad,lambda=(lon+540+Math.atan2(u,Math.cos(t)*z-Math.sin(t)*v)/rad)%360-180
     const gx=Math.floor((lambda+180)*4),gy=Math.min(719,Math.floor((90-phi)*4))
     if(!land[(gy*1440+gx)*4]){resetPin();draw();$('#sample').textContent='Choose land to explore water storage';return}
     pin={x:gx>>1,y:gy>>1,lat:phi,lon:lambda}
   }else{
     const [west,south,east,north]=rain?[-95,18,-73,40]:pace?[-84,40.5,-78,43.5]:[[-79,37,-75,41],[-125,39,-121,43],[-65,-5,-61,-1]][index]
     pin={x:Math.min(w-1,Math.floor(a*w)),y:Math.min(h-1,Math.floor(b*h)),lat:north-b*(north-south),lon:west+a*(east-west)}
   }
   draw()
 }
 if(globe){
   let start=null
   const rotate=(x,y)=>{lon=((x%360)+540)%360-180;lat=Math.max(-89,Math.min(89,y));mark(-1);redraw()}
   canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);start={x:e.clientX,y:e.clientY,lon,lat}}
   canvas.onpointermove=e=>{
     if(!start)return
     const dx=e.clientX-start.x,dy=e.clientY-start.y
     if(Math.hypot(dx,dy)<4&&!start.drag)return
     start.drag=true;rotate(start.lon-dx*150/canvas.clientWidth,start.lat+dy*150/canvas.clientWidth)
   }
   canvas.onpointerup=e=>{if(start&&!start.drag)inspect(e);start=null}
   canvas.onpointercancel=()=>start=null
   canvas.onkeydown=e=>{
     const delta={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,10],ArrowDown:[0,-10]}[e.key]
     if(delta){e.preventDefault();rotate(lon+delta[0],lat+delta[1])}
   }
 }else canvas.onclick=inspect
 draw()
 }catch(e){
   if(state===observation){
     panel.inert=false
     $('#obsLoad').hidden=false
     $('#obsLoad').textContent='Map unavailable. Reload this page to retry.'
     console.error(e)
   }
 }
}

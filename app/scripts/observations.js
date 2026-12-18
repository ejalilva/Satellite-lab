// Each atlas preserves the exact GIBS palette. Read the unblended pixel to report the source interval.
let observation=null
const datasets={
 gravity:{k:'g',title:'Is water storage above or below average?',w:720,h:360,cols:4,unit:'cm',legend:['−30','−15','0','+15','+30'],note:'Imagine spreading the extra or missing water across the region. Its depth in centimeters is the storage anomaly. Snow, ice, rivers, lakes, soil water and groundwater all count. The scale clips at ±30 cm. Two years can show seasons. Long-term trends need a longer record.',hint:'Start near Ogallala, Nebraska, in the High Plains aquifer region. A reading represents a region hundreds of kilometers across. Drag to rotate or tap land to compare places.',length:24,start:5},
 rain:{k:'r',title:'When did Helene bring the most rain?',w:440,h:440,cols:5,unit:'mm/h',legend:['0.1','0.5','2','10','53+'],note:'Each bar shows a half-hour rate, sampled every two hours. A dash means no mapped rate at or above 0.1 mm/h. Values above 53 mm/h share one color. The missing intervals rule out a storm total.',hint:'Follow Helene north. Select a place or tap the map, then choose a bar to see that moment in the storm.',length:19,start:10},
 trees:{k:'t',title:'Which forests clear the cutoff?',w:480,h:480,cols:3,unit:'m',legend:['0','10','20','30','35','45+'],note:'Each 1 km cell averages canopy-top heights (RH100) sampled from April 2019 to March 2023. A cell can include many trees. Pale yellow marks the tallest canopies.',hint:'Where does the forest average at least 35 m? Pick a region, then slide the cutoff or tap the map.'},
 bloom:{k:'p',title:'Follow the Lake Erie bloom',w:768,h:384,cols:1,unit:'mg/m³',legend:['0.01','0.1','1','5','20+'],note:'PACE OCI · chlorophyll a, logarithmic scale. Deep red groups values at or above 20 mg/m³. A dash means no usable estimate, often because of clouds. Chlorophyll alone cannot tell us whether a bloom is toxic.',hint:'Try the west and east on August 13. Switch to true color. Can your eyes spot the same difference?',length:3,start:1}
}
const monthName=(i)=>new Date(Date.UTC(2020,i,1)).toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'})
const stormTime=i=>new Date(Date.UTC(2024,8,26,i*2)).toISOString().slice(5,16).replace('09-','Sep ').replace('T',', 2024 · ')+' UTC'
function stopObservation(){
 observation?.layout?.disconnect()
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
// The OpenET example and the Landsat temperature rasters share one display grid.
// See tools/build-et-pair.py, tools/build-et-temperature.py and licenses/openet-ssebop.txt.
let savedET=null
function openET(){
 const stage=$('#fieldStage'), w=768, h=385
 const presets=[[417,255],[72,59],[151,214],[599,128]]
 const letters='ABCD', dates=['Four-date mean','Jul 3 · Landsat 8','Jul 19 · Landsat 8']
 let points=savedET?.points.slice()||presets.slice(),slot=savedET?.slot??0
 let split=savedET?.split??0,period=savedET?.period??0
 let pair,thermal
 stage.innerHTML=`<div id="compareET">
   <h2>Four patches, the same greenness</h2>
   <p class="obsInfo">Sacramento Valley, California · July 2018</p>
   <p class="etTask">Compare the green bars. Drag either map or the slider to reveal both measurements.</p>
   <div class="etWorkspace">
   <div class="etMaps">
     <div class="etPane">
       <div class="etHeading"><strong>Water use</strong><span>OpenET</span></div>
       <canvas width="768" height="385" tabindex="0" aria-label="NDVI and OpenET. Drag to reveal, or use arrow keys and Enter to sample."></canvas>
       <div class="etLegend"><span>0</span><i></i><span>12 mm/day</span></div>
     </div>
     <div class="etPane">
       <div class="etHeading"><strong>Surface temperature</strong><span>Landsat</span></div>
       <canvas width="768" height="385" tabindex="0" aria-label="NDVI and surface temperature. Drag to reveal, or use arrow keys and Enter to sample."></canvas>
       <div class="etLegend"><span>25°C</span><i></i><span>50°C</span></div>
     </div>
   </div>
   <div class="etControls">
     <label class="obsControl" for="splitET">NDVI<input id="splitET" aria-label="Reveal ET and temperature on both NDVI maps" type="range" min="0" max="100" value="0"><output id="pctET"></output></label>
     <div class="etTools">${observationTabs(['NDVI','Compare','Reveal both'])}
       <button class="btn sm" type="button" id="etReset">Reset points</button>
     </div>
   </div>
   <div class="etReadings">
     <div class="etColumns"><span>Patch</span><span>NDVI</span><span>ET <small>mm/day</small></span><span>Temp. <small>°C</small></span></div>
     <div class="etSamples" aria-live="polite"></div>
   </div>
   <p id="fieldKey" role="status">Loading satellite layers…</p>
   <div class="etDates">
     <label>Temperature view
       <select id="etPeriod">${dates.map((d,i)=>`<option value="${i}">${d}</option>`).join('')}</select>
     </label>
     <p class="obsInfo" id="etWindow"></p>
   </div>
   <details class="etMethod"><summary>How to read the maps and bars</summary>
     <p>Compare bars of the same color. The green scale runs from 0 to 1. Negative NDVI values have no green bar. Blue bars run from 0 to 12 mm/day. Each millimeter represents one liter of water per square meter.</p>
     <p>Each marker summarizes a 5 × 5 patch of map pixels. Values are approximate medians. The four starting patches have the same NDVI to two decimals. Select a letter, then tap either map to move that point.</p>
     <p>NDVI and daily ET come from the color scales of a published OpenET SSEBop example. The maps average available observations on July 3, 11, 19 and 27, 2018. The scales saturate at NDVI 0.9 and ET 12 mm/day. These are sample days, not a monthly total.</p>
     <p>Surface temperature comes from Landsat 8 on July 3 and 19 and Landsat 7 on July 11 and 27. We masked clouds, shadows, snow and missing data, then averaged available readings per pixel. Temperature colors span 25–50°C. Gray means no reading. Changing the temperature date leaves NDVI and ET unchanged.</p>
     <p>Temperature helps the model estimate ET. The two maps are related, so one cannot independently verify the other.</p>
     <p>${link('https://github.com/Open-ET/openet-ssebop/blob/3e03b05765e0d49c692f0901977be6989fdf98bd/examples/collection_overpass.ipynb','OpenET SSEBop · Landsat and gridMET')} · Adapted colors · ${link('https://www.apache.org/licenses/LICENSE-2.0','Apache 2.0')}</p>
     <p>${link('https://www.usgs.gov/landsat-missions/landsat-collection-2-surface-temperature','USGS Landsat Collection 2 surface temperature')} · ${link('https://planetarycomputer.microsoft.com/dataset/landsat-c2-l2','Microsoft Planetary Computer')} · Path 044, row 033</p>
   </details>
   </div>
 </div>`
 const box=$('#compareET'),maps=[...box.querySelectorAll('canvas')]
 // Keep the last controls reachable as the map resizes or the notes open.
 const column=box.querySelector('.etWorkspace')
 observation.layout=new ResizeObserver(()=>{
   column.style.setProperty('--et-height',column.offsetHeight+'px')
   draw()
 })
 observation.layout.observe(column)
 const out=box.querySelector('.etSamples'),key=$('#fieldKey'),slider=$('#splitET')
 const cursor=[w>>1,h>>1]
 let cross=false
 const palettes=[
   ['EFE7E1','003300'],
   ['DEC29B','E6CDA1','EDD9A6','F5E4A9','FFF4AD','C3E683','6BCC5C','3BB369','20998F','1C8691','16678A','114982','0B2C7A'],
   ['282779','3158B4','56BCD4','F4E7B9','F79E50','D65534','8A183A']
 ]
 const scales=[1,2].map(index=>`linear-gradient(to right,${palettes[index].map(c=>'#'+c).join(',')})`)
 const greens='linear-gradient(to right,#EFE7E1,#003300)'
 // Render the stationary rasters once. A drag needs only a clipped redraw.
 function makeLayer(layer){
   const canvas=document.createElement('canvas')
   canvas.width=w;canvas.height=h
   const c=canvas.getContext('2d'),im=c.createImageData(w,h)
   const colors=palettes[layer].map(v=>v.match(/../g).map(s=>parseInt(s,16)))
   const ramp=Array.from({length:256},(_,v)=>{
     if(layer===2&&!v)return [124,130,140,255]
     const f=layer===2?Math.min(1,Math.max(0,(v/5+15-25)/25)):v/255
     const z=f*(colors.length-1),i=Math.min(colors.length-2,Math.floor(z))
     return colors[i].map((val,b)=>val*(1-z+i)+colors[i+1][b]*(z-i)).concat(255)
   })
   for(let j=0;j<pair.length;j+=4){
     const v=layer===2?thermal[j+period]:pair[j+layer]
     im.data.set(ramp[v],j)
   }
   c.putImageData(im,0,0)
   return canvas
 }
 let layers
 function draw(){
   if(!layers)return
   const d=Math.round(w*split/100)
   for(const [k,cv] of maps.entries()){
     const ctx=cv.getContext('2d')
     ctx.drawImage(layers[0],0,0)
     if(d>0)ctx.drawImage(layers[k+1],0,0,d,h,0,0,d,h)
     if(d>0&&d<w){
       ctx.fillStyle='#06162699';ctx.fillRect(d-5,0,10,h)
       ctx.fillStyle='#fff';ctx.fillRect(d-2,0,4,h)
     }
     ctx.textAlign='center'
     const r=Math.min(29,Math.max(16,10*w/(cv.clientWidth||380)))
     ctx.font='bold '+Math.round(r*1.28)+'px sans-serif'
     // Repeat the same sample markers in both panels, with the active one on top.
     for(let j=1;j<=4;j++){
       const i=(slot+j)%4,[x,y]=points[i],dy=y>r*2+9?-1:1
       const xx=Math.max(r+3,Math.min(w-r-3,x)),yy=y+dy*(r+8)
       ctx.strokeStyle='white';ctx.lineWidth=3;ctx.fillStyle=i===slot?'#ffda70':'#092336'
       ctx.beginPath();ctx.arc(xx,yy,r,0,Math.PI*2);ctx.fill();ctx.stroke()
       ctx.fillStyle=i===slot?'#092336':'white';ctx.fillText(letters[i],xx,yy+r*.43)
       ctx.fillStyle='#fff';ctx.fillRect(x-4,y-4,8,8)
       ctx.strokeStyle='#092336';ctx.lineWidth=2;ctx.strokeRect(x-4,y-4,8,8)
     }
     if(cross){ctx.strokeStyle='#ffdb48';ctx.lineWidth=4;ctx.strokeRect(cursor[0]-10,cursor[1]-10,20,20)}
   }
 }
 function sample([x,y]){
   const n=[],e=[],t=[]
   for(let j=y-2;j<=y+2;j++)for(let i=x-2;i<=x+2;i++){
     const k=(j*w+i)*4
     if(pair[k+2]<=40){n.push(pair[k]/255-.1);e.push(pair[k+1]*12/255)}
     if(thermal[k+period])t.push(thermal[k+period]/5+15)
   }
   const median=a=>{
     if(a.length<13)return null
     a.sort((u,v)=>u-v)
     const m=a.length>>1
     return a.length%2?a[m]:(a[m-1]+a[m])/2
   }
   return {n:median(n),e:median(e),t:median(t)}
 }
 const rows=points.map((_,i)=>{
   const row=document.createElement('div')
   row.className='etColumns'
   row.innerHTML=`<button type="button" aria-label="Move patch ${letters[i]}">${letters[i]}</button><div></div><div class="etReveal"></div><strong class="etReveal"></strong>`
   row.firstChild.onclick=()=>{slot=i;cross=false;refresh()}
   out.append(row)
   return row
 })
 function record(){
   savedET={points:points.slice(),slot,split,period}
 }
 function renderBars(){
   if(!layers)return
   const bar=(v,d,max)=>v==null?'—':`<span>${v.toFixed(d)}</span><div class="labTrack"><i style="width:${Math.max(0,v/max*100)}%"></i></div>`
   const values=points.map(sample)
   rows.forEach((row,i)=>{
     const [button,green,blue,temp]=row.children,{n,e,t}=values[i]
     button.setAttribute('aria-pressed',i===slot)
     green.innerHTML=bar(n,2,1)
     blue.innerHTML=split?bar(e,1,12):'· · ·'
     temp.textContent=split?(t===null?'—':Math.round(t)+'°'):'· · ·'
   })
   const initial=points.every(([x,y],i)=>x===presets[i][0]&&y===presets[i][1])
   box.querySelector('h2').textContent=initial?'Four patches, the same greenness':'Compare your four patches'
   let message='Select a letter to choose which patch to move.'
   if(values.some(v=>v.n==null||v.e==null||(split&&v.t==null)))message='A dash means too few valid pixels. Try another spot.'
   else if(initial&&split&&period===0)message='A was about 6°C cooler than B and returned about 2.6 L/m² more water per day.'
   else if(initial&&split)message='Only the temperature date has changed. Is A still cooler than B?'
   else if(initial)message='All four read 0.68. Which one do you expect to be coolest?'
   key.textContent=message+' Tap either map to move '+letters[slot]+'.'
 }
 function refresh(){record();draw();renderBars()}
 function changePeriod(){
   $('#etPeriod').value=String(period)
   $('#etWindow').textContent=period?'Only temperature shows a single day. ET and NDVI still use the four overpasses.':'All three layers use available readings from July 3, 11, 19 and 27.'
   if(layers)layers[2]=makeLayer(2)
 }
 const mark=chooseTab('layerTabs',0,i=>set(i*50))
 function set(v,force=false){
   const changed=force||(!split!==!v)
   const legend=changed||((split===100)!==(v===100))
   split=v;slider.value=v;$('#pctET').textContent=v+'% revealed'
   mark(v===0?0:v===100?2:1)
   if(legend){
     box.querySelectorAll('.etLegend').forEach((el,i)=>{
       el.firstChild.textContent=v?(i?'25°C':'0'):'−0.1'
       el.lastChild.textContent=v?(i?'50°C':'12 mm/day'):'0.9 NDVI'
       el.querySelector('i').style.background=v?scales[i]:greens
     })
     box.querySelectorAll('.etHeading span').forEach((el,i)=>{
       el.textContent=v===0?'NDVI':v===100?['OpenET','Landsat'][i]:['ET | NDVI','°C | NDVI'][i]
     })
   }
   if(changed)renderBars()
   record();draw()
 }
 slider.oninput=()=>set(+slider.value)
 $('#etPeriod').onchange=e=>{period=+e.target.value;changePeriod();set(split||100,true)}
 $('#etReset').onclick=()=>{points=presets.slice();slot=period=0;cross=false;changePeriod();set(0,true)}
 function pick(x,y){
   if(!layers)return
   points[slot]=[Math.max(2,Math.min(w-3,x)),Math.max(2,Math.min(h-3,y))]
   slot=(slot+1)%4;cross=false
   refresh()
 }
 for(const cv of maps){
   cv.onkeydown=e=>{
     if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(...cursor);return}
     if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
     e.preventDefault();const i=e.key==='ArrowLeft'||e.key==='ArrowRight'?0:1
     cursor[i]=Math.min((i?h:w)-3,Math.max(2,cursor[i]+(e.key==='ArrowLeft'||e.key==='ArrowUp'?-6:6)))
     cross=true;draw()
   }
   let start=null,dragging=false
   cv.onpointerdown=e=>{
     if(!e.isPrimary||e.button!==0)return
     start=e.clientX;dragging=false;cv.setPointerCapture(e.pointerId)
   }
   cv.onpointermove=e=>{
     if(!cv.hasPointerCapture(e.pointerId)||start===null)return
     if(dragging||Math.abs(e.clientX-start)>5){
       dragging=true;const r=cv.getBoundingClientRect()
       set(Math.max(0,Math.min(100,Math.round(100*(e.clientX-r.left)/r.width))))
     }
   }
   cv.onpointerup=e=>{
     if(!e.isPrimary||start===null)return
     if(!dragging){
       const r=cv.getBoundingClientRect()
       pick(Math.floor((e.clientX-r.left)*w/r.width),Math.floor((e.clientY-r.top)*h/r.height))
     }
     start=null
   }
   cv.onpointercancel=()=>{start=null}
 }
 box.etSummary=()=>!layers?'':points.map((p,i)=>{
   const {n,e,t}=sample(p)
   const text=(v,d,u='')=>v==null?'—':v.toFixed(d)+u
   return letters[i]+' · NDVI ≈ '+text(n,2)+(split?' · ET ≈ '+text(e,1,' mm/day')+' · '+text(t,0,'°C'):'')
 }).join(' / ')
 changePeriod()
 set(split,true)
 Promise.all(['et-pair.png','et-temperature.png'].map(loadLayer)).then(images=>{
   if(!box.isConnected)return
   ;[pair,thermal]=images.map(img=>bitmap(img,w,h).data)
   layers=[0,1,2].map(makeLayer)
   refresh()
 }).catch(()=>{key.textContent='The satellite maps did not load. Reopen the activity to retry.'})
}

// The pictures show representative landscapes, not individual laser shots.
// Pixel coordinates are on the bundled 480 × 480 GIBS views.
const forestStops=[
 {src:'media/forest-chesapeake.jpg',name:'Shenandoah, Virginia',title:'Blue Ridge hardwoods',
  alt:'Autumn colors on wooded hills along Skyline Drive in Virginia',
  text:'Follow the ridges in the west. How many bright patches remain when you raise the cutoff from 20 to 35 m?',
  point:[85,274],cut:20,action:'Find a ridge'},
 {src:'media/forest-pacific.jpg',name:'Northern California',title:'Coast redwoods',
  alt:'Towering trunks of coast redwoods in the Jedediah Smith forest',
  text:'A coast redwood (Sequoia sempervirens) can top 100 m. Find a cell averaging over 45 m. Canopy height alone cannot identify a species.',
  point:[116,201],cut:35,action:'Find tall trees · 35 m'},
 {src:'media/forest-amazon.jpg',name:'Amazonas, Brazil',title:'Tropical rainforest',
  alt:'A river winds through dense rainforest near Manaus, Brazil',
  text:'Notice the diagonal gaps. As the space station passes north and south, its laser tracks cross. Near the equator the tracks spread out. Clouds can block the light.',
  action:'Why the stripes?'}
]
// One color per source class. Keep the source bytes intact for the sampling tool.
function canopyPalette(palette,heightOf){
 const stops=[[0,90,76,154],[10,45,126,197],[20,14,174,171],[30,148,223,102],[35,255,222,68],[45,255,255,231]]
 return palette.map(([,label])=>{
   const h=heightOf(label)
   const i=stops.findIndex(s=>s[0]>h)
   if(i<0)return stops.at(-1).slice(1)
   const [a,...before]=stops[i-1],[b,...after]=stops[i]
   return before.map((v,j)=>Math.round(v+(after[j]-v)*(h-a)/(b-a)))
 })
}
function forestCredits(){
 return `<details class="forestCredits"><summary>What do the gaps tell us?</summary>
 <p>GEDI sends pulses along eight tracks. Each footprint is about 25 m across. The next pulse lands about 60 m farther along the track, and neighboring tracks are about 600 m apart.</p>
 <p>The tilted orbit of the space station spreads its paths farther apart near the equator. They bunch up near the northern and southern edges of its orbit. That gives the Amazon fewer chances for a clear view. Clouds, water and rejected measurements can also leave gaps.</p>
 <p>This map shows where usable heights were recorded. To count visits, we would need the individual passes.</p>
 <p><a href="https://gedi.umd.edu/instrument/specifications/" target="_blank" rel="noopener">GEDI measurements</a> · <a href="https://ntrs.nasa.gov/api/citations/20200002117/downloads/20200002117.pdf#page=4" target="_blank" rel="noopener">Orbit diagram, Fig. 2</a> · <a href="https://www.nps.gov/articles/000/coast-redwood.htm" target="_blank" rel="noopener">Coast redwoods</a></p>
 <p>Regional photos illustrate the landscape. They show different sites from the selected cells.</p>
 <ul>
 <li><a href="https://commons.wikimedia.org/wiki/File:Shenandoah_Trees.jpg" target="_blank" rel="noopener">Shenandoah Trees</a> · Patrickneil · <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a>, resized</li>
 <li><a href="https://commons.wikimedia.org/wiki/File:Redwood_slope.jpg" target="_blank" rel="noopener">Redwood slope</a> · National Park Service, public domain</li>
 <li><a href="https://commons.wikimedia.org/wiki/File:Amazon12.jpg" target="_blank" rel="noopener">Amazon12</a> · Neil Palmer / CIAT · <a href="https://creativecommons.org/licenses/by-sa/2.0/" target="_blank" rel="noopener">CC BY-SA 2.0</a>, resized</li>
 </ul></details>`
}
async function openObservation(id){
 const state=observation={timer:0,raf:0}
 if(id==='et')return openET()
 const d=datasets[id],{k,w,h,cols,unit}=d
 const globe=k==='g',trees=k==='t',pace=k==='p',rain=k==='r'
 let index=d.start||0,opacity=globe?76:100,cutoff=trees?20:0,mode=0,lat=-5,lon=-62,pin=null
 const places=globe?[['Ogallala, NE',41.16,-101.72],['Amazon',-5,-62],['N. India',28,79],['California',37,-120],['Greenland',68,-44]]:
   rain?[['Gulf',25.02,-86.08],['Tallahassee',30.44,-84.28],['Atlanta',33.75,-84.39]]:
   pace?[['West',41.785,-83.074],['Central',41.691,-81.855],['East',42.48,-79.8]]:[]
 const tabs=trees?['Chesapeake','Pacific coast','Amazon']:pace?['Chlorophyll a','True color','Blend']:places.map(p=>p[0])
 const initial=rain?1:0
 const panel=$('#fieldStage')
 panel.innerHTML=`<h2>${d.title}</h2>
 <p class="obsInfo">${d.hint}</p>
 ${tabs.length?observationTabs(tabs):''}
 ${trees?'<div class="forestPair">':''}
 <div class="obsMap ${globe?'planet':''}"><canvas tabindex="0" id="obsCanvas" aria-label="${d.title} ${globe?'Rotate with arrow keys and press Enter to sample the center.':'Move the selection with arrow keys.'}" width="${globe?560:w}" height="${globe?560:h}"></canvas>
 <span id="obsStamp"></span><span id="obsLoad">Loading NASA observations…</span></div>
 ${trees?`<aside id="forestSpot"><img id="forestPhoto" alt=""><div>
 <span id="forestName"></span><strong id="forestTitle"></strong>
 <p id="forestText"></p><button type="button" class="btn sm" id="forestExample"></button>
 </div></aside></div>`:''}
 ${globe?`<div id="storageKey"><span>Below average</span><span>2004–09 mean</span><span>Above average</span></div>`:''}
 <div class="obsKey"><div id="obsColors"></div><div class="obsTicks">${d.legend.map(s=>'<span>'+s+'</span>').join('')}<strong>${unit}</strong></div></div>
 ${trees?`<div class="forestKey"><span><i></i>Below cutoff</span><span><i></i>No data</span>
 <button type="button" class="btn sm" id="forestTracks" aria-pressed="false">Show coverage</button></div>`:''}
 ${pace?observationTabs(places.map(p=>p[0]),'obsLocations'):''}
 <output id="sample" aria-live="off">Select a location on the map</output>
 ${trees?'':'<div id="obsTrace"></div>'}
 ${globe?'<p class="obsInfo" id="storageDelta" hidden></p>':''}
 ${d.length?`<div class="obsControl"><button id="runFrames" class="btn sm">Play</button><input id="frameIndex" type="range" min="0" max="${d.length-1}" value="${index}" aria-label="Observation date"><output id="frameDate"></output></div>`:''}
 ${trees||globe?`<label class="obsControl">${trees?'Minimum height':'Overlay'}<input id="amount" type="range" min="0" max="${trees?45:100}" value="${trees?cutoff:opacity}"><output id="amountLabel"></output></label>`:''}
 ${trees?'<div id="obsShares"></div>':''}
 ${trees?forestCredits():''}
 <p class="obsInfo">${d.note}</p>
 ${globe?`<details class="optional-lab"><summary>How much groundwater is left?</summary>
 <p>This map alone can’t tell us. We need to separate groundwater from other water stores, then use well records and aquifer properties to estimate how much remains. The pin near Ogallala samples one region, not the entire aquifer.</p>
 <p><a href="https://ne.water.usgs.gov/projects/HPA/index.html" target="_blank" rel="noopener noreferrer">USGS well records for the High Plains ↗</a> · <a href="https://grace.jpl.nasa.gov/data/get-data/" target="_blank" rel="noopener noreferrer">JPL GRACE long-term data and trends ↗</a></p></details>`:''}
 <small>Source · NASA GIBS ${globe?' / JPL Tellus GRACE-FO':trees?' / GEDI':pace?' / PACE':' / GPM IMERG'}</small>`
 const canvas=$('#obsCanvas'),ctx=canvas.getContext('2d')
 const palette=colorScales[k].slice(rain?2:1,rain?112:undefined)
 const code=(a,i=0)=>(a[i]<<16)|(a[i+1]<<8)|a[i+2]
 const values=new Map(palette.map(([rgb,str])=>[code(rgb),str.replace('>= ','≥ ')]))
 // Preserve the original GIBS lookup for all readings. Reverse the rendered
 // colors only, so the globe and key agree with the negative/positive bars.
 const displayPalette=globe?palette.slice().reverse():palette
 const globeColors=globe?new Map(palette.map(([rgb],i)=>[code(rgb),displayPalette[i][0]])):null
 const dates=[9,13,26]
 const date=(i=index)=>globe?monthName(i):rain?stormTime(i):pace?'Aug '+dates[i]+', 2024':tabs[i]
 const progress=()=>{if(d.length){
   $('#frameDate').textContent=date()
   $('#frameIndex').setAttribute('aria-valuetext',date())
 }}
 progress()
 const labelAmount=()=>{if(trees||globe)$('#amountLabel').textContent=trees?cutoff+' m':opacity+'%'}
 labelAmount()
 $('#obsColors').style.background='linear-gradient(to right,'+displayPalette.map(([c])=>'rgb('+c+')').join(',')+')'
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
 let data,globeData,selected=-1
 const layer=document.createElement('canvas');layer.width=w;layer.height=h
 const paint=layer.getContext('2d')
 const base=globe?bitmap(images[0]).data:null,land=globe?bitmap(images[1]).data:null
 const rad=Math.PI/180,size=canvas.width,center=size/2,R=center-5
 const lookup=(bytes,i)=>bytes[i+3]?values.get(code(bytes,i)):null
 const pixelLabel=i=>lookup(data,i)
 const heightOf=label=>parseFloat(label.replace(/[>≥]/g,''))
 // A location has one unblended measurement per frame. Cache a tiny trace,
 // reading source pixels directly rather than the rescaled globe or base image.
 const source=document.createElement('canvas')
 source.width=atlas.naturalWidth;source.height=atlas.naturalHeight
 const src=source.getContext('2d',{willReadFrequently:true})
 src.drawImage(atlas,0,0)
 const cell=(i,x,y)=>lookup(src.getImageData(i%cols*w+x,Math.floor(i/cols)*h+y,1,1).data,0)
 const trace=$('#obsTrace'),shares=$('#obsShares')
 const unavailable=rain?'No mapped rate':'No retrieval'
 let tracePin=null,storageSamples=[]
 function compareStorage(){
   const note=$('#storageDelta')
   const now=storageSamples[index],last=storageSamples[index-1]
   const interval=s=>s?.split(' – ').map(Number)
   const a=interval(now),b=interval(last)
   note.hidden=false
   const comparison=now?'Storage is '+(now.startsWith('-')||now.startsWith('<')?'below':'above')+' the 2004–09 mean.':'No reading for this location.'
   if(!a||!b||a.length!==2||b.length!==2||![...a,...b].every(Number.isFinite)){
     note.textContent=comparison+' A month-to-month change needs two consecutive readings within the scale.'
     return
   }
   // Preserve the source intervals. No midpoint estimate for saturated pixels.
   const lo=a[0]-b[1],hi=a[1]-b[0]
   const movement=lo>=0?'rose':hi<=0?'fell':null
   const amount=[Math.abs(lo),Math.abs(hi)].sort((x,y)=>x-y)
   const range=amount.map(n=>n.toFixed(2)).join('–')
   note.textContent=movement?
     'Since '+date(index-1)+', total storage '+movement+' by about '+range+' cm of water. '+comparison:
     'Storage stayed in the same map range as '+date(index-1)+'. '+comparison
 }
 function showTrace(){
   if(trees)return
   if(!pin){trace.hidden=true;if(globe)$('#storageDelta').hidden=true;return}
   trace.hidden=false
   if(pin!==tracePin){
     tracePin=pin
     const samples=Array.from({length:d.length},(_,i)=>cell(i,pin.x,pin.y))
     if(globe)storageSamples=samples
     // Use midpoints only to draw bars. Labels retain the source intervals.
     const mid=samples.map(s=>{
       if(!s)return null
       const ends=s.replace(/[<>≥]/g,'').split(' – ').map(Number)
       return (ends[0]+ends.at(-1))/2
     })
     const top=globe?30:Math.max(20,Math.ceil(Math.max(...mid)/20)*20)
     const caption=globe?'Storage anomaly':'Rain rate every two hours'
     const scale=globe?'−30 to +30 cm':'0–'+top+' mm/h'
     trace.className=globe?'signed':pace?'snapshot':''
     trace.innerHTML='<div class="obsStrip"></div>'
     const strip=trace.firstChild
     strip.setAttribute('role','group')
     strip.setAttribute('aria-label',pace?'Chlorophyll a in mg/m³':caption+' · '+scale)
     if(!pace){
       const title=document.createElement('div')
       title.className='obsScale'
       title.innerHTML='<span>'+caption+'</span><span>'+scale+'</span>'
       strip.before(title)
     }
     samples.forEach((s,i)=>{
       const btn=document.createElement('button')
       btn.type='button'
       const label=s?s+' '+unit:unavailable
       btn.title=date(i)+' · '+label
       btn.setAttribute('aria-label',btn.title)
       btn.onclick=()=>{
         window.logActivity?.('timeline',{action:'seeked',frame:i})
         const r=$('#frameIndex')
         r.value=i;r.oninput()
       }
       btn.onkeydown=e=>{
         const next={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:d.length-1}[e.key]
         if(next===undefined)return
         e.preventDefault()
         const target=strip.children[Math.max(0,Math.min(d.length-1,next))]
         target.focus();target.click()
       }
       if(pace){
         btn.innerHTML='<b>Aug '+dates[i]+'</b><span></span>'
         btn.lastChild.textContent=s||'—'
       }else if(s){
         const bar=document.createElement('i'),v=mid[i]
         bar.style.height=Math.max(2,Math.abs(v)/top*(globe?50:100))+'%'
         if(globe)bar.className=v<0?'deficit':'surplus'
         btn.append(bar)
       }else btn.textContent='—'
       strip.append(btn)
     })
     const labels=document.createElement('div')
     labels.className='obsLabels'
     if(!pace)labels.innerHTML=globe?'<span>Jan 2020</span><span>Jan 2021</span><span>Dec 2021</span>':'<span>Sep 26 · 00 UTC</span><span>Sep 27 · 12 UTC</span>'
     strip.after(labels)
   }
   if(globe)compareStorage()
   const buttons=trace.querySelectorAll('button')
   buttons.forEach((btn,i)=>{
     btn.setAttribute('aria-pressed',i===index)
     btn.tabIndex=i===index?0:-1
   })
 }
 // Count map pixels, not stems, acres or independent laser footprints.
 let coverage=false
 const forestColors=trees?canopyPalette(palette,heightOf):[]
 const classes=trees?new Map(palette.map(([rgb],i)=>[code(rgb),i])):null
 if(trees){
   $('#obsColors').style.background='linear-gradient(to right,'+forestColors.map(rgb=>'rgb('+rgb+')').join(',')+')'
 }
 // Decode all three regions once. Slider drags then do only a byte lookup per pixel.
 const heights=trees?tabs.map((_,n)=>{
   const pixels=src.getImageData(n*w,0,w,h).data,counts=new Uint32Array(46)
   const bins=new Uint8Array(w*h)
   for(let i=0;i<pixels.length;i+=4){
     const bin=pixels[i+3]?classes.get(code(pixels,i)):undefined
     if(bin===undefined)continue
     bins[i>>2]=bin+1
     counts[Math.floor(heightOf(palette[bin][1]))]++
   }
   for(let i=44;i>=0;i--)counts[i]+=counts[i+1]
   return {counts,bins}
 }):null
 function showShares(){
   shares.innerHTML='<b>'+(coverage?'Pixels with a canopy measurement':'Mean canopy height of at least '+cutoff+' m')+'</b>'+heights.map(({counts},i)=>{
     const pct=coverage?100*counts[0]/(w*h):100*counts[cutoff]/counts[0]
     const shown=pct>0&&pct<.1?'&lt;0.1':pct.toFixed(1)
     return '<div class="'+(i===index?'chosen':'')+'"><span>'+tabs[i]+'</span><i><b style="width:'+pct+'%"></b></i><span>'+shown+'%</span></div>'
   }).join('')+'<small>'+(coverage?'Share of the full map, including areas of water. A pixel can have more than one visit.':'Share of mapped pixels. Gaps are excluded.')+'</small>'
 }
 function showForest(){
   const f=forestStops[index]
   $('#forestPhoto').src=f.src
   $('#forestPhoto').alt=f.alt
   $('#forestName').textContent=f.name
   $('#forestTitle').textContent=f.title
   $('#forestText').textContent=f.text
   $('#forestExample').textContent=f.action
 }
 function prepare(){
   if(index===selected)return
   selected=index
   const frame=src.getImageData(index%cols*w,Math.floor(index/cols)*h,w,h)
   data=frame.data
   if(globe){
     globeData=new Uint8ClampedArray(data.length)
     for(let i=0;i<data.length;i+=4){
       if(!data[i+3])continue
       const rgb=globeColors.get(code(data,i))
       if(!rgb)continue
       globeData[i]=rgb[0]; globeData[i+1]=rgb[1]; globeData[i+2]=rgb[2]; globeData[i+3]=255
     }
     return
   }
   if(trees){
     showShares()
     const filtered=paint.createImageData(w,h),out=filtered.data
     const colors=[[6,17,30],...forestColors.map((rgb,i)=>coverage?[111,237,208]:
       heightOf(palette[i][1])<cutoff?[50,72,96]:rgb)]
     const bins=heights[index].bins
     for(let i=0,j=0;i<bins.length;i++,j+=4){
       const rgb=colors[bins[i]]
       out[j]=rgb[0];out[j+1]=rgb[1];out[j+2]=rgb[2];out[j+3]=255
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
       const mix=land[a]&&globeData[b+3]?opacity/100:0,shade=.66+.34*Math.sqrt(z)
       for(let j=0;j<3;j++)pixels[o+j]=shade*((1-mix)*base[a+j]+mix*globeData[b+j])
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
   const site=pin.name||coord(pin.lat,'N','S')+' '+coord(pin.lon,'E','W')
   $('#sample').textContent=site+' · '+(reading?(globe?reading.replace(' – ',' to '):reading)+' '+unit:unavailable)+(trees&&!coverage&&reading&&heightOf(reading)<cutoff?' · below cutoff':'')
   if(globe&&px===-50)$('#sample').textContent+=' · pin on far side'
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
   $('#obsStamp').textContent=(globe?'GRACE-FO':pace?'PACE · '+tabs[mode]:trees?(coverage?'GEDI coverage':'GEDI'):'IMERG')+'  /  '+date()
   progress();readPin();showTrace()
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
 const region=()=>rain?[-95,18,-73,40]:pace?[-84,40.5,-78,43.5]:[[-79,37,-75,41],[-125,39,-121,43],[-65,-5,-61,-1]][index]
 function choosePlace(i){
   const [name,phi,lambda]=places[i]
   const [west,south,east,north]=globe?[-180,-90,180,90]:region()
   if(globe){lat=phi;lon=lambda}
   pin={name,lat:phi,lon:lambda,x:Math.floor(w*(lambda-west)/(east-west)),y:Math.floor(h*(north-phi)/(north-south))}
   draw()
 }
 const mark=chooseTab('layerTabs',initial,i=>{
   if(globe||rain)return choosePlace(i)
   if(trees){index=i;resetPin();showForest()}
   if(pace)mode=i
   draw()
 })
 const markPlace=pace?chooseTab('obsLocations',0,choosePlace):mark
 function inspect(e){
   const rect=canvas.getBoundingClientRect(),a=(e.clientX-rect.left)/rect.width,b=(e.clientY-rect.top)/rect.height
   if(!trees)markPlace(-1)
   if(globe){
     const u=(a*size-center)/R,v=(center-b*size)/R,z2=1-u*u-v*v
     if(z2<0)return
     const t=lat*rad,z=Math.sqrt(z2)
     const phi=Math.asin(Math.max(-1,Math.min(1,Math.cos(t)*v+Math.sin(t)*z)))/rad,lambda=(lon+540+Math.atan2(u,Math.cos(t)*z-Math.sin(t)*v)/rad)%360-180
     const gx=Math.floor((lambda+180)*4),gy=Math.min(719,Math.floor((90-phi)*4))
     if(!land[(gy*1440+gx)*4]){resetPin();draw();$('#sample').textContent='Choose land to explore water storage';return}
     pin={x:gx>>1,y:gy>>1,lat:phi,lon:lambda}
   }else{
     const [west,south,east,north]=region()
     pin={x:Math.max(0,Math.min(w-1,Math.floor(a*w))),y:Math.max(0,Math.min(h-1,Math.floor(b*h))),lat:north-b*(north-south),lon:west+a*(east-west)}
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
     if(e.key==='Enter'||e.key===' '){
       e.preventDefault()
       const r=canvas.getBoundingClientRect()
       inspect({clientX:r.left+r.width/2,clientY:r.top+r.height/2})
       window.logActivity?.('map_inspect',{target:'observation',action:'keyboard'})
     }
     const delta={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,10],ArrowDown:[0,-10]}[e.key]
     if(delta){e.preventDefault();rotate(lon+delta[0],lat+delta[1])}
   }
 }else{
   canvas.onclick=inspect
   canvas.onkeydown=e=>{
     const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],Enter:[0,0]}[e.key]
     if(!delta)return
     e.preventDefault()
     const step=e.shiftKey?1:Math.ceil(w/50),r=canvas.getBoundingClientRect()
     const anchor=(pos,n,d)=>Math.max(.5,Math.min(n-.5,(pos??n/2)+.5+d*step))/n
     inspect({clientX:r.left+r.width*anchor(pin?.x,w,delta[0]),clientY:r.top+r.height*anchor(pin?.y,h,delta[1])})
     if(!e.repeat)window.logActivity?.('map_inspect',{target:'observation',action:'keyboard'})
   }
 }
 if(trees){
   function toggleCoverage(on){
     coverage=on
     selected=-1
     $('#forestTracks').setAttribute('aria-pressed',on)
     $('#forestTracks').textContent=on?'Show heights':'Show coverage'
     $('.forestKey span').innerHTML='<i></i>'+(on?'Mapped':'Below cutoff')
     $('.forestKey').classList.toggle('isCoverage',on)
     $('#amount').closest('label').hidden=on
     $('#fieldStage .obsKey').hidden=on
   }
   $('#forestTracks').onclick=()=>{
     toggleCoverage(!coverage)
     resetPin()
     if(coverage)$('#sample').textContent='Mint · a usable measurement. Dark gaps can still contain forest.'
     draw()
   }
   $('#forestExample').onclick=()=>{
     if(index===2){
       toggleCoverage(true)
       resetPin()
       $('#sample').textContent='Mint · mapped canopy. The gaps show where we lack usable measurements.'
       $('.forestCredits').open=true
       draw()
       return
     }
     const {point:[x,y],cut}=forestStops[index]
     toggleCoverage(false)
     cutoff=cut
     $('#amount').value=cutoff
     labelAmount()
     const [west,south,east,north]=region()
     pin={x,y,lat:north-(y+.5)/h*(north-south),lon:west+(x+.5)/w*(east-west)}
     draw()
   }
   showForest();draw()
 }
 else choosePlace(initial)
 }catch(e){
   if(state===observation){
     panel.inert=false
     $('#obsLoad').hidden=false
     $('#obsLoad').textContent='Map unavailable. Reload this page to retry.'
     console.error(e)
   }
 }
}

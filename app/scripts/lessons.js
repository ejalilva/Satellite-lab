const missions={}
// Keep temporarily paused lessons out of the catalog, presenter menu and related links.
const pausedMissions = new Set(['drought'])
const link=(url,label)=>'<a target="_blank" rel="noopener" href="'+url+'">'+label+' ↗</a>'
function mission(id,photo,prompt,options,answer,content='',extra={}){
 if(pausedMissions.has(id))return
 missions[id]={photo,prompt,options,answer,content}
 if(extra.instrument){
   missions[id].focus=true
   SCENES[id]=extra
 }
}
const video=(url,poster,caption)=>'<video controls playsinline preload="none" aria-label="'+caption+'" poster="media/'+poster+'.jpg" src="'+url+'"></video>'+link(url,caption)
const photo=(name,alt)=>'<img src="media/'+name+'.jpg" alt="'+alt+'">'

// Two samples in each full-size, 512 × 512 classroom image. The same points
// appear on the photographs and on the spectrum plot when students open it.
const lessonPairs={
 farms:{heading:'Two circles, two shades',lens:'cir',
   points:[[218,259,'Green circle'],[421,82,'Pale circle']],
   ask:'Which field reflects more near infrared? Check the third dot from the right on each curve. Could these two fields be the same crop planted weeks apart?'},
 flood:{heading:'Look for the waterline',lens:'swir',
   points:[[259,170,'Floodplain'],[61,290,'Western edge']],
   ask:'Which spot reflects almost no shortwave infrared? Check the last two dots on each curve. Switch to June with Before. Was water there then?'},
 fire:{heading:'Follow the western shore',lens:'swir',
   points:[[122,157,'Rust-colored slope'],[190,227,'Green slope']],
   ask:'Compare the two marked slopes. Where did green turn to rust? Now check which September curve rises as you go from near infrared to shortwave infrared.'}
}
function pairContent(id){
 const {heading,points,ask,lens}=lessonPairs[id]
 function marked(file,caption,samples,view){
   const rings=samples.map(i=>{
     const [x,y]=points[i]
     const radius=id==='fire'?15:6
     return '<g transform="translate('+(x+.5)+' '+(y+.5)+')"><circle r="'+radius+'" stroke="white" stroke-width="'+radius*.55+'"/><circle r="'+radius+'" stroke="'+PIN_COLORS[i]+'" stroke-width="'+radius*.31+'"/></g>'
   }).join('')
   return '<div><svg style="display:block;width:100%;border-radius:var(--r);margin-bottom:6px" viewBox="'+view+'" fill="none" role="img" aria-label="'+caption+'"><image href="media/'+file+'.jpg" width="512" height="512"/>'+rings+'</svg>'+caption+'</div>'
 }
 const images=id==='fire'
   ? marked('firebefore','June 28, 2021',[0,1],'0 0 512 512')+marked('fireafter','September 1, 2022',[0,1],'0 0 512 512')
   : points.map(([x,y,name],i)=>marked(id+'after',name,[i],[x-51,y-34,102,68].join(' '))).join('')
 if(id==='farms')return `<h2>Can we spot irrigation from space?</h2>
   <p>You manage groundwater in western Nebraska. Which fields might be drawing on it? A center-pivot sprinkler travels in a circle. Compare these two fields from July 3, 2026.</p>
   <div class="pair">${images}</div>`
 return '<h3>'+heading+'</h3><div class="pair">'+images+'</div><p>'+ask+'</p><button class="btn sm" id="comparePixels" data-lens="'+lens+'">Compare the two light curves →</button>'
}
function compareLessonPixels(){
 const {points,lens}=lessonPairs[S.id]
 // The sample coordinates refer to the original grid, never to a zoom tile.
 S.view=null
 S.which='after'
 S.pins=points.map(([x,y],c)=>({p:y*SIZE+x,c}))
 for(const b of $$('#when button'))b.setAttribute('aria-pressed',String(b.dataset.w==='after'))
 setStep(2)
 setLens(lens)
}
mission('farms','farmsafter','Which field would you investigate first for signs of active irrigation?',
 ['The dark green field','The pale brown field','Both fields equally'],
 'Green leaves suggest active growth. Rain could explain that growth, and a newly planted field can look pale even after watering. What would you check next?',
 pairContent('farms'))
const thresholdLesson={
 prompt:'What NDVI threshold worked best for you?',
 options:['Below 0.40','0.40 to 0.60, including both','Above 0.60'],
 answer:'Compare the maps. A low cutoff can include green grass. A high cutoff can miss young crops. What would a rainy week do to your rule?'
}
mission('flood','floodafter','Muddy water and wet soil look alike. Which band would you try first?',
 ['Blue','Green alone','Shortwave infrared'],
 'C · Shortwave infrared. Open water absorbs most of it, so even muddy water can look dark. Compare with green light to map water. Then check the June image to see which areas were already wet.',
 pairContent('flood'))
mission('fire','fireafter','You find a dark patch near Lake Almanor. Can you count it as burned forest?',
 ['Yes, darkness is enough','Check the same spot before the fire','Only if it touches the lake'],
 'B · Check the earlier image. The lake stays dark on both dates. Look for green forest that turned rust-colored in this infrared view. Bare rock and dry vegetation can also fool a burn map.',
 pairContent('fire'))
mission('bloom','lake','Which end of Lake Erie had the stronger chlorophyll signal on August 13?',
 ['West end','East end','About the same at both ends'],
 'A · The west end. On August 13 the West sample reached at least 20 mg/m³, compared with about 1.5 mg/m³ at East. Chlorophyll is a green pigment in tiny drifting organisms called phytoplankton. A strong signal can flag a bloom. Testing for toxins takes other evidence.',
 `<h3>One lake, two ways to see it</h3>
 ${photo('lake','A green swirl in western Lake Erie in a Landsat 9 image')}
 <small>${link(NA_CASES[4].source,'Landsat 9 · Lake Erie · August 13, 2024')}</small>
 <p>Follow one thin swirl in the Landsat image. Can you find it on the PACE map? Landsat shows finer shapes. PACE splits light into many narrow bands, revealing clues about the pigments in the water.</p>
 <h3>Would twelve color receptors beat three?</h3>
 ${photo('shrimp','Peacock mantis shrimp with stalked eyes')}
 <small>${link('https://commons.wikimedia.org/wiki/File:Odontodactylus_scyllarus_R%C3%A9union.jpg','Cédric Péneau')} · resized · ${link('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0')}</small>
 <p>Most people have three kinds of color cones. Some mantis shrimp have twelve kinds of color receptors. Which of us could tell two similar greens apart?</p>
 <details><summary>Check your guess · Watch Deep Look</summary><p>In ${link('https://doi.org/10.1126/science.1245824','a color test')}, mantis shrimp struggled to separate nearby shades. How a brain or a computer uses the signals matters too.</p><iframe loading="lazy" referrerpolicy="strict-origin" src="https://www.youtube-nocookie.com/embed/Lm1ChtK9QDU" title="Deep Look mantis shrimp" allowfullscreen></iframe>${link('https://www.youtube.com/watch?v=Lm1ChtK9QDU','Open video on YouTube')}</details>
 <h3>A year of ocean color</h3>
 ${video('https://assets.science.nasa.gov/content/dam/science/cds/svs/a030000/a031300/a031345/PACE_running_monthly_chlorophyll_1920x960.mp4','oci','NASA · a year of PACE chlorophyll')}
 <p>Watch the North Atlantic. In which season does the patch of high chlorophyll spread?</p>`,
 {instrument:'PACE',q:'Where is Lake Erie blooming?',where:'Lake Erie · August 2024',tag:'Phytoplankton · PACE',color:'#ab83ef'})
mission('et','july','A and B are almost equally green. From that alone, which lost more water in July?',
 ['A','B','We need another measurement'],
 'C · We need another measurement. Slide to OpenET. The deeper blue at A suggests more water loss per unit area. Evapotranspiration (ET) combines evaporation and water released by plants. Rain, irrigation and water already in the soil can all supply it.',
 `<h3>Could a larger field lose more water at half the depth?</h3>
 <p>Start at 120 mm over 10 hectares. Halve the depth and double the area. Can you make a second field lose more water than the first?</p>
 <label>Monthly ET · <b id="depthValue"></b><input id="etDepth" type="range" min="30" max="190" value="120" step="5"></label>
 <label>Field size · <b id="areaValue"></b><input id="etArea" type="range" min="1" max="100" value="10"></label>
 <div class="gc-panel"><span class="gc-tag">Water returned to the air</span><p id="etVolume" role="status"></p>
 <small>1 mm over 1 m² equals 1 liter. A hectare covers 10,000 m².</small></div>
 <small>These example fields are hypothetical. The satellite maps are approximately aligned. ${link('https://science.nasa.gov/mission/landsat/news/satellites-reveal-the-thirst-of-fields-and-forests/','NASA / Ross Walter · OpenET')}</small>`,
 {instrument:'OpenET',q:'Which green field lost more water?',where:'Rayne, Louisiana · July 2026',tag:'Water use · OpenET',color:'#30b4be'})
mission('rain','storm','The average rain rate is 20 mm per hour for 30 minutes. What would a rain gauge collect?',
 ['10 mm','20 mm','40 mm'],
 'A · 10 mm. In half an hour the gauge collects half the hourly amount. This movie skips three half-hour intervals between frames. You need all the intervals to calculate the storm total.',
 `<h3>One storm, two cities</h3><p>Pick Tallahassee and find its tallest bar. Switch to Atlanta. Which city had the higher peak in the samples? Could the biggest downpour have happened between frames?</p>
 <p>IMERG combines satellite observations every 30 minutes. A blank patch can mean light rain below the display threshold or a missing estimate.</p>
 ${link('https://gpm.nasa.gov/data/imerg','NASA GPM · how IMERG works')}`,
 {instrument:'IMERG',q:'Where did Helene’s rain go next?',where:'Hurricane Helene · September 2024',tag:'Rainfall · IMERG',color:'#48aaff'})
mission('lhasa','lhasa','Two hillsides get 100 mm of rain in a day. Which clue tells us where that amount is more unusual?',
 ['Which hill is taller','How often each location gets that much rain','How close each hill is to the sea'],
 'B · Compare each place with its own rainfall history. A storm can be exceptional in one city and more familiar in another. To assess landslide hazard, scientists also need to know about the slope and how wet the ground already is.',
 `<h3>From a satellite pass to an early warning</h3>
 <p>During Hurricane Melissa, which part of Jamaica would you check first? Follow the changes on the LHASA map. The model combines satellite rain estimates with information about the landscape and its recent conditions.</p>
 <p>Near real time means the estimates arrive soon after the satellite measurements. A nowcast helps responders decide where to look. A forecast uses predicted rainfall to look ahead. Neither tells us exactly which hillside will move.</p>
 <p>What local evidence would you want before issuing a public warning? Consider rain gauges, reports of blocked roads and observations from people on the ground.</p>
 ${link('https://gpm.nasa.gov/applications/weather/news/imerg-observes-precipitation-hurricane-melissa-jamaica','NASA GPM · Melissa over Jamaica')}`,
 {instrument:'LHASA',q:'Where could rain trigger a landslide?',where:'Jamaica · Hurricane Melissa · 2025',tag:'Landslides · NASA LHASA',color:'#f9ae60'})
mission('drought','drought','Maryland just had a week of near-normal rain. How much of the state was still in drought on November 19, 2024?',
 ['Less than a quarter','About half','All of it'],
 'C · All of Maryland was in moderate drought or worse. Look back four weeks. One wet week can leave a large rainfall deficit and dry soil behind.',
 `<h3>Would you redraw the map?</h3>
 <p>Start with just seven days of rain. Now switch to 28 days and check the topsoil. Would you still draw the same boundary?</p>
 <p>Every week a U.S. Drought Monitor author weighs precipitation, soil moisture, streamflow and reports of impacts. A statewide average can hide very different conditions from one county to the next.</p>
 ${link('https://droughtmonitor.unl.edu/About/WhatistheUSDM.aspx','How authors draw the map')}<br>${link('https://droughtmonitor.unl.edu/','This week’s U.S. Drought Monitor')}`,
 {instrument:'Drought',q:'Can a rainy week end a drought?',where:'Maryland · Fall 2024',tag:'Rain, soil moisture and drought',color:'#ffcb6a'})
mission('gravity','planet','How can two spacecraft sense water hidden underground?',
 ['See through the soil','Track the distance between them','Measure the color of rivers'],
 'B · Track the distance. A region that gains water gains mass. Its gravity tugs first on the leading satellite, then on the one behind it. Scientists use the tiny changes in spacing to estimate how much water a region gained or lost.',
 `<h3>Is the water underground?</h3>
 <p>Pick a region. Compare the same month in 2020 and 2021. Could a change in snowpack, rivers or soil moisture explain the difference? Scientists subtract estimates of these and other water stores to isolate groundwater.</p>
 <h3>Seasonal dip or lasting loss?</h3>
 ${video('https://svs.gsfc.nasa.gov/vis/a000000/a004400/a004415/grace_anom_comp_v2_2x_1080p30.mp4','tws','NASA · GRACE water storage, 2002–2015')}
 <p>The movie uses its own colors. Brown means less water than usual and green means more. Watch northern India across several years. Does the same pattern return every year?</p>
 ${link('https://svs.gsfc.nasa.gov/5676/','Compare with longer-term GRACE and GRACE-FO trends')}`,
 {instrument:'GRACE',q:'Can gravity reveal a shrinking aquifer?',where:'Global · 2020–2021',tag:'Water storage · GRACE / GRACE-FO',color:'#b699fa'})
mission('trees','gedi','A lawn and a forest look equally green. How could you tell which is taller?',
 ['Count green pixels','Time laser echoes','Measure red light alone'],
 'B · Time laser echoes. A laser on the space station sends a pulse toward Earth. Light scattered by the highest leaves returns first. Some light reaches the ground and takes longer to get back.',
 `<h3>Can you grow a 60-meter tree?</h3>
 <p>Light travels about 30 cm in one nanosecond, a billionth of a second. How long a delay would a 60 m tree produce?</p>
 <label>Time between echoes · <b id="delayValue"></b><input type="range" id="delay" min="20" max="600" step="20" value="200"></label>
 <svg viewBox="0 0 360 132" aria-hidden="true" style="display:block;width:100%;background:var(--card);border-radius:var(--r)">
 <path d="M15 113H345" stroke="var(--ink2)"/>
 <g id="treeProfile"><path d="M57 113V71" stroke="#ce935c" stroke-width="7"/><path d="M57 23l-25 41h11L23 89h68L71 64h11Z" fill="var(--accent)"/></g>
 <path id="treeRuler" stroke="var(--ink2)" fill="none" stroke-dasharray="3 3"/>
 <text x="135" y="28" fill="var(--ink2)" font-size="13">Echo from treetop</text>
 <text x="135" y="78" fill="var(--accent)" font-size="34" font-weight="700" id="treeHeight"></text>
 <text x="135" y="106" fill="var(--ink2)" font-size="13">Echo from ground</text></svg>
 <p id="heightResult" role="status"></p>
 <p>Why divide by two? The light travels the extra distance twice, down to the ground and back up. This example assumes a vertical beam and level ground.</p>
 ${video('https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004900/a004950/GEDI_Goddard_w_colorbar_1080p60.mp4','gedi','NASA · GEDI heights at Goddard')}
 <p>Look for gaps between the laser tracks. A gap means we have no measurement there. A forest could still be there.</p>`,
 {instrument:'GEDI',q:'How tall are the forests?',where:'Three regions · 2019–2023',tag:'Canopy height · GEDI',color:'#91bd4b'})
function showLesson(id){
 const m=missions[id]
 $('#challenge').textContent=m.prompt
 $('#answer').textContent=m.answer
 $('#reveal').open=false
 $('#fieldStage').replaceChildren()
 $('#farmIntro').innerHTML=id==='farms'?m.content:''
 $('#evidence').innerHTML=id==='farms'?'':m.content
 const water=['rain','lhasa','drought'].filter(k=>missions[k])
 if(water.includes(id)){
   const next=document.createElement('div')
   next.className='weatherLinks'
   next.innerHTML='<span class="gc-tag">Follow the rain</span>'+water.filter(k=>k!==id).map(k=>'<button class="btn sm" data-visit="'+k+'">'+({rain:'Track a storm',lhasa:'Check landslide hazard',drought:'Investigate a drought'})[k]+' →</button>').join('')
   next.onclick=e=>{const k=e.target.closest('[data-visit]')?.dataset.visit;if(k)start(k,1)}
   $('#evidence').prepend(next)
 }
 if(lessonPairs[id] && id!=='farms')$('#comparePixels').onclick=compareLessonPixels
 codeFor($('#joinPoll'),id,1);if(!m.focus)codeFor($('#joinLabels'),id,4)
 gcPoll()
 if(id==='trees'){
   const t=$('#delay')
   t.oninput=()=>{
     const h=Math.round(t.value*.15)
     $('#delayValue').textContent=t.value+' ns'
     $('#treeProfile').setAttribute('transform','translate(57 113) scale('+Math.sqrt(h/90)+' '+h/90+') translate(-57 -113)')
     $('#treeRuler').setAttribute('d','M57 '+(113-h)+' H104 L126 23 M97 113 L126 100')
     $('#treeHeight').textContent=h+' m'
     $('#heightResult').textContent=t.value+' ns × 0.30 m/ns ÷ 2 ≈ '+h+' m'
   }
   t.oninput()
 }
 if(id==='et'){
   const update=()=>{
     const depth=+$('#etDepth').value,ha=+$('#etArea').value
     const volume=depth*ha*10
     $('#depthValue').textContent=depth+' mm'
     $('#areaValue').textContent=ha+' ha'
     $('#etVolume').textContent=volume.toLocaleString()+' m³ · '+(volume*1000).toLocaleString()+' liters'
   }
   $('#etDepth').oninput=$('#etArea').oninput=update
   update()
 }
}

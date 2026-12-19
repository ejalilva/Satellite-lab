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

// Samples in each full-size, 512 × 512 classroom image. The same points
// appear on the photographs and on the spectrum plot when students open it.
const lessonPairs={
 farms:{heading:'Three circles, two greens',lens:'nat',
   points:[[218,259,'A · Green circle'],[421,82,'B · Pale circle'],[123,449,'C · Second green circle']],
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
   : (id==='farms'?[0,2]:[0,1]).map(i=>{const [x,y,name]=points[i];return marked(id+'after',name,[i],[x-51,y-34,102,68].join(' '))}).join('')
 if(id==='farms')return `<h2>Two circles in July</h2>
   <p>A long sprinkler arm rotates around a central pivot, watering a circle. The shape tells us where farmers <em>can</em> irrigate. Can we tell whether they did? Compare A and C on July 3, 2026.</p>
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
mission('farms','farmsafter','A and C both look green. Which field do you predict lost more water to the air per day?',
 ['Field A','Field C','About the same'],
 'Color alone cannot tell us how much water leaves a field. Compare their infrared signals. Later, a separate OpenET example will show how two equally green places can lose different amounts of water.',
 pairContent('farms'))
const trainingLesson={
 prompt:'Which examples would you give an AI that needs to map crops in unfamiliar places?',
 options:['1,000 pixels from one farm','100 pixels from ten farms','50 pixels from several states'],
 answer:'What matters besides the number of pixels? Try examples from different places, then look for mistakes on fields the model has never seen.'
}
const thresholdLesson={
 prompt:'Your map mistakes grass for crops. What would you try first?',
 options:['Raise the greenness cutoff','Check another date','Compare more colors of light'],
  answer:'Lower the cutoff and you may include grass. Raise it and you may miss young crops. If grass and crops have the same NDVI, can any cutoff separate them? Try Train AI to test whether other bands help.'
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
mission('et','intro-et','A and B are equally green. Can you tell which returned more water to the air per day?',
 ['Patch A','Patch B','We need another measurement'],
 'C · NDVI alone can’t tell us. Choose Reveal both. In the starting set, A returned about 9.0 mm/day and B about 6.4 mm/day. Which one was cooler?',
 `<h3>Which patch is cooler, and why might that be?</h3>
 <p>Compare A and B on the surface temperature map. Think of a wet shirt drying in the sun. Turning water into vapor takes energy, so the shirt cools. A field can cool the same way.</p>
 <p>Roots take up water and leaves release water vapor. That’s <b>transpiration</b>. Add evaporation from soil and wet surfaces and you get <b>evapotranspiration (ET)</b>.</p>
 <p>Landsat senses thermal infrared radiation. Scientists use it to estimate surface temperature, then combine it with weather and vegetation data to estimate ET.</p>
 <details class="optional-lab"><summary>Try it · Where does the energy go?</summary>
 <p>Keep sunlight and weather the same. Send more energy into evaporation. How much is left to warm the air?</p>
 <label for="cooling">Energy for ET · <b id="latentShare"></b></label>
 <input type="range" min="10" max="90" step="5" value="65" id="cooling">
 <div class="energyTrack"><i></i></div><p id="heatShare" aria-live="polite"></p>
 <p class="small">Simplified energy budget after ground heat. Under similar conditions, more evaporation usually means a cooler surface.</p></details>
 <section class="waterCase" aria-labelledby="utahTitle">
   <span class="gc-tag">Price River, Utah · 2023</span>
   <h3 id="utahTitle">Switching crops saved an estimated 105 million liters of water</h3>
   <img src="media/price-river.png" alt="The Price River watershed in east-central Utah, from Scofield Reservoir past the town of Price to the Green River.">
   <small>Watershed map · ${link('https://www.usgs.gov/national-hydrography/watershed-boundary-dataset','USGS and USDA NRCS')} · U.S. Census Bureau</small>
   <p>One project switched crops on <b>150 acres</b>. How much water would the original crop have used?</p>
   <p>Water managers used OpenET to compare the project with a nearby field growing the original crop. They used nonirrigated land to account for rainfall.</p>
   <p>The project aimed to save 114 acre-feet. At season’s end, managers estimated the new crop had consumed <b>85 acre-feet less irrigation water</b>, about 105 million liters.</p>
   <small>${link('https://www.ucrcommission.com/wp-content/uploads/2024/06/2023_SCPP_Report_June2024.pdf#page=19','Upper Colorado River Commission · 2023 pilot report, Table 7')}</small>
 </section>
 <h3>How much water is left?</h3>
 <p>ET tells us how much water went back into the air. Some came from rain or soil moisture. Some may have been pumped from wells. Back in Nebraska, is the region gaining or losing stored water?</p>
 <button class="btn go" id="toStorage">Explore water storage · GRACE →</button>
 <details class="optional-lab"><summary>Could a larger field lose more water at half the depth?</summary>
 <p>Start at 120 mm over 10 hectares. Halve the depth and double the area. Can you make a second field lose more water than the first?</p>
 <label>Monthly ET · <b id="depthValue"></b><input id="etDepth" type="range" min="30" max="190" value="120" step="5"></label>
 <label>Field size · <b id="areaValue"></b><input id="etArea" type="range" min="1" max="100" value="10"></label>
 <div class="gc-panel"><span class="gc-tag">Water returned to the air</span><p id="etVolume" role="status"></p>
 <small>1 mm over 1 m² equals 1 liter. A hectare covers 10,000 m².</small></div>
 <small>These example fields are hypothetical. The calculator uses monthly totals. The map shows average daily rates on the sampled days.</small></details>`,
 {instrument:'OpenET',q:'Do equally green fields use the same amount of water?',where:'Sacramento Valley, California · July 2018',tag:'Water use · OpenET',color:'#30b4be'})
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
mission('gravity','planet','How could two spacecraft detect a change in the mass of water below them?',
 ['See through the soil','Track the distance between them','Measure the color of rivers'],
 'B · Track the distance. A region that gains water gains mass. Its gravity tugs first on the leading satellite, then on the one behind it. Scientists use the tiny changes in spacing to estimate how much water a region gained or lost.',
 `<div id="gravityDemo"></div>
 <h3>Is it all groundwater?</h3>
 <p>GRACE senses changes in the mass of water across hundreds of kilometers. To isolate groundwater change, scientists account for snow, soil moisture, rivers, lakes and other stores.</p>
 <details class="optional-lab"><summary>Where is the Ogallala aquifer?</summary>
 <div class="highPlains"><img src="media/high-plains.png" alt="The High Plains aquifer boundary in yellow extends from South Dakota to Texas. Western Nebraska is in its northern part.">
 <div><p>The Ogallala Formation makes up much of the High Plains aquifer. The yellow outline shows the whole aquifer system across eight states. Find western Nebraska near North Platte.</p>
 <p>Do water levels change the same way everywhere? Compare Nebraska and Texas on the ${link('https://pubs.usgs.gov/sir/2023/5143/sir20235143.pdf#page=10','USGS well map, about 1950–2019')}.</p>
 <small>${link('https://www.usgs.gov/media/images/high-plains-aquifer','USGS · High Plains aquifer boundary')}</small></div></div></details>
 <p>Compare the same month in 2020 and 2021 near Ogallala. What else would you check before blaming irrigation?</p>
 <h3>Seasonal dip or lasting loss?</h3>
 ${video('https://svs.gsfc.nasa.gov/vis/a000000/a004400/a004415/grace_anom_comp_v2_2x_1080p30.mp4','tws','NASA · GRACE water storage, 2002–2015')}
 <p>The movie uses its own colors. Brown means less water than usual and green means more. Watch northern India across several years. Does the same pattern return every year?</p>
 ${link('https://svs.gsfc.nasa.gov/5676/','Compare with longer-term GRACE and GRACE-FO trends')}`,
 {instrument:'GRACE',q:'Is the region gaining or losing water?',where:'Ogallala to the globe · 2020–2021',tag:'Water storage · GRACE / GRACE-FO',color:'#b699fa'})
mission('trees','gedi','A satellite estimates a forest canopy is 35 meters tall. What range would you report?',
 ['34.99 to 35.01 meters','34 to 36 meters','30 to 40 meters','I need to know how it was measured'],
 'The estimate alone cannot tell us the uncertainty. GEDI times laser echoes from the canopy and ground. Each shot covers a patch of forest. The terrain, canopy and quality of the echoes matter. How could we check the estimate from the ground?',
 `<details class="optional-lab"><summary>Why does GEDI leave stripes?</summary>
 <p>Both use light. A satellite camera collects reflected sunlight from many places across a wide strip. GEDI sends its own short pulses of near-infrared laser light and times the echoes, even at night.</p>
 <p>Spreading one pulse over a huge area would weaken the echo from each spot and mix many different heights. GEDI concentrates its light into spots about 25 m across. As the space station moves, the spots trace eight tracks.</p>
 <p>Try <b>Show coverage</b>. A gap means no height measurement there. ${link('https://gedi.umd.edu/mission/technology/','Inside GEDI')}</p></details>
 <h3>Can you grow a 60-meter tree?</h3>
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
`,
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
 $('#joinPoll').style.display='none';if(!m.focus)codeFor($('#joinLabels'),id,4)
 gcPoll()
 if(id==='gravity')mountGravityDemo($('#gravityDemo'))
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
   $('#toStorage').onclick=()=>start('gravity',1)
   const cooling=$('#cooling')
   cooling.oninput=()=>{
     const v=Number(cooling.value)
     $('#latentShare').textContent=v+'%'
     $('.energyTrack i').style.width=v+'%'
     $('#heatShare').textContent=v+'% for ET · '+(100-v)+'% to heat the air'
   }
   cooling.oninput()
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

// A two-band teaching example, separate from the models fitted to class labels.
function explainLearner(kind,hard=false){
 const root=$('#modelSketch')
 const label=(x,y,t,size=14,color='#16334a')=>`<text x="${x}" y="${y}" fill="${color}" font-size="${size}" font-weight="600" text-anchor="middle">${t}</text>`
 const line=(x,y,u,v,color='#99aebe',width=2)=>`<path d="M${x} ${y} L${u} ${v}" stroke="${color}" stroke-width="${width}"/>`
 const box=(x,y,w,t,fill='#dce8ef')=>`<rect x="${x-w/2}" y="${y-15}" width="${w}" height="30" rx="7" fill="${fill}"/>`+label(x,y+5,t,13)
 let art='',question='',note='',control=''
 if(kind==='lin'){
   question=hard?'What if we have four labels?':'Can one straight line separate two groups?'
   const regions=hard?[
     ['#c6ebd4','Crops','49,16 183,16 183,89 49,89',113,41],
     ['#c2ddf4','Water','49,89 183,89 183,178 49,178',113,124],
     ['#f8d6bc','Town','183,89 346,89 346,178 183,178',261,124],
     ['#f5e7a9','Dry fields','183,16 346,16 346,89 183,89',261,41]
   ]:[]
   for(const [fill,name,points,x,y] of regions){
     art+=`<polygon points="${points}" fill="${fill}" stroke="#708293"/>`+label(x,y,name)
     for(const [dx,dy] of [[-31,17],[5,31],[24,16],[-15,24]])art+=`<circle cx="${x+dx}" cy="${y+dy}" r="4.5" fill="#234257"/>`
   }
   if(!hard){
     art+='<path d="M65 161L309 19" stroke="#526d85" stroke-width="2.5" stroke-dasharray="6 4"/>'
     for(const [x,y] of [[83,78],[114,56],[172,40],[111,95],[147,72]])art+=`<circle cx="${x}" cy="${y}" r="7" fill="#08785e"/>`
     for(const [x,y] of [[175,141],[240,115],[276,150],[298,73],[307,120]])art+=`<rect x="${x-6}" y="${y-6}" width="12" height="12" fill="#bf561b"/>`
   }
   art+=line(49,16,49,178)+line(49,178,346,178)+label(200,198,'Red reflectance →',13)+'<g transform="translate(23 99) rotate(-90)">'+label(0,0,'Near infrared →',13)+'</g>'
   note=hard?'Each colored region shows which label scores highest. A grassy pixel in the green region would be mistaken for crops.':'Each mark is one pixel. A line separates the crops from the other surfaces. If the squares surrounded the dots, one line couldn’t do it.'
   control=`<button class="btn sm" type="button" id="tricky">${hard?'Show two labels':'Show four labels'}</button>`
 }else if(kind==='rf'){
   question='Can you follow a decision tree?'
   art=line(188,29,87,83,'#08785e',3)+line(188,29,291,83)+line(87,83,48,144,'#08785e',3)+line(87,83,137,144)
   art+=box(188,24,166,'Near infrared > 40%?')+label(113,53,'Yes',12)+label(264,53,'No',12)+box(87,84,128,'Red < 10%?')+box(291,84,120,'Other surface')+label(45,118,'Yes',12)+label(135,118,'No',12)+box(48,145,76,'Crops','#ace6c8')+box(146,145,96,'Other')
   note='Try 57% near infrared and 4% red. Follow the green path. What would change if red rose to 12%?'
 }else{
   question='How does a baby learn a familiar face?'
   const a=hard?[31,22]:[57,4]
   const h=[Math.max(0,a[0]-40),Math.max(0,12-a[1]),Math.max(0,a[1]-12)]
   const crop=h[0]+h[1]>h[2]
   for(const y of [63,139])for(const [j,v] of [45,107,169].entries())art+=line(83,y,151,v,h[j]?'#168172':'#c5d2d9',h[j]?3:1)
   for(const [j,v] of [45,107,169].entries())for(const y of [63,139])art+=line(211,v,286,y,h[j]?'#168172':'#c5d2d9',h[j]?3:1)
   art+=label(48,15,'Bands',13)+label(181,15,'Clues',13)+label(319,15,'Labels',13)+box(48,63,85,'NIR '+a[0]+'%')+box(48,139,85,'Red '+a[1]+'%')
   ;['High NIR','Low red','High red'].forEach((t,j)=>art+=box(181,45+j*62,84,t,h[j]?'#ace6c8':'#e3eaf0'))
   art+=box(319,63,78,'Crops',crop?'#ace6c8':'#e3eaf0')+box(319,139,78,'Other',crop?'#e3eaf0':'#ace6c8')
   control=`<button class="btn sm" type="button" id="tricky">Try the ${hard?'green':'pale'} field</button>`
   note='A baby sees Dad in a hat, in pajamas and outside in bright sunlight. Over time, the baby recognizes him even in a new place. Which clues stay useful as the light and clothes change?'
 }
 root.innerHTML=`<h3>${question}</h3><svg viewBox="0 0 368 208" role="img" aria-label="${question} ${note}">${art}</svg><p>${note}</p>${control}<small>Illustration · two bands · ${kind==="lin"&&hard?"four labels":"two labels"}</small>`
 if(control)$('#tricky').onclick=()=>explainLearner(kind,!hard)
}

const problemImages={
  "lhasa": {
    "file": "media/lhasa.png",
    "alt": "A NASA landslide hazard map of Jamaica marks Montego Bay and Kingston.",
    "credit": "NASA · LHASA",
    "url": "https://portal.nccs.nasa.gov/datashare/landslides/nrt/hazard/tif/"
  },
  "farms": {
    "file": "media/intro-farms.jpg",
    "alt": "A long center-pivot arm sprays water over rows of Nebraska crops.",
    "credit": "USGS · Nebraska",
    "url": "https://www.usgs.gov/media/images/center-pivot-low-energy-sprinkler-irrigation-nebraska"
  },
  "flood": {
    "file": "media/intro-flood.jpg",
    "alt": "Three Landsat views show floodwater spreading around Lake Manchar, Pakistan, from June to September 2022.",
    "credit": "Joshua Stevens, NASA Earth Observatory · Landsat / USGS",
    "url": "https://science.nasa.gov/earth/earth-observatory/lake-manchar-is-overflowing-150306/"
  },
  "fire": {
    "file": "media/intro-fire.jpg",
    "alt": "A plume from the Dixie Fire towers over Lake Almanor, California, on August 4, 2021.",
    "credit": "NASA · ISS crew photo ISS065-E-220417",
    "url": "https://science.nasa.gov/earth/earth-observatory/californias-dixie-fire-keeps-on-growing-148669/"
  },
  "bloom": {
    "file": "media/intro-bloom.jpg",
    "alt": "Green swirls trace an algal bloom along the Lake Erie shoreline in October 2011.",
    "credit": "Jesse Allen and Robert Simmon, NASA Earth Observatory · Landsat / USGS",
    "url": "https://science.nasa.gov/earth/earth-observatory/toxic-algae-bloom-in-lake-erie-76127/"
  },
  "et": {
    "file": "media/intro-et.jpg",
    "alt": "A ground station measures evapotranspiration beside a center pivot in the Milk River Basin.",
    "credit": "Roy Sando, USGS · Milk River Basin",
    "url": "https://www.usgs.gov/media/images/eddy-covariance-tower-milk-river-basin"
  },
  "gravity": {
    "file": "media/intro-gravity.jpg",
    "alt": "Illustration of the two GRACE Follow-On spacecraft orbiting Earth in tandem.",
    "credit": "NASA/JPL-Caltech · Artist’s rendering",
    "url": "https://science.nasa.gov/photojournal/grace-fo-spacecraft-artists-rendering-2/"
  },
  "rain": {
    "file": "media/intro-rain.jpg",
    "alt": "Hurricane Helene over the Gulf of Mexico as seen from the International Space Station.",
    "credit": "NASA · ISS, September 2024",
    "url": "https://www.nasa.gov/blogs/spacestation/2024/09/26/spacex-crew-9-nears-launch-during-station-upkeep-duties/"
  },
  "trees": {
    "file": "media/forest-pacific.jpg",
    "alt": "Tall coast redwoods on a forest slope in northern California.",
    "credit": "National Park Service · Jedediah Smith",
    "url": "https://commons.wikimedia.org/wiki/File:Redwood_slope.jpg"
  }
}
const problems={
 lhasa:['Jamaica · Hurricane Melissa','Which hillsides need a closer look?',
   'The same amount of rain can be ordinary in one place and exceptional in another. Compare the rainfall history in two cities, then follow the landslide hazard map.'],
 farms:['Western Nebraska · Irrigation','How long can groundwater support these farms?',
   'Farmers pump water from the Ogallala aquifer. When pumping outpaces recharge, less water remains for future crops. First, can we find signs of irrigation from space?'],
 et:['California · Water use','Do equally green fields use the same amount of water?',
   'A water district needs to track summer water use. These four patches all have an NDVI of 0.68. Can you tell which one returned the most water to the air?'],
 gravity:['High Plains · Water storage','Is the region around Ogallala losing stored water?',
   'To plan for another dry summer, a water manager needs to know how much is left underground. What can gravity tell us about the water stored across the High Plains?'],
 trees:['Forests · Canopy height','Where would you look for the tallest trees?',
   'From above, a young forest can look as green as an old one. How could a laser on the space station tell us how far the treetops are above the ground?'],
 rain:['Hurricane Helene · September 2024','Where did Helene bring the heaviest rain?',
   'A storm can keep dropping rain long after it leaves the coast. Follow Helene inland and compare the downpours in Tallahassee and Atlanta.'],
 flood:['Pakistan · Floods of 2022','How far did the floodwater spread?',
   'Rescue teams need to know which areas went underwater. Compare the same places before and after the monsoon. Can you separate new flooding from permanent water?'],
 fire:['California · Dixie Fire','How much forest burned near Lake Almanor?',
   'A recovery team needs a map of the burn scar. Can you find where forest disappeared without counting the lake or rocks that were already bare?'],
 bloom:['Lake Erie · Water quality','Where should a water crew test for an algal bloom?',
   'A crew can sample only one end of the lake today. Use the satellite’s chlorophyll signal to choose a starting point. A water sample can tell us whether toxins are present.']
}
function showBrief(id){
 const root=$('#missionBrief')
 root.hidden=!problems[id]
 if(root.hidden || root.dataset.mission===id)return
 root.dataset.mission=id
 const [place,title,text]=problems[id], image=problemImages[id]
 root.innerHTML=`<div class="briefBody"><div class="briefPhoto">
   <img src="${image.file}" alt="${image.alt}">${link(image.url,image.credit)}</div>
   <div><span class="gc-tag">${place}</span><h2 id="problemTitle">${title}</h2><p>${text}</p></div></div>`
}

// The same smooth speed pulse passes each craft over the same location.
// Relative displacement is exaggerated. This is a teaching sketch, not orbit data.
let pauseGravityDemo = null
function stopGravityDemo(){
  if(pauseGravityDemo) pauseGravityDemo()
  pauseGravityDemo=null
}
function mountGravityDemo(element){
  stopGravityDemo()
  if(!element)return
  const stars=Array.from({length:42},(_,n)=>
    `<circle cx="${(n*149+9)%415}" cy="${(n*n*5+n*11+5)%117}" r="${.45+(n%4)*.19}" opacity="${.22+(n%7)*.074}"/>`).join('')
  element.innerHTML=`
    <h3>What changes the gap?</h3>
    <svg viewBox="0 0 416 224" role="img" aria-label="Two satellites travel to the right over extra water mass. Their separation grows and then shrinks. Motion and distances are exaggerated." style="display:block;width:100%;height:auto;border-radius:14px;background:#061931">
      <defs>
        <linearGradient id="gdSky" x2="0" y2="1"><stop stop-color="#081526"/><stop offset=".47" stop-color="#0c2848"/><stop offset=".73" stop-color="#17638a"/><stop offset="1" stop-color="#51acc3"/></linearGradient>
        <linearGradient id="gdOcean" x2="0" y2="1"><stop stop-color="#185e87"/><stop offset="1" stop-color="#071e37"/></linearGradient>
        <radialGradient id="gdLake"><stop stop-color="#a5fcf6"/><stop offset=".55" stop-color="#41dfdb"/><stop offset="1" stop-color="#19b6cc"/></radialGradient>
        <pattern id="gdCells" width="6" height="5" patternUnits="userSpaceOnUse"><rect width="6" height="5" fill="#1d4168" stroke="#9acadd" stroke-width=".65"/></pattern>
        <clipPath id="gdSurface"><path d="M-5 168Q208 91 421 168V228H-5Z"/></clipPath>
        <g id="gdCraft" stroke-linejoin="round">
          <path d="M-19 6L-13 -9H11L18 5L13 10H-16Z" fill="#b6cad5" stroke="#f4fafc" stroke-width="1.1"/>
          <path d="M-14 -7H9L14 4H-18Z" fill="url(#gdCells)"/>
          <path d="M-17 6H14L11 9H-15Z" fill="#e9a544"/>
          <path d="M11 -9L18 -5L22 5L14 5Z" fill="#ffd27a" stroke="#fff0ca"/>
          <path d="M-10 -10H7L5 -13H-7Z" fill="#e7f4ff"/>
          <ellipse cx="19" cy="0" rx="2.8" ry="5" fill="#865824" stroke="#ffe0a5"/>
        </g>
      </defs>
      <rect width="416" height="224" fill="url(#gdSky)"/>
      <g fill="#d5efff">${stars}</g>
      <g fill="#f0f7ff" font-family="system-ui,sans-serif" font-size="14" font-weight="600">
        <text x="16" y="25" fill="#99f5e8">GRACE-FO</text>
        <text x="399" y="25" text-anchor="end">Flight direction →</text>
        <path d="M0 84H416" stroke="#87c2e7" stroke-dasharray="2 6" opacity=".6"/>
        <g data-gap>
          <path data-rule fill="none" stroke="#f6cf81" stroke-width="1.5"/>
          <text y="48" data-distance text-anchor="middle" fill="#ffe1a9" font-size="14">Gap</text>
        </g>
        <path data-beam stroke="#ffda83" stroke-width="2" stroke-dasharray="4 3"/>
        <g data-rear><use href="#gdCraft"/><text text-anchor="middle" y="34">Follower</text></g>
        <g data-front><use href="#gdCraft" transform="scale(-1 1)"/><text text-anchor="middle" y="34">Leader</text></g>
      </g>
      <g clip-path="url(#gdSurface)">
        <rect y="125" width="416" height="100" fill="url(#gdOcean)"/>
        <path d="M-5 125H423V168L395 172 373 161 344 162 327 180 308 177 275 206 257 202 249 187 210 181 181 195 144 183 132 201 116 193 94 204 84 187 44 192 -5 182Z" fill="#246258"/>
        <path d="M25 161L98 143 122 157 153 141 189 146 224 126 321 151 342 163 307 171 273 189 241 174 216 184 164 179 140 172 103 182 59 176Z" fill="#458978"/>
        <path d="M110 143L143 147 160 157 187 147 178 162 147 167 136 158Z M267 139L290 148 277 155 264 172 251 165Z" fill="#84b681"/>
        <ellipse cx="208" cy="156" rx="62" ry="23" fill="#60efe9" opacity=".13"/>
        <ellipse cx="208" cy="156" rx="53" ry="19" fill="none" stroke="#77ecdf" stroke-width="1.5" opacity=".65"/>
        <path d="M166 158L176 153 188 154 203 144 217 150 233 145 250 155 241 162 223 161 203 169 193 162 178 165Z" fill="url(#gdLake)" stroke="#bafbf1"/>
        <path d="M208 160V185" stroke="#bafbf1" stroke-width="1.5"/>
        <rect x="134" y="182" width="148" height="29" rx="14" fill="#071b32"/>
        <text x="208" y="202" fill="#adfff4" font-family="system-ui,sans-serif" font-size="15" font-weight="600" text-anchor="middle">Extra water mass</text>
      </g>
      <path d="M-5 168Q208 91 421 168" fill="none" stroke="#9df7fb" opacity=".24" stroke-width="8"/>
      <path d="M-5 168Q208 91 421 168" fill="none" stroke="#caf8ff" stroke-width="2"/>
    </svg>
    <div style="display:flex;align-items:center;gap:8px;margin-top:8px">
      <button type="button" class="btn sm" data-toggle>Play</button>
      <input type="range" data-time min="0" max="1000" step="1" value="0" aria-label="Position in satellite pass" style="flex:1;min-width:42px;margin:0">
      <button type="button" class="btn sm" data-replay>Replay</button>
    </div>
    <p data-phase aria-live="polite" style="min-height:3em"></p>
    <small>Gap changes exaggerated. <a href="https://grace.jpl.nasa.gov/resources/40/grace-fo-from-range-observations-to-global-mass-change/" target="_blank" rel="noopener noreferrer">At home, watch NASA’s animation ↗</a></small>`
  const find=s=>element.querySelector('[data-'+s+']')
  const toggle=find('toggle'),time=find('time'),phase=find('phase')
  const front=find('front'),rear=find('rear'),beam=find('beam'),gap=find('gap'),rule=find('rule'),label=find('distance')
  let frame=0,t=0,started=0,last=-1
  const steps=[
    ['Gap','Both spacecraft fly the same way. Which one will feel the stronger pull first?'],
    ['Widening','The extra water pulls the leader forward more strongly. The gap widens.'],
    ['Widest','The follower speeds up as the leader begins slowing down. Watch the gap.'],
    ['Narrowing','The follower catches up. The gap narrows.'],
    ['Gap','Tiny changes in spacing reveal changes in gravity. Compare repeated passes to track moving water.']
  ]
  function draw(next){
    t=Math.min(1,Math.max(0,next))
    const x=42+206*t
    // The center of the speed pulse is directly over the mass (x=208).
    const position=s=>s+40/(1+Math.exp((188-s)/16))
    const a=position(x),b=position(x+86),d=(b-a)/2
    rear.setAttribute('transform','translate('+a+' 84)')
    front.setAttribute('transform','translate('+b+' 84)')
    beam.setAttribute('d','M'+(a+22)+' 84H'+(b-22))
    gap.setAttribute('transform','translate('+((a+b)/2)+' 0)')
    rule.setAttribute('d',`M${-d} 62V54H${d}V62`)
    time.value=Math.round(1000*t)
    const i=t<.12?0:t<.46?1:t<.54?2:t<.88?3:4
    if(i!==last){
      last=i
      label.textContent=steps[i][0]
      phase.textContent=steps[i][1]
    }
  }
  function pause(){
    cancelAnimationFrame(frame);frame=0
    toggle.textContent=t===1?'Play again':t?'Resume':'Play'
  }
  function play(from){
    stopGravityDemo()
    pauseGravityDemo=pause
    started=performance.now()-from*12000
    toggle.textContent='Pause'
    function tick(now){
      if(!element.isConnected)return pause()
      draw((now-started)/12000)
      if(t===1)return pause()
      frame=requestAnimationFrame(tick)
    }
    frame=requestAnimationFrame(tick)
  }
  toggle.onclick=()=>frame?pause():play(t===1?0:t)
  time.oninput=()=>{draw(Number(time.value)/1000);pause()}
  find('replay').onclick=()=>{draw(0);play(0)}
  draw(0)
}

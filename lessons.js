const missions={}
const link=(url,label)=>'<a target="_blank" rel="noopener" href="'+url+'">'+label+' ↗</a>'
function mission(id,photo,prompt,options,answer,content='',extra={}){
 missions[id]={photo,prompt,options,answer,content}
 if(extra.instrument){
   missions[id].focus=true
   SCENES[id]=extra
 }
}
const video=(url,poster,caption)=>'<video controls playsinline preload="none" poster="media/'+poster+'.jpg" src="'+url+'"></video>'+link(url,caption)
const photo=(name,alt)=>'<img src="media/'+name+'.jpg" alt="'+alt+'">'
mission('farms','farmsafter','A field is bright green in July. What can we conclude?',
 ['A sprinkler ran today','It may be growing actively','We know how much it used'],
 'Green leaves absorb red light to power photosynthesis. Their internal structure scatters near infrared. Rain and irrigation can both produce that signal.')
mission('flood','floodafter','Which band makes muddy floodwater stand out from wet soil?',
 ['Blue','Green alone','Shortwave infrared'],
 'Water absorbs shortwave infrared strongly. Compare it with green, then check an earlier date to separate the river from new flooding.')
mission('fire','fireafter','Is every dark patch a burn scar?',
 ['Yes','No, compare two dates','Only near the lake'],
 'The lake is dark on both dates. Look for forest that changed from green to rust. Bare rock and seasonal drying can also lower the burn ratio.',
 `<h3>Find the new scar around Lake Almanor</h3><div class="pair"><div>${photo('firebefore','Green forest before the Dixie Fire')}June 28, 2021</div><div>${photo('fireafter','Rust colored scar around the lake')}September 1, 2022</div></div>
 <p>Sentinel-2 · SWIR, near infrared and red. Follow the western shore. Rust marks a change in the surface, long after the flames went out.</p>
 <button class="btn sm" onclick="setStep(2);setLens('swir')">Compare at full size · use Before / After</button>`)
mission('bloom','lake','Which part of Lake Erie has the strongest chlorophyll signal on August 13?',
 ['Western basin','Eastern basin','Both look the same'],
 'The western basin has the highest mapped concentrations. Phytoplankton are tiny drifters. Different pigments leave different dips in reflected light. Sediment can change water color too. Testing for toxins requires more evidence.',
 `<h3>What can a mantis shrimp see?</h3>${photo('shrimp','Peacock mantis shrimp with stalked eyes')}
 <small>${link('https://commons.wikimedia.org/wiki/File:Odontodactylus_scyllarus_R%C3%A9union.jpg','Cédric Péneau')} · resized · ${link('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0')}</small>
 <p>We have three types of color cones. Some mantis shrimp have twelve kinds of color receptors. Does having more detectors always mean finer color discrimination?</p>
 <details><summary>Watch the mantis shrimp · Deep Look</summary><iframe loading="lazy" referrerpolicy="strict-origin" src="https://www.youtube-nocookie.com/embed/Lm1ChtK9QDU" title="Deep Look mantis shrimp" allowfullscreen></iframe>${link('https://www.youtube.com/watch?v=Lm1ChtK9QDU','Open video on YouTube')}</details>
 <h3>Zoom in with Landsat 9</h3>${photo('lake','Green bloom in western Lake Erie')}
 ${link(NA_CASES[4].source,'Landsat 9 · Lake Erie · August 13, 2024')}
 <p>Trace a swirl. Landsat resolves small features in broad bands. PACE’s Ocean Color Instrument splits light into hundreds of narrow channels, helping scientists distinguish pigment signatures across larger pixels.</p>
 ${video('https://assets.science.nasa.gov/content/dam/science/cds/svs/a030000/a031300/a031345/PACE_running_monthly_chlorophyll_1920x960.mp4','oci','NASA · a year of PACE chlorophyll')}
 <p>Watch a bloom move across the North Atlantic. This global movie covers a different scale and period from the lake image.</p>`,
 {instrument:'PACE',q:'Where is the bloom?',where:'Lake Erie · August 2024',tag:'Phytoplankton · PACE',color:'#ab83ef'})
mission('et','july','Two patches have NDVI near 0.67. Which lost more water in July?',
 ['A','B','Greenness alone cannot tell'],
 'A is bluer on the July OpenET map. ET combines evaporation from land and water with transpiration through leaves. Rain and stored soil water can supply ET too. Compare equal areas, or multiply depth by area to compare volumes.',
 `<h3>What does a millimeter of ET mean?</h3>
 <p>Each millimeter over a square meter equals one liter of water. Imagine two fields with the same depth of water lost. What happens if one is twice as large?</p>
 <label>Example ET depth <input id="etDepth" type="range" min="30" max="190" value="120" step="5"></label>
 <label>Field area <input id="etArea" type="range" min="1" max="100" value="10"></label><p id="etVolume"></p>
 <small>Illustrative calculation · approximate alignment of the two maps. ${link('https://science.nasa.gov/mission/landsat/news/satellites-reveal-the-thirst-of-fields-and-forests/','NASA / Ross Walter · OpenET')}</small>`,
 {instrument:'OpenET',q:'Which green field used more water?',where:'Rayne, Louisiana · July 2026',tag:'Water use · OpenET',color:'#30b4be'})
mission('rain','storm','If a map shows 20 mm per hour for half an hour, how much rain fell?',
 ['10 mm','20 mm','40 mm'],
 'If that average rate lasts for half an hour, multiply 20 by 0.5 to get 10 mm. The movie samples every two hours, so we would need the missing intervals for a storm total.',
 `<h3>Follow Hurricane Helene inland</h3><p>IMERG combines observations from multiple satellites to estimate precipitation every 30 minutes. Find the strongest band over the Gulf of Mexico, then follow it across Florida. Does the rain stay near the storm center?</p>
 ${link('https://gpm.nasa.gov/data/imerg','NASA GPM · how IMERG works')}`,
 {instrument:'IMERG',q:'Where did the heaviest rain fall?',where:'Hurricane Helene · September 2024',tag:'Rainfall · IMERG',color:'#48aaff'})
mission('gravity','planet','How can two satellites detect a change in underground water?',
 ['See through soil','Measure changes in their separation','Read the color of rivers'],
 'Extra water adds mass. Its gravity pulls the leading satellite first, changing the distance between the pair. Scientists use those tiny changes to map regional changes in total water storage. They subtract estimates of soil water, snow, surface water and other stores to infer groundwater.',
 `<h3>Go back in time · 2002–2015</h3>${video('https://svs.gsfc.nasa.gov/vis/a000000/a004400/a004415/grace_anom_comp_v2_2x_1080p30.mp4','tws','NASA GRACE · water storage anomalies')}
 <p>The NASA movie uses a different palette. Brown means less stored water than usual, green more. Compare the same season across years. Which deficits persist?</p>
 ${link('https://svs.gsfc.nasa.gov/5676/','Check the long-term GRACE and GRACE-FO trends')}`,
 {instrument:'GRACE',q:'Can gravity reveal a shrinking aquifer?',where:'Global · 2020–2021',tag:'Water storage · GRACE / GRACE-FO',color:'#b699fa'})
mission('trees','gedi','A lawn and a forest are equally green. How could we tell which is taller?',
 ['Count green pixels','Time laser echoes','Look only at red light'],
 'GEDI sends laser pulses from the space station. Light scattered by treetops returns before light from the ground. Half the round-trip distance between echoes gives a height estimate on level ground.',
 `<h3>Time the echoes</h3><label>Delay between canopy and ground <input type="range" id="delay" min="20" max="600" step="20" value="200"></label><p id="heightResult"></p>
 <p>Try doubling the delay. Why divide by two?</p>
 ${video('https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004900/a004950/GEDI_Goddard_w_colorbar_1080p60.mp4','gedi','NASA · GEDI heights at Goddard')}
 <p>GEDI samples footprints along tracks. The gaps between tracks are unsampled.</p>`,
 {instrument:'GEDI',q:'How tall are the forests?',where:'Three regions · 2019–2023',tag:'Canopy height · GEDI',color:'#91bd4b'})
function showLesson(id){

 const m=missions[id]
 $('#challenge').textContent=m.prompt
 $('#answer').textContent=m.answer
 $('#reveal').open=false
 $('#fieldStage').replaceChildren()
 $('#evidence').innerHTML=m.content
 codeFor($('#joinPoll'),id,1);if(!m.focus)codeFor($('#joinLabels'),id,4)
 gcPoll()
 if(id==='trees'){
   const t=$('#delay')
   t.oninput=()=>$('#heightResult').textContent=t.value+' ns × 0.30 m/ns ÷ 2 ≈ '+(+t.value*.15).toFixed(0)+' m · example echoes'
   t.oninput()
 }
 if(id==='et'){
   const update=()=>{
     const depth=+$('#etDepth').value,ha=+$('#etArea').value
     $('#etVolume').textContent=depth+' mm over '+ha+' ha = '+(depth*ha*10).toLocaleString()+' m³ of water'
   }
   $('#etDepth').oninput=$('#etArea').oninput=update
   update()
 }
}

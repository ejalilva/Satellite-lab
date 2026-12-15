const locations=
{"et": {"lat": 30.22, "lon": -92.34, "km": 42, "after": {"item": "S2B_MSIL2A_20260728T163839_R126_T15RWP_20260729T102208", "date": "2026-07-28"}}, "trees": {"lat": 38.99, "lon": -76.84, "km": 14, "after": {"item": "S2A_MSIL2A_20240628T154941_R054_T18SUJ_20240629T040200", "date": "2024-06-28"}}, "rain": {"lat": 2.0, "lon": 45.3, "km": 26, "after": {"item": "S2A_MSIL2A_20220901T070631_R106_T38NNH_20220902T032420", "date": "2022-09-01"}}, "gravity": {"lat": 36.67, "lon": -120.15, "km": 26, "after": {"item": "S2B_MSIL2A_20240704T183919_R070_T11SKA_20240706T004054", "date": "2024-07-04"}}}
const missions={}
const link=(url,label)=>'<a target="_blank" rel="noopener" href="'+url+'">'+label+' ↗</a>'
function mission(id,photo,prompt,options,answer,content='',extra={}){
 missions[id]={photo,prompt,options,answer,content}
 const meta=locations[id]
 if(!meta)return
 SCENES[id]={...meta,...extra,where:extra.place+' · '+meta.after.date,
 lens:'cir',lensHint:'Switch to color infrared. Which patches turn bright red?',
 index:'ndvi',measure:'A larger near-infrared signal relative to red often means denser green vegetation.',
 teachHint:'Mark visible land cover. Consider which part of this question still requires another sensor.',
 heat:'Evaporating water can cool the surface. What else changes temperature?',
 radarSay:'Rough surfaces usually scatter more radar energy back than smooth open water.'}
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
mission('bloom','lake','Would more color channels help identify tiny organisms in water?',
 ['Only sharper pixels help','Yes, pigments absorb different wavelengths','Color proves toxicity'],
 'Phytoplankton are tiny drifters. Different pigments leave different dips in reflected light. Sediment can change water color too. Testing for toxins requires more evidence.',
 `<h3>What can a mantis shrimp see?</h3>${photo('shrimp','Peacock mantis shrimp with stalked eyes')}
 <small>${link('https://commons.wikimedia.org/wiki/File:Odontodactylus_scyllarus_R%C3%A9union.jpg','Cédric Péneau')} · resized · ${link('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0')}</small>
 <p>We have three types of color cones. Some mantis shrimp have twelve kinds of color receptors. Does having more detectors always mean finer color discrimination?</p>
 <details><summary>Watch the mantis shrimp · Deep Look</summary><iframe loading="lazy" src="https://www.youtube-nocookie.com/embed/Lm1ChtK9QDU" title="Deep Look mantis shrimp" allowfullscreen></iframe>${link('https://www.youtube.com/watch?v=Lm1ChtK9QDU','Open video on YouTube')}</details>
 <h3>One lake, then a whole ocean</h3>${photo('lake','Green bloom in western Lake Erie')}
 ${link(NA_CASES[4].source,'Landsat 9 · Lake Erie · August 13, 2024')}
 <p>Trace a swirl. Landsat resolves small features in broad bands. PACE’s Ocean Color Instrument splits light into hundreds of narrow channels, helping scientists distinguish pigment signatures across larger pixels.</p>
 ${video('https://assets.science.nasa.gov/content/dam/science/cds/svs/a030000/a031300/a031345/PACE_running_monthly_chlorophyll_1920x960.mp4','oci','NASA · a year of PACE chlorophyll')}
 <p>Watch a bloom move across the North Atlantic. This global movie covers a different scale and period from the lake image.</p>`)
mission('et','july','Two patches have NDVI near 0.67. Which lost more water in July?',
 ['A','B','Greenness alone cannot tell'],
 'A is bluer on the July OpenET map. ET combines evaporation from land and water with transpiration through leaves. Rain and stored soil water can supply ET too. Compare equal areas, or multiply depth by area to compare volumes.',
 `<div class="row"><button class="btn sm" id="green">NDVI · July 22</button><button class="btn sm" id="waterUse">Reveal July OpenET</button></div>
 <div class="fields">${photo('ndvi','Two green patches near Rayne and Crowley')}<b style="left:46.04%;top:58.3%">A</b><b style="left:38.49%;top:80.64%">B</b></div>
 <p id="fieldKey"></p><small>Louisiana · 2026 · approximate alignment. ${link('https://science.nasa.gov/mission/landsat/news/satellites-reveal-the-thirst-of-fields-and-forests/','NASA / Ross Walter · OpenET')}</small>`,
 {q:'Which green field used more water?',place:'Rayne, Louisiana',tag:'Water use · OpenET',color:'#30b4be',classes:['Green crops','Bare fields','Other cover'],look:'Compare the two marked patches. The other steps use a July 28 Sentinel-2 scene to classify crop cover in this region.',ask:'Would a hot, windy week change the answer?',why:'ET helps water managers estimate how much water returns to the atmosphere.'})
mission('rain','drought','One dry month near Mogadishu. Is that a drought?',
 ['Always','Compare that month with past years','Check only yesterday'],
 'A dry season can be normal. Repeated deficits during the usual rainy months matter. Compare each month with the same month in a 30-year record.',
 `<h3>Follow the rain · 2020–23</h3><p>Near Mogadishu, Somalia · monthly rainfall in mm. Blue shows the selected month. The gray line marks its 1991–2020 average.</p>
 <div id="bars"></div><input type="range" id="month" min="0" max="47" value="33" aria-label="Rainfall month"><button class="btn sm" id="playRain">Play</button><p id="mm"></p>
 <small>${link('https://power.larc.nasa.gov/data-access-viewer/','NASA POWER · MERRA-2')} · 2° N, 45.3° E · one grid cell</small>
 <details><summary>How widespread was the drought?</summary>${photo('drought','Regional rainfall anomalies across East Africa')}${link('https://science.nasa.gov/earth/earth-observatory/worst-drought-on-record-parches-horn-of-africa-150712/','NASA · regional rainfall deficits')}</details>`,
 {q:'When does a dry month become a drought?',place:'Mogadishu, Somalia',tag:'Rainfall · time series',color:'#48aaff',classes:['Ocean','Land','Cloud'],look:'Spot the coast and clouds on September 1. Now follow four years of rainfall below.',ask:'Which rainy season would you investigate first?',why:'Rainfall histories put a single satellite snapshot in context.'})
mission('gravity','tws','How can two satellites detect a change in underground water?',
 ['See through soil','Measure changes in their separation','Read the color of rivers'],
 'Extra water adds mass. Its gravity pulls the leading satellite first, changing the distance between the pair. Scientists use those tiny changes to map regional changes in total water storage. They subtract estimates of soil water, snow, surface water and other stores to infer groundwater.',
 `<h3>Follow the water · 2002–2015</h3>${video('https://svs.gsfc.nasa.gov/vis/a000000/a004400/a004415/grace_anom_comp_v2_2x_1080p30.mp4','tws','NASA GRACE · water storage anomalies')}
 <p>Watch northern India and California. Brown means less stored water than usual, green more. Compare the same season across years. Which deficits persist?</p>
 ${link('https://svs.gsfc.nasa.gov/5676/','Check the long-term GRACE and GRACE-FO trends')}`,
 {q:'Can gravity reveal a shrinking aquifer?',place:'San Joaquin Valley, California',tag:'Water storage · GRACE',color:'#b699fa',classes:['Green fields','Bare fields','Other cover'],look:'Find the green fields in the valley. Imagine watching every well across this region at once.',ask:'What could keep farms green while regional water storage falls?',why:'Even large changes in an aquifer can be invisible in a photograph. GRACE averages over regions much larger than this scene.'})
mission('trees','gedi','A lawn and a forest are equally green. How could we tell which is taller?',
 ['Count green pixels','Time laser echoes','Look only at red light'],
 'GEDI sends laser pulses from the space station. Light scattered by treetops returns before light from the ground. Half the round-trip distance between echoes gives a height estimate on level ground.',
 `<h3>Time the echoes</h3><label>Delay between canopy and ground <input type="range" id="delay" min="20" max="600" step="20" value="200"></label><p id="heightResult"></p>
 <p>Try doubling the delay. Why divide by two?</p>
 ${video('https://assets.science.nasa.gov/content/dam/science/cds/svs/a000000/a004900/a004950/GEDI_Goddard_w_colorbar_1080p60.mp4','gedi','NASA · GEDI heights at Goddard')}
 <p>GEDI samples footprints along tracks. The gaps between tracks are unsampled.</p>`,
 {q:'How tall are the trees near NASA?',place:'Greenbelt, Maryland',tag:'Forest height · GEDI',color:'#91bd4b',classes:['Forest','Open ground','Built area'],look:'Look for continuous patches of forest near Goddard. The map shows canopy cover. Try the laser timing experiment below for height.',ask:'Can a green lawn fool a vegetation index?',why:'Forest structure helps estimate carbon storage and wildlife habitat.'})
let rainTimer
function showLesson(id){
 clearInterval(rainTimer)
 const m=missions[id]
 $('#challenge').textContent=m.prompt
 $('#answer').textContent=m.answer
 $('#reveal').open=false
 $('#fieldStage').replaceChildren()
 $('#evidence').innerHTML=m.content
 codeFor($('#joinPoll'),id,1);codeFor($('#joinLabels'),id,4)
 gcPoll()
 if(id==='trees'){
   const t=$('#delay')
   t.oninput=()=>$('#heightResult').textContent=t.value+' ns × 0.30 m/ns ÷ 2 ≈ '+(+t.value*.15).toFixed(0)+' m · example echoes'
   t.oninput()
 }
 if(id==='et'){
   const panel=$('#fieldStage')
   for(const node of $$('#evidence .row,#evidence .fields,#fieldKey'))panel.append(node)
   const show=et=>{
     const img=$('.fields img')
     img.src='media/'+(et?'july':'ndvi')+'.jpg'
     $('#fieldKey').textContent=et?'OpenET · monthly ET increases from beige through green to deep blue (about 30–190 mm). Which marker is bluer?':'Landsat 8 · darker green means higher NDVI. A ≈ 0.66 and B ≈ 0.68. Make your prediction.'
     $('#green').setAttribute('aria-pressed',!et);$('#waterUse').setAttribute('aria-pressed',et)
   }
   $('#green').onclick=()=>show(false);$('#waterUse').onclick=()=>show(true);show(false)
 }
 if(id==='rain'){
   const total=(y,m)=>rainData[y*100+m]*new Date(y,m,0).getDate()
   const months=Array.from({length:48},(_,i)=>{
     const y=2020+Math.floor(i/12),m=i%12+1
     return {v:total(y,m),avg:Array.from({length:30},(_,j)=>total(1991+j,m)).reduce((a,b)=>a+b)/30,date:new Date(y,m-1).toLocaleDateString('en-US',{month:'short',year:'numeric'})}
   })
   const r=$('#month'),p=$('#playRain'),max=Math.max(...months.map(x=>Math.max(x.v,x.avg)))
   r.oninput=()=>{
     const n=+r.value,x=months[n]
     $('#mm').textContent=x.date+' · '+x.v.toFixed(1)+' mm vs '+x.avg.toFixed(1)+' mm usual · '+(x.v-x.avg).toFixed(1)+' mm departure'
     $('#bars').innerHTML=months.map((a,i)=>'<button title="'+a.date+'" aria-label="'+a.date+'" style="opacity:'+(i>n?.18:1)+'"><i style="height:'+100*a.v/max+'%;background:'+(i===n?'#248cf4':'#579b9c')+'"></i><b style="bottom:'+100*a.avg/max+'%"></b></button>').join('')
   }
   $('#bars').onclick=e=>{r.value=[...$('#bars').children].indexOf(e.target.closest('button'));r.oninput()}
   p.onclick=()=>{
     if(rainTimer){clearInterval(rainTimer);rainTimer=null;p.textContent='Play';return}
     p.textContent='Pause'
     rainTimer=setInterval(()=>{r.value=(+r.value+1)%48;r.oninput();if(+r.value===47)p.click()},550)
   }
   rainTimer=null;r.oninput()
 }
}
const rainData={"199101": 0.46, "199102": 0.01, "199103": 1.15, "199104": 6.02, "199105": 1.97, "199106": 0.07, "199107": 1.88, "199108": 0.02, "199109": 0.04, "199110": 1.05, "199111": 1.15, "199112": 1.59, "199113": 1.29, "199201": 0.08, "199202": 0.01, "199203": 0.05, "199204": 5.64, "199205": 0.79, "199206": 0.07, "199207": 0.01, "199208": 0.09, "199209": 0.33, "199210": 0.57, "199211": 3.9, "199212": 4.7, "199213": 1.35, "199301": 1.38, "199302": 0.36, "199303": 0.07, "199304": 6.73, "199305": 15.11, "199306": 0.12, "199307": 0.01, "199308": 0.09, "199309": 0.01, "199310": 2.6, "199311": 1.98, "199312": 0.07, "199313": 2.4, "199401": 0.0, "199402": 0.01, "199403": 0.04, "199404": 2.96, "199405": 2.38, "199406": 0.06, "199407": 0.29, "199408": 0.62, "199409": 0.26, "199410": 1.94, "199411": 5.84, "199412": 0.31, "199413": 1.22, "199501": 0.0, "199502": 0.39, "199503": 2.46, "199504": 6.47, "199505": 0.63, "199506": 0.02, "199507": 0.0, "199508": 0.58, "199509": 0.04, "199510": 2.07, "199511": 2.94, "199512": 0.71, "199513": 1.36, "199601": 0.16, "199602": 0.01, "199603": 2.28, "199604": 2.36, "199605": 2.69, "199606": 0.1, "199607": 0.02, "199608": 0.03, "199609": 0.03, "199610": 0.08, "199611": 1.42, "199612": 0.3, "199613": 0.79, "199701": 0.0, "199702": 0.0, "199703": 2.25, "199704": 5.66, "199705": 1.61, "199706": 0.13, "199707": 0.05, "199708": 0.0, "199709": 0.58, "199710": 11.15, "199711": 4.96, "199712": 3.61, "199713": 2.52, "199801": 1.02, "199802": 0.45, "199803": 0.03, "199804": 2.11, "199805": 2.0, "199806": 0.01, "199807": 0.28, "199808": 0.18, "199809": 0.05, "199810": 0.38, "199811": 0.46, "199812": 0.06, "199813": 0.59, "199901": 0.0, "199902": 0.01, "199903": 1.6, "199904": 2.26, "199905": 2.08, "199906": 0.14, "199907": 0.46, "199908": 0.09, "199909": 0.05, "199910": 1.98, "199911": 2.45, "199912": 0.2, "199913": 0.95, "200001": 0.0, "200002": 0.0, "200003": 0.01, "200004": 0.5, "200005": 2.74, "200006": 0.11, "200007": 0.02, "200008": 0.03, "200009": 0.37, "200010": 7.81, "200011": 1.35, "200012": 0.09, "200013": 1.1, "200101": 0.0, "200102": 0.14, "200103": 0.1, "200104": 1.05, "200105": 0.27, "200106": 0.06, "200107": 0.1, "200108": 0.46, "200109": 0.68, "200110": 1.29, "200111": 0.78, "200112": 0.38, "200113": 0.44, "200201": 0.01, "200202": 0.0, "200203": 0.16, "200204": 3.22, "200205": 0.4, "200206": 0.01, "200207": 0.04, "200208": 0.01, "200209": 0.08, "200210": 3.2, "200211": 4.1, "200212": 0.98, "200213": 1.02, "200301": 0.04, "200302": 0.04, "200303": 0.16, "200304": 5.11, "200305": 1.9, "200306": 0.01, "200307": 0.02, "200308": 0.09, "200309": 0.24, "200310": 0.25, "200311": 2.38, "200312": 5.06, "200313": 1.28, "200401": 0.02, "200402": 0.01, "200403": 0.02, "200404": 2.26, "200405": 0.08, "200406": 2.23, "200407": 0.06, "200408": 0.01, "200409": 0.05, "200410": 3.85, "200411": 2.04, "200412": 0.68, "200413": 0.94, "200501": 0.0, "200502": 0.15, "200503": 1.57, "200504": 0.81, "200505": 2.57, "200506": 0.84, "200507": 1.37, "200508": 0.2, "200509": 0.04, "200510": 0.04, "200511": 1.85, "200512": 0.0, "200513": 0.79, "200601": 1.0, "200602": 0.15, "200603": 0.11, "200604": 4.6, "200605": 1.6, "200606": 0.31, "200607": 0.46, "200608": 0.66, "200609": 0.75, "200610": 9.66, "200611": 5.24, "200612": 1.86, "200613": 2.21, "200701": 0.14, "200702": 0.01, "200703": 0.28, "200704": 2.32, "200705": 1.6, "200706": 2.46, "200707": 0.19, "200708": 1.44, "200709": 0.77, "200710": 2.48, "200711": 2.6, "200712": 0.25, "200713": 1.21, "200801": 1.81, "200802": 0.0, "200803": 0.17, "200804": 6.63, "200805": 2.27, "200806": 2.86, "200807": 0.97, "200808": 0.21, "200809": 0.04, "200810": 2.03, "200811": 6.45, "200812": 0.03, "200813": 1.94, "200901": 0.3, "200902": 0.13, "200903": 0.11, "200904": 1.98, "200905": 0.89, "200906": 0.4, "200907": 0.14, "200908": 0.07, "200909": 0.01, "200910": 5.54, "200911": 1.3, "200912": 1.07, "200913": 1.0, "201001": 0.0, "201002": 0.1, "201003": 4.39, "201004": 7.58, "201005": 1.42, "201006": 0.49, "201007": 0.14, "201008": 3.44, "201009": 0.05, "201010": 1.1, "201011": 0.17, "201012": 0.08, "201013": 1.59, "201101": 0.01, "201102": 0.04, "201103": 0.0, "201104": 4.6, "201105": 1.04, "201106": 0.1, "201107": 0.39, "201108": 0.47, "201109": 0.35, "201110": 7.42, "201111": 6.46, "201112": 0.45, "201113": 1.78, "201201": 0.02, "201202": 0.01, "201203": 0.07, "201204": 7.42, "201205": 2.2, "201206": 1.94, "201207": 0.39, "201208": 1.14, "201209": 0.19, "201210": 0.98, "201211": 2.62, "201212": 0.86, "201213": 1.48, "201301": 0.05, "201302": 0.0, "201303": 3.69, "201304": 7.33, "201305": 1.8, "201306": 0.27, "201307": 0.39, "201308": 0.19, "201309": 0.07, "201310": 0.65, "201311": 5.67, "201312": 0.42, "201313": 1.71, "201401": 0.0, "201402": 0.0, "201403": 0.89, "201404": 4.37, "201405": 4.59, "201406": 1.09, "201407": 0.01, "201408": 0.8, "201409": 0.44, "201410": 3.28, "201411": 3.78, "201412": 1.06, "201413": 1.7, "201501": 0.0, "201502": 0.0, "201503": 0.75, "201504": 2.56, "201505": 2.72, "201506": 0.68, "201507": 1.4, "201508": 0.89, "201509": 0.15, "201510": 2.25, "201511": 6.3, "201512": 1.05, "201513": 1.57, "201601": 0.05, "201602": 0.25, "201603": 0.09, "201604": 4.49, "201605": 3.15, "201606": 0.57, "201607": 0.23, "201608": 0.3, "201609": 0.04, "201610": 0.02, "201611": 0.81, "201612": 0.55, "201613": 0.88, "201701": 0.0, "201702": 0.07, "201703": 0.01, "201704": 0.6, "201705": 0.53, "201706": 1.0, "201707": 0.06, "201708": 0.57, "201709": 0.1, "201710": 1.08, "201711": 4.35, "201712": 0.0, "201713": 0.69, "201801": 0.0, "201802": 0.01, "201803": 0.28, "201804": 3.18, "201805": 0.43, "201806": 0.51, "201807": 0.14, "201808": 2.05, "201809": 0.08, "201810": 0.56, "201811": 0.38, "201812": 0.14, "201813": 0.65, "201901": 0.05, "201902": 0.02, "201903": 0.05, "201904": 0.42, "201905": 1.43, "201906": 2.89, "201907": 1.14, "201908": 0.46, "201909": 0.54, "201910": 5.2, "201911": 1.57, "201912": 0.77, "201913": 1.22, "202001": 0.03, "202002": 0.0, "202003": 0.07, "202004": 1.9, "202005": 6.27, "202006": 3.8, "202007": 7.04, "202008": 4.53, "202009": 5.81, "202010": 1.0, "202011": 1.88, "202012": 0.16, "202013": 2.72, "202101": 0.31, "202102": 0.0, "202103": 0.34, "202104": 0.91, "202105": 2.06, "202106": 2.6, "202107": 6.33, "202108": 8.87, "202109": 3.95, "202110": 0.39, "202111": 6.48, "202112": 0.34, "202113": 2.73, "202201": 1.81, "202202": 3.95, "202203": 0.04, "202204": 6.67, "202205": 1.22, "202206": 6.24, "202207": 5.0, "202208": 5.72, "202209": 0.82, "202210": 0.2, "202211": 0.4, "202212": 7.21, "202213": 3.26, "202301": 0.05, "202302": 0.0, "202303": 0.16, "202304": 3.89, "202305": 0.16, "202306": 5.55, "202307": 2.7, "202308": 1.27, "202309": 0.29, "202310": 6.19, "202311": 11.56, "202312": 0.06, "202313": 2.65}

// LHASA v2, p_landslide at 30 arc seconds. Source archive
// https://portal.nccs.nasa.gov/datashare/landslides/nrt/hazard/tif/202510{DD}T{HH}00.tif
// GDAL srcwin 12168 9312 312 144 on the south-up files. Stack the five
// north-up frames. A zero means missing, other bytes encode floor(100*p)+1.
// Never treat the relative score or the display cutoffs as warning criteria.
function mountHazard(container) {
  const times = [[26,6],[27,6],[28,6],[28,18],[29,6]]
  const readings = [
    'Look east. Some slopes already stand out before the storm crosses Jamaica.',
    'The highest scores cluster in the east.',
    'The area with high scores has spread into central Jamaica.',
    'High scores extend farther west as Melissa crosses Jamaica.',
    'High scores cover much of the island. Even as a storm moves on, soil can stay wet.'
  ]
  const colors = ['#416f9b','#37c3ca','#f7e9ad','#ff9c47','#f64a49']
  const stops = [0,10,50,90,98,100]
  // Rounded mm in NASA's static/p99.nc4, 0.1° grid centers
  // (18.45,-77.95) = 132.23148, (17.95,-76.75) = 83.45933.
  const sites = [
    {name:'Montego Bay', lat:18.47, lon:-77.92, p99:132},
    {name:'Kingston', lat:17.98, lon:-76.79, p99:83}
  ]
  const local = s=>container.querySelector(s)
  container.innerHTML = `<section class="lhLab" aria-label="Landslides during Hurricane Melissa">
    <h2>Where would you look first?</h2>
    <p>Hurricane Melissa · Jamaica, October 2025. Step through NASA’s archived LHASA maps. Watch where orange and red appear first.</p>
    <div class="lhTimes" role="group" aria-label="October 2025, UTC">${times.map(([day,hour],i)=>
      `<button type="button" data-choice="${i}" aria-pressed="false" disabled><b>Oct ${day}</b>${hour===6?'06':'18'} UTC</button>`).join('')}</div>
    <div class="lhMapBox">
      <canvas role="img" aria-label="Jamaica landslide hazard" width="936" height="432" id="lhasaMap"></canvas>
      <span id="obsLoad" role="status">Loading NASA maps…</span>
    </div>
    <div class="lhLegend" aria-hidden="true">${colors.map(c=>`<i style="background:${c}"></i>`).join('')}</div>
    <div class="lhTicks">${stops.map(s=>`<span>${s/100}</span>`).join('')}</div>
    <div class="lhRange"><span>Lower hazard</span><span>Higher hazard</span></div>
    <div class="lhRead" aria-live="polite" aria-atomic="true"><b id="lhasaStamp"></b><p id="lhasaSummary"></p></div>
    <p class="lhAside">Each cell is about 1 km across. The colors show relative hazard. Orange and red mark scores of 0.9 or more on our class map. This is a display choice, and the score cannot tell you the odds of a slide at your house. Dark gaps have no score.</p>

    <div class="lhTest">
      <div class="eyeline">Rainfall experiment</div>
      <h3>Same storm, different surprise?</h3>
      <p>Imagine IMERG just measured the same rain at both sites. Which place would find it more unusual?</p>
      <label for="lhasaRain">Rain in 24 hours <output id="lhAmount" for="lhasaRain"></output></label>
      <input id="lhasaRain" type="range" min="0" max="200" step="1" value="100">
      ${sites.map(s=>`<div class="lhSite"><div><strong>${s.name}</strong><b></b></div>
        <div class="lhTrack" aria-hidden="true"><i></i><span style="left:${s.p99/2}%"></span></div>
        <div>Local P99 · ${s.p99} mm</div></div>`).join('')}
      <p class="lhResult" role="status"></p>
      <p class="lhAside">Each marker shows an unusually wet day for that place, the 99th percentile (P99) from NASA’s rainfall climatology. Divide the simulated rain by that benchmark. A value above 1× means the storm beats it. Moving the slider leaves the historical maps unchanged.</p>
    </div>

    <details class="lhLearn">
      <summary>How does this help with early warning?</summary>
      <p><strong>Measure.</strong> IMERG combines satellite observations to estimate rainfall in near real time (NRT). From October 23–29, it estimated about 460–610 mm across parts of central Jamaica.</p>
      <p><strong>Compare.</strong> NASA’s Landslide Hazard Assessment for Situational Awareness (LHASA) model divides recent daily rainfall by the local P99. It combines that signal with earlier rain, soil moisture, steepness and geology. Wet ground can lose strength on steep slopes. No single rain amount triggers a slide everywhere.</p>
      <p><strong>Check locally.</strong> A nowcast estimates where conditions favor landslides now. Emergency teams can check high-scoring areas against forecasts, gauges and local reports. Public warnings come from local authorities. This replay cannot predict an individual slope failure.</p>
    </details>
    <div class="lhSources">NASA · <a href="https://portal.nccs.nasa.gov/datashare/landslides/nrt/hazard/tif/" target="_blank" rel="noopener">LHASA grids</a> · <a href="https://github.com/nasa/LHASA#data-files" target="_blank" rel="noopener">P99 data</a> · <a href="https://doi.org/10.3389/feart.2022.878996" target="_blank" rel="noopener">Method</a> · <a href="https://gpm.nasa.gov/applications/weather/news/imerg-observes-precipitation-hurricane-melissa-jamaica" target="_blank" rel="noopener">Melissa rainfall</a></div>
  </section>`

  const slider=local('#lhasaRain')
  const bars=local('.lhTest').querySelectorAll('.lhSite')
  const update=()=>{
    const mm=+slider.value
    local('#lhAmount').textContent=mm+' mm'
    slider.setAttribute('aria-valuetext',mm+' millimeters')
    sites.forEach((s,i)=>{
      bars[i].querySelector('b').textContent=(mm/s.p99).toFixed(2)+'× P99'
      bars[i].querySelector('i').style.width=mm/2+'%'
    })
    local('.lhResult').textContent=mm<83?'Below both markers. Try increasing the rain until it reaches one of them.':
      mm<132?'Only Kingston reaches its local marker. How much more rain would Montego Bay need?':
      'Both reach their markers. The same rain is farther above Kingston’s historical benchmark.'
  }
  slider.oninput=update
  update()

  const canvas=local('#lhasaMap'), ctx=canvas.getContext('2d')
  const tabs=local('.lhTimes').querySelectorAll('button')
  const grid=document.createElement('canvas')
  grid.width=312;grid.height=144
  const data=grid.getContext('2d',{willReadFrequently:true})
  const img=new Image(), loading=local('#obsLoad')
  function draw(i) {
    tabs.forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
    data.drawImage(img,0,i*144,312,144,0,0,312,144)
    const pix=data.getImageData(0,0,312,144).data
    const shade=ctx.createLinearGradient(0,0,0,432)
    shade.addColorStop(0,'#102f48');shade.addColorStop(1,'#061623')
    ctx.fillStyle=shade;ctx.fillRect(0,0,936,432)
    ctx.fillStyle='#afe6f515'
    for(let x=36;x<936;x+=90)ctx.fillRect(x,0,1,432)
    for(let y=18;y<432;y+=90)ctx.fillRect(0,y,936,1)
    let count=0,total=0
    for(let k=0;k<pix.length;k+=4){
      const p=pix[k]-1
      if(p<0)continue
      total++
      if(p>=90)count++
      ctx.fillStyle=colors[p<10?0:p<50?1:p<90?2:p<98?3:4]
      ctx.fillRect((k/4%312)*3,Math.floor(k/1248)*3,3,3)
    }
    ctx.fillStyle='#bde0ec';ctx.font='700 23px DM, Arial, sans-serif'
    ctx.textAlign='right';ctx.fillText('J A M A I C A',905,48)
    ctx.textAlign='left'
    for(const s of sites){
      const x=(s.lon+78.6)*360,y=(18.8-s.lat)*360
      const edge=s.name==='Kingston'?359:62
      ctx.lineWidth=6;ctx.strokeStyle='#031725'
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,edge);ctx.stroke()
      ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.stroke()
      ctx.beginPath();ctx.arc(x,y,9,0,Math.PI*2)
      ctx.fillStyle='#031725';ctx.fill();ctx.lineWidth=4;ctx.stroke()
      ctx.fillStyle='#fff';ctx.font='700 30px DM, Arial, sans-serif'
      ctx.textAlign='center';ctx.fillText(s.name,x,edge>y?395:45)
    }
    const [day,hour]=times[i]
    const stamp='LHASA · Oct '+day+', 2025 · '+(hour===6?'06':'18')+':00 UTC'
    const note=(count/total*100).toFixed(1)+'% of mapped cells are orange or red. '+readings[i]
    local('#lhasaStamp').textContent=stamp
    local('#lhasaSummary').textContent=note
    canvas.setAttribute('aria-label',stamp+'. Jamaica. '+note)
    canvas.dataset.ready='true'
  }
  img.onload=()=>{
    if(!container.contains(canvas))return
    loading.hidden=true
    tabs.forEach((b,i)=>{b.disabled=false;b.onclick=()=>draw(i)})
    draw(1)
  }
  img.onerror=()=>{loading.textContent='Map unavailable. Reload to retry.'}
  img.src='media/lhasa-grid.png'
}

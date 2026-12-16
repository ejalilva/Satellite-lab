// USDM 2024 Maryland weekly maps, untouched PNGs. The small view zooms the map in CSS.
// Weather and soil conditions are from the preceding Sunday in the Maryland NASS report.
// Rain entries are [total, departure from normal] in inches. Soil entries are
// [very short, short], the two separate shares of agricultural land in the survey.
window.droughtCredit = 'The U.S. Drought Monitor is jointly produced by the National Drought Mitigation Center at the University of Nebraska-Lincoln, the U.S. Department of Agriculture, the National Oceanic and Atmospheric Administration and NASA. Map courtesy of NDMC, via https://droughtmonitor.unl.edu. Weather and soil · USDA NASS.'
function mountDrought(container) {
  const weeks = [
    {date:'Oct 8',end:'Oct 6',code:'1008',file:'media/drought-1008.png',pdf:'1007',
      author:'Richard Tinker',agency:'NOAA',area:23.82,severe:8.47,
      rain:[[0.67,-0.22],[3.05,-0.77]],top:[18,20],sub:[21,43],
      alt:'Much of central Maryland is yellow or white. Extreme drought appears in the far west.',
      clue:'Look for yellow. Those places were unusually dry, but the author still counted them outside the drought area.'},
    {date:'Nov 5',end:'Nov 3',code:'1105',file:'media/drought-1105.png',pdf:'1104',
      author:'Brian Fuchs',agency:'NDMC',area:83.20,severe:53.16,
      rain:[[0.02,-0.78],[0.13,-3.27]],top:[58,39],sub:[39,56],
      alt:'Severe drought covers much of the Eastern Shore and southern Maryland. Central Maryland still has patches of yellow.',
      clue:'In early October, 38% of farmland was short of topsoil moisture. Four weeks later that share had climbed to 97%.'},
    {date:'Nov 19',end:'Nov 17',code:'1119',file:'media/drought-1119.png',pdf:'1118',
      author:'Richard Tinker',agency:'NOAA',area:100,severe:75.18,
      rain:[[0.57,0.02],[0.67,-2.27]],top:[42,52],sub:[45,51],
      alt:'Drought covers all of Maryland. Red marks extreme drought in the west and northeast.',
      clue:'The latest week looked close to normal. Switch to 28 days. How much of the usual rain was missing?'},
    {date:'Nov 26',end:'Nov 24',code:'1126',file:'media/drought-1126.png',pdf:'1125',
      author:'David Simeral',agency:'Western Regional Climate Center',area:100,severe:75.09,
      rain:[[0.63,0.07],[1.29,-1.41]],top:[29,58],sub:[38,58],
      alt:'Drought still covers all of Maryland. Red marks extreme drought on parts of the Eastern Shore.',
      clue:'Topsoil improved after another rainy week. Deeper down, 96% of farmland was still short of moisture, just as it was the week before.'}
  ]
  const source = 'https://droughtmonitor.unl.edu'
  const pdfRoot = 'https://www.nass.usda.gov/sites/default/files/Statistics_by_State/Maryland/Publications/Crop_Progress_&_Condition/2024/MDCW_'
  const link = (url,label)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`
  const pct = value=>Number(value.toFixed(2))+'%'
  const bar = (label,value,kind)=>`<div class="dr-meter ${kind}"><span>${label}</span><i aria-hidden="true"><b style="width:${value}%"></b></i><strong>${value}%</strong></div>`
  const legend = [['#fff','None'],['#ffff00','D0 Abnormally dry'],['#fcd37f','D1 Moderate'],['#ffaa00','D2 Severe'],['#e60000','D3 Extreme'],['#730000','D4 Exceptional']]
  let index=2, duration=0
  container.innerHTML=`
    <section class="dr" aria-labelledby="dr-title">
      <h2 id="dr-title">Can a rainy week end a drought?</h2>
      <p class="obsInfo">Maryland · Fall 2024. Pick a map date, then compare one week of rain with four.</p>
      <div id="dr-weeks" class="dr-switch" role="group" aria-label="U.S. Drought Monitor map date in 2024">
        ${weeks.map(w=>`<button type="button">${w.date}</button>`).join('')}
      </div>
      <div class="dr-sheet">
        <div class="dr-image">
          <img id="droughtMap" alt="" width="1056" height="816">
          <div class="dr-badge"><strong id="dr-area"></strong>in drought</div>
        </div>
        <div class="dr-key">${legend.map(([c,t])=>`<span><i style="background:${c}"></i>${t}</span>`).join('')}</div>
      </div>
      <div class="dr-byline">
        <p><strong>U.S. Drought Monitor</strong><br><span id="dr-author"></span></p>
        <button type="button" id="dr-full" aria-haspopup="dialog">Full map ↗</button>
      </div>
      <div class="dr-evidence">
        <div class="dr-header">
          <strong>Rainfall</strong>
          <div id="dr-windows" class="dr-switch" role="group" aria-label="Rainfall period">
            <button type="button" data-choice="0">7 days</button>
            <button type="button" data-choice="1">28 days</button>
          </div>
        </div>
        <div id="dr-rain"></div>
        <div class="dr-header"><strong>Farmland short of moisture</strong><span id="dr-soildate"></span></div>
        <div id="dr-soil"></div>
      </div>
      <p id="dr-clue"></p>
      <div class="dr-sr" aria-live="polite" aria-atomic="true"><span id="droughtStamp"></span> <span id="droughtDetail"></span></div>
      <details>
        <summary>How the indicators work · Sources</summary>
        <p>Divide the rain that fell by the normal amount for that period, then multiply by 100. A score of 100% means the usual amount. Both periods end on the same Sunday, two days before the map date.</p>
        <p id="dr-math"></p>
        <p>The soil bars combine the USDA ratings “short” and “very short.” They show how much farmland lacked moisture. A high bar means that more land was dry.</p>
        <p>The map counts moderate drought and worse (D1–D4). The white tick on the blue rain bar marks 100% of normal. Authors also weigh streamflow, crop impacts and local reports. A single rain gauge or state average cannot draw those boundaries. ${link(source+'/About/WhatistheUSDM.aspx','How the authors decide')}</p>
        <p id="dr-sources"></p>
        <p>${window.droughtCredit.replace(source,link(source,source))}</p>
      </details>
      <dialog class="dr-modal" aria-labelledby="dr-modal-title">
        <div class="dr-header"><strong id="dr-modal-title"></strong><button type="button" id="dr-close">Close</button></div>
        <div class="dr-scroll" tabindex="0" role="region" aria-label="Original map and data table"><img id="dr-original" alt=""></div>
        <p class="obsInfo">On a phone, swipe sideways to read the table and legend.</p>
      </dialog>
    </section>`
  const get = id=>container.querySelector('#'+id)
  const dateButtons = Array.from(get('dr-weeks').children)
  const periodButtons = Array.from(get('dr-windows').children)
  const dialog = get('dr-full').closest('.dr').querySelector('dialog')
  const map=get('droughtMap')
  function updateIndicators() {
    const w=weeks[index], days=duration?28:7
    const [rain,diff]=w.rain[duration]
    const normal=(rain-diff).toFixed(2)
    // Use hundredths of an inch so the midpoint 0.63 / 0.56 rounds consistently.
    const ratio=Math.round(100*Math.round(100*rain)/Math.round(100*normal))
    const top=w.top[0]+w.top[1], sub=w.sub[0]+w.sub[1]
    periodButtons.forEach((b,i)=>b.setAttribute('aria-pressed',i===duration))
    get('dr-rain').innerHTML=bar('Of normal',ratio,'dr-water')+
      `<p>${rain.toFixed(2)} in recorded · ${normal} in normal · through ${w.end}</p>`
    get('dr-soil').innerHTML=bar('Topsoil',top,'dr-dry')+bar('Subsoil',sub,'dr-dry')
    get('dr-soildate').textContent=w.end
    get('dr-clue').textContent=duration&&index===2?
      'Over four weeks, Maryland missed 2.27 inches of its usual rain. Even after a near-normal week, the entire state was in drought.':w.clue
    get('dr-math').textContent=`For these ${days} days, ${rain.toFixed(2)} ÷ ${normal} × 100 ≈ ${ratio}%. The normal comes from the state total minus the reported departure from normal.`
    get('droughtDetail').textContent=`${pct(w.area)} in drought, ${pct(w.severe)} severe or worse. Rain over ${days} days was ${ratio}% of normal. Farmland short of moisture by ${w.end} · topsoil ${top}%, subsoil ${sub}%.`
  }
  function updateMap() {
    const w=weeks[index]
    dateButtons.forEach((b,i)=>b.setAttribute('aria-pressed',i===index))
    get('dr-area').textContent=pct(w.area)
    get('dr-author').textContent=w.author+' · '+w.agency
    get('droughtStamp').textContent=`Maryland · ${w.date}, 2024 · ${w.author}`
    map.alt=w.alt
    map.src=w.file
    const original=source+'/data/png/2024'+w.code+'/2024'+w.code+'_MD_trd.png'
    get('dr-sources').innerHTML=link(original,'Original map · '+w.date+', 2024')+'<br>'+
      link(pdfRoot+w.pdf+'.pdf','USDA NASS · Week ending '+w.end+', 2024')+' · Maryland soil ratings on page 1 and precipitation on page 3. Weather summary by the Southern Regional Climate Center.'
    updateIndicators()
  }
  dateButtons.forEach((b,i)=>b.onclick=()=>{
    index=i
    updateMap()
    window.logActivity?.('timeline',{control:'date',frame:index})
  })
  periodButtons.forEach((b,i)=>b.onclick=()=>{ duration=i; updateIndicators() })
  get('dr-full').onclick=()=>{
    get('dr-modal-title').textContent='Maryland · '+weeks[index].date+', 2024'
    get('dr-original').src=map.src
    get('dr-original').alt=map.alt+' '+get('droughtDetail').textContent
    dialog.showModal()
    dialog.querySelector('.dr-scroll').scrollLeft=0
    window.logActivity?.('panel',{target:'map',open:true})
  }
  get('dr-close').onclick=()=>dialog.close()
  dialog.onclose=()=>window.logActivity?.('panel',{target:'map',open:false})
  updateMap()
}

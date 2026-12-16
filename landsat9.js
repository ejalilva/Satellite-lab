// This comparison is shared by the classroom, the individual tour and the demo.
// Nominal wavelength limits in nm and native ground sampling in m, USGS FS 2019–3008, table 1.
;(() => {
  const mount = document.querySelector('[data-landsat9]')
  if (!mount || mount.shadowRoot) return
  const root = mount.attachShadow({mode:'open'})
  const bands = [
    [1,'Coastal / aerosol',435,451,30,'#a091ff','Blue-violet light helps reveal shallow coastal water and tiny particles suspended in the air.'],
    [2,'Blue',452,512,30,'#70b6ff','Blue light can penetrate clear water. It supplies the blue channel in a natural-color image.'],
    [3,'Green',533,590,30,'#7feb8b','Leaves reflect more green light than red or blue light. This is why many plants look green to us.'],
    [4,'Red',636,673,30,'#ff8279','Chlorophyll absorbs red light. Compare B4 with B5 to see why those two bands work together in NDVI.'],
    [5,'Near infrared',851,879,30,'#7df7d9','Healthy leaves reflect strongly here. Send this band to the red channel on a screen and green fields turn red.'],
    [6,'Shortwave infrared 1',1566,1651,30,'#60d4ea','Water absorbs light in this band. Wet soil and water-rich leaves often look darker than dry ones.'],
    [7,'Shortwave infrared 2',2107,2294,30,'#93aafa','Compare this band with near infrared to see how a fire changed vegetation and exposed the ground.'],
    [8,'Panchromatic',503,676,15,'#dbe6ef','This broad band combines several visible colors into a single grayscale image. Its 15 m pixels show finer detail.'],
    [9,'Cirrus',1363,1384,30,'#76e5ef','Water vapor absorbs much of the light reflected by the ground here. Thin, high clouds can stand out against the dark surface.'],
    [10,'Thermal infrared 1',10600,11190,100,'#ffc374','This band measures radiation emitted by Earth. After correcting for the atmosphere and surface properties, scientists can estimate land surface temperature.'],
    [11,'Thermal infrared 2',11500,12510,100,'#ff9472','This second thermal band measures longer wavelengths. Atmospheric water vapor affects the two thermal bands differently.']
  ].map(([n,name,lo,hi,spacing,color,note])=>({
    n,name,lo,hi,spacing,color,note,sensor:n<10?'OLI-2':'TIRS-2'
  }))
  const windows = [
    ['Visible light',380,700,[1,2,3,4,8]],
    ['Near & shortwave infrared',700,2400,[5,9,6,7]],
    ['Thermal infrared',10000,13000,[10,11]]
  ]
  const fmt = n=>n.toLocaleString('en-US')
  const span = b=>`${fmt(b.lo)}–${fmt(b.hi)} nm`
  function chart([label,start,end,ids],i) {
    const pos = nm=>(nm-start)/(end-start)*100
    const marks = ids.map(n=>{
      const b=bands[n-1], left=pos(b.lo), width=pos(b.hi)-left
      return `<button type="button" data-n="${n}" aria-pressed="false"
        aria-label="Band ${n}, ${b.name}, ${span(b)}"
        style="--left:${left}%;--width:${width}%;--color:${b.color}">
        <span>B${n}</span></button>`
    }).join('')
    return `<div class="zone z${i}">
      <h4>${label}</h4>
      <div class="range" aria-hidden="true"><span>${fmt(start)}</span><span>${fmt(end)} nm</span></div>
      <div class="graph" role="group" aria-label="${label} in nanometers">
        <i class="track"></i>${marks}
      </div>
      <div class="reading" aria-live="polite" hidden></div>
    </div>`
  }
  root.innerHTML=`<style>
    :host{display:block;margin:clamp(22px,3vw,36px) 0 0;font:400 16px/1.45 var(--body,system-ui);container-type:inline-size;color:#f3f8ff}
    *{box-sizing:border-box}
    [hidden]{display:none!important}
    section{background:#0d2031;border:1px solid #2c465b;border-radius:18px;overflow:hidden}
    .pad{padding:clamp(16px,2.25cqw,28px)}
    h3,h4,p{margin:0}
    h3{font-size:clamp(23px,2.55cqw,32px);letter-spacing:-.045em;line-height:1.15}
    header{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
    .lead{margin-top:7px;font-size:15px;color:#c7d9e6;text-wrap:pretty}
    button{color:inherit;background:none;border:none;padding:0;font:inherit;cursor:pointer;touch-action:manipulation}
    button:focus-visible,a:focus-visible{outline:2px solid #f8faff;outline-offset:3px}
    #toggle{color:#85f6d8;display:flex;align-items:center;font-weight:700;font-size:14px;gap:7px;min-height:36px}
    #toggle svg{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round}
    #toggle[aria-expanded="true"] svg{transform:rotate(180deg)}
    .zones{display:grid;grid-template-columns:1.05fr 1.23fr .97fr;gap:clamp(30px,4cqw,58px);margin:24px 0 0}
    .zone{min-width:0;position:relative}
    .zone+.zone:before{content:"";position:absolute;top:0;bottom:2px;width:1px;left:clamp(-29px,-2cqw,-15px);background:#294156}
    h4{font-size:16px;line-height:1.2;letter-spacing:-.015em}
    .range{margin:10px 0 0;display:flex;justify-content:space-between;font-variant-numeric:tabular-nums;color:#b7ccde;font-size:12.5px}
    .range:after{position:absolute;content:"";margin-top:22px;width:100%;height:5px;border-radius:3px;background:repeating-linear-gradient(90deg,#59768a 0 5px,transparent 5px 9px)}
    .z0 .range:after{background:linear-gradient(90deg,#7d52da,#7462ff 17%,#2996ff 28%,#44d9f0 36%,#5cea6b 47%,#dcf95d 57%,#ffbe35 67%,#ff6043 82%,#e54343)}
    .graph{height:94px;position:relative;margin-top:14px;background:linear-gradient(90deg,#6689a325 1px,transparent 1px) left top / 25% 55px repeat-x;border-right:1px solid #6689a325}
    .track{position:absolute;left:0;right:0;height:16px;top:33px;border-radius:3px;background:#1f394e}
    .graph button{position:absolute;left:var(--left);width:var(--width);top:0;height:53px;display:flex;justify-content:center;align-items:flex-start;overflow:visible;border-radius:3px}
    .graph button:after{content:"";position:absolute;top:33px;height:16px;left:0;right:0;border-radius:2px;background:var(--color)}
    .graph button span{position:absolute;top:0;height:28px;border-radius:6px;display:grid;place-items:center;min-width:32px;font-size:14px;letter-spacing:-.02em;color:var(--color);font-weight:bold}
    .graph button span:after{position:absolute;content:"";height:45px;min-width:100%;top:0;left:0}
    .graph button[data-n="8"]{top:59px;height:31px}
    .graph button[data-n="8"]:after{top:0;height:28px;background:#a8bdd337;border:1px solid #b7cad9;border-radius:5px}
    .graph button[data-n="8"] span{z-index:1}
    .graph button[data-n="8"] span:after{height:30px}
    .graph button:hover span,.graph button:focus-visible span,.graph button[aria-pressed=true] span{color:#041624;background:var(--color)}
    .graph button:focus-visible{outline:none}
    .graph button:focus-visible span{outline:2px solid #fff;outline-offset:2px}
    .graph button[data-n="8"][aria-pressed=true]:after{background:var(--color)}
    .graph button[aria-pressed=true]:after{box-shadow:0 0 12px color-mix(in srgb,var(--color) 50%,transparent)}
    .graph:after{position:absolute;left:0;top:63px;font-size:13px;color:#b7ccde}
    .z1 .graph:after{content:"OLI-2  ·  Reflected sunlight"}
    .z2 .graph:after{content:"TIRS-2  ·  Emitted heat"}
    .reading{margin-top:12px;background:#071725;border-radius:10px;border-left:4px solid var(--color);padding:15px 18px}
    .reading b{color:var(--color);font-size:18px;letter-spacing:-.025em}
    .reading div{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 18px}
    .reading span{color:#e1edf8;font-size:14px;font-variant-numeric:tabular-nums}
    .reading p{font-size:15px;color:#ccdeeb;line-height:1.5;margin:4px 0 0}
    .notes{display:flex;justify-content:space-between;gap:5px 16px;flex-wrap:wrap;font-size:12px;margin-top:15px;color:#b7ccde}
    a{color:#9fdedb;text-underline-offset:3px}
    a:hover,#toggle:hover{color:white}
    .list{margin-top:18px}
    table{border-collapse:collapse;width:100%;font-size:14px;font-variant-numeric:tabular-nums;text-align:left}
    td,th{padding:7px;border-bottom:1px solid #30495e}
    th{color:#c7d9e6}
    td:nth-child(3){white-space:nowrap}
    td:last-child,th:last-child{text-align:right}
    tbody th{color:var(--color)}
    .list p{color:#b7ccde;font-size:13px;margin:12px 0}
    @container (max-width:840px){
      .zones{grid-template-columns:1fr;gap:16px;margin:18px 0 0}
      .zone+.zone{border-top:1px solid #30495e;padding-top:14px}
      .zone+.zone:before{display:none}
      .graph{height:56px}
      .z0 .graph{height:91px}
      .graph:after{font-size:12px;top:-61px;left:auto;right:0}
      .reading{padding:12px 13px;margin:6px 0 0}
      .reading b{font-size:16px}
      .reading p,.reading span{font-size:14px}
      header{gap:5px}
    }
    @container (max-width:540px){
      .graph:after{display:none}
      .lead{font-size:14px}
      #toggle{min-height:28px;font-size:13px}
      .notes{font-size:12px}
      td,th{padding:7px 3px;font-size:12px}
      td:nth-child(4),th:nth-child(4){display:none}
      .list td:nth-child(3){white-space:normal}
    }
    @container (max-width:345px){
      .graph button span{font-size:12px;min-width:26px}
    }
  </style>
  <section aria-labelledby="title">
    <div class="pad">
      <header>
        <h3 id="title">Your eye vs. Landsat 9</h3>
        <button type="button" aria-expanded="false" aria-controls="table" id="toggle">All 11 bands
          <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg></button>
      </header>
      <p class="lead">Your eyes see roughly 380–700 nanometers (nm), shown in the rainbow. Select a band to see what Landsat 9 detects.</p>
      <div class="list" id="table" hidden>
        <table aria-label="Landsat 9 band wavelengths and native pixel sizes">
          <thead><tr><th>Band</th><th>Name</th><th>Range (nm)</th><th>Sensor</th><th>Pixel</th></tr></thead>
          <tbody>${bands.map(b=>`<tr><th scope="row" style="--color:${b.color}">B${b.n}</th><td>${b.name}</td><td>${fmt(b.lo)}–${fmt(b.hi)}</td><td>${b.sensor}</td><td>${b.spacing} m</td></tr>`).join('')}</tbody>
        </table>
        <p>OLI-2 measures reflected sunlight in bands 1–9. TIRS-2 measures emitted thermal radiation in bands 10–11. Pixel sizes are native sampling distances. Thermal bands are distributed on a 30 m grid.</p>
      </div>
      <div class="zones">${windows.map(chart).join('')}</div>
      <div class="reading" aria-live="polite" hidden></div>
      <div class="notes">
        <span>Each panel has its own scale. Colors beyond visible light are illustrative.</span>
        <span><a href="https://pubs.usgs.gov/fs/2019/3008/fs20193008.pdf#page=2" target="_blank" rel="noopener noreferrer">USGS band ranges ↗</a> &nbsp;
          <a href="https://science.nasa.gov/ems/09_visiblelight/" target="_blank" rel="noopener noreferrer">NASA visible light ↗</a></span>
      </div>
    </div>
  </section>`
  const buttons = Array.from(root.querySelectorAll('[data-n]'))
  const toggle=root.querySelector('#toggle'), table=root.querySelector('#table')
  toggle.onclick=()=>{
    table.hidden=!table.hidden
    toggle.setAttribute('aria-expanded',String(!table.hidden))
  }
  let active=5
  function choose(n) {
    active=n
    const b=bands[n-1]
    buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(+btn.dataset.n===n)))
    const selected=root.querySelector('[aria-pressed=true]')
    const small=mount.clientWidth<=840
    const panel=small?selected.closest('.zone').querySelector('.reading'):root.querySelector('.pad > .reading')
    root.querySelectorAll('.reading').forEach(el=>{el.hidden=el!==panel})
    panel.style.setProperty('--color',b.color)
    panel.innerHTML=`<div><b>B${n} · ${b.name}</b><span>${span(b)} &nbsp; · &nbsp; ${b.sensor} &nbsp; · &nbsp; ${b.spacing} m pixels</span></div>
       <p>${b.note}</p>`
  }
  buttons.forEach((btn,i)=>{
    btn.onclick=()=>choose(+btn.dataset.n)
    btn.onkeydown=e=>{
      const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key]
      if(!delta)return
      e.preventDefault()
      const next=buttons[(i+delta+buttons.length)%buttons.length]
      next.click();next.focus()
    }
  })
  choose(active)
  let compact=mount.clientWidth<=840
  new ResizeObserver(()=>{
    const small=mount.clientWidth<=840
    if(small!==compact){compact=small;choose(active)}
  }).observe(mount)
})()


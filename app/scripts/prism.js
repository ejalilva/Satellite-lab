// NASA SVS 31282, First Light, panels 23, 25, 5 and 6. Cropped to exclude
// third-party locator maps. These are display channels, not Level 1 radiances.
function mountPrism(container) {
  const scenes = [
    {name:'River plume', file:'media/prism-plume.webp', place:'Mississippi Delta',
      point:[.304,.494], alt:'Green and blue swirls where the Mississippi River meets the Gulf.',
      cue:'Follow the green swirls offshore. Turn off green. What is still visible? Sediment and phytoplankton can both change the color of water.'},
    {name:'Chesapeake', file:'media/prism-bay.webp', place:'Chesapeake Bay',
      point:[.55,.479], alt:'Blue Atlantic waters east of Chesapeake Bay and the Delmarva Peninsula.',
      cue:'Compare the bay with the open Atlantic. Which color changes most? NASA built the Ocean Color Instrument nearby in Greenbelt, Maryland.'},
    {name:'Clouds', file:'media/prism-clouds.webp', place:'Southern China · visible light',
      point:[.80,.74], alt:'A broad white band of clouds across southern China.',
      cue:'Can you tell ice crystals from liquid droplets in the white cloud bank? Keep your point in place and choose Clouds in infrared.'},
    {name:'Clouds in infrared', file:'media/prism-infrared.webp', place:'Southern China · shortwave infrared',
      point:[.80,.74], alt:'The same cloud bank appears pink and purple in a three-band infrared composite.',
      cue:'With all three channels on, pink marks liquid clouds. Purple can mean ice clouds or snow. Try the same spot in the visible Clouds view.'}
  ]
  const colors=['Red','Green','Blue']
  const recipes=['1,600 nm','2,100 nm','2,200 nm']
  const button=(item,i)=>'<button class="btn sm" type="button" data-prism-scene="'+i+'">'+item.name+'</button>'
  container.innerHTML=`<section class="prism" aria-label="PACE color mixer">
    <div class="eyeline">PACE · Ocean Color Instrument</div>
    <h3>Build a color composite</h3>
    <p>PACE measures hundreds of narrow bands of light. Your screen mixes three colors. Switch a color off to see what it adds.</p>
    <div class="prScenes" role="group" aria-label="Choose a PACE scene">${scenes.map(button).join('')}</div>
    <div class="prMix" role="group" aria-label="Switch each display channel on or off">
      ${colors.map((name,i)=>`<button type="button" aria-label="${name} channel" aria-pressed="true">
        <canvas width="240" height="144" aria-hidden="true"></canvas>
        <span><b>${name}</b><em>On</em></span>
      </button>`).join('')}
    </div>
    <svg class="prLines" viewBox="0 0 600 20" preserveAspectRatio="none" aria-hidden="true">
      <path d="M98 0 C98 18 293 1 293 20"/><path d="M300 0V20"/><path d="M502 0 C502 18 307 1 307 20"/>
    </svg>
    <div class="prPhoto">
      <canvas width="1000" height="600" tabindex="0" role="img" aria-label="PACE composite"></canvas>
      <i hidden></i><span></span><b role="status">Loading image…</b>
    </div>
    <div class="prRead">
      <div><i></i><output></output></div>
      <button type="button" class="btn sm">All colors</button>
    </div>
    <p class="prTip">Tap a spot or use the arrow keys. Each number gives a screen brightness from 0 to 255.</p>
    <p class="prCue" aria-live="polite"></p>
    <details><summary>Which wavelengths made these pictures?</summary>
      <p class="prRecipe"></p>
      <p>These controls split NASA’s finished images into display colors. A brighter channel means more of that color on your screen. To estimate chlorophyll, scientists use calibrated measurements and correct for the atmosphere.</p>
    </details>
    <small>NASA · Joseph Knuble and Andrew Sayer · <a href="https://svs.gsfc.nasa.gov/31282/" target="_blank" rel="noopener">PACE First Light</a> · <a href="https://storymaps.arcgis.com/stories/b742b1b809d5425483f5c42b493866ae" target="_blank" rel="noopener">Band recipes</a></small>
  </section>`
  const el=s=>container.querySelector(s), all=s=>[...container.querySelectorAll(s)]
  const image=el('.prPhoto canvas'), ctx=image.getContext('2d')
  const pin=el('.prPhoto i'), message=el('.prPhoto b'), cue=el('.prCue')
  const channels=all('.prMix button'), wires=all('.prLines path')
  const reset=el('.prRead button'), on=[true,true,true]
  const width=image.width, height=image.height
  const output=ctx.createImageData(width,height)
  let source=null, current=-1, sequence=0, x=0, y=0
  const log=(type,detail)=>window.logActivity?.(type,detail)
  function inspect(u,v) {
    x=Math.min(width-1,Math.max(0,Math.floor(u)))
    y=Math.min(height-1,Math.max(0,Math.floor(v)))
    if(!source)return
    const offset=4*(y*width+x)
    const rgb=Array.from(output.data.subarray(offset,offset+3))
    pin.style.left=(x+.5)/width*100+'%'
    pin.style.top=(y+.5)/height*100+'%'
    pin.hidden=false
    el('.prRead i').style.backgroundColor='rgb('+rgb.join(',')+')'
    el('.prRead output').textContent=rgb.map((n,i)=>colors[i][0]+' '+n).join('  ')
  }
  function render() {
    const full=on.every(Boolean)
    channels.forEach((btn,i)=>{
      btn.disabled=!source
      btn.setAttribute('aria-pressed',on[i])
      btn.querySelector('em').textContent=on[i]?'On':'Off'
      wires[i].style.opacity=on[i]?1:.15
    })
    reset.disabled=!source||full
    if(!source)return
    const px=output.data
    if(full) px.set(source.data)
    else for(let p=0;p<px.length;p+=4){
      px[p]=on[0]?source.data[p]:0
      px[p+1]=on[1]?source.data[p+1]:0
      px[p+2]=on[2]?source.data[p+2]:0
      px[p+3]=255
    }
    ctx.putImageData(output,0,0)
    const chosen=colors.filter((_,i)=>on[i]).join(' + ')
    image.setAttribute('aria-label',scenes[current].place+'. '+(full?scenes[current].alt:chosen||'All colors off')+' Use arrow keys to sample a spot.')
    message.hidden=Boolean(chosen)
    if(!chosen)message.textContent='Turn on a color above'
    const hint=['All channels are off. Without light, the screen is black.','Red alone. Where does it look darkest?',
      'Green alone. Which features stand out?','Equal red and green light make yellow.',
      'Blue alone. Which parts of the image look brightest?','Equal red and blue light make magenta.',
      'Equal green and blue light make cyan.',scenes[current].cue]
    cue.textContent=hint[on[0]+2*on[1]+4*on[2]]
    inspect(x,y)
  }
  function select(index){
    const scene=scenes[index],ticket=++sequence
    if(index<2||current<2) [x,y]=[Math.floor(scene.point[0]*width),Math.floor(scene.point[1]*height)]
    current=index
    all('.prScenes button').forEach((button,i)=>button.setAttribute('aria-pressed',i===index))
    el('.prPhoto span').textContent=scene.place
    el('.prRecipe').textContent=index===3?
      'All three bands here are invisible to us. NASA displayed 1,600 nm as red, 2,100 nm as green and 2,200 nm as blue. That makes a false-color composite.':
      'A common recipe in this gallery sends 630 nanometers (nm) to red, 532 nm to green and 465 nm to blue. Try the infrared cloud scene to see how other bands can use those same screen colors.'
    source=null
    pin.hidden=true
    message.hidden=false
    message.textContent='Loading image…'
    el('.prRead output').textContent='—'
    el('.prRead i').style.backgroundColor='transparent'
    ctx.clearRect(0,0,width,height)
    cue.textContent=''
    on.fill(true)
    channels.forEach((btn,i)=>{
      btn.querySelector('canvas').getContext('2d').clearRect(0,0,240,144)
      btn.querySelector('b').textContent=index===3?recipes[i]:colors[i]
      btn.setAttribute('aria-label',colors[i]+' channel'+(index===3?' from '+recipes[i]:''))
    })
    render()
    const pic=new Image()
    pic.onerror=()=>{if(ticket===sequence)message.textContent='Image unavailable. Select a scene to retry.'}
    pic.onload=()=>{
      if(ticket!==sequence)return
      try{
        ctx.drawImage(pic,0,0,width,height)
        source=ctx.getImageData(0,0,width,height)
        channels.forEach((button,k)=>{
          const c=button.querySelector('canvas').getContext('2d')
          c.drawImage(pic,0,0,240,144)
          const pixels=c.getImageData(0,0,240,144)
          for(let p=0;p<pixels.data.length;p+=4) {
            pixels.data[p+(k+1)%3]=pixels.data[p+(k+2)%3]=0
          }
          c.putImageData(pixels,0,0)
        })
        render()
      }catch(error){source=null;pic.onerror()}
    }
    pic.src=scene.file
  }
  all('.prScenes button').forEach((btn,i)=>btn.onclick=()=>{
    select(i)
    log('image_mode',{control:'layer',option:'pace',index:i})
  })
  channels.forEach((btn,i)=>btn.onclick=()=>{
    on[i]=!on[i]
    render()
    log('choice',{control:'band',option:'pace',index:i,enabled:on[i]})
  })
  reset.onclick=()=>{
    on.fill(true)
    render()
    log('choice',{control:'band',option:'all'})
  }
  image.onclick=e=>{
    const rect=image.getBoundingClientRect()
    inspect((e.clientX-rect.left)*width/rect.width,(e.clientY-rect.top)*height/rect.height)
    log('map_inspect',{source:'pace',action:'tap'})
  }
  image.onkeydown=e=>{
    const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowRight:[1,0],ArrowLeft:[-1,0]}[e.key]
    if(!delta)return
    e.preventDefault()
    const step=e.shiftKey?1:10
    inspect(x+delta[0]*step,y+delta[1]*step)
    if(!e.repeat)log('map_inspect',{source:'pace',action:'keyboard'})
  }
  select(0)
}

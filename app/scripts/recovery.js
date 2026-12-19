// A still image can support discussion when the numeric bands are unavailable.
// It stays outside the scientific image cache, so no values can be sampled from it.
;(()=>{
 const well=document.getElementById('well'),busy=document.getElementById('busy'),failure=document.getElementById('fail')
 const preview=document.createElement('div')
 preview.id='labStill'
 preview.hidden=true
 preview.innerHTML='<div class="labStillTools"><span role="status">Still image · Viewing only</span><button class="btn sm" type="button">Retry live map</button></div>'
 well.append(preview)
 const keep=document.createElement('button')
 keep.type='button'
 keep.className='btn sm'
 keep.textContent='Keep current map'
 keep.onclick=()=>hideFail()
 failure.append(keep)
 let token=null,photo=null,delay
 const eligible=()=>['farms','flood','fire'].includes(S.id)&&S.step>=1&&S.step<=5&&!S.scene?._after
 function reset(){
   clearTimeout(delay)
   photo?.remove()
   token=null
   photo=null
   preview.hidden=true
   well.classList.remove('hasStill')
 }
 window.labFallbackActive=()=>eligible()&&S.token===token&&!preview.hidden
 window.labPhotoFallback=()=>{
   if(!eligible()||(failure.hidden&&busy.hidden))return false
   if(photo&&S.token===token)return true
   reset()
   token=S.token
   const img=photo=new Image()
   img.alt=({farms:'Satellite view of Nebraska farmland',fire:'Satellite image after the wildfire',flood:'Satellite image after flooding'})[S.id]
   img.onload=()=>{
     if(img!==photo||token!==S.token||!eligible())return
     preview.prepend(img)
     preview.hidden=false
     well.classList.add('hasStill')
   }
   img.onerror=()=>{
     if(img!==photo)return
     reset()
     if(!failure.hidden)document.getElementById('failText').textContent='Map and still image unavailable. Check your connection, then try again.'
   }
   img.src='media/'+S.id+'after.jpg'
   return true
 }
 preview.querySelector('button').onclick=()=>{
   reset()
   if(!failure.hidden)document.getElementById('retry').click()
   else start(S.id,S.step)
 }
 function refresh(){
   if(!eligible()||token!==S.token)reset()
   keep.hidden=!S.scene?._after
   if(!eligible())return
   if(!failure.hidden)window.labPhotoFallback()
   else if(!busy.hidden&&!photo){
     clearTimeout(delay)
     delay=setTimeout(()=>window.labPhotoFallback(),8000)
   }else if(!photo){
     // Advancing between steps hides the previous failure. Retain the retry action.
     fail('The map has not loaded.',()=>start(S.id,S.step))
   }
 }
 const observer=new MutationObserver(refresh)
 for(const el of [busy,failure])observer.observe(el,{attributeFilter:['hidden']})
 observer.observe(document.body,{attributeFilter:['data-step','data-route']})
 refresh()
})()

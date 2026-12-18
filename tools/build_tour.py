"""Build the local, single-participant Satellite Lab preview from a branch checkout."""
from pathlib import Path
import re,base64,json,mimetypes
LAB=Path(__file__).resolve().parents[1]
OUT=Path.cwd()/'Satellite-Lab-Fieldbook.html'
assets={}
def read(path):
    # The HTML uses flat URLs served by the classroom adapter.
    folder = {'.css':'app/styles','.js':'app/scripts','.html':'app','.txt':'licenses'}.get(Path(path).suffix,'')
    return (LAB/folder/path).read_text('utf8')
def encode(path):
    mime=mimetypes.guess_type(path)[0] or 'application/octet-stream'
    return 'data:'+mime+';base64,'+base64.b64encode((LAB/path).read_bytes()).decode()
def add(path):
    if path not in assets: assets[path]=encode(path)
    return '%%offline@'+path+'%%'
def dump(obj):
    return json.dumps(obj,separators=(',',':'),ensure_ascii=False).replace('<',r'\u003c')
def local_live():
    live=read('live.js')
    # Preserve the original grid and coordinate logic. Exclude every call to the shared classroom API.
    return live[:live.index('function encodeRuns(')] + '''// Local sample marks, explicitly opted into, never attached to any deployed scene.
const localMissions=new Map()
function gcVote(vote){
 if(GC.who&&missions[S.id]){GC.votes[GC.who]=vote;gcPoll()}
}
function gcSave(){clearExample()}
function exportLabels(){}
function codeFor(el){if(el){el.replaceChildren();el.hidden=true}}
function joinScene(id){
 contributionReview.reset()
 const localID='local'
 if(!localMissions.has(id))localMissions.set(id,{votes:{},maps:{local:new Map()}})
 GC_NAMES=[localID]
 const original=localMissions.get(id)
 Object.assign(GC,original,{maps:{...original.maps},names:{local:'You'},versions:{},who:localID,drawing:false,source:'all',pending:0,savingVote:false,stale:true,failure:'',disconnected:false})
 $('#baseline').replaceChildren(new Option('You',localID))
 $('#gcSource').value='all'
 if(!missions[id])return
 showLesson(id)
 statusText('Local preview · Only your responses appear here.')
}
function clearExample(){
 GC_NAMES=[GC.who]
 for(const extra of ['simA','simB']){
   delete GC.names[extra];delete GC.maps[extra]
 }
}
function renderExample(){
 if(!$('#tryOverlap')){
   const sampler=document.createElement('div')
   sampler.id='tryOverlap'
   sampler.innerHTML='<strong>Try a tie</strong><span>Local simulation</span><p role="status" id="tryStatus"></p><div class="row"><button type="button" class="btn sm" id="tryPeer">Add sample A</button><button type="button" class="btn sm" id="tryReset">Remove samples</button></div>'
   $('#gcReview h4').nextElementSibling.after(sampler)
   $('#tryPeer').onclick=()=>{
     if(!gcActive()||S.training||GC.drawing||GC.busy||GC.maps.simB)return
     const mine=GC.maps[GC.who]
     if(!mine.size)return
     const part=GC.maps.simA?'B':'A', id='sim'+part
     const marks=new Map()
     if(part==='A'){
       const anchor=mine.keys().next().value
       for(const [p,c] of mine){
         if(Math.abs(anchor%SIZE-p%SIZE)<=5 && Math.abs(Math.floor(anchor/SIZE)-Math.floor(p/SIZE))<=5)marks.set(p,(c+1)%S.scene.classes.length)
       }
     }else{
       for(const p of GC.maps.simA.keys())marks.set(p,mine.get(p))
     }
     GC.names[id]='Sample '+part
     GC.maps[id]=marks;GC_NAMES.push(id)
     gcSync(true)
     if(part==='A')$('#gcTie').click()
     else $('#tryReset').focus({preventScroll:true})
   }
   $('#tryReset').onclick=()=>{
     if(!gcActive()||S.training||GC.drawing||GC.busy)return
     clearExample()
     gcSync(true)
     $('#tryPeer').focus({preventScroll:true})
   }
 }
 const mine=GC.maps[GC.who],A=GC.maps.simA,B=GC.maps.simB
 const btn=$('#tryPeer'), reset=$('#tryReset')
 btn.hidden=!!B;btn.disabled=!mine.size||S.training||GC.busy
 btn.textContent=A?'Add sample B':'Add sample A'
 reset.hidden=!A;reset.disabled=S.training||GC.busy
 const message=!mine.size?'Paint one mark on the main map. Then add a simulated classmate who disagrees with you.':
  !A?'What if someone gives your first mark a different label? Add a sample to see which pixels count.':
  !B?'One vote each. We leave '+A.size+' tied '+(A.size===1?'pixel':'pixels')+' out of training. Add a third vote to break the tie.':
  'Two votes to one. Your label wins and each pixel counts once. Painting again removes the sample votes.'
 $('#tryStatus').textContent=message
 $('#gcSaved').textContent=A?'Local simulation · Sample labels included in training until you edit or remove them.':'Local preview · Your own labels only.'
}
''' + live[live.index('function sharedGrid('):]
def script(m):
    path=m[1]
    if path in {'qr.js','classroom-ui.js','activity.js','passes.js','presenter.js','join.js','share.js'}:return ''
    code=local_live() if path=='live.js' else read(path)
    if path=='polls.js':
        # Keep local voting available without a classroom endpoint.
        code=code.replace("const url = '/class?scene='+scene", "const url = null").replace("const live = typeof classroomAPI === 'function'","const live = false")
    return '<script>\n'+code.replace('</script>',r'<\/script>')+'\n</script>'
def watch(m):
    q=m[0]
    video_id=re.search('youtube(?:-nocookie)?.com/embed/([a-zA-Z0-9_-]+)',q)
    title=re.search(r'title="([^"]+)"',q)
    if not video_id:return q
    return '<a class="btn sm" href="https://www.youtube.com/watch?v='+video_id[1]+'" target="_blank" rel="noopener">▶ Watch '+(title[1] if title else 'video')+' ↗</a>'
def classroom():
    s=read('classroom-preview.html')
    s=re.sub('<link rel="stylesheet" href="([\\w.-]+\\.css)">',lambda m:'<style>\n'+read(m[1])+'\n</style>',s)
    s=re.sub('<script src="([\\w.-]+\\.js)"></script>',script,s)
    assert '<script src=' not in s, 'Unexpected script in preview'
    s=s.replace('/*SESSION_ROLE*/','window.classHost=true;window.standalonePreview=true;')
    s=re.sub(r'if\(window.classRole\)init\(\)\nelse document.body.textContent=.*','init()',s)
    s=re.sub('<link rel="preconnect".*?>','',s)
    s=re.sub(r'FONTS\[look\].forEach\(function.*?document.head.appendChild\(l\); }\);','',s,flags=re.S)
    s=re.sub(r'<iframe\b[^>]*></iframe>',watch,s)
    s=s.replace("${link('https://www.youtube.com/watch?v=Lm1ChtK9QDU','Open video on YouTube')}",'')
    # Point bundled scenes at embedded data and enlarge pixels without requesting new imagery.
    s=s.replace("fetchPixels('scenes/'+id+(sc.after===ref?'after':'before')+i+'.png',1).catch(remote)","fetchPixels(tourAsset('scenes/'+id+(sc.after===ref?'after':'before')+i+'.png'),1)")
    s=s.replace('''    const base=sc["_"+w]
    if(base&&gcActive()){
      const sharper=loadS2(sc[w],bboxOf(v)).catch(()=>null)
      pair[w]=await Promise.race([sharper,sleep(5000)]) || magnify(sc,v,base)
    }else pair[w]=await loadS2(sc[w],bboxOf(v))''','''    if(missions[S.id] && !missions[S.id].focus){
      const base = sc["_"+w] || await getImg(sc,null,w)
      pair[w] = magnify(sc,v,base)
    } else pair[w]=await loadS2(sc[w],bboxOf(v))''')
    assert 'const sharper=loadS2' not in s
    s=s.replace('Downloading a sharper image','Enlarging the included image').replace('Downloading nine colors of light from','Reading nine bands from').replace('Downloading the earlier','Opening the earlier').replace('Downloading the later','Opening the later')
    for source,dest in [
        ('Satellite Lab · Class poll','Satellite Lab · Your response'),
        ('Make a prediction, check the data and see what your classmates think.','Make a prediction, then compare it with satellite observations.'),
        ('Train AI together','Try training locally'),
        ('Build one map as a class','Build a map on this device'),
        ('Class labels update after each saved stroke.','Painted pixels update after each stroke.'),
        ('Combined pixels','Labeled pixels'),
        ('The most common label wins.','In a connected class, the most common label wins.'),
        ("Choose one student's labels to compare with the class.","This comparison requires two or more students in a connected classroom."),
        ('<select id="gcSource">','<select id="gcSource" disabled>'),
        ('<select id="baseline">','<select id="baseline" disabled>'),
        ('<option value="all">All students</option>','<option value="all">Your labels</option>')]:
        s=s.replace(source,dest)
    s=s.replace("renderContributions(a)","renderContributions(a);renderExample()")
    s=s.replace("Open the hosted classroom on separate devices to try overlapping marks.","This overview shows every label, including any samples you choose to add.")
    s=s.replace("This preview counts only your own marks. They disappear on reload.","Sample rows are simulated. All marks disappear on reload.")
    styles='''<style>
#tryOverlap{padding:15px 14px 13px;border-radius:12px;background:var(--field);border:1px solid var(--line);margin:12px 0}
#tryOverlap strong{font-size:16px}
#tryOverlap span{display:inline-block;font-size:12px;font-weight:bold;color:var(--link);margin-left:10px}
#tryOverlap .row{margin:0;gap:8px}
#tryOverlap #tryPeer{color:var(--field);background:var(--link);border-color:transparent}
#tryOverlap button:not(:disabled){cursor:pointer}
#tryOverlap .btn{padding:8px 12px;font-size:13px}
#tryOverlap .btn:disabled{opacity:.64}
#tryOverlap p{margin:7px 0 11px}
.soloBar{display:flex;align-items:center;gap:12px;justify-content:space-between;flex-wrap:wrap;padding-block:10px;border-bottom:1px solid var(--line);color:var(--ink2);font-size:14px}
.soloBar strong{color:var(--accent)}
@media(max-width:660px){.soloBar{font-size:12px;gap:4px}.soloBar .netNotice{display:none}.soloBar button.btn{padding:4px 8px}}
.soloBar .btn{white-space:nowrap}
#advice .video>a{color:var(--accent);background:var(--card);padding:18px;text-decoration:none}
#gcRoom .row:has(#gcSource),#gcCompareBox .row,#gcCompareBox label,#gcCompareBox #baseline,#joinLabels,#joinPoll,.poll-qr{display:none!important}
</style>'''
    notice='''<div class="soloBar wrap"><span><strong>Local preview</strong> &nbsp; No sharing or logging.<span class="netNotice"> &nbsp; Online access needed for external videos, town search and archive data.</span></span><button class="btn sm" type="button" onclick="history.replaceState(null,'',location.href.split('#')[0]);location.reload()">Back to sign-in</button></div>'''
    s=s.replace('</head>',styles+'</head>',1).replace('</header>','</header>'+notice,1)
    # Dynamic filenames in the image atlas, careers, SVG samples and lesson cards.
    s=s.replace("[src$=\"/launch.jpg\"]",'[data-image="launch.jpg"]')
    for node in ["image","find('stagePhoto')"]:
        s=s.replace(node+".src='media/'+photo",node+".dataset.image=photo;"+node+".src=tourAsset('media/'+photo)")
    s=s.replace("im.src='media/'+file","im.src=tourAsset('media/'+file)")
    s=re.sub(r'''((?:src|href|poster)=")media/'\+(\w+)\+'\.jpg"''',lambda m:m[1]+"'"+''' + tourAsset('media/'+'''+m[2]+'''+'.jpg') + '"''',s)
    s=re.sub(r'((?:src|href|poster)=")(media/[^"]*?\$\{[^"]*)"',lambda m:m[1]+chr(36)+"{tourAsset("+chr(96)+m[2]+chr(96)+")}"+chr(34),s)
    s=re.sub(r'''(?<=["'(])(?:photos|media)/[\w.-]+\.(?:png|jpe?g|webp|svg|gif|woff2?|avif|mp4|webm|pdf|json)(?=["')])''',lambda m:add(m[0]),s)
    dynamic={}
    for folder in ('media','photos','scenes'):
        for f in sorted((LAB/folder).iterdir()):
            if not f.is_file() or f.suffix=='.txt':continue
            if folder=='media' and f.name in {'orbit.mp4','orbit.jpg','wadi.jpg','power.json'}:continue
            if folder=='scenes' and not f.name.startswith(('fire','farms','flood')):continue
            key=folder+'/'+f.name
            dynamic[key]=add(key)
    s=s.replace('<head>','<head><script>const tourFiles='+dump(dynamic)+'\nfunction tourAsset(path){return tourFiles[path] || path}\n</script>',1)
    for line in s.splitlines():
        if ('\x27/api/' in line or '/class?' in line or 'qrcode(' in line or 'src="media/' in line or 'src="photos/' in line or '.src=\'media' in line):print('Check',line[:170])
    return s
def build():
    s=read('login.html')
    s=s.replace('method="post"','novalidate').replace(' name="username"','').replace(' name="password"','').replace(' required disabled',' disabled readonly')
    s=re.sub('<p class="notice">.*?</p>','<p class="notice">This preview keeps your responses in this tab.</p>',s)
    s=re.sub(r'<div id="privacyNote" hidden>.*?</div>','<div id="privacyNote" hidden><p><strong>Local preview</strong> · This copy accepts no credentials and does not send classroom activity. Votes, saved views and labels reset when you reload. External video links, town search and archive data require an internet connection.</p></div>',s,flags=re.S)
    s=s[:s.index('  form.onsubmit = async event')] + '''
  form.onsubmit = event => {
    event.preventDefault()
    if(submit.disabled)return
    submit.disabled=true
    run=false
    sync()
    previewSize.disconnect()
    const assets=JSON.parse(document.getElementById('tourAssetStore').textContent)
    // Short blob URLs keep the embedded photographs and fonts out of repeated innerHTML updates.
    for(const [name,url] of Object.entries(assets)){
      try{
        const bin=atob(url.slice(url.indexOf(',')+1)),data=new Uint8Array(bin.length)
        for(let i=0;i<bin.length;i++)data[i]=bin.charCodeAt(i)
        assets[name]=URL.createObjectURL(new Blob([data],{type:url.slice(5,url.indexOf(';'))}))
      }catch{}
    }
    const classroom=JSON.parse(document.getElementById('classPreview').textContent)
      .replace(/%%offline@([^%]+)%%/g,(_,name)=>assets[name])
    document.open()
    document.write(classroom)
    document.close()
    window.scrollTo(0,0)
  }
  submit.disabled = username.disabled = password.disabled = false
  $('#back').hidden=document.querySelector('.invite').hidden=true
  const stylePreview=()=>{
    $('#intro').textContent='Explore the missions. No sign-in required for this preview.'
    submit.querySelector('span').textContent='Explore the lab'
    username.readOnly=password.readOnly=true
    password.placeholder='Temporary password'
    username.placeholder='Username'
  }
  switchMode(true,false)
  stylePreview()

''' + s[s.index("  for (const surface of document.querySelectorAll('dialog'))"):]
    s=re.sub(r'''(?<=["'(])media/[\w.-]+\.(?:png|jpe?g|webp|mp4|woff2?)(?=["')])''',lambda m:encode(m[0]),s)
    # document.write reuses the window. Scope the login scripts and retire
    # their animation and resize observer before loading the classroom.
    s=s.replace('new ResizeObserver(layout).observe(section);','const previewSize=new ResizeObserver(layout);previewSize.observe(section);')
    s=s.replace('function layout(){','function layout(){if(!section.isConnected)return;')
    s=s.replace('function sync(){','function sync(){if(!section.isConnected)return;')
    s=s.replace("motion.addEventListener('change',()=>{","motion.addEventListener('change',()=>{if(!section.isConnected)return;")
    s=s.replace('<script>', '<script>\n(()=>{\n',1).replace('</script>\n<script>','\n').replace('</script>', '\n})();\n</script>',1)
    scene=classroom()
    count=len(re.findall(r'''^mission\(['"]''',scene,flags=re.M))
    s=s.replace('Explore the missions.','Explore the satellite missions.')
    extra='<script type="text/plain" id="font-license">'+read('DM-Sans-OFL.txt')+'</script><script type="application/json" id="tourAssetStore">'+dump(assets)+'</script><script id="classPreview" type="application/json">'+dump(scene)+'</script>'
    extra+='<script type="text/plain" id="openet-license">'+read('openet-ssebop.txt')+'</script>'
    s=s.replace('</body>',extra+'</body>')
    assert '/api/login' not in s and '/class?scene=' not in s
    assert 'window.standalonePreview=true' in s and 'qrcode(' not in s
    temp=OUT.with_suffix('.html.inprogress')
    temp.write_text(s,encoding='utf8')
    temp.replace(OUT)
    print(OUT.name,OUT.stat().st_size,'bytes,',len(assets),'assets,',count,'missions')
if __name__=='__main__':build()

import {guide,activeRoom} from './guide.mjs'
import {rounds} from './rounds.mjs'
// Web-standard request handler shared by the local classroom and the hosted Worker.
const classes={leaf:0,farmFields:0,farmNDVI:0,farms:4,fire:3,flood:2,bloom:0,rain:0,gravity:0,trees:0,et:0,lhasa:0,drought:0}
const roles=['student','host','owner']
const lifetime=12*3600, month=30*86400000
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
const random=()=>hex(crypto.getRandomValues(new Uint8Array(32)))
const digest=async s=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))
const validID=id=>typeof id==='string'&&/^[a-f0-9]{32}$/.test(id)
const policy={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'; script-src 'self' 'unsafe-inline'"}
const response=(body,status=200,mime='application/json',extra={})=>new Response(body,{status,headers:{...policy,'Content-Type':mime,...extra}})
const json=(obj,status=200)=>response(JSON.stringify(obj),status)
const error=status=>json({error:status},status)
const parseCookie=(req,key)=>req.headers.get('cookie')?.split(/; */).find(item=>item.startsWith(key+'='))?.slice(key.length+1)||''
const nameFor=id=>id.startsWith('s')?'Student '+id.slice(1,7).toUpperCase():id.startsWith('h')?'Host '+id.slice(1,5):id.startsWith('o')?'Owner':'Visitor'
const media=/^\/(?:(?:photos|media|scenes)\/[\w-]+\.(?:jpg|png)|media\/[\w-]+\.webp)$/
const scripts=/^\/(?:spectrum-data|spectrum|guide|recovery|challenges|qr|landsat9|lessons|live|observations|scales|activity|polls|classroom-ui|nisar-data|careers|edition|passes|prism|drought|hazards|contributors|presenter)\.js$/
const styles=/^\/(?:spectrum|guide|recovery|challenges|lab|polls|classroom-ui|careers|edition|passes|prism|drought|hazards|contributors|forest)\.css$/
// Only the public artwork and type used on the sign-in screen load without a session.
const loginArt=/^\/media\/(?:(?:b1|wadi|fireafter|floodafter|orbit)\.jpg|orbit\.mp4|DM-Sans-(?:400|700)\.woff)$/
function videoResponse(file,range){
 const bytes=file instanceof Uint8Array?file:new Uint8Array(file)
 const size=bytes.byteLength,headers={'Accept-Ranges':'bytes','Cache-Control':'public, max-age=86400'}
 // Stream bounded views of the same film instead of copying 10 MB per visitor.
 const stream=(start,end)=>new ReadableStream({
   pull(controller){
     const next=Math.min(end,start+65536)
     if(next>start)controller.enqueue(bytes.subarray(start,next))
     start=next
     if(start===end)controller.close()
   }
 })
 const match=range?.match(/^bytes=(\d*)-(\d*)$/i)
 if(!match)return response(stream(0,size),200,'video/mp4',{...headers,'Content-Length':String(size)})
 const first=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]))
 const last=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1
 if(first>last||first>=size)return response(null,416,'video/mp4',{...headers,'Content-Range':'bytes */'+size})
 return response(stream(first,last+1),206,'video/mp4',{...headers,
   'Content-Range':'bytes '+first+'-'+last+'/'+size,'Content-Length':String(last-first+1)})
}
const plainObject=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
const nowISO=ms=>new Date(ms).toISOString()
const eventView=row=>({sequence:row.seq,ts:nowISO(row.created),person:nameFor(row.actor),type:row.type,scene:row.scene,step:row.step,detail:JSON.parse(row.detail),deviceAt:row.device_at})
const fail=code=>{throw Object.assign(new Error('Invalid classroom request'),{code})}
async function readJSON(req,limit){
 if(!/^application\/json(?:;|$)/i.test(req.headers.get('content-type')||''))fail(415)
 if(Number(req.headers.get('content-length'))>limit)fail(413)
 const reader=req.body?.getReader()
 if(!reader)fail(400)
 const dec=new TextDecoder()
 let text='',bytes=0
 for(;;){
   const {done,value}=await reader.read()
   if(done)break
   if((bytes+=value.byteLength)>limit)fail(413)
   text+=dec.decode(value,{stream:true})
 }
 try{const data=JSON.parse(text+dec.decode());if(plainObject(data))return data}catch{}
 fail(400)
}
// Labels are sent as non-overlapping horizontal runs [start, length, class].
// The server enforces the holdout boundary and never accepts a participant ID from the client.
function checkRuns(runs,scene){
 if(!classes[scene]||!Array.isArray(runs)||runs.length>70000)fail(400)
 let prev=-1,count=0
 for(const v of runs){
   if(!Array.isArray(v)||v.length!==3||!v.every(Number.isSafeInteger))fail(400)
   const [p,len,c]=v
   if(p<=prev||p>=262144||len<1||p%512+len>384||c<0||c>=classes[scene])fail(400)
   count+=len;prev=p+len-1
 }
 return count
}
function expiredCleanup(sql,now){
 return [sql('DELETE FROM access_sessions WHERE expires<=?',now),sql('DELETE FROM pass_sessions WHERE expires<=?',now),
 sql('DELETE FROM classroom_passes WHERE expires<=?',now-month),sql('DELETE FROM login_limits WHERE until_time<=?',now),
 sql('DELETE FROM lesson_devices WHERE touched<?',now-86400000),
 sql('DELETE FROM poll_choices WHERE touched<?',now-month),sql('DELETE FROM poll_rounds WHERE touched<?',now-month),
 sql('DELETE FROM activity WHERE created<?',now-month),sql('DELETE FROM classroom_state WHERE touched<?',now-month)]
}
function newPassword(){
 const sample=new Uint16Array(1)
 do {crypto.getRandomValues(sample)} while(sample[0]>=63000)
 return String(1000+sample[0]%9000)
}
const hashPassword=(marker,pw)=>digest(marker+':pass:'+pw.replace(/[\s-]/g,'').toUpperCase())
function passView(row){
 return {id:row.id,created:nowISO(row.created),expires:nowISO(row.expires),oneUse:!!row.one_use,uses:row.uses,revoked:!!row.revoked}
}
function secureCompare(a,b){
 let d=a.length^b.length
 for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i)
 return d===0
}
const insert='INSERT INTO activity(request_id,created,actor,type,scene,step,detail,device_at) VALUES(?,?,?,?,?,?,?,?)'
function viewState(r){return {id:r.actor,name:nameFor(r.actor),vote:r.vote,version:r.version,runs:r.labels?JSON.parse(r.labels):[]}}
  const scenes = new Set(['farms','flood','fire','bloom','et','gravity','trees','rain','lhasa','drought','myplace'])
  const allowedActivity = new Set([
    'page_open','page_hide','page_resume','step_view','tab_visibility',
    'navigation','control','choice','range','panel','link','form','image_mode',
    'timeline','map_inspect','map_zoom','globe_rotate','et_compare','stroke',
    'model_train','model_result','class_result','model_compare','model_stress',
    'video','client_error','load_error','events_dropped'
  ])
  const controlIDs = new Set([
    'gcOverlap','gcTie','gcNext','gcUnpin','forestExample','forestTracks','lhasaRain','qrDeck','closeCodes','printCodes','copyLesson','openVote',
    'collect','printViews','seeViews','tipLinks','stageJump','removeView',
    'swipeScenes','swipeRange','studyView','missionNav','missionFilter','comparePixels','nirDemo','dimLight','resetLight','jumpJobs','careerJob','careerStage','gcLearn','gcNasaOpen','naLoad','naPlus','naMinus','naCase','naDate',
    'geo','retry','together','waveIn','chR','chG','chB','redDemo','ixA','ixB',
    'vScore','vMine','thr','dBelow','dAbove','gcSource','gcRgb','gcCir','gcSwir',
    'gcGrid','gcReset','vLabels','vMap','clearLab','baseline','gcAlg','gcEqual',
    'stFew','stBad','stOff','kmBtn','checkBtn','home','next','again','back',
    'presentPollResults','closePollResults','classSignOut','openActivityLog','closeActivityLog',
    'refreshActivityLog','autoRefreshLog','exportActivityLog','amount','frameIndex','delay','etDepth','etArea','splitET','infoBee','infoViper'
  ])
  const options = new Set([
    ...controlIDs, ...scenes,
    'lin','rf','nn','few','bad','all','mine','wave','device','place','goal',
    'rgb','cir','swir','nat','edge','ndvi','water','burn','algae',
    'sun','radar','heat','soil','pace','before','after','play','pause','ended',
    'seeked','volumechange','ratechange','error','keyboard','drag','tap',
    'archive','optical','observation','explanation','poll','training','labels',
    'date','band','lens','index','instrument','model','layer','animal',
    'image','video','script','rejection','uncaught','map','form','panel',
    'show','hide','in','out','target','cancel','source','catalog','step','advice'
  ])
  const allowedFields = new Set([
    'control','option','target','action','algorithm','mode','source','class',
    'value','enabled','open','index','frame','visible','seconds','sampled','fit',
    'equal','single','pooled','singleFit','pooledFit','agreement','count','stress'
  ])
  function filterActivity(detail) {
    const result = {}
    for (const [k, v] of Object.entries(detail || {})) {
      if (!allowedFields.has(k)) continue
      if (options.has(v) || typeof v === 'boolean' || v === null) result[k] = v
      if (Number.isFinite(v) && Math.abs(v) <= 1000000) result[k] = Math.round(v * 100) / 100
    }
    return result
  }

function activityCheck(evt){
 if(!plainObject(evt)||!validID(evt.id)||!allowedActivity.has(evt.type)||!['start','end','myplace',...Object.keys(classes)].includes(evt.scene)||
   !Number.isInteger(evt.step)||evt.step<0||evt.step>8||!plainObject(evt.detail)||typeof evt.at!=='string'||!Number.isFinite(Date.parse(evt.at)))fail(400)
 return JSON.stringify(filterActivity(evt.detail))
}
export async function handle(request,env,asset,address='local'){
 try{
 const u=new URL(request.url),path=u.pathname,method=request.method,now=Date.now()
 const DB=env.DB,sql=(q,...params)=>params.length?DB.prepare(q).bind(...params):DB.prepare(q)
 const auth=env.CLASSROOM_AUTH?JSON.parse(env.CLASSROOM_AUTH):null
 if(!DB||!auth||!roles.every(role=>/^[a-f0-9]{64}$/.test(auth[role])))return error(503)
 const post=method==='POST',get=method==='GET'
 if(!get&&!post)return error(405)
 if(post&&(request.headers.get('X-Classroom')!=='1'||request.headers.get('sec-fetch-site')==='cross-site'))return error(403)
 const secure=u.protocol==='https:',prefix=secure?'__Host-':''
 const cookie=(key,value,age)=>[prefix+key+'='+value,'Max-Age='+age,'Path=/','HttpOnly','SameSite=Lax',...(secure?['Secure']:[])].join('; ')
 const token=parseCookie(request,prefix+'orbit')
 const tokenHash=token?await digest(token):''
 const authMarker=await digest(roles.map(k=>auth[k]).join(':'))
 const log=(actor,type,scene=null,step=null,detail={},id=null)=>sql(insert,id,now,actor,type,scene,step,JSON.stringify(detail),null)
 if(path==='/api/login'&&post){
   const {username,password}=await readJSON(request,1024)
   const guest=username===undefined
   const kind=guest?'Guest code':'Account password'
   const source=await digest(authMarker+':network:'+address)
   const bucket=await digest(source+':'+kind)
   const limit=5, cooldown=600000
   const blocked=until=>{
     const res=error(429)
     res.headers.set('Retry-After',String(Math.max(1,Math.ceil((until-Date.now())/1000))))
     return res
   }
   const lockQuery='SELECT until_time FROM login_limits WHERE bucket=? AND failures>=? AND until_time>?'
   const lock=()=>sql(lockQuery,bucket,limit,Date.now()).first()
   const locked=await lock()
   if(locked)return blocked(locked.until_time)
   const rejectLogin=async()=>{
     const at=Date.now(), until=at+cooldown
     const detail=JSON.stringify({kind,source:source.slice(0,10),failures:limit,until})
     // One transaction counts concurrent failures and records only the transition to blocked.
     await DB.batch([
       sql(`INSERT INTO login_limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET
         failures=CASE WHEN until_time<=? THEN 1 ELSE failures+1 END,
         until_time=excluded.until_time WHERE until_time<=? OR failures<?`,bucket,until,at,at,limit),
       sql(`INSERT INTO activity(created,actor,type,detail)
         SELECT ?, '-', CASE WHEN failures=? THEN 'login_blocked' ELSE 'login_failed' END,
         CASE WHEN failures=? THEN ? ELSE '{}' END FROM login_limits WHERE bucket=? AND changes()=1`,
         at,limit,limit,detail,bucket)
     ])
     const current=await lock()
     return current?blocked(current.until_time):error(401)
   }
   if(typeof password!=='string')return await rejectLogin()
   if(env.guestOnly&&!guest)return error(403)
   const role=guest?'student':typeof username==='string'?username.trim().toLowerCase():''
   if(!guest&&(!secureCompare(await digest(password),roles.includes(role)?auth[role]:auth.student)||!roles.includes(role)))return await rejectLogin()
   const device=parseCookie(request,prefix+'desk')
   const desk=/^[a-f0-9]{64}$/.test(device)?device:random()
   const actor=role[0]+(await digest(authMarker+':'+role+':'+desk)).slice(0,20)
   const sid=random(),session=await digest(sid)
   let age=lifetime
   if(guest){
     const hash=await hashPassword(authMarker,password)
     const pass=await sql('SELECT id,expires FROM classroom_passes WHERE password_hash=? AND auth_marker=? AND revoked=0 AND expires>? AND (one_use=0 OR uses=0)',hash,authMarker,now).first()
     if(!pass)return await rejectLogin()
     age=Math.min(lifetime,Math.ceil((pass.expires-now)/1000))
     // The first read avoids cleanup work for invalid guesses. Only the transactional
     // insert can grant access. Its predicate is rechecked against concurrent requests.
     const granted='EXISTS (SELECT 1 FROM pass_sessions WHERE token=?)'
     const [issued]=await DB.batch([
       sql(`INSERT INTO pass_sessions(token,actor,pass_id,expires)
         SELECT ?,?,id,MIN(expires,?) FROM classroom_passes
         WHERE id=? AND revoked=0 AND expires>? AND (one_use=0 OR uses=0)
         AND NOT EXISTS (${lockQuery})`,
         session,actor,now+lifetime*1000,pass.id,now,bucket,limit,Date.now()),
       sql('UPDATE classroom_passes SET uses=uses+1 WHERE id=? AND '+granted,pass.id,session),
       sql('DELETE FROM access_sessions WHERE token=? AND '+granted,tokenHash,session),
       sql('DELETE FROM pass_sessions WHERE token=? AND '+granted,tokenHash,session),
       sql('INSERT INTO activity(created,actor,type,detail) SELECT ?,?,?,? WHERE '+granted,
         now,actor,'login',JSON.stringify({passId:pass.id}),session),
       ...expiredCleanup(sql,now)
     ])
     if(!issued.meta.changes)return await rejectLogin()
   }else{
     const [issued]=await DB.batch([
       sql(`INSERT INTO access_sessions SELECT ?,?,?,? WHERE NOT EXISTS (${lockQuery})`,
         session,actor,role+':'+authMarker,now+lifetime*1000,bucket,limit,Date.now()),
       sql("INSERT INTO activity(created,actor,type,detail) SELECT ?,?,'login','{}' WHERE changes()=1",now,actor),
       sql('DELETE FROM access_sessions WHERE token=? AND EXISTS (SELECT 1 FROM access_sessions WHERE token=?)',tokenHash,session),
       sql('DELETE FROM pass_sessions WHERE token=? AND EXISTS (SELECT 1 FROM access_sessions WHERE token=?)',tokenHash,session),
       ...expiredCleanup(sql,now)])
     if(!issued.meta.changes)return blocked((await lock())?.until_time||Date.now())
   }
   const res=json({ok:true})
   res.headers.append('Set-Cookie',cookie('orbit',sid,age))
   res.headers.append('Set-Cookie',cookie('desk',desk,30*86400))
   return res
 }
 if(get&&loginArt.test(path)){
   const file=await asset(path.slice(1))
   if(file&&path.endsWith('.mp4'))return videoResponse(file,request.headers.get('range'))
   return file?response(file,200,path.endsWith('.woff')?'font/woff':'image/jpeg'):error(404)
 }
 const current=/^[a-f0-9]{64}$/.test(token)?await sql(`SELECT actor,role FROM access_sessions WHERE token=? AND expires>?
   UNION ALL SELECT s.actor,'student:'||p.auth_marker FROM pass_sessions s JOIN classroom_passes p ON p.id=s.pass_id
   WHERE s.token=? AND s.expires>? AND p.expires>? AND p.revoked=0`,tokenHash,now,tokenHash,now,now).first():null
 const home=['/','/index.html','/classroom-preview.html'].includes(path)
 if(!current||current.role.split(':')[1]!==authMarker){
   if(get&&home){
     const login=await asset('login.html')
     return response(login.replace('data-mode="preview"','data-mode="classroom"'),200,'text/html; charset=utf-8')
   }
   return error(401)
 }
 const actor=current.actor,role=current.role.split(':')[0]
 if(env.guestOnly&&role!=='student')return error(403)
 if(path==='/api/logout'&&post){
   await DB.batch([sql('DELETE FROM access_sessions WHERE token=?',tokenHash),sql('DELETE FROM pass_sessions WHERE token=?',tokenHash),log(actor,'logout')])
   const res=json({ok:true})
   res.headers.append('Set-Cookie',cookie('orbit','',0))
   return res
 }
 if(get&&home){
   const html=await asset('classroom-preview.html')
   return response(html.replace('/*SESSION_ROLE*/','window.classRole="'+role+'";window.classHost=window.classRole!=="student";'),200,'text/html; charset=utf-8')
 }
 if(get&&(scripts.test(path)||styles.test(path)||media.test(path)||path==='/media/space-club-2027.pdf')){
   const mime={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',webp:'image/webp',css:'text/css',js:'text/javascript'}[path.split('.').pop()]
   const data=await asset(path.slice(1))
   return data?response(data,200,mime):error(404)
 }
 if(get&&path==='/api/me')return json({role,id:actor,name:nameFor(actor)})
 if(get&&path==='/api/login-alerts'){
   if(role!=='owner')return error(403)
   const rows=await sql("SELECT seq,created,detail FROM activity WHERE type='login_blocked' AND created>=? ORDER BY seq DESC LIMIT 50",now-month).all()
   return json({alerts:rows.results.map(row=>({id:row.seq,at:row.created,...JSON.parse(row.detail)}))})
 }
 if(path==='/api/passes'||path==='/api/passes/revoke'){
   if(role!=='owner')return error(403)
   if(get&&path==='/api/passes'){
     const rows=await sql(`SELECT id,created,expires,one_use,uses,revoked FROM classroom_passes
       WHERE auth_marker=? AND expires>? ORDER BY created DESC,rowid DESC`,authMarker,now-month).all()
     return json({passes:rows.results.map(passView)})
   }
   if(!post)return error(405)
   const body=await readJSON(request,1024)
   if(path==='/api/passes/revoke'){
     const {id}=body
     if(!validID(id))return error(400)
     const [result]=await DB.batch([
       sql('UPDATE classroom_passes SET revoked=1 WHERE id=? AND auth_marker=?',id,authMarker),
       sql('DELETE FROM pass_sessions WHERE pass_id=? AND EXISTS (SELECT 1 FROM classroom_passes WHERE id=? AND auth_marker=?)',id,id,authMarker),
       sql('INSERT INTO activity(created,actor,type,detail) SELECT ?,?,?,? FROM classroom_passes WHERE id=? AND auth_marker=?',
         now,actor,'pass_revoke',JSON.stringify({passId:id}),id,authMarker)
     ])
     return result.meta.changes?json({ok:true}):error(404)
   }
   const {minutes,oneUse}=body
   if(!Number.isInteger(minutes)||minutes<1||minutes>10080||typeof oneUse!=='boolean')return error(400)
   const expires=now+minutes*60000
   // Reserve a unique code atomically, even if two invitations are created together.
   for(let attempt=0;attempt<20;attempt++){
     const password=newPassword(),id=random().slice(0,32)
     const [created]=await DB.batch([
       sql('INSERT OR IGNORE INTO classroom_passes(id,auth_marker,password_hash,created,expires,one_use) VALUES(?,?,?,?,?,?)',
         id,authMarker,await hashPassword(authMarker,password),now,expires,Number(oneUse)),
       sql("INSERT INTO activity(created,actor,type,detail) SELECT ?,?,'pass_create',? WHERE changes()=1",
         now,actor,JSON.stringify({passId:id,minutes,oneUse}))
     ])
     if(created.meta.changes)return json({password,pass:passView({id,created:now,expires,one_use:oneUse,uses:0,revoked:0})})
   }
   return error(503)
 }
 if(path==='/api/events'&&post){
   const body=await readJSON(request,56000)
   if(!Array.isArray(body.events)||!body.events.length||body.events.length>24)fail(400)
   const commands=body.events.map(e=>{
     const detail=activityCheck(e)
     return sql(insert+' ON CONFLICT(request_id) DO NOTHING',actor+':event:'+e.id,now,actor,e.type,e.scene,e.step,detail,nowISO(Date.parse(e.at)))
   })
   await DB.batch(commands)
   return json({ok:true})
 }
 if(get&&['/api/log','/api/export'].includes(path)){
   if(role!=='owner')return error(403)
   if(path==='/api/log'){
     const limit=Math.min(200,Math.max(1,parseInt(u.searchParams.get('limit'))||100))
     const records=await sql('SELECT * FROM activity WHERE created>=? ORDER BY seq DESC LIMIT ?',now-month,limit).all()
     return json({events:records.results.map(eventView)})
   }
   await log(actor,'log_export').run()
   const last=(await sql('SELECT MAX(seq) AS n FROM activity').first()).n
   const encoder=new TextEncoder()
   let from=0
   const stream=new ReadableStream({async pull(controller){
     const page=(await sql('SELECT * FROM activity WHERE created>=? AND seq>? AND seq<=? ORDER BY seq LIMIT 500',now-month,from,last).all()).results
     controller.enqueue(encoder.encode((from?(page.length?',':''):'[')+page.map(r=>JSON.stringify(eventView(r))).join(',')))
     if(!page.length||page.at(-1).seq>=last){controller.enqueue(encoder.encode(']'));controller.close()}
     else from=page.at(-1).seq
   }})
   return response(stream,200,'application/json',{'Content-Disposition':'attachment; filename="satellite-activity.json"'})
 }
 if(path==='/api/guide')return await guide({sql,now,actor,role,post,request,readJSON,json,error,random})
 if(path==='/api/rounds')return await rounds({DB,sql,now,actor,role,request,u,get,post,readJSON,json,error,log,room:await activeRoom(sql,now)})
 if(path!=='/class'&&path!=='/api/labels')return error(404)
 const scene=u.searchParams.get('scene')
 if(!Object.hasOwn(classes,scene))return error(400)
 const room=await activeRoom(sql,now)
 if(u.searchParams.has('room')&&u.searchParams.get('room')!==room)return error(409)
 const scope=room==='default'?scene:room+'/'+scene
 const clearSQL=`COALESCE((SELECT MAX(seq) FROM activity WHERE type='moderate_labels' AND scene=?
    AND COALESCE(json_extract(detail,'$.room'),'default')=? AND json_extract(detail,'$.target') IN ('all',?)),0)`
 const clearSeq=async()=> (await sql('SELECT '+clearSQL+' AS seq',scene,room,actor).first()).seq
 if(path==='/api/labels'){
   if(!get||role!=='owner')return error(403)
   await log(actor,'label_export',scene,4).run()
   const rows=(await sql('SELECT * FROM classroom_state WHERE scene=? AND touched>=?',scope,now-month).all()).results
   return json({scene,people:rows.map(viewState)})
 }
 if(get){
   const since=Number(u.searchParams.get('since')||0)
   if(!Number.isSafeInteger(since)||since<0)fail(400)
   const rows=(await sql('SELECT * FROM classroom_state WHERE scene=? AND changed>? AND touched>=? AND changed IN (SELECT DISTINCT changed FROM classroom_state WHERE scene=? AND changed>? AND touched>=? ORDER BY changed LIMIT 128) ORDER BY changed ASC',scope,since,now-month,scope,since,now-month).all()).results
   return json({people:rows.map(viewState),cursor:rows.at(-1)?.changed||since,clearSeq:await clearSeq()})
 }
 const b=await readJSON(request,1200000)
 if(!validID(b.id))fail(400)
 if((b.room!==undefined&&b.room!==room)||(b.actor!==undefined&&b.actor!==actor))return error(409)
 const reqID=actor+':class:'+scope+':'+b.id
 // The activity and materialized state are written in one transaction. A retry
 // can only apply its own original sequence and can never roll back a later edit.
 let type,step,detail,update
 const revision='(SELECT seq FROM activity WHERE request_id=?)'
 if(b.action==='join'){
   type='join';step=null;detail={}
 }else if(b.action==='vote'){
   if(!Number.isInteger(b.vote)||b.vote<0||b.vote>2)fail(400)
   type='vote';step=scene==='farmNDVI'?3:1;detail={option:b.vote}
   update=sql(`INSERT INTO classroom_state(scene,actor,vote,changed,touched)
     SELECT ?,?,?,${revision},? WHERE EXISTS (SELECT 1 FROM activity WHERE request_id=? AND scene=? AND type=?)
     ON CONFLICT(scene,actor) DO UPDATE SET vote=excluded.vote,
       changed=excluded.changed,touched=excluded.touched WHERE changed<excluded.changed`,scope,actor,b.vote,reqID,now,reqID,scene,type)
 }else if(b.action==='moderate_labels'){
   if(role!=='host'&&role!=='owner')return error(403)
   if(!classes[scene] || typeof b.target!=='string' || !(b.target==='all'||/^[sho][a-f0-9]{20}$/.test(b.target)))return error(400)
   type='moderate_labels';step=4;detail={target:b.target,room}
   update=sql(`UPDATE classroom_state SET labels='[]',version=version+1,changed=${revision}
     WHERE scene=? AND (?='all' OR actor=?) AND changed<${revision}
     AND labels IS NOT NULL AND labels!='[]'
     AND EXISTS (SELECT 1 FROM activity WHERE request_id=? AND scene=? AND type=? AND detail=?)`,
     reqID,scope,b.target,b.target,reqID,reqID,scene,type,JSON.stringify(detail))
 }else if(b.action==='labels'){
   const count=checkRuns(b.runs,scene)
   if(!Number.isSafeInteger(b.version)||b.version<0)fail(400)
   type=count?'labels':'clear_labels';step=4;detail={count,version:b.version+1}
   update=sql(`INSERT INTO classroom_state(scene,actor,labels,version,changed,touched)
     SELECT ?,?,?,1,${revision},? WHERE EXISTS (SELECT 1 FROM activity WHERE request_id=? AND scene=? AND type=?)
     ON CONFLICT(scene,actor) DO UPDATE SET labels=excluded.labels,
       version=version+1,changed=excluded.changed,touched=excluded.touched WHERE changed<excluded.changed`,scope,actor,JSON.stringify(b.runs),reqID,now,reqID,scene,type)
 }else fail(400)
 const checkClear=b.action==='labels' && b.clearSeq!==undefined
 if(checkClear&&(!Number.isSafeInteger(b.clearSeq)||b.clearSeq<0))return error(400)
 const guard=b.action==='labels'
   ? 'COALESCE((SELECT version FROM classroom_state WHERE scene=? AND actor=?),0)=?'+(checkClear?' AND '+clearSQL+'=?':'')
   : '1'
 const audit=sql(`INSERT INTO activity(request_id,created,actor,type,scene,step,detail)
   SELECT ?,?,?,?,?,?,? WHERE ${guard} ON CONFLICT(request_id) DO NOTHING`,
   reqID,now,actor,type,scene,step,JSON.stringify(detail),...(b.action==='labels'?[scope,actor,b.version]:[]),...(checkClear?[scene,room,actor,b.clearSeq]:[]))
 const [written]=await DB.batch(update?[audit,update]:[audit])
 if(!written.meta.changes&&!(await sql('SELECT seq FROM activity WHERE request_id=?',reqID).first()))return error(409)
 const row=await sql('SELECT * FROM classroom_state WHERE scene=? AND actor=?',scope,actor).first()
 const result=row?viewState(row):{id:actor,name:nameFor(actor),vote:null,version:0,runs:[]}
 if(b.action==='join')result.clearSeq=await clearSeq()
 return json(result)
 }catch(e){
   if([400,413,415].includes(e.code))return error(e.code)
   console.error('Classroom request failed',e.name)
   return error(500)
 }
}

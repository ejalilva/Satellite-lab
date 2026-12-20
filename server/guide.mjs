// One live classroom per service. A new run gets new polls, contributions and seats.
// Keep the current checkpoint in SQLite so a restart or a missed message is harmless.
import spectrumData from '../app/scripts/spectrum-data.js'

const optical = ['farms','fire','flood']
const spectrumStops = new Set(['recap',...spectrumData.questions.map(q=>q.id)])
// Each introduction activity shares step zero. Track which one a device has reached.
const deviceScene = t=>t.spectrum ? 'start/'+t.spectrum : t.scene
function route({scene,step,spectrum}) {
  if (!Number.isInteger(step)) return false
  if (spectrum!==undefined && (scene!=='start'||!spectrumStops.has(spectrum))) return false
  if (scene==='start') return step===0
  if (scene==='end') return step>=6 && step<=8
  if (optical.includes(scene)) return step>=1 && step<=5
  return ['bloom','rain','lhasa','gravity','et','trees'].includes(scene) && step===1
}
const band = n=>Number.isInteger(n)&&n>=0&&n<=8
function checkpoint(t,mode) {
  if (!t || !route(t)) return null
  const {scene,step}=t, target={scene,step}
  if (t.spectrum) target.spectrum=t.spectrum
  if (mode!=='spotlight') return target
  if (!optical.includes(scene)||step>4) return null
  if (t.view) {
    const {lat,lon,km}=t.view
    if (![lat,lon,km].every(Number.isFinite)||Math.abs(lat)>85||Math.abs(lon)>180||km<5.11||km>500) return null
    target.view={lat,lon,km}
  }
  if (t.rgb) {
    if (!Array.isArray(t.rgb)||t.rgb.length!==3||!t.rgb.every(band)) return null
    target.rgb=t.rgb
  }
  if (t.index && step===3) {
    const {a,b,dir,thr,hl}=t.index
    if (!band(a)||!band(b)||!Number.isFinite(thr)||Math.abs(thr)>1||!['above','below'].includes(dir))return null
    target.index={a,b,dir,thr,hl:!!hl}
  }
  target.which=t.which==='before'&&step!==4&&scene!=='farms'?'before':'after'
  return target
}

export async function activeRoom(sql,now) {
  const r=await sql('SELECT room FROM lesson_guide WHERE singleton=1 AND expires>?',now).first()
  return r?.room || 'default'
}

export async function guide({sql,now,actor,role,post,request,readJSON,json,error,random}) {
  const presenter=role!=='student'
  async function read(){
    const r=await sql('SELECT * FROM lesson_guide WHERE singleton=1').first()
    const target=JSON.parse(r.target)
    // A class saved on the retired wavelength slider resumes at the recap.
    if(target.spectrum==='explorer')target.spectrum='recap'
    return {room:r.room,revision:r.revision,mode:r.mode,target,
      until:r.until_time,helpEpoch:r.help_epoch,fallback:r.fallback,expires:r.expires}
  }
  let g=await read()
  if(g.mode!=='off'&&g.expires<=now){
    await sql("UPDATE lesson_guide SET mode='off',room='default',revision=revision+1,until_time=0,fallback=0 WHERE revision=?",g.revision).run()
    g=await read()
  }else if(g.mode==='explore'&&g.until&&g.until<=now){
    await sql("UPDATE lesson_guide SET mode='follow',revision=revision+1,until_time=0 WHERE revision=?",g.revision).run()
    g=await read()
  }
  if(post){
    const b=await readJSON(request,3000)
    if(b.action==='ping'){
      if(presenter)return error(403)
      if(g.mode==='off'||b.room!==g.room)return error(409)
      if(!route(b)||!['ready','loading','error','photo'].includes(b.status)||
         !['','stuck','explain','slow'].includes(b.help)||typeof b.active!=='boolean')return error(400)
      const help=(b.helpEpoch??0)===g.helpEpoch ? b.help : ''
      // Allocate once, atomically, even when two browsers join simultaneously.
      await sql(`INSERT INTO lesson_devices(room,actor,seat,scene,step,status,help,active,participated,trained_scene,touched)
        VALUES(?,?,(SELECT COALESCE(MAX(seat)+1,0) FROM lesson_devices WHERE room=?),?,?,?,?,?,?,?,?)
        ON CONFLICT(room,actor) DO UPDATE SET scene=excluded.scene,step=excluded.step,
        status=excluded.status,help=excluded.help,active=excluded.active,
        participated=excluded.participated,trained_scene=COALESCE(excluded.trained_scene,lesson_devices.trained_scene),touched=excluded.touched`,
        g.room,actor,g.room,deviceScene(b),b.step,b.status,help,+b.active,b.participated===true?1:0,b.step===4&&b.trained===true?b.scene:null,now).run()
    }else{
      if(!presenter)return error(403)
      if(!['start','move','clearHelp','fallback','end'].includes(b.action))return error(400)
      if(g.revision!==b.revision||g.room!==b.room||((b.action==='start')!==(g.mode==='off')))return error(409)
      if(b.action==='end'){
        Object.assign(g,{room:'default',mode:'off',target:{scene:'start',step:0},until:0,expires:0,fallback:0})
      }else if(b.action==='clearHelp')g.helpEpoch++
      else if(b.action==='fallback')g.fallback++
      else{
        const target=checkpoint(b.target,b.mode)
        if(!target||!['follow','spotlight','explore'].includes(b.mode)||![0,30,60,90,120,180].includes(b.seconds??0))return error(400)
        if(b.action==='start')Object.assign(g,{room:random().slice(0,32),helpEpoch:0,expires:now+12*3600000})
        g.target=target
        g.mode=b.mode
        g.until=b.seconds&&b.mode==='explore'?now+b.seconds*1000:0
      }
      const write=await sql(`UPDATE lesson_guide SET room=?,revision=revision+1,mode=?,target=?,
        until_time=?,expires=?,help_epoch=?,fallback=? WHERE singleton=1 AND revision=?`,
        g.room,g.mode,JSON.stringify(g.target),g.until,g.expires,g.helpEpoch,g.fallback,g.revision).run()
      if(!write.meta.changes)return error(409)
      if(b.action==='clearHelp')await sql("UPDATE lesson_devices SET help='' WHERE room=?",g.room).run()
      g=await read()
    }
  }
  if(presenter){
    const stats=g.stats={total:0,ready:0,elsewhere:0,loading:0,error:0,photo:0,offline:0,away:0,participated:0,labeled:0,trained:0,help:{stuck:0,explain:0,slow:0}}
    const {results}=await sql('SELECT scene,step,active,participated,trained_scene,status,touched,help FROM lesson_devices WHERE room=?',g.room).all()
    if(g.target.step===4){
      const row=await sql(`SELECT COUNT(*) AS n FROM classroom_state WHERE scene=? AND actor LIKE 's%' AND labels IS NOT NULL AND labels!='[]'`,g.room+'/'+g.target.scene).first()
      stats.labeled=row.n
    }
    for(const d of results){
      stats.total++
      if(d.trained_scene===g.target.scene)stats.trained++
      if(now-d.touched>18000){stats.offline++;continue}
      if(!d.active){stats.away++;continue}
      if(d.help)stats.help[d.help]++
      if(d.scene!==deviceScene(g.target)||d.step!==g.target.step){stats.elsewhere++;continue}
      stats[d.status]++
      if(d.participated)stats.participated++
    }
  }else{
    const d=await sql('SELECT seat FROM lesson_devices WHERE room=? AND actor=?',g.room,actor).first()
    g.seat=d?.seat??null
  }
  return json({...g,serverNow:now})
}

// Class polls use independent rounds. A presenter showing the lesson page sees
// only the public chart. The private console can request totals before reveal.
import spectrumData from '../app/scripts/spectrum-data.js'

const spectrum = Object.fromEntries(spectrumData.questions.map(q=>[q.id,spectrumData.bands.length]))
const scale = 1000
// The previous four-choice superpower poll used "leaf". Keep its ballots separate.
const sizes = {leaf:4, leafGreen:3, farmFields:3, farmNDVI:3, farmAI:3, flood:3, fire:3, bloom:3, et:3,
  rain:3, lhasa:3, drought:3, gravity:3, trees:4,...spectrum}
const commands = {
  close:  ["phase='open'", "phase='discuss'"],
  revote: ["phase='discuss' AND round=1", "phase='open',round=2"],
  reveal: ["phase IN ('discuss','open')", "phase='revealed'"],
  reset:  ["1", "phase='open',round=1,cycle=cycle+1"]
}
export async function rounds({DB,sql,now,actor,role,request,u,post,readJSON,json,error,room}) {
  const scene = u.searchParams.get('scene')
  if (!Object.hasOwn(sizes,scene)) return error(400)
  const isSpectrum = Object.hasOwn(spectrum,scene)
  // Isolate placements from the previous five-button ballots. The guide and
  // activity log still refer to the original question ID.
  const poll = isSpectrum ? 'placement:'+scene : scene
  const staff = role==='owner' || role==='host'
  const privateView = u.searchParams.get('private')==='1'
  if (privateView && !staff) return error(403)
  if (post) {
    const b = await readJSON(request,1024)
    if (typeof b.id!=='string' || !/^[a-f0-9]{32}$/.test(b.id) || !Number.isSafeInteger(b.revision) || b.revision<0) return error(400)
    if (b.room!==room) return error(409)
    const vote = b.action==='vote'
    if (vote) {
      if (staff) return error(403)
      if (!Number.isInteger(b.vote) || b.vote<0) return error(400)
      if (isSpectrum ? b.scale!==scale || b.vote>scale : b.vote>=sizes[scene]) return error(400)
    } else {
      if (!staff) return error(403)
      if (typeof b.action!=='string' || !Object.hasOwn(commands,b.action)) return error(400)
    }
    // Check the revision and phase inside the transaction so a delayed vote
    // cannot cross a close, second round or reset. Retries never replay edits.
    const requestId = actor+':poll:'+b.id
    const step = scene==='leaf'||scene==='leafGreen'||isSpectrum?0:scene==='farmNDVI'?3:scene==='farmAI'?4:1
    const [condition,change] = vote ? ["phase='open'"] : commands[b.action]
    // A phone can still be displaying the last device while the class moves on.
    // Check the current checkpoint inside the same transaction as the ballot.
    const guided = isSpectrum && room!=='default'
    const allowed = guided ? `EXISTS (SELECT 1 FROM lesson_guide WHERE singleton=1
      AND room=? AND json_extract(target,'$.spectrum')=?)` : '1'
    const scope = guided ? [room,scene] : []
    const init = sql(`INSERT OR IGNORE INTO poll_rounds(room,scene,cycle,round,phase,revision,touched)
      SELECT ?,?,1,1,'open',0,? WHERE ${allowed}`,room,poll,now,...scope)
    const placement = isSpectrum && vote
    const option = placement ? spectrumData.bandAt(b.vote) : vote ? b.vote : null
    const audit = sql(`INSERT OR IGNORE INTO activity(request_id,created,actor,type,scene,step,detail)
      SELECT ?,?,?,?,?,?,json_object('room',room,'cycle',cycle,'round',round,'option',?${placement ? ",'position',?,'scale',?" : ''})
      FROM poll_rounds WHERE room=? AND scene=? AND revision=? AND ${condition} AND ${allowed}`,
      requestId,now,actor,vote?'vote':'poll_'+b.action,scene,step,option,...(placement?[b.vote,scale]:[]),room,poll,b.revision,...scope)
    const write = vote
      ? sql(`INSERT INTO poll_choices(room,scene,cycle,round,actor,choice,touched)
          SELECT room,scene,cycle,round,?,?,? FROM poll_rounds WHERE room=? AND scene=? AND changes()=1
          ON CONFLICT(room,scene,cycle,round,actor) DO UPDATE SET choice=excluded.choice,touched=excluded.touched`,
          actor,b.vote,now,room,poll)
      : sql(`UPDATE poll_rounds SET ${change},revision=revision+1,touched=?
          WHERE room=? AND scene=? AND changes()=1`,now,room,poll)
    const commandsToRun = [init,audit,write]
    if (vote) commandsToRun.push(sql('UPDATE poll_rounds SET touched=? WHERE room=? AND scene=? AND changes()=1',now,room,poll))
    const [,written] = await DB.batch(commandsToRun)
    if (!written.meta.changes && !await sql('SELECT 1 FROM activity WHERE request_id=?',requestId).first()) return error(409)
  }

  // Read both rounds from one snapshot. Never send a roster to a browser.
  const rows = (await sql(`SELECT r.cycle,r.round,r.phase,r.revision,c.round AS ballot,c.choice,
      count(c.actor) AS n,max(c.actor=?) AS mine
    FROM poll_rounds r LEFT JOIN poll_choices c
      ON c.room=r.room AND c.scene=r.scene AND c.cycle=r.cycle
    WHERE r.room=? AND r.scene=?
    GROUP BY c.round,c.choice ORDER BY c.round,c.choice`,actor,room,poll).all()).results
  const {cycle=1,round=1,phase='open',revision=0} = rows[0]||{}
  const totals = Array(round).fill(0)
  const shared = privateView || phase==='revealed'
  const counts = Array.from({length:round},()=>Array(sizes[scene]).fill(0))
  const positions = shared && isSpectrum ? Array.from({length:round},()=>[]) : undefined
  let choice = null
  for (const row of rows) {
    if (!row.n) continue
    const option = isSpectrum ? spectrumData.bandAt(row.choice) : row.choice
    counts[row.ballot-1][option]+=row.n
    if (positions) for (let i=0;i<row.n;i++) positions[row.ballot-1].push(row.choice)
    totals[row.ballot-1]+=row.n
    if (row.mine && row.ballot===round) choice=row.choice
  }
  return json({room,cycle,round,phase,revision,totals,choice,
    ...(shared ? {counts,positions} : {})})
}

// Excel-friendly UTF-8 CSV. Keep each machine and load convention separate.
globalThis.reportCSV = function reportCSV(sessions = [], metrics = []) {
  const rows = []
  const cell = v => {
    if (v == null || (typeof v === 'number' && !Number.isFinite(v))) return ''
    if (typeof v === 'number') return String(v)
    let text = String(v).replace(/\0/g, '')
    // Text cells such as notes can contain commas, line breaks or formula prefixes.
    if (/^[\s\u200B-\u200F\uFEFF]*[=+@\-＝＋＠－]/u.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text
    return '"' + text.replace(/"/g, '""') + '"'
  }
  const add = (...fields) => rows.push(fields.map(cell).join(','))
  const list = x => Array.isArray(x) ? x.filter(Boolean) : []
  const byDate = (a,b) => String(a.date || '').localeCompare(String(b.date || '')) || (a.started || 0) - (b.started || 0)
  function thursday(date) {
    const d = new Date(String(date) + 'T00:00:00Z')
    if (!Number.isFinite(d.getTime())) return ''
    d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 3) % 7)
    return d.toISOString().slice(0, 10)
  }
  const num = v => (typeof v === 'number' || (typeof v === 'string' && v.trim())) && Number.isFinite(+v) ? +v : null
  const weekly = new Map()
  const detail = []
  for (const session of list(sessions).sort(byDate)) {
    const start = thursday(session.date)
    for (const item of list(session.items)) {
      const key = JSON.stringify([start,session.week,item.id || item.name,item.unit])
      const name = item.name || item.id
      if (!weekly.has(key)) weekly.set(key, {
        fields: [start, session.week, name, item.group, item.unit],
        scheduled: 0, done: 0, reps: 0, best: null, bestReps: null,
        rir: 0, rirCount: 0, trained: new Set(), painful: new Set(), missed: 0
      })
      const w = weekly.get(key)
      const log = Array.isArray(item.log) ? item.log : []
      const planned = Number.isInteger(item.sets) && item.sets >= 0 ? Math.min(item.sets, 100) : log.length
      w.scheduled += planned
      if (item.pain) w.painful.add(session)
      for (let i = 0; i < Math.max(1, log.length, planned); i++) {
        const set = log[i]
        const reps = num(set?.reps)
        const kg = num(set?.kg)
        const rir = num(set?.rir)
        const complete = reps > 0
        if (complete) {
          w.trained.add(session)
          w.done++
          w.reps += reps
          if (kg !== null && (w.best === null || kg > w.best || (kg === w.best && reps > w.bestReps))) {
            w.best = kg
            w.bestReps = reps
          }
          if (rir !== null) {
            w.rir += rir
            w.rirCount++
          }
        } else if (item.skip && i < planned) w.missed++
        detail.push([session.date,session.week,session.title,name,item.group,item.unit,
          i+1,complete ? 'Logged' : item.skip ? 'Skipped' : item.pain ? 'Stopped' : 'Unlogged',
          item.min,item.max,set?.target?.kg,set?.target?.reps,set?.target?.rir ?? item.rir,
          complete ? kg : null,reps,complete ? rir : null,item.pain ? 'Yes' : 'No',
          item.note,session.id,item.id])
      }
    }
  }
  add('Weekly exercise summary')
  add('Week starting','Programme week','Exercise','Group','Load unit','Sessions trained',
    'Planned sets','Logged sets','Skipped sets','Total reps','Top load','Reps at top load','Average RIR','Sessions with pain')
  for (const w of weekly.values()) {
    add(...w.fields,w.trained.size,w.scheduled,w.done,w.missed,w.reps,w.best,w.bestReps,
      w.rirCount ? Math.round(100*w.rir/w.rirCount)/100 : null,w.painful.size)
  }
  add()
  add('Workout details')
  add('Date','Programme week','Workout','Exercise','Group','Load unit','Set','Status','Min reps','Max reps',
    'Target load','Target reps','Target RIR','Actual load','Actual reps','Actual RIR','Exercise pain','Notes','Workout ID','Exercise ID')
  for (const row of detail) add(...row)
  add()
  add('Body measurements and recovery')
  add('Date','Weight (kg)','Calf (cm)','Knee check','Sleep','Notes')
  for (const m of list(metrics).sort(byDate)) add(m.date,m.kg,m.calf,m.knee,m.sleep,m.note)
  return '\uFEFF' + rows.join('\r\n') + '\r\n'
}

// Working sets only. Weights and increments are in the same units for a given lift.
// Thresholds are conservative coaching defaults, not predictions of maximal strength.
globalThis.recommend = function recommend({exercise, index = 0, history = [], today = [], pain = false}) {
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x))
  const kgRound = n => Math.round(n * 10000) / 10000
  const numeric = n => n !== null && n !== '' && n !== undefined && Number.isFinite(+n)
  const min = clamp(Math.round(+exercise.min || 5), 5, 12)
  const max = clamp(Math.round(+exercise.max || 12), min, 12)
  const rir = numeric(exercise.rir) ? clamp(+exercise.rir, 0, 6) : 2
  const step = numeric(exercise.step) && +exercise.step > 0 ? kgRound(+exercise.step) : 0
  const {strategy} = exercise
  const body = strategy === 'body'
  const knee = strategy === 'knee'
  const goal = (kg, reps, reason) => ({
    kg: body ? 0 : kg === null ? null : kgRound(kg),
    reps: clamp(Math.round(reps), min, max),
    reason
  })
  function read(s) {
    if (!s || !numeric(s.reps) || s.reps < 1) return null
    if (!body && (!numeric(s.kg) || s.kg < 0)) return null
    return {
      kg: body ? 0 : kgRound(+s.kg),
      reps: Math.floor(+s.reps),
      rir: numeric(s.rir) && +s.rir >= 0 ? +s.rir : null
    }
  }
  const flagged = a => a?.pain || (Array.isArray(a) && a.some(s => s?.pain))
  if (pain || flagged(today)) return goal(null, min, 'Pain flagged. Stop this exercise today.')
  const days = []
  for (const h of (history || []).slice(0, 4)) {
    if (h?.pain || flagged(h?.sets)) {
      if (!days.length) return goal(null, min, 'Pain last time. Skip if still sore. Reassess before loading.')
      break // Rebuild a baseline from comfortable sessions since the flag.
    }
    if (Array.isArray(h?.sets) && h.sets.some(read)) days.push(h.sets.map(read))
  }
  const latest = days[0] || []
  const atCap = s => s && s.reps >= max && s.rir !== null && s.rir >= rir
  const allAtCap = latest.length && Array.from(
    {length: Math.min(100, +exercise.sets || latest.length)}, (_, k) => latest[k]
  ).every(atCap)
  const hard = s => s.reps < min || (s.rir !== null && s.rir < rir)
  function ease(s, reason) {
    if (body) return goal(0, s.reps - 1, reason)
    return step && s.kg > step
      ? goal(s.kg - step, s.reps, reason)
      : goal(null, min, 'Choose a lighter setting or stop if the target effort is out of reach.')
  }

  function next(i, prev) {
    const track = days.map(day => day[i]).filter(Boolean)
    const past = track[0]
    const done = prev?.actual
    const ref = past || done || latest.slice(0, i).filter(Boolean).pop()
    if (!ref) return goal(null, min, knee ? 'Warm up first. Only continue if your knees feel comfortable.'
      : body ? 'Start with controlled reps and leave the target reserve.'
      : 'Choose a starting weight that leaves the target reps in reserve.')

    // Leg press progression requires a separate tolerance check, never an automatic jump.
    if (knee) {
      const prior = done || ref
      if (hard(prior)) return goal(null, min, 'Check knee comfort. Use a lighter load or skip this set.')
      return goal(Math.min(ref.kg, prior.kg), Math.min(ref.reps, prior.reps),
        'Check your knees after warming up. Keep the load steady if comfortable.')
    }

    if (done && hard(done)) {
      if (body) return ease({...done, reps: Math.min(done.reps, ref.reps)}, 'Leave room for clean reps. Stop if needed.')
      const lighter = done.kg < ref.kg ? done : ref
      return ease(lighter, 'The last set was hard. Back off one step and keep the target reserve.')
    }
    if (done && (!past || done.kg < ref.kg || done.rir === null)) {
      return goal(Math.min(done.kg, ref.kg), Math.min(done.reps, ref.reps),
        'Use today’s last set as a guide. Keep the same effort.')
    }
    if (!past) return goal(ref.kg, ref.reps, 'Additional set. Start from the previous set and keep the target reserve.')
    if (hard(past)) return ease(past, 'Last time was above target effort. Try a lighter set.')
    if (past.rir === null) return goal(past.kg, past.reps, 'Repeat this set and log your reps in reserve.')
    const missed = done && (done.reps < prev.target.reps || done.kg < prev.target.kg)
    const same = track.filter(s => s.kg === past.kg && s.rir !== null)
    const capacity = s => s.reps + s.rir
    if (same.length > 1 && capacity(past) < capacity(same[1])) {
      if (same.length > 2 && capacity(same[1]) < capacity(same[2])) {
        return ease(past, 'Two dips at this weight. Ease off and check recovery.')
      }
      return goal(past.kg, past.reps, 'Recent reps or reserve dipped. Repeat before increasing.')
    }
    if (missed) {
      return goal(past.kg, past.reps + 1, past.reps < max
        ? 'Try one more rep at last week’s weight if your reserve allows.'
        : 'Repeat last week’s set. Keep the target reserve.')
    }
    if (body) return goal(0, past.reps + 1, past.reps >= max
      ? 'At the rep cap. Add a short pause with control.' : 'Aim for one more controlled rep.')

    const added = kgRound(past.kg + step)
    const smallStep = step > 0 && step <= past.kg * 0.03
    const room = past.reps >= min + 2 || past.rir > rir
    // A small first-set challenge can carry to the next set if it was achieved.
    if (strategy === 'load' && smallStep && (!done ? i === 0 && room
      : added === done.kg && done.reps >= min + 1 && past.reps > min)) {
      const reps = done ? Math.min(done.reps - 1, past.reps + (done.reps > prev.target.reps ? 1 : 0)) : past.reps
      return goal(added, reps, done ? 'Keep today’s weight and leave the target reserve.'
        : 'Try the smallest weight increase at the same reps and effort.')
    }
    if (allAtCap && step && (!done || done.kg >= added) && step <= past.kg * 0.10) {
      return goal(added, min, 'All sets reached the cap. Add one step and restart the range.')
    }
    if (past.reps >= max) return goal(past.kg, max, allAtCap && (!step || step > past.kg * 0.10)
      ? 'Keep this load. Check for a smaller weight increment.'
      : 'At the rep cap. Hold this set while the others catch up.')
    const stalled = same.length >= 3 && same.slice(0, 3).every(s => capacity(s) === capacity(past))
    return goal(past.kg, past.reps + 1, stalled
      ? 'Three similar sessions. Try one more rep if recovered.'
      : 'Aim for one more rep at the same weight and effort.')
  }

  // Reconstruct the target before each completed set so a miss can redirect the next one.
  let prev = null
  const slot = clamp(Math.floor(+index || 0), 0, 100)
  for (let i = 0; i < slot; i++) {
    const actual = read(today?.[i])
    if (actual) prev = {actual, target: next(i, prev)}
  }
  return next(slot, prev)
}

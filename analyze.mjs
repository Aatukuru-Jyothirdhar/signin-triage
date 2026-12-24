import { isIP } from 'node:net'

export function analyze(events, seconds = 300, threshold = 3) {
  if (!Array.isArray(events)) throw Error('Expected a JSON array of sign-in events')
  if (!Number.isInteger(seconds) || seconds < 1 || !Number.isInteger(threshold) || threshold < 2)
    throw Error('Invalid window or threshold')
  const ordered = events.map(({time, ip, user, result}, i) => {
    if (!Number.isSafeInteger(time) || time < 0 || !isIP(ip) ||
        typeof user !== 'string' || !user.trim() || !['fail','success'].includes(result))
      throw Error('Invalid event ' + (i+1))
    return {time, ip, user, result}
  }).sort((a,b) => a.time-b.time)

  const sources = new Map(), alerts = []
  for (const {time,ip,user,result} of ordered) {
    if (!sources.has(ip)) sources.set(ip, {queue:[], counts:new Map(), head:0})
    const state = sources.get(ip)
    const {queue,counts} = state
    while (state.head < queue.length && queue[state.head].time < time-seconds) {
      const id = queue[state.head++].user
      if (counts.get(id) === 1) counts.delete(id)
      else counts.set(id,counts.get(id)-1)
    }
    const burst = counts.size >= threshold
    const attempts = counts.get(user) || 0
    if (result === 'success') {
      if (attempts >= threshold || (burst && attempts))
        alerts.push({time,ip,user,rule:'success-after-failures',severity:'high',attempts})
      continue
    }
    queue.push({time,user})
    counts.set(user,attempts+1)
    if (!burst && counts.size >= threshold)
      alerts.push({time,ip,rule:'possible-spray',severity:'medium',accounts:[...counts.keys()]})
    if (attempts+1 === threshold)
      alerts.push({time,ip,user,rule:'repeated-failure',severity:'medium',attempts:threshold})
  }
  return alerts
}

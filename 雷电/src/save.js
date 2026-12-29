import { validateRun } from './data.js'
const mainKey = 'dawnflight.settings.v1',
  runKey = 'dawnflight.checkpoint.v1'
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}
function write(key, data) {
  try {
    if (data === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
const count = (n) => Number.isSafeInteger(n) && n >= 0 && n < 1e12
const settings = read(mainKey) || {}
export const options = {
  muted: settings.muted === true,
  shake: settings.shake !== false,
  jet: [0, 1, 2].includes(settings.jet) ? settings.jet : 0,
  mode: [0, 1, 2].includes(settings.mode) ? settings.mode : 1,
  best: [0, 1, 2].map((i) => (count(settings.best?.[i]) ? settings.best[i] : 0)),
  wins: count(settings.wins) ? settings.wins : 0,
  scores: [0, 1, 2].map((i) => {
    const s = settings.scores?.[i] || {}
    return {
      wins: count(s.wins) ? s.wins : 0,
      stars: count(s.stars) && s.stars <= 31 ? s.stars : 0,
      chain: count(s.chain) ? s.chain : 0,
      bestTime: count(s.bestTime) && s.bestTime < 100000 ? s.bestTime : 0,
    }
  }),
}
export function wonFlight(run) {
  const s = options.scores[run.mode]
  options.wins++
  s.wins++
  s.chain = Math.max(s.chain, run.combo)
  s.stars |= run.medals
  let t = Math.floor(run.seconds)
  if (!s.bestTime || s.bestTime > t) s.bestTime = t
  remember()
}
export const remember = () => write(mainKey, options)
export const storeRun = (checkpoint) => write(runKey, checkpoint)
export function readRun() {
  const v = read(runKey)
  if (!v || !validateRun(v.run)) return null
  if (v.kind === 'stage') return v
  if (
    v.kind === 'upgrade' &&
    v.run.stage < 4 &&
    v.report &&
    ['kills', 'hits', 'points', 'graze', 'seconds', 'chain', 'parts'].every((k) => count(v.report[k]))
  )
    return v
  return null
}

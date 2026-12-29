import { AUDIO } from './engine.mjs'
const track = document.getElementById('music')
let ctx = null,
  muted = false,
  unlocked = false,
  opening = false
try {
  muted = localStorage.getItem(AUDIO) === 'off'
} catch {}
track.volume = 0.33
function sync() {
  if (document.hidden || muted) {
    track.pause()
    return
  }
  if (!unlocked || !track.paused || opening) return
  opening = true
  track
    .play()
    .catch(() => {})
    .finally(() => {
      opening = false
    })
}
export function isMuted() {
  return muted
}
export function toggle() {
  muted = !muted
  try {
    localStorage.setItem(AUDIO, muted ? 'off' : 'on')
  } catch {}
  sync()
}
export function activate() {
  unlocked = true
  if (!muted) {
    try {
      if (!ctx) ctx = new AudioContext()
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    } catch {}
  }
  sync()
}
// A brief switch click and a soft, filtered paper shuffle; no music is synthesized here.
export function sound(type = 'click') {
  if (!ctx || muted || document.hidden || ctx.state !== 'running') return
  const shuffle = type === 'page',
    n = Math.floor(ctx.sampleRate * (shuffle ? 0.165 : 0.045))
  const b = ctx.createBuffer(1, n, ctx.sampleRate),
    out = b.getChannelData(0)
  let y = 0
  for (let j = 0; j < n; j++) {
    y = y * 0.55 + (Math.random() - 0.5) * 0.5
    const x = j / n
    const env = shuffle ? Math.sin(x * Math.PI) * (0.4 + 0.4 * Math.sin(x * 12)) : Math.exp(-x * 9)
    out[j] = y * env * (shuffle ? 0.11 : 0.26)
  }
  const s = ctx.createBufferSource(),
    f = ctx.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = shuffle ? 2800 : 1250
  f.Q.value = shuffle ? 0.4 : 1
  s.buffer = b
  s.connect(f)
  f.connect(ctx.destination)
  s.start()
  s.onended = () => {
    s.disconnect()
    f.disconnect()
  }
}
document.addEventListener('visibilitychange', sync)
addEventListener('pagehide', (e) => {
  track.pause()
  if (!e.persisted) ctx?.close().catch(() => {})
})
addEventListener('pageshow', sync)

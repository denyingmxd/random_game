// The dry splash and original instrumental are embedded in the document. Layers
// of filtered noise and changing air pressure follow each trigger pull.
import { rand } from './art.js'
export class Mixer {
  constructor(settings) {
    this.config = settings
    this.active = false
    this.boost = false
    this.paused = false
  }
  unlock() {
    if (!window.AudioContext) return
    if (!this.ctx) {
      const a = (this.ctx = new AudioContext())
      this.master = a.createGain()
      this.master.gain.value = 0
      this.bus = a.createGain()
      this.bus.connect(this.master)
      this.bgm = a.createGain()
      this.bgm.gain.value = 0
      this.bgm.connect(this.master)
      const limiter = a.createDynamicsCompressor()
      limiter.threshold.value = -9
      limiter.knee.value = 6
      limiter.ratio.value = 9
      limiter.attack.value = 0.003
      limiter.release.value = 0.15
      limiter.connect(a.destination)
      this.master.connect(limiter)
      this.noise = a.createBuffer(1, a.sampleRate, a.sampleRate)
      const wave = this.noise.getChannelData(0)
      for (let i = 0; i < wave.length; i++) wave[i] = Math.random() * 2 - 1
      const decode = (id) => {
        const chars = atob(document.getElementById(id).textContent.trim()),
          buf = new Uint8Array(chars.length)
        for (let i = 0; i < buf.length; i++) buf[i] = chars.charCodeAt(i)
        return a.decodeAudioData(buf.buffer)
      }
      decode('water')
        .then((b) => (this.water = b))
        .catch(() => {})
      decode('track')
        .then((b) => {
          const s = a.createBufferSource()
          s.buffer = b
          s.loop = true
          s.connect(this.bgm)
          s.start()
          this.music = s
          this.apply()
        })
        .catch(() => {})
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
    this.apply()
  }
  apply() {
    if (!this.ctx) return
    const t = this.ctx.currentTime,
      c = this.config
    this.master.gain.setTargetAtTime(c.muted || document.hidden ? 0 : 0.87, t, 0.027)
    this.bgm.gain.setTargetAtTime(
      ((this.active ? (this.paused ? 0.202 : 0.72) : 0) * c.music) / 100,
      t,
      0.139
    )
    this.bus.gain.setTargetAtTime(c.sfx / 100, t, 0.021)
  }
  mode(play, paused = false) {
    this.active = play
    this.paused = paused
    this.apply()
  }
  tone(from, to, duration, volume, type = 'sine', delay = 0) {
    if (!this.ctx || this.config.muted) return
    const a = this.ctx,
      n = a.currentTime + delay,
      o = a.createOscillator(),
      g = a.createGain()
    o.type = type
    o.frequency.setValueAtTime(from, n)
    o.frequency.exponentialRampToValueAtTime(to, n + duration * 0.87)
    g.gain.setValueAtTime(0.0001, n)
    g.gain.linearRampToValueAtTime(volume, n + 0.005)
    g.gain.exponentialRampToValueAtTime(0.0001, n + duration)
    o.connect(g)
    g.connect(this.bus)
    o.start(n)
    o.stop(n + duration + 0.01)
  }
  hiss(f1, f2, duration, volume, delay = 0) {
    if (!this.ctx || this.config.muted) return
    const a = this.ctx,
      n = a.currentTime + delay,
      s = a.createBufferSource(),
      filter = a.createBiquadFilter(),
      g = a.createGain()
    s.buffer = this.noise
    filter.type = 'bandpass'
    filter.Q.value = 0.71
    filter.frequency.setValueAtTime(f1, n)
    filter.frequency.exponentialRampToValueAtTime(f2, n + duration)
    g.gain.setValueAtTime(0.0001, n)
    g.gain.linearRampToValueAtTime(volume, n + 0.005)
    g.gain.exponentialRampToValueAtTime(0.0001, n + duration)
    s.connect(filter)
    filter.connect(g)
    g.connect(this.bus)
    s.start(n, Math.random() * 0.23)
    s.stop(n + duration + 0.01)
  }
  splash(rate, vol, len = 1.1, offset = 0) {
    if (!this.water || this.config.muted) return
    let a = this.ctx,
      n = a.currentTime,
      s = a.createBufferSource(),
      g = a.createGain()
    s.buffer = this.water
    s.playbackRate.value = rate
    g.gain.setValueAtTime(vol, n)
    g.gain.setTargetAtTime(0.0001, n + len * 0.46, len * 0.118)
    s.connect(g)
    g.connect(this.bus)
    s.start(n, offset)
    s.stop(n + len)
  }
  cue(kind, e = {}) {
    if (!this.ctx || this.config.muted || !this.config.sfx) return
    let k = rand(0.93, 1.07)
    switch (kind) {
      case 'click':
        this.tone(450, 936, 0.114, 0.175, 'sine')
        this.tone(1040, 1250, 0.082, 0.041, 'sine', 0.041)
        break
      case 'shoot':
        if (e.id === 0) {
          this.tone(389 * k, 72, 0.151, 0.257)
          this.tone(1130 * k, 268, 0.077, 0.064, 'triangle')
          this.hiss(5100, 1380, 0.11, 0.192)
          this.splash(2.31 * k, 0.126, 0.136)
        } else if (e.id === 1) {
          this.tone(186 * k, 43, 0.303, 0.393, 'triangle')
          this.hiss(2510, 119, 0.346, 0.485)
          this.splash(0.94 * k, 0.64, 0.512)
          this.hiss(2200, 490, 0.139, 0.269, 0.306)
        } else {
          this.tone(263, 51, 0.499, 0.419, 'triangle')
          this.hiss(350, 3520, 0.299, 0.45)
          this.tone(760, 188, 0.362, 0.116, 'sine')
        }
        break
      case 'defeat':
        this.splash(k * 1.316, 0.69, 0.511)
        this.tone(642 * k, 1373, 0.124, 0.162)
        this.tone(204, 80, 0.226, 0.21)
        break
      case 'damage':
        this.tone(e.crit ? 1120 : 681, 298, 0.11, 0.103, 'triangle')
        this.hiss(3100, 880, 0.066, 0.102)
        break
      case 'explode':
        this.splash(0.655, 0.82, 0.86)
        this.hiss(1220, 61, 0.446, 0.359)
        this.tone(108, 34, 0.389, 0.399)
        break
      case 'hurt':
        this.hiss(1470, 166, 0.326, 0.42)
        this.tone(191, 48, 0.302, 0.302, 'triangle')
        this.splash(0.75, 0.372, 0.31)
        break
      case 'swap':
        this.hiss(1800, 430, 0.22, 0.22)
        this.tone(380, 201, 0.098, 0.147, 'triangle', 0.116)
        break
      case 'reload':
        this.hiss(2700, 520, 0.202, 0.18)
        for (let i = 0; i < 5; i++)
          this.tone(265 + i * 42, 389 + i * 94, 0.147, 0.102, 'sine', 0.22 + i * e.duration * 0.108)
        break
      case 'precision':
        this.hiss(1951, 5430, 0.094, 0.31)
        this.tone(418, 1298, 0.183, 0.17, 'triangle')
        this.tone(1046, 1612, 0.1, 0.12, 'sine', 0.047)
        break
      case 'loaded':
        this.hiss(1538, 4680, 0.074, 0.23)
        this.tone(420, 610, 0.105, 0.13, 'triangle')
        break
      case 'skill':
        if (e.id === 'rapid') {
          this.hiss(860, 4390, 0.264, 0.202)
          for (let i = 0; i < 3; i++) this.tone(270 + i * 142, 1260, 0.115, 0.157, 'triangle', i * 0.059)
        } else {
          this.hiss(412, 3490, 0.435, 0.331)
          this.tone(120, 1160, 0.338, 0.136, 'sine')
          this.splash(1.6, 0.176, 0.411)
        }
        break
      case 'skillReady':
        this.tone(e.id === 'sprint' ? 535 : 723, 1210, 0.126, 0.072)
        break
      case 'dash':
        this.hiss(422, 4265, 0.29, 0.32)
        this.tone(150, 690, 0.264, 0.121)
        break
      case 'pool':
      case 'tide':
        this.splash(1.11, 0.294, 0.68)
        break
      case 'reflect':
        this.tone(603, 1274, 0.11, 0.081, 'triangle')
        break
      case 'gate':
        this.hiss(284, 4310, 0.37, 0.137)
        this.tone(185, 1192, 0.331, 0.125, 'sine')
        this.tone(1284, 454, 0.162, 0.073, 'sine', 0.175)
        break
      case 'star':
        this.tone(629, 1821, 0.213, 0.142, 'sine')
        break
      case 'bonus':
        this.tone(817, 1643, 0.28, 0.146)
        this.splash(1.12, 0.213, 0.523)
        break
      case 'freeze':
      case 'fissure':
        this.hiss(4936, 517, 0.382, 0.223)
        this.tone(1945, 713, 0.319, 0.081, 'sine')
        this.tone(542, 168, 0.256, 0.112, 'triangle')
        break
      case 'breath':
        this.hiss(1530, 166, 0.481, 0.314)
        this.tone(116, 38, 0.379, 0.211, 'triangle')
        break
      case 'arc':
        this.hiss(4641, 2137, 0.11, 0.076)
        break
      case 'drone':
        this.tone(1056, 460, 0.119, 0.067, 'sine')
        break
      case 'spring':
        this.tone(125, 1440, 0.43, 0.23, 'triangle')
        this.tone(188, 680, 0.23, 0.203)
        this.hiss(720, 4140, 0.37, 0.164)
        break
      case 'jump':
        this.tone(202, 511, 0.21, 0.145, 'triangle')
        this.hiss(520, 1650, 0.207, 0.085)
        break
      case 'land':
        this.hiss(416, 141, 0.17, 0.19)
        this.tone(138, 60, 0.117, 0.113)
        break
      case 'pew':
        this.tone(725 * k, 290, 0.29, 0.167, 'triangle')
        this.hiss(1223, 489, 0.123, 0.088)
        break
      case 'wind':
        this.tone(286, 881, 0.292, 0.087, 'sine')
        this.tone(466, 972, 0.172, 0.061, 'sine', 0.162)
        break
      case 'laser':
        this.tone(1238, 98, 0.245, 0.143, 'triangle')
        this.hiss(4300, 667, 0.176, 0.13)
        break
      case 'rain':
        this.splash(0.866, 0.442, 0.778)
        this.hiss(1812, 330, 0.213, 0.154)
        break
      case 'slam':
        this.tone(75, 32, 0.65, 0.44)
        this.hiss(1980, 90, 0.67, 0.39)
        this.splash(0.59, 0.66, 0.71)
        break
      case 'wave':
      case 'perk':
      case 'clear':
      case 'heal':
      case 'ultimate':
      case 'ready':
        this.tone(kind === 'heal' ? 760 : 431, 946, 0.219, 0.14)
        this.tone(860, 1350, 0.296, 0.13, 'sine', 0.085)
        if (kind === 'ultimate' || kind === 'clear') this.splash(1.24, 0.43, 0.731)
        break
      case 'rage':
        this.tone(124, 69, 0.47, 0.25, 'triangle')
        this.hiss(139, 834, 0.513, 0.192)
        break
      case 'result':
        this.tone(e.state === 'lost' ? 306 : 522, e.state === 'lost' ? 83 : 1137, 0.62, 0.182, 'triangle')
        break
    }
  }
}

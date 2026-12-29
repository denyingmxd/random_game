// 沿用同一工作区泡泡射击项目的非音乐交互音效。运行时不依赖其他游戏。
export class Feedback {
  constructor(config) {
    this.config = config
    this.clocks = {}
    this.unavailable = false
  }
  unlock() {
    if (this.unavailable || !window.AudioContext || this.config.muted) return
    try {
      if (!this.ctx) {
        const a = (this.ctx = new AudioContext())
        this.bus = a.createGain()
        const limiter = a.createDynamicsCompressor()
        limiter.threshold.value = -15
        limiter.knee.value = 7
        limiter.ratio.value = 9
        limiter.attack.value = 0.006
        limiter.release.value = 0.17
        limiter.connect(a.destination)
        this.bus.connect(limiter)
        this.noise = a.createBuffer(1, a.sampleRate, a.sampleRate)
        const wave = this.noise.getChannelData(0)
        for (let i = 0; i < wave.length; i++) wave[i] = Math.random() * 2 - 1
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
      this.apply()
    } catch {
      this.unavailable = true
    }
  }
  apply() {
    if (this.ctx && this.bus)
      this.bus.gain.setTargetAtTime(
        this.config.muted || document.hidden ? 0 : 0.51,
        this.ctx.currentTime,
        0.018
      )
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

  cue(kind) {
    if (!this.ctx || this.config.muted || this.unavailable || document.hidden) return
    const t = this.ctx.currentTime
    const gap = { coin: 0.12, pop: 0.075, boom: 0.2, smash: 0.2, arrow: 0.065 }[kind] || 0.05
    if ((this.clocks[kind] ?? -1) + gap > t) return
    this.clocks[kind] = t
    const k = 0.93 + Math.random() * 0.14
    if (kind === 'victory') kind = 'ult'
    switch (kind) {
      case 'click':
        this.tone(450, 936, 0.114, 0.175, 'sine')
        this.tone(1040, 1250, 0.082, 0.041, 'sine', 0.041)
        break
      case 'arrow':
        this.hiss(4641, 2137, 0.11, 0.076)
        break
      case 'pop':
        this.tone(681 * k, 298, 0.11, 0.103, 'triangle')
        this.hiss(3100, 880, 0.066, 0.102)
        break
      case 'smash':
        this.hiss(1220, 61, 0.446, 0.359)
        this.tone(108, 34, 0.389, 0.399)
        break
      case 'slice':
        this.hiss(1800, 430, 0.22, 0.22)
        this.tone(380, 201, 0.098, 0.147, 'triangle', 0.116)
        break
      case 'pain':
        this.hiss(1470, 166, 0.326, 0.42)
        this.tone(191, 48, 0.302, 0.302, 'triangle')
        break
      case 'magic':
        this.hiss(1951, 5430, 0.094, 0.31)
        this.tone(418, 1298, 0.183, 0.17, 'triangle')
        this.tone(1046, 1612, 0.1, 0.12, 'sine', 0.047)
        break
      case 'slice2':
        this.hiss(1538, 4680, 0.074, 0.23)
        this.tone(420, 610, 0.105, 0.13, 'triangle')
        break
      case 'dash':
        this.hiss(422, 4265, 0.29, 0.32)
        this.tone(150, 690, 0.264, 0.121)
        break
      case 'coin':
        this.tone(603, 1274, 0.11, 0.081, 'triangle')
        break
      case 'ult':
        this.hiss(284, 4310, 0.37, 0.137)
        this.tone(185, 1192, 0.331, 0.125, 'sine')
        this.tone(1284, 454, 0.162, 0.073, 'sine', 0.175)
        break
      case 'buy':
        this.tone(629, 1821, 0.213, 0.142, 'sine')
        break
      case 'boom':
        this.hiss(4936, 517, 0.382, 0.223)
        this.tone(1945, 713, 0.319, 0.081, 'sine')
        this.tone(542, 168, 0.256, 0.112, 'triangle')
        break
      case 'defeat':
        this.hiss(1530, 166, 0.481, 0.314)
        this.tone(116, 38, 0.379, 0.211, 'triangle')
        break
      case 'ready':
        this.tone(723, 1210, 0.126, 0.072)
        break
      case 'alert':
        this.tone(642 * k, 1373, 0.124, 0.162)
        this.tone(204, 80, 0.226, 0.21)
        break
      case 'camp':
        this.tone(817, 1643, 0.28, 0.146)
        break
    }
  }
}

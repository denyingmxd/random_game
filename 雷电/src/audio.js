// 沿用工作区中 2D割草的 Web Audio 音效模块。只保留游戏反馈音，已内嵌，无外部文件。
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
        this.config.muted || document.hidden ? 0 : 0.44,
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
    const gap =
      {
        fire: 0.31,
        pop: 0.083,
        smash: 0.18,
        boom: 0.16,
        gun: 0.134,
        laser: 0.175,
        graze: 0.126,
        coin: 0.132,
      }[kind] || 0.065
    if ((this.clocks[kind] ?? -1) + gap > t) return
    this.clocks[kind] = t
    const k = 0.93 + Math.random() * 0.14
    switch (kind) {
      case 'click':
        this.tone(450, 936, 0.114, 0.175, 'sine')
        this.tone(1040, 1250, 0.082, 0.041, 'sine', 0.041)
        break
      case 'gun':
        this.hiss(4641, 2137, 0.11, 0.076)
        this.tone(481 * k, 134, 0.09, 0.061, 'triangle')
        break
      case 'laser':
        this.hiss(2551, 1561, 0.115, 0.052)
        this.tone(716 * k, 265, 0.126, 0.066, 'sine')
        break
      case 'pop':
        this.tone(542 * k, 81, 0.134, 0.16, 'triangle')
        this.hiss(2888, 570, 0.175, 0.172)
        break
      case 'fire':
        this.hiss(1231, 103, 0.22, 0.145)
        break
      case 'boom':
        this.hiss(2239, 110, 0.46, 0.32)
        this.tone(142 * k, 49, 0.46, 0.28, 'triangle')
        break
      case 'smash':
        this.hiss(1220, 61, 0.706, 0.4)
        this.tone(108, 34, 0.678, 0.399)
        this.hiss(5320, 220, 0.4, 0.22, 0.1)
        break
      case 'pain':
        this.hiss(1470, 166, 0.326, 0.42)
        this.tone(191, 48, 0.302, 0.302, 'triangle')
        break
      case 'graze':
        this.hiss(1951, 5430, 0.094, 0.16)
        break
      case 'coin':
        this.tone(603, 1274, 0.11, 0.081, 'triangle')
        this.tone(817, 1643, 0.28, 0.146)
        break
      case 'ult':
        this.hiss(284, 4310, 0.37, 0.137)
        this.tone(185, 1192, 0.331, 0.125, 'sine')
        this.tone(1284, 454, 0.162, 0.073, 'sine', 0.175)
        break
      case 'beam':
        this.hiss(4600, 820, 0.484, 0.209)
        this.tone(614, 85, 0.457, 0.19, 'triangle')
        break
      case 'defeat':
        this.hiss(1530, 166, 0.481, 0.314)
        this.tone(116, 38, 0.379, 0.211, 'triangle')
        break
      case 'beep':
        this.tone(723, 1210, 0.126, 0.072)
        break
      case 'alert':
        this.tone(642 * k, 1373, 0.258, 0.15, 'triangle')
        this.tone(204, 80, 0.226, 0.21)
        this.tone(642 * k, 1373, 0.258, 0.15, 'triangle', 0.38)
        break
    }
  }
}

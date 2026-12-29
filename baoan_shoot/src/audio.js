import { clamp, distance, delta, aimAt } from './space.js'
// Loop stems are offline, original Sound recordings. Short transient effects are
// synthesized, so they can change with distance, vehicle speed and direction.
export class Sound {
  constructor(g, media) {
    this.g = g
    this.media = media
    this.ctx = null
    this.stem = {}
    this.stride = 0
    this.atmosTime = 0
    this.passby = 0
    this.rpm = 0
  }
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
      return
    }
    const C = window.AudioContext || window.webkitAudioContext
    if (!C) return
    try {
      const a = (this.ctx = new C()),
        out = a.createDynamicsCompressor()
      out.threshold.value = -14
      out.knee.value = 14
      out.ratio.value = 5
      out.attack.value = 0.002
      out.release.value = 0.23
      this.main = a.createGain()
      this.main.gain.value = 0
      this.main.connect(out).connect(a.destination)
      this.fx = a.createGain()
      this.fx.connect(this.main)
      this.noise = a.createBuffer(1, a.sampleRate * 1.8, a.sampleRate)
      const n = this.noise.getChannelData(0)
      for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1
      this.motor = a.createGain()
      this.motor.gain.value = 0
      this.motor.connect(this.fx)
      this.low = a.createBiquadFilter()
      this.low.type = 'lowpass'
      this.low.frequency.value = 175
      this.low.connect(this.motor)
      this.layers = [1, 2, 3.016, 4.005].map((n, i) => {
        let o = a.createOscillator(),
          g = a.createGain()
        o.type = i === 0 ? 'sawtooth' : 'triangle'
        o.frequency.value = 31 * n
        g.gain.value = [0.44, 0.36, 0.27, 0.1][i]
        o.connect(g).connect(this.low)
        o.start()
        return { o, n }
      })
      this.drone = a.createGain()
      this.drone.gain.value = 0
      this.drone.connect(this.fx)
      this.rotor = [86, 88.1, 172.6, 243.4].map((freq, i) => {
        let o = a.createOscillator(),
          g = a.createGain()
        o.type = i < 2 ? 'triangle' : 'sine'
        o.frequency.value = freq
        g.gain.value = 0.24
        o.connect(g).connect(this.drone)
        o.start()
        return { o, freq }
      })
      for (const key of ['night', 'rain', 'grove', 'shore']) {
        const amp = (this.stem[key] = a.createGain())
        amp.gain.value = 0
        amp.connect(this.main)
        const base = this.media[key]?.split(',')[1]
        if (!base) continue
        const data = Uint8Array.from(atob(base), (x) => x.charCodeAt(0))
        a.decodeAudioData(data.buffer)
          .then((buffer) => {
            const src = a.createBufferSource()
            src.buffer = buffer
            src.loop = true
            src.connect(amp)
            src.start()
          })
          .catch(() => {})
      }
      this.mix()
      if (a.state === 'suspended') a.resume().catch(() => {})
    } catch (e) {
      this.ctx = null
    }
  }
  to(param, value, k = 0.06) {
    const t = this.ctx.currentTime
    param.cancelScheduledValues(t)
    param.setTargetAtTime(value, t, k)
  }
  mix() {
    if (!this.ctx) return
    const s = this.g.settings,
      live = this.g.state === 'play' && !this.g.hud?.big,
      menu = this.g.state === 'menu'
    this.to(this.main.gain, document.hidden || s.mute ? 0 : s.volume, 0.04)
    this.to(this.fx.gain, live ? 1 : 0.5)
    this.to(this.stem.night.gain, s.music ? (menu ? 0.84 : live ? 0.51 : 0.45) : 0, 0.23)
    this.environment(0)
    if (!live) {
      this.to(this.drone.gain, 0)
      this.to(this.motor.gain, 0)
    }
  }
  environment(dt) {
    const g = this.g,
      s = g.settings
    if (!this.ctx || !g.profile) return
    const campus = g.profile.id === 'campus'
    const live = g.state === 'play' && !g.hud.big
    const menu = g.state === 'menu'
    const p = menu ? g.profile.home : g.sim.p
    const interior = campus
      ? Math.abs(p.x) < 28 && p.z > 18 && p.z < 52
      : Math.abs(p.x) < 21 && p.z > -89 && p.z < -24
    const damp = interior ? 0.14 : g.outings?.riding ? 0.32 : g.sim.car && g.cabin ? 0.49 : 1
    const scale = s.ambient ? damp * (live ? 1 : menu ? 0.69 : 0.26) : 0
    const wet = campus ? s.campusRain : s.rain
    const beach = campus ? 0 : clamp((p.z - 155) * 0.0106, 0, 1)
    const trees = campus ? clamp((193 - Math.abs(p.z + 37)) / 100, 0.45, 1) : 0
    // The city recording is much quieter than the two nature beds.
    this.to(this.stem.rain.gain, scale * (wet ? 1.8 : campus ? 0 : 0.57), 0.55)
    this.to(this.stem.shore.gain, scale * beach * 0.71, 0.61)
    this.to(this.stem.grove.gain, scale * trees * (wet ? 0.28 : 0.54), 0.58)
    this.passby -= dt
    if (!live || !scale || this.passby > 0 || !g.traffic?.logic || interior) return
    let near = null,
      closest = 17
    for (const car of g.traffic.logic.fleet) {
      if (car.speed < 2) continue
      const d = distance(car, p)
      if (d >= closest) continue
      near = car
      closest = d
    }
    if (near) {
      const pan = Math.sin(delta(aimAt(p, near), g.input.yaw)) * 0.68
      const gain = scale * clamp(1.25 - closest * 0.06, 0.08, 0.9)
      this.voice('noise', 485, 97, 0.23 * gain, 1.37, pan, 0.01, 1.08)
      this.voice('noise', 2438, 637, 0.066 * gain, 1.05, pan, 0.045, 1.37)
      this.passby = 1.4
    }
  }
  // Single envelope per voice. Noise goes through a resonant bandpass.
  voice(type, start, end, peak, dur, pan = 0, delay = 0, q = 0.78) {
    const a = this.ctx
    if (!a || this.g.settings.mute || document.hidden) return
    const t = a.currentTime + delay
    let o, ctrl, src
    if (type === 'noise') {
      o = a.createBufferSource()
      o.buffer = this.noise
      src = a.createBiquadFilter()
      src.type = 'bandpass'
      src.Q.value = q
      o.connect(src)
      ctrl = src.frequency
    } else {
      o = a.createOscillator()
      o.type = type
      ctrl = o.frequency
      src = o
    }
    ctrl.setValueAtTime(start, t)
    ctrl.exponentialRampToValueAtTime(Math.max(16, end), t + dur * 0.78)
    const vol = a.createGain(),
      panner = a.createStereoPanner()
    panner.pan.value = clamp(pan, -0.95, 0.95)
    vol.gain.setValueAtTime(0.0001, t)
    vol.gain.linearRampToValueAtTime(peak, t + Math.min(0.006, dur * 0.11))
    vol.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(vol).connect(panner).connect(this.fx)
    if (type === 'noise') o.start(t, Math.random() * 0.46)
    else o.start(t)
    o.stop(t + dur + 0.015)
  }
  click(positive = false) {
    this.voice('noise', 2350, 820, 0.17, 0.064)
    this.voice('triangle', positive ? 520 : 370, positive ? 790 : 220, 0.064, 0.103)
  }
  cue(e) {
    if (!this.ctx) return
    const p = this.g.sim.p
    const pos = e.from || e.at
    const d = pos ? distance(p, pos) : 0
    const pan = pos && d > 1.5 ? Math.sin(delta(aimAt(p, pos), this.g.input.yaw)) * 0.8 : 0
    const gain = clamp(13 / (8 + d), 0.06, 1)
    const v = (...args) => this.voice(...args)
    const n = (...args) => v('noise', ...args)
    const r = 0.93 + Math.random() * 0.14
    switch (e.type) {
      case 'shot': {
        const g = e.gun,
          h = [0.84, 0.61, 1.27][g],
          f = [1, 1.34, 0.77][g] * r
        n(4900 * f, 790 * f, 0.81 * h, 0.106 / f, 0.07)
        n(1010 * f, 139 * f, 1.07 * h, 0.278 / f, 0.05)
        v('triangle', 196 * f, 47 * f, 0.53 * h, 0.215 / f)
        n(1330, 231, 0.23 * h, 0.59, -0.49, 0.066)
        n(840, 168, 0.17 * h, 0.75, 0.68, 0.12)
        n(5470, 3460, 0.13, 0.047, 0.35, 0.073)
        if (e.hit) {
          n(3310, 930, 0.29, 0.127, 0.1, 0.04, 2)
          v(
            'sine',
            e.kill ? 1640 : 1130,
            e.kill ? 450 : 730,
            e.kill ? 0.115 : 0.061,
            e.kill ? 0.18 : 0.097,
            0,
            0.046
          )
        }
        break
      }
      case 'blast':
        n(1470, 85, 1.7 * gain, 0.88, pan)
        n(480, 180, 1.23 * gain, 1.23, pan, 0.047)
        v('sine', 111, 28, 1.25 * gain, 0.7, pan)
        for (let i = 0; i < 5; i++) n(4560, 650, 0.36 * gain, 0.151, pan, 0.08 + i * 0.048, 2)
        break
      case 'reload':
      case 'swap':
        for (const i of e.type === 'reload' ? [0, 0.12, 0.63, 0.76, 1.1] : [0, 0.114]) {
          n(3760, 2330, 0.31, 0.12, 0.19, i, 2)
          v('triangle', 470, 196, 0.118, 0.089, 0.19, i)
        }
        break
      case 'crash':
        n(690, 110, 0.92, 0.55)
        v('sine', 90, 42, 0.76, 0.32)
        n(2200, 530, 0.72, 0.42)
        break
      case 'hurt':
        n(960, 157, 0.77, 0.37, pan)
        v('sine', 172, 46, 0.5, 0.19, pan)
        break
      case 'emp':
        v('sine', 79, 24, 0.97, 0.85)
        n(160, 4500, 0.6, 1.14, 0, 0, 1.26)
        v('triangle', 1600, 116, 0.24, 0.69)
        n(1900, 90, 0.41, 1.25, 0, 0.18)
        break
      case 'court': {
        if (e.event === 'swish') {
          n(3450, 1620, 0.26, 0.288, 0, 0, 2.1)
          n(6280, 1760, 0.18, 0.14, 0, 0.083)
          v('sine', 738, 1156, 0.058, 0.156, 0, 0.12)
        } else if (e.event === 'rim' || e.event === 'glass') {
          n(1150, 274, 0.31, 0.14)
          v('triangle', e.event === 'rim' ? 497 : 232, 182, 0.094, 0.117)
        } else if (e.event === 'bounce') {
          n(416, 72, 0.42, 0.179)
          v('sine', 169, 68, 0.37, 0.164)
        } else if (e.event === 'release') n(890, 317, 0.2, 0.171)
        else if (e.event === 'finish') this.click(true)
        break
      }
      case 'travel':
        n(2000, 223, 0.31, 0.415, -0.3)
        v('sine', 405, 892, 0.12, 0.194, 0.21, 0.127)
        break
      case 'lockOn':
        v('sine', 1394, 1571, 0.054, 0.108, 0.02)
        v('sine', 1571, 1670, 0.061, 0.088, 0.02, 0.106)
        break
      case 'support':
        n(3710, 1620, 0.26, 0.233, 0.22, 0, 1.78)
        v('triangle', 864, 1282, 0.106, 0.117, 0.14)
        v('triangle', 1041, 761, 0.094, 0.13, -0.14, 0.117)
        break
      case 'pickup':
      case 'beacon':
        v('sine', 731, 1718, 0.14, 0.42, pan)
        n(2905, 1320, 0.149, 0.219, pan)
        break
      case 'allyShot':
        n(1203, 396, 0.22 * gain, 0.179, pan)
        v('triangle', 392, 55, 0.23 * gain, 0.16, pan)
        break
      case 'enemyShot':
        v('triangle', e.heavy ? 425 : 787, 78, 0.63 * gain, 0.36, pan)
        n(2950, 420, 0.61 * gain, 0.33, pan)
        break
      case 'impact':
        n(2000, 527, 0.38 * gain, 0.28, pan)
        break
      case 'enter':
      case 'exit':
        n(436, 130, 0.88, 0.32)
        v('sine', 110, 49, 0.34, 0.19)
        n(3120, 900, 0.17, 0.111, 0, 0.1)
        break
    }
  }
  update(dt) {
    if (!this.ctx) return
    this.atmosTime += dt
    if (this.atmosTime > 0.23) {
      this.environment(this.atmosTime)
      this.atmosTime = 0
    }
    const { car, p, enemies } = this.g.sim
    const speed = Math.abs(car?.speed || 0)
    this.to(this.motor.gain, car ? 0.21 + Math.min(speed * 0.006, 0.17) : 0, 0.104)
    if (car) {
      const rev = 32 + speed * 2 + (speed % 10) * 3.5
      for (const { o, n } of this.layers) this.to(o.frequency, rev * n, 0.146)
      this.to(this.low.frequency, 150 + speed * 22)
      if (car.brake && speed > 8 && Math.random() < dt * 6) this.voice('noise', 1180, 780, 0.11, 0.42)
    } else if (!this.g.outings.active && p.grounded && p.speed > 0.2) {
      this.stride += (dt * p.speed) / (p.sprint ? 1.8 : 1.47)
      if (this.stride >= 1) {
        this.stride %= 1
        this.voice('noise', 420, 93, 0.17, 0.25)
        this.voice('noise', 2400, 780, 0.056, 0.23)
      }
    }
    let nearest = 1e3
    for (const e of enemies) if (!e.ground && !e.dead && !e.stun) nearest = Math.min(nearest, distance(p, e))
    this.to(this.drone.gain, 0.146 * clamp(1 - nearest / 28, 0, 1), 0.21)
    if (nearest < 28)
      for (const { o, freq } of this.rotor)
        this.to(o.frequency, freq * (1 + Math.sin(this.g.t * 3) * 0.045 + 0.02 * (26 - nearest)), 0.146)
  }
}

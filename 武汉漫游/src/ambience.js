// Local environmental loops plus non-musical motor / rotor feedback.
import { abs, min, max, clamp } from './geo.js'
export class Ambience {
  constructor(opts) {
    this.options = opts
    this.enabled = false
  }
  async unlock() {
    if (!this.options.sound || this.busy) return
    if (this.c) {
      if (this.c.state === 'suspended') this.c.resume().catch(() => {})
      return
    }
    this.busy = true
    try {
      const c = (this.c = new AudioContext())
      if (c.state === 'suspended') await c.resume()
      const make = (target) => {
        const g = c.createGain()
        g.gain.value = 0
        g.connect(target)
        return g
      }
      const main = (this.main = make(c.destination))
      this.enabled = true
      const engine = (this.engine = make(main)),
        filter = c.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = 274
      filter.connect(engine)
      const motor = (this.motor = c.createOscillator())
      motor.type = 'sawtooth'
      motor.frequency.value = 52
      motor.connect(filter)
      motor.start()
      const air = (this.air = make(main)),
        noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate)
      const out = noise.getChannelData(0)
      for (let i = 0; i < out.length; i++) out[i] = Math.random() * 2 - 1
      const wave = c.createBufferSource()
      wave.buffer = noise
      wave.loop = true
      const lp = c.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 520
      wave.connect(lp)
      lp.connect(air)
      wave.start()
      const rain = (this.rain = make(main)),
        band = c.createBiquadFilter()
      band.type = 'bandpass'
      band.frequency.value = 2940
      band.Q.value = 0.46
      wave.connect(band)
      band.connect(rain)
      // Train bogies, ventilation, inverter and pneumatic doors. These use
      // the same looped local noise source as the weather and the wind.
      const noiseBand=(hz,q)=>{
        const n=c.createBiquadFilter(),g=make(main)
        n.type='bandpass'
        n.frequency.value=hz
        n.Q.value=q
        wave.connect(n);n.connect(g)
        return {n,g}
      }
      this.underfloor=noiseBand(141,1.45)
      this.brake=noiseBand(1480,.89)
      this.inverter=make(main)
      this.drive=c.createOscillator()
      this.drive.type='triangle'
      this.drive.connect(this.inverter);this.drive.start()
      const rotor = c.createOscillator()
      rotor.frequency.value = 14.7
      const depth = (this.depth = c.createGain())
      depth.gain.value = 0
      rotor.connect(depth)
      depth.connect(engine.gain)
      rotor.start()
      const media = JSON.parse(document.querySelector('#assets').textContent)
      await Promise.all(
        ['shore', 'grove'].map(async (n) => {
          const src = c.createBufferSource(),
            a = atob(media[n].split(',')[1])
          src.buffer = await c.decodeAudioData(Uint8Array.from(a, (v) => v.charCodeAt(0)).buffer)
          this[n] = make(main)
          src.connect(this[n])
          src.loop = true
          src.start()
        }),
      )
    } catch {
    } finally {
      this.busy = false
    }
  }
  bell(){
    if(!this.enabled||!this.options.sound)return
    const c=this.c
    // Two mechanical impacts on the same little metal dome.
    for(const t of [c.currentTime,c.currentTime+.116])for(const [f,a,len] of [[1242,.062,.63],[2184,.029,.41],[3647,.019,.23]]){
      const src=c.createOscillator(),gain=c.createGain()
      src.frequency.value=f
      src.connect(gain);gain.connect(this.main)
      gain.gain.setValueAtTime(0,t)
      gain.gain.linearRampToValueAtTime(a,t+.004)
      gain.gain.exponentialRampToValueAtTime(.0001,t+len)
      src.start(t);src.stop(t+len+.03)
    }
  }
  doorSignal() {
    // Short, single-frequency warning pulses as the doors begin to close.
    const c=this.c
    for(const t of [c.currentTime,c.currentTime+.212]){
      const src=c.createOscillator(),g=c.createGain()
      src.frequency.value=992
      src.connect(g);g.connect(this.main)
      g.gain.setValueAtTime(0,t)
      g.gain.linearRampToValueAtTime(.035,t+.012)
      g.gain.exponentialRampToValueAtTime(.0001,t+.16)
      src.start(t);src.stop(t+.17)
    }
  }
  train(ride,go) {
    const c=this.c, v=ride.paused?0:ride.speed
    const speed=min(1,v/22.5),open=ride.at.sky,ratio=ride.dNext
    const braking=!ride.paused&&!ride.standing && ratio<max(44,v*v*.55)
    const thrum=(.78+.22*Math.cos(ride.distance*.538))
    const doors=ride.standing&&!ride.paused&&ride.door>.05&&ride.door<.98
    go(this.grove,0)
    go(this.shore,0)
    go(this.rain,open&&this.options.rain?.036:0)
    go(this.air,ride.paused?.012:.08+.157*speed)
    go(this.engine,0)
    go(this.depth,0)
    go(this.underfloor.g,(.041+speed*.39)*thrum*(open?.73:1),.083)
    this.underfloor.n.frequency.setTargetAtTime(89+speed*94,c.currentTime,.21)
    go(this.brake.g,(doors?.074:0)+(braking?.038:0),.05)
    go(this.inverter,speed*(braking?.021:.014)+Math.sin(speed*Math.PI)*.013,.12)
    this.drive.frequency.setTargetAtTime(96+v*12.7+(v>6?68:0),c.currentTime,.086)
    const closing=ride.standing&&!ride.holdExit&&!ride.last&&ride.wait-ride.waited<.77
    if(closing&&!this.closed&&!ride.paused)this.doorSignal()
    this.closed=closing
  }
  update(p, g, active) {
    if (!this.enabled) return
    const c = this.c,
      go = (g, v, k = 0.22) => g?.gain.setTargetAtTime(v, c.currentTime, k)
    go(this.main, this.options.sound && active ? 0.45 : 0, 0.105)
    if (!active || !this.options.sound) return
    if(p.ride)return this.train(p.ride,go)
    const bus=p.bus,closing=bus&&bus.standing&&!bus.last&&!bus.holdExit&&!bus.paused&&bus.wait<=1.07
    if(closing&&!this.closed)this.doorSignal()
    this.closed=!!closing
    const speed=bus?.paused?0:abs(p.speed)
    go(this.underfloor.g,bus?.033+speed*.008:0)
    go(this.brake.g,bus&&!bus.paused&&((bus.standing&&bus.doors<.96)||(!bus.standing&&bus.next.at-p.progress<18))?.061:0,.061)
    go(this.inverter,0)
    const v = speed,
      m = p.mode,
      near = m === 2 || p.bridge >= 0 || g.wet(p.x, p.z) || g.shore(p.x, p.z, 95) < 74
    go(this.rain, this.options.rain ? (p.mode < 3 && p.view !== 1 ? 0.128 : 0.076) : 0, 0.44)
    go(this.shore, near ? 0.69 : 0.019, 0.8)
    go(this.grove, m === 0 ? (near ? 0.35 : 0.62) : m === 1 ? 0.14 : 0.035, 0.8)
    go(this.air, clamp(0.015 + v * 0.013 + max(0, m - 2) * 0.062, 0.015, 0.55))
    go(this.engine, [0, 0.058, 0.044, 0.12, 0.085][m] + (m ? min(0.074, v * 0.0027) : 0))
    go(this.depth, m === 3 ? 0.113 : 0)
    this.motor.frequency.setTargetAtTime(
      [36, 48 + v * 1.7 + (v % 12) * 1.62, 44 + v * 2, 36 + v * 0.12, 76 + v * 0.424][m],
      c.currentTime,
      0.194,
    )
  }
}

import { clamp, W, H, TAU } from './data.js'
import { disk, line, paint, label, cos, sin, max, min, random, PI } from './art.js'
export class Effects {
  constructor(art, sound) {
    this.art = art
    this.sound = sound
    this.bits = []
    this.list = []
    this.words = []
  }
  clear() {
    this.bits.length = 0
    this.list.length = 0
    this.words.length = 0
  }
  add(kind, x, y, a, b, c) {
    if (kind === 'sound') {
      this.sound.cue(x)
      return
    }
    if (kind === 'arc') {
      const dx = a - x,
        dy = b - y,
        len = max(1, Math.hypot(dx, dy)),
        n = max(4, Math.ceil(len / 21)),
        path = [[x, y]]
      for (let i = 1; i < n; i++) {
        const u = i / n,
          shift = (random() - 0.5) * min(38, len * 0.18) * sin(u * PI)
        path.push([x + dx * u + (dy / len) * shift, y + dy * u - (dx / len) * shift])
      }
      path.push([a, b])
      this.list.push({ kind, path, left: 0.24, dur: 0.24 })
    } else if (kind === 'spark' || kind === 'blast') {
      let fire = kind === 'blast',
        n = fire ? min(34, Math.ceil(a * 0.55)) : b
      for (let i = 0; i < n && this.bits.length < 470; i++) {
        let t = random() * TAU,
          v = fire ? 42 + random() * a * 7 : 60 + random() * 146,
          dur = fire ? random() * 0.38 + 0.16 : random() * 0.13 + 0.08
        this.bits.push({
          x,
          y,
          vx: v * cos(t),
          vy: v * sin(t) + 10,
          dur,
          left: dur,
          color: fire ? ['#ffad24', '#ffef92', '#ff6b25', '#fffde6'][i % 4] : a,
          size: fire ? 1.5 + random() * 2.3 : 1.7,
        })
      }
      if (fire) {
        this.list.push(
          { kind: 'flash', x, y, a, dur: 0.23, left: 0.23 },
          { kind: 'ring', x, y, a: a * 1.72, b: '#ffdc76', dur: 0.32, left: 0.32 }
        )
        for (let k = 0; k < (a > 38 ? 7 : 3); k++) {
          let th = TAU * random(),
            d = k > 0 ? a * random() * 0.77 : 0
          let dur = 0.28 + random() * 0.18
          this.list.push({
            kind: 'flare',
            x: x + cos(th) * d,
            y: y + sin(th) * d,
            a: a * (k === 0 ? 1.88 : random() * 0.82 + 0.5),
            dur,
            left: dur + (k === 0 ? 0 : random() * 0.08),
            i: k % 4,
          })
        }
      }
    } else if (kind === 'text') {
      let repeat = this.words.find((t) => Math.abs(t.y - y) < 29 && Math.abs(t.x - x) < 100)
      if (repeat) repeat.y -= 24
      this.words.push({ x: clamp(x, 90, W - 90), y: clamp(y, 92, H - 40), a, b, left: 0.97, dur: 0.97 })
      if (this.words.length > 6) this.words.shift()
    } else if (kind === 'pulse') this.list.push({ kind: 'ring', x, y, a, b, left: 0.38, dur: 0.38 })
    else if (kind === 'storm') {
      this.list.push({ kind: 'storm', x, y, left: 0.82, dur: 0.82 })
      for (let i = 0; i < 8; i++) this.add('zap', x, y, (W / 7) * i, i % 2 ? 0 : H)
    } else if (kind === 'zap') {
      this.list.push({ kind, x, y, a, b, left: 0.34, dur: 0.34 })
    }
    if (this.list.length > 160) this.list.splice(0, 30)
  }
  step(dt) {
    let n = 0
    for (let a of this.bits) {
      a.left -= dt
      if (a.left <= 0) continue
      a.x += a.vx * dt
      a.y += a.vy * dt
      a.vy += 135 * dt
      this.bits[n++] = a
    }
    this.bits.length = n
    for (const l of [this.words, this.list]) {
      n = 0
      for (let a of l) {
        a.left -= dt
        if (a.left > 0) l[n++] = a
      }
      l.length = n
    }
  }
  draw(g) {
    const art = this.art
    g.save()
    for (const a of this.list) {
      let q = a.left / a.dur,
        k = 1 - q
      if (q > 1) continue
      switch (a.kind) {
        case 'arc': {
          g.lineCap = 'round'
          g.lineJoin = 'round'
          g.beginPath()
          g.moveTo(...a.path[0])
          for (let i = 1; i < a.path.length; i++) {
            let [x, y] = a.path[i]
            g.lineTo(x, y)
            if (i % 6 === 2) {
              g.lineTo(x + 12, y + 8)
              g.lineTo(x + 19, y + 25)
              g.moveTo(x, y)
            }
          }
          g.globalAlpha = q * 0.42
          g.strokeStyle = '#2187ff'
          g.lineWidth = 12 * q + 2
          g.stroke()
          g.globalAlpha = min(1, q * 1.44)
          g.strokeStyle = '#18e5fa'
          g.lineWidth = 4.6 * q
          g.stroke()
          g.strokeStyle = '#ffffe2'
          g.lineWidth = 1.35 * q + 0.68
          g.stroke()
          break
        }
        case 'flare':
          g.globalAlpha = min(1, q * 1.6)
          paint(g, art.fire[a.i], a.x, a.y + 12 * k, a.a * (0.24 + sin(k * PI) * 0.72))
          break
        case 'flash':
          g.globalCompositeOperation = 'lighter'
          g.globalAlpha = q * 0.79
          paint(g, art.glow[1], a.x, a.y, a.a * 3.2)
          paint(g, art.glow[4], a.x, a.y, a.a * 6 * q + 2, 9 + q * 8)
          g.globalCompositeOperation = 'source-over'
          break
        case 'ring':
          g.globalAlpha = q * 0.84
          disk(g, a.x, a.y, a.a * (1 - q * q), a.b, 1 + 3 * q)
          break
        case 'storm':
          g.globalAlpha = 0.36 * q
          disk(g, a.x, a.y, 870 * k, '#7ae7ff')
          g.globalAlpha = q
          disk(g, a.x, a.y, 870 * k, '#d7ffff', 10)
          disk(g, a.x, a.y, 810 * k, '#73dfff', 4)
          g.globalAlpha = q * 0.9
          paint(g, art.glow[0], a.x, a.y, 780, 740)
          break
        case 'zap': {
          let n = max(4, Math.ceil(Math.hypot(a.x - a.a, a.y - a.b) / 23))
          g.globalAlpha = q
          g.beginPath()
          g.moveTo(a.x, a.y)
          for (let i = 1; i < n; i++) {
            let z = i / n
            g.lineTo(
              a.x * (1 - z) + a.a * z + random() * 29 - 14,
              a.y * (1 - z) + a.b * z + random() * 21 - 10
            )
          }
          g.lineTo(a.a, a.b)
          g.lineJoin = 'round'
          g.strokeStyle = '#3983ff70'
          g.lineWidth = 15
          g.stroke()
          g.strokeStyle = '#29dfff'
          g.lineWidth = 5.2
          g.stroke()
          g.strokeStyle = 'white'
          g.lineWidth = 2.4
          g.stroke()
          break
        }
      }
    }
    g.lineCap = 'round'
    for (let a of this.bits) {
      let q = a.left / a.dur
      g.globalAlpha = min(1, 1.7 * q)
      line(g, a.x, a.y, a.x + a.vx * 0.033 * q, a.y + a.vy * 0.033 * q, a.color, a.size)
    }
    g.restore()
  }
  text(g) {
    g.save()
    for (let a of this.words) {
      let t = 1 - a.left / a.dur
      g.globalAlpha = min(1, a.left * 2.76)
      label(g, a.a, a.x, a.y - 48 * t, 19, a.b, 'center', 5)
    }
    g.restore()
  }
}

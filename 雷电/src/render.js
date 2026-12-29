import { W, H, STAGES, TAU, clamp, pad } from './data.js'
import {
  mapTile,
  paint,
  poly,
  disk,
  line,
  label,
  cos,
  sin,
  random,
  min,
  max,
  abs,
  PI,
  fonts,
} from './art.js'
import { Effects } from './effects.js'

const TA = (g, x, y, rx, a, b, c, size = 2) => {
  g.beginPath()
  g.arc(x, y, rx, a, b)
  g.strokeStyle = c
  g.lineWidth = size
  g.stroke()
}
function drawPlane(g, im, w, h, flash = 0) {
  paint(g, im.image, 0, 0, w, h)
  if (flash > 0) {
    let v = g.globalAlpha
    g.globalAlpha = v * flash
    paint(g, im.flash, 0, 0, w, h)
    g.globalAlpha = v
  }
}
function exhaust(g, x, y, length, wide, c) {
  poly(
    g,
    [
      x - wide,
      y,
      x - wide * 0.51,
      y + length * 0.58,
      x,
      y + length,
      x + wide * 0.72,
      y + length * 0.38,
      x + wide,
      y,
    ],
    c
  )
  poly(g, [x - wide * 0.76, y, x, y + length * 0.6, x + wide * 0.72, y], '#f6fffc')
}
function bossY(b, s) {
  return b.y + b.w * [0.055, 0.108, 0.04, 0.054, -0.014][s]
}
function arrow(g, x, y, a, c) {
  poly(g, [x - a, y - a, x, y - a * 0.24, x + a, y - a, x + a, y, x, y + a * 0.76, x - a, y], c)
}
export class Sky {
  constructor(element, art, audio, opts) {
    this.canvas = element
    this.g = element.getContext('2d', { alpha: false })
    this.art = art
    this.opts = opts
    this.fx = new Effects(art, audio)
    this.fxEvent = this.fx.add.bind(this.fx)
    this.stage = -1
    this.ratio = 1
    this.streaks = Array.from({ length: 59 }, () => [random() * W, random(), 0.4 + random() * 1.3])
    this.clouds = Array.from({ length: 11 }, (_, i) => [
      i % 2 ? W - random() * 83 : random() * 83,
      i * 212,
      0.57 + random() * 0.74,
    ])
  }
  resize() {
    let r = this.canvas.getBoundingClientRect()
    const ratio = clamp(((r.width || 640) * devicePixelRatio) / W, 0.88, 1.78)
    let w = Math.round(W * ratio),
      h = Math.round(H * ratio)
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w
      this.canvas.height = h
      this.g.imageSmoothingEnabled = true
    }
    this.ratio = w / W
  }
  prepare(n) {
    this.fx.clear()
    if (this.stage !== n) {
      this.tile = mapTile(this.art, n)
      this.stage = n
    }
    this.resize()
  }
  background(a) {
    let g = this.g,
      U = 752,
      V = U * 1.5,
      dy = V * (1 - 174 / 1536),
      n = a.stage,
      z = a.distance / dy + 0.25,
      i = Math.floor(z)
    let y = (z - i) * dy - 16,
      x = -U / 2 + W / 2 + sin(a.distance * 0.00096) * 30 - (a.p.x - W / 2) * 0.038
    for (let j = 1; j >= -1; j--) {
      let flip = (i - j) & 1
      g.save()
      g.translate(x + (flip ? U : 0), Math.floor(y + j * dy))
      if (flip) g.scale(-1, 1)
      g.drawImage(this.tile, 0, 0, U, V + 1)
      g.restore()
    }
    const sc = a.distance
    this.traffic(a)
    for (let j = 0; j < this.clouds.length; j++) {
      const [cx, cy, r] = this.clouds[j]
      let yy = ((cy + sc * (1.24 + r * 0.3)) % 2332) - 151
      if (yy > H + 130) continue
      const xx = cx + sin(yy / 119 + j) * 51
      g.globalAlpha = n === 3 ? 0.11 : n === 4 ? 0.26 : 0.24
      paint(g, this.art.cloud[j % 3], xx, yy, 338 * r, 130 * r)
    }
    g.globalAlpha = 1
    g.fillStyle = ['#03204444', '#0319326b', '#110f335c', '#050d2c30', '#180e394a'][n]
    g.fillRect(-20, -20, W + 40, H + 40)
    if (n === 3) {
      for (let j = 0; j < 110; j++) {
        let x = (j * 293) % 701,
          y = (a.elapsed * 470 + j * 89) % 936
        line(g, x, y, x - 6, y + 24, '#acdfff43', 1.5)
      }
    }
    for (let [px, py, r] of this.streaks) {
      let y0 = ((py * 1100 + a.elapsed * (200 + r * 118)) % 1100) - 110
      g.fillStyle = n === 4 ? '#ffe6a66c' : '#e3fcff4c'
      g.fillRect(px, y0, 1.2, (r * 12 - 3) * (a.over > 0 ? 3 : 1))
    }
  }
  traffic(a) {
    const g = this.g,
      n = a.stage,
      t = a.elapsed,
      offset = a.distance
    if (n === 0 || n === 1) {
      // 海面舰队慢于玩家，船尾留下分叉的白色航迹。
      const gap = n === 0 ? 1280 : 1470
      for (let j = 0; j < 3; j++) {
        let y = ((offset - t * 13 + j * 176 + 428) % gap) - 219
        let x =
          n === 0
            ? W * 0.44 + 61 * sin(0.42 * j + offset * 0.0019) + 38 * (j - 1)
            : W * 0.5 + 56 * (j - 1) + 17 * sin(t * 0.27)
        if (y < -200 || y > H + 110) continue
        const w = j === 1 ? 26 : 18
        g.save()
        g.translate(x, y)
        g.rotate(n === 0 ? -0.216 : 0.048)
        const wake = g.createLinearGradient(0, 10, 0, 146)
        wake.addColorStop(0, '#f4ffffa3')
        wake.addColorStop(1, '#b9ffff00')
        poly(g, [-w * 0.32, w * 1.45, 0, 22, w * 0.32, w * 1.45, w * 0.52, 149, -w * 0.52, 149], wake)
        for (let d of [-1, 1]) {
          poly(g, [0, -w * 1.7, w * 0.59 * d, 2, d * w * 1.21, 132, w * d * 0.35, 14], wake)
          for (let i = 0; i < 7; i++) {
            let u = (t * 0.6 + i / 7) % 1
            disk(
              g,
              d * w * (0.42 + 0.27 * u),
              24 + 86 * u,
              1.5 + u * 3,
              'rgba(228,254,255,' + (0.5 - u * 0.49) + ')'
            )
          }
        }
        paint(g, this.art.scenery[1].image, 0, 0, w)
        if (j === 1) paint(g, this.art.glow[0], 0, 4, 15 + sin(5 * t) * 7)
        g.restore()
      }
    } else if (n === 4) {
      let y = ((offset * 0.83 + 487) % 1553) - 273,
        x = 318 + 183 * sin(offset * 0.00082)
      g.save()
      g.translate(x, y)
      g.rotate(-0.118)
      g.globalAlpha = 0.26
      paint(g, this.art.scenery[3].shade, 28, 50, 320)
      g.globalAlpha = 0.69
      paint(g, this.art.scenery[3].image, 0, 0, 323)
      g.globalAlpha = 0.56
      paint(g, this.art.glow[0], 0, -20, 91 + sin(t * 3.5) * 21)
      g.restore()
    }
  }
  supplyShip(a) {
    const c = a.cargo,
      g = this.g,
      t = a.elapsed,
      im = this.art.scenery[0]
    if (!c) return
    g.save()
    g.translate(c.x, c.y)
    g.globalAlpha = 0.31
    paint(g, im.shade, 12, 21, 92)
    g.globalAlpha = 0.78
    paint(g, this.art.glow[4], 0, 0, 179)
    g.globalAlpha = 1
    drawPlane(g, im, 92, 95, c.fx > 0 ? 0.52 : 0)
    for (let s of [-1, 1])
      for (let q of [-1, 1]) {
        g.save()
        g.translate(s * 34, q * 24 + 1)
        g.rotate(s * q * t * 16)
        for (let i = 0; i < 4; i++) {
          g.rotate(PI / 2)
          line(g, 1, 0, 8, 0, '#f9fbffab', 2.4)
        }
        g.restore()
      }
    g.fillStyle = '#3f2106'
    g.fillRect(-37, -57, 74, 7)
    g.fillStyle = '#ffdc4f'
    g.fillRect(-36, -56, 72 * max(c.hp / c.hpMax, 0), 5)
    label(g, '★', 0, -70, 20, '#ffe665')
    g.restore()
  }
  shadows(a) {
    let g = this.g
    g.globalAlpha = 0.3
    for (let e of a.foes) paint(g, this.art.ships[e.type + 3].shade, e.x + 13, e.y + 26, e.w, e.h)
    let b = a.boss
    if (b && !(b.hp <= 0 && a.finish < 0.7))
      paint(g, this.art.ships[a.stage + 9].shade, b.x + 24, bossY(b, a.stage) + 38, b.w)
    if (a.run.hp > 0) paint(g, this.art.ships[a.run.jet].shade, a.p.x + 23, a.p.y + 30, 66)
    g.globalAlpha = 1
  }
  enemy(e, t) {
    let g = this.g,
      im = this.art.ships[e.type + 3],
      w = e.w,
      h = e.h
    g.save()
    g.translate(e.x, e.y)
    g.save()
    g.rotate(e.angle)
    if (e.type !== 5) {
      for (let dir of [-1, 1]) {
        let x = dir * w * 0.16
        paint(g, this.art.glow[1], x, -h * 0.29, w * 0.52)
        exhaust(g, x, -h * 0.28, -14 - sin(e.omega + 63 * t) * 4, w * 0.069, '#ff6c338e')
      }
    } else g.rotate(t * 1.7)
    drawPlane(g, im, w, h, e.fx > 0 ? 0.65 : 0)
    if (e.fire > 0) paint(g, this.art.glow[2], 0, h * 0.24, (30 * e.fire) / 0.11)
    g.restore()
    if (e.hp < e.hpMax && e.hpMax > 76) {
      const y = -h * 0.5 - 6
      g.fillStyle = '#011029'
      g.fillRect(-22, y, 44, 5.5)
      g.fillStyle = '#ff9b57'
      g.fillRect(-21, y + 1, 42 * max(0, e.hp / e.hpMax), 3.5)
    }
    if (e.supply) {
      let v = h * 0.24
      g.save()
      g.translate(w * 0.29, -v)
      g.rotate(PI / 4)
      g.fillStyle = '#ffe183'
      g.strokeStyle = '#713210'
      g.lineWidth = 2
      g.fillRect(-5, -5, 10, 10)
      g.strokeRect(-5, -5, 10, 10)
      g.restore()
    }
    g.restore()
  }
  boss(a) {
    let g = this.g,
      b = a.boss,
      t = a.elapsed,
      s = a.stage,
      w = b.w,
      k = 1
    if (b.hp <= 0) {
      if (a.finish <= 0.7) return
      k = min(1, (a.finish - 0.7) * 1.4)
    }
    g.save()
    g.globalAlpha = k
    let im = this.art.ships[s + 9],
      x = b.x,
      y = bossY(b, s)
    if (b.phase === 2) {
      g.globalAlpha = k * (0.75 + 0.19 * sin(t * 7))
      paint(g, this.art.glow[2], x, y, w * 1.49, w * 1.03)
      g.globalAlpha = k
    }
    g.save()
    g.translate(x, y)
    if (b.hp <= 0) {
      g.translate(random() * 8 - 4, random() * 8 - 4)
      g.rotate((2.33 - a.finish) * 0.065)
    }
    if (s !== 4) for (let d of [-1, 1]) paint(g, this.art.glow[1], w * 0.132 * d, -w * 0.173, 54, 90)
    drawPlane(g, im, w, (im.image.height * w) / im.image.width, b.fx > 0 ? 0.21 : 0)
    g.restore()
    for (const p of b.parts) {
      const size = w * (s === 0 ? 0.105 : s === 4 ? 0.064 : 0.074)
      g.save()
      g.translate(p.x, p.y)
      if (p.hp > 0) {
        if (s === 0) {
          g.rotate(t * 13 * p.d)
          for (let j = 0; j < 6; j++) {
            g.rotate(PI / 3)
            poly(g, [6, 1, size * 0.9, -3, size * 0.68, -9, 5, -4], '#c5d5e499')
          }
          disk(g, 0, 0, 7, '#e0b561', 2.2)
        }
        if (p.fx > 0) {
          disk(g, 0, 0, size, '#ffdec281')
        }
        if (s === 0) g.rotate(-t * 13 * p.d)
        TA(g, 0, 0, size, -PI * 0.5, PI * 1.5, '#121530ae', 4.7)
        TA(g, 0, 0, size, -PI * 0.5, -PI * 0.5 + (TAU * p.hp) / p.hpMax, '#ffc445', 2.4)
        g.rotate(t * p.d)
        for (let j = 0; j < 3; j++) {
          g.rotate(TAU / 3)
          TA(g, 0, 0, size + 4, 0, 0.66, '#fff3b7', 1.7)
        }
      } else {
        disk(g, 0, 0, size, '#100e1ab3')
        for (let j = 0; j < 4; j++) {
          let u = (t * 1.26 + 0.31 * j) % 1
          disk(
            g,
            6 * sin(j + u * 4),
            -u * 51,
            size * (0.52 + u * 0.55),
            'rgba(21,24,40,' + (0.63 - u * 0.58) + ')'
          )
        }
        paint(g, this.art.glow[1], 0, 0, size * (1.5 + 0.3 * sin(t * 27)))
      }
      g.restore()
    }
    let radius = (s === 4 ? 0.053 : 0.045) * w
    paint(g, this.art.glow[b.phase === 1 ? 1 : 2], b.x, b.y, radius * (4.6 + sin(t * 6)))
    if (b.charge > 0 || b.fx > 0) disk(g, b.x, b.y, radius * (b.charge > 0 ? 1.5 : 0.65), '#fff1be99')
    if (s === 4 && b.phase === 2) {
      for (let d of [-1, 1])
        for (let i = 0; i < 5; i++) {
          const z = (t * 1.18 + i * 0.2) % 1
          paint(
            g,
            this.art.glow[1],
            b.x + d * w * (0.24 + 0.17 * z),
            b.y + (0.075 - 0.13 * z) * w,
            55,
            35
          )
        }
    }
    g.restore()
  }
  pilot(a) {
    const { p, run: r, elapsed: t } = a
    let g = this.g,
      image = this.art.ships[r.jet],
      thrust = 34 + 4 * sin(t * 78) + 9 * cos(40 * t),
      focus = p.focus
    if (!r.hp) return
    const heat = a.over > 0,
      inv = p.inv > 0
    g.save()
    g.translate(p.x, p.y)
    if (r.shield || inv) {
      let color = r.shield ? '#98bcff' : '#effcff'
      disk(g, 0, 0, 41, '#588cff2a')
      disk(g, 0, 0, 40, color, 1.7)
      for (let j = 0; j < 4; j++) TA(g, 0, 0, 44, t * 2 + j * 1.57, t * 2 + j * 1.57 + 0.64, color, 2.8)
    }
    if (a.has('wing')) {
      for (let d of [-1, 1]) {
        let x = (focus ? 36 : 52) * d,
          y = 22 + sin(t * 7) * 2
        paint(g, this.art.glow[4], x, y, 38)
        exhaust(g, x, y + 7, 20, 4, '#ffb82e')
        poly(g, [x, y - 14, x + 9, y + 9, x, y + 5, x - 9, y + 9], '#ffc147', '#051d34', 2)
        poly(g, [x, y - 8, x + 3, y + 4, x - 3, y + 4], '#fff8b5')
      }
    }
    if (heat) {
      g.globalAlpha = 0.9
      paint(g, this.art.glow[4], 0, 8, 168, 128)
      g.globalAlpha = 1
      for (let j = 0; j < 3; j++)
        TA(
          g,
          0,
          0,
          42 + 5 * sin(t * 5),
          t * 4 + (j * TAU) / 3,
          t * 4 + (j * TAU) / 3 + 1.2,
          '#ffdb50',
          3.5
        )
    }
    g.save()
    g.rotate(p.bank * 0.118)
    g.scale(1 - abs(p.bank) * 0.125, 1)
    const ww = [69, 62, 73][r.jet]
    for (let d of [-1, 1]) {
      let x = [6.4, 5.6, 10.6][r.jet] * d
      paint(g, this.art.glow[heat ? 4 : 0], x, 38, heat ? 50 : 33, thrust * 2.4)
      exhaust(g, x, 25, thrust + (heat ? 21 : 0), 6, heat ? '#ff9e16' : '#34d8ff')
    }
    if (inv && sin(t * 31) > 0.15) g.globalAlpha = 0.63
    drawPlane(g, image, ww, (ww * image.image.height) / image.image.width, inv ? 0.27 : 0)
    g.restore()
    g.globalAlpha = 1
    if (focus || a.grazeFlash > 0) {
      let c = a.grazeFlash > 0 ? '#ffeb77' : '#b3ffff'
      for (let j = 0; j < 4; j++)
        TA(g, 0, 0, 23, t * 3 + (j * PI) / 2, t * 3 + (j * PI) / 2 + 1.02, c, 2.15)
      disk(g, 0, 0, 10, '#ccffffea', 1.6)
    }
    this.core(g)
    g.restore()
  }
  core(g) {
    disk(g, 0, 0, 7.2, '#01142e')
    disk(g, 0, 0, 5.9, '#fff')
    disk(g, 0, 0, 4.2, '#09edff')
    disk(g, 0, 0, 2, 'white')
  }
  hazard(h, t) {
    let g = this.g
    g.save()
    const warn = h.t < 0,
      u = clamp(1 + h.t / h.warn, 0, 1),
      v = 0.5 + 0.5 * sin(t * 25)
    if (h.kind === 'line') {
      let x = h.x,
        y = h.y,
        r = h.r
      g.fillStyle = warn ? 'rgba(255,45,20,' + (0.12 + 0.13 * v) + ')' : '#ff1449'
      g.fillRect(x - r, y, 2 * r, H - y)
      if (warn) {
        line(g, x, y, x, H, '#ff9266', 1.8)
        for (let i = 0; i < 9; i++) {
          let yy = (t * 150 + i * 96) % 884
          if (yy > y + 7) arrow(g, x, yy, 6, '#ffeb98')
        }
        g.setLineDash([9, 5])
      } else {
        let q = g.createLinearGradient(x - r, y, x + r, y)
        ;['#ff0058', '#ff6b16', '#fffaab', 'white', '#fffaab', '#ff6b16', '#ff0058'].forEach((c, i) =>
          q.addColorStop(i / 6, c)
        )
        g.fillStyle = q
        g.fillRect(x - r, y, 2 * r, H - y)
        paint(g, this.art.glow[1], x, y, 100)
      }
      for (let d of [-1, 1]) line(g, x + d * r, y, x + d * r, H, warn ? '#ffaf74' : '#fff3bf', 1.9)
      if (warn) {
        const fy = y + (h.turret ? 47 : 20)
        disk(g, x, fy, 14, '#c92620')
        disk(g, x, fy, 14, '#ffe9a1', 2)
        label(g, '!', x, fy, 20, '#fff', 'center', 0)
      }
      if (h.turret) {
        g.save()
        g.translate(x, y)
        g.setLineDash([])
        drawPlane(g, this.art.scenery[2], 55, 66, h.fx > 0 ? 0.64 : 0)
        if (warn) {
          g.fillStyle = '#33182c'
          g.fillRect(-27, -40, 54, 6)
          g.fillStyle = '#ff9855'
          g.fillRect(-26, -39, 52 * max(0, h.hp / h.hpMax), 4)
        } else paint(g, this.art.glow[1], 0, 28, 76)
        g.restore()
      }
    } else {
      let { x, y, r } = h
      disk(g, x, y, r, warn ? '#ff1e4836' : '#ff534a9e')
      disk(g, x, y, r, '#ff5266', 3.5)
      disk(g, x, y, r - 3, '#ffe493', 1.5)
      if (warn) {
        TA(g, x, y, r - 7, -PI / 2, -PI / 2 + TAU * u, '#ffdf80', 5)
        label(g, '!', x, y, 32, '#fff2c7')
      } else {
        paint(g, this.art.glow[1], x, y, r * 3.1)
        disk(g, x, y, r * (1 - h.t / h.hold), '#fffbd1', 5)
      }
    }
    g.restore()
  }
  draw(a) {
    let g = this.g,
      art = this.art,
      t = a.elapsed,
      r = this.ratio
    g.setTransform(r, 0, 0, this.canvas.height / H, 0, 0)
    g.save()
    if (a.shake > 0 && this.opts.shake)
      g.translate((random() - 0.5) * a.shake * 11, (random() - 0.5) * a.shake * 11)
    this.background(a)
    this.shadows(a)
    for (let h of a.hazards) this.hazard(h, t)
    this.supplyShip(a)
    for (let e of a.foes) this.enemy(e, t)
    if (a.boss) this.boss(a)
    for (let v of a.shots) {
      let k = v.kind,
        w = k === 0 ? 32 : k === 1 ? 33 : k === 2 ? 35 : k === 4 ? 28 : 33
      g.save()
      g.translate(v.x, v.y)
      g.rotate(Math.atan2(v.vx, -v.vy))
      g.drawImage(art.bolt[k], -w / 2, -w * 0.416, w, w * 2.83)
      g.restore()
    }
    this.fx.draw(g)
    for (let d of a.items) {
      paint(g, art.power[d.id], d.x, d.y, 65 + sin(t * 8) * 4)
      for (let k = 0; k < 2; k++) {
        let angle = t * 3 + PI * k
        disk(g, d.x + cos(angle) * 25, d.y + sin(angle) * 25, 2.35, 'white')
      }
    }
    this.pilot(a)
    this.fx.text(g)
    for (let v of a.bullets) {
      if (v.style === 2) {
        g.save()
        g.translate(v.x, v.y)
        g.rotate(-v.ang)
        paint(g, art.pearl[2], 0, 0, 33)
        g.restore()
      } else paint(g, art.pearl[v.style], v.x, v.y, 34)
    }
    if (a.hit > 0) {
      let f = g.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 503)
      f.addColorStop(0, '#ff152100')
      f.addColorStop(1, '#ff122dba')
      g.globalAlpha = min(1, a.hit * 1.35)
      g.fillStyle = f
      g.fillRect(-10, -10, W + 20, H + 20)
      g.globalAlpha = 1
    }
    g.restore()
    this.display(a)
  }
  ribbon(y, title, sub, color, scale) {
    const g = this.g
    g.save()
    g.translate(W / 2, y)
    g.globalAlpha = clamp(scale, 0, 1)
    g.translate(0, (1 - g.globalAlpha) * -18)
    const f = g.createLinearGradient(-274, 0, 274, 0)
    f.addColorStop(0, '#03132700')
    f.addColorStop(0.24, '#031327db')
    f.addColorStop(0.76, '#031327db')
    f.addColorStop(1, '#03132700')
    g.fillStyle = f
    g.fillRect(-274, -47, 548, 94)
    for (let d of [-1, 1]) {
      line(g, -166, d * 46, 166, d * 46, color, 1.5)
      for (let j = 0; j < 3; j++) {
        let x = d * (172 + j * 13)
        poly(g, [x - 5 * d, -3, x + 1 * d, -3, x + 11 * d, -20, x + 5 * d, -20], color)
      }
    }
    label(g, title, 0, -12, 32, '#fff')
    label(g, sub, 0, 22, 17, color)
    g.restore()
  }
  display(a) {
    const g = this.g,
      t = a.elapsed,
      b = a.boss,
      s = a.stage
    if (b && b.hp > 0) {
      let v = b.hp / b.hpMax
      g.save()
      poly(g, [32, 9, W - 32, 9, W - 46, 50, 46, 50], '#04132cd9', '#99d0e259', 1)
      label(g, 'BOSS', 59, 23, 16, '#ff867e', 'left', 0)
      label(g, a.spec.boss, 117, 23, 17, '#fff', 'left', 0)
      label(g, Math.ceil(v * 100) + '%', W - 60, 23, 16, '#fff', 'right', 0)
      g.fillStyle = '#50243c'
      g.fillRect(60, 37, W - 120, 7)
      let f = g.createLinearGradient(60, 0, W - 60, 0)
      f.addColorStop(0, '#f33853')
      f.addColorStop(0.65, '#ff5751')
      f.addColorStop(1, '#ffaf48')
      g.fillStyle = f
      g.fillRect(60, 37, (W - 120) * v, 7)
      g.fillStyle = '#fff5'
      g.fillRect(60, 37, (W - 120) * v, 2)
      for (let i = 1; i < 12; i++) {
        g.fillStyle = '#260e2459'
        g.fillRect(60 + ((W - 120) * i) / 12, 37, 1.7, 7)
      }
      g.restore()
    } else if (a.status === 'fight') {
      if (a.chain >= 3 && a.warning === 0) {
        g.save()
        g.globalAlpha = min(1, a.life * 2)
        label(g, a.chain + ' 连击', W - 22, 35, 23, a.chain >= 10 ? '#ffe46e' : '#fff', 'right', 4)
        g.fillStyle = '#071f33ab'
        g.fillRect(W - 110, 54, 88, 3.5)
        g.fillStyle = '#ffc847'
        g.fillRect(W - 110, 54, (88 * a.life) / 2.2, 3.5)
        g.restore()
      }
      if (t < 2.12)
        this.ribbon(
          H * 0.447,
          '0' + (s + 1) + '  ' + a.spec.name,
          s === 0 ? '自动开火   ·   移动躲避敌弹' : a.spec.goal,
          '#95edff',
          min(t * 4, (2.12 - t) * 3)
        )
      else if (a.warning === 1)
        this.ribbon(
          H * 0.378,
          '警 报   //   ' + a.spec.boss,
          a.spec.tip,
          '#ffb54b',
          min((t - a.spec.time) * 4, (a.spec.time + 2.25 - t) * 3)
        )
    }
    if (a.bannerFor > 0 && a.status === 'fight') {
      g.save()
      g.globalAlpha = min(1, a.bannerFor * 2)
      label(g, a.banner, W / 2, 67, 21, '#ffef94')
      g.restore()
    }
  }
}

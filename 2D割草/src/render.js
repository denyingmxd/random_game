import { W, H, clamp, zoneOf, rng } from './data.js'
import { TAU, satellite } from './battle.js'
import { sprite } from './sprites.js'
const { PI, sin, cos, min, max, abs } = Math
const brown = '#3c2032'
function circle(c, x, y, r, fill, line, width = 1.8) {
  c.beginPath()
  c.arc(x, y, max(0, r), 0, TAU)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (line) {
    c.lineWidth = width
    c.strokeStyle = line
    c.stroke()
  }
}
function ellipse(c, x, y, w, h, fill) {
  c.fillStyle = fill
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, TAU)
  c.fill()
}
function rect(c, x, y, w, h, fill, r = 3) {
  c.fillStyle = fill
  c.beginPath()
  c.roundRect(x, y, max(0, w), h, r)
  c.fill()
}
function segment(c, x, y, u, v, color, width) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(u, v)
  c.stroke()
}
function type(c, str, x, y, color, size, outline = brown, width = 4) {
  c.font = '1000 ' + size + 'px "Trebuchet MS","Microsoft YaHei",sans-serif'
  c.strokeStyle = outline
  c.lineWidth = width
  c.strokeText(str, x, y)
  c.fillStyle = color
  c.fillText(str, x, y)
}
const bits = []
const random = rng(1116)
for (let i = 0; i < 47; i++)
  bits.push({ x: random() * W, y: random() * H, t: random() * 12, r: 1 + random() * 2.8 })
export function ambience(c, t, zone, big = false) {
  for (const v of bits) {
    const x = ((v.x + 20 + 23 * sin(t * 0.44 + v.t) + t * (big ? 29 : 11)) % (W + 34)) - 17
    const y = (v.y + 10 * cos(t * 0.86 + v.t) + t * (zone === 3 ? -11 : big ? 18 : 7)) % (H + 32)
    const a = 0.5 + 0.48 * sin(v.t + t * 1.9)
    c.globalAlpha = a * (big ? 0.88 : 0.64)
    if (zone === 2 || (big && v.r > 3)) {
      c.save()
      c.translate(x, y)
      c.rotate(v.t + t * 1.3)
      ellipse(c, 0, 0, v.r * 2.8, v.r * 0.99, big ? '#ceef58' : '#d85025')
      segment(c, -v.r * 2, 0, v.r, 0, '#fcffa6', 1.25)
      c.restore()
    } else {
      if (zone === 3 || big) circle(c, x, y, v.r * 3.3, '#ffec8055')
      circle(c, x, y, v.r, '#ffffc7')
    }
  }
  c.globalAlpha = 1
}
function flare(c, x, y, r, dye, angle = 0) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.beginPath()
  c.moveTo(0, -r)
  c.quadraticCurveTo(0.1 * r, -0.12 * r, 0.85 * r, 0)
  c.quadraticCurveTo(0.12 * r, 0.13 * r, 0, r)
  c.quadraticCurveTo(-0.12 * r, 0.13 * r, -0.85 * r, 0)
  c.quadraticCurveTo(-0.1 * r, -0.12 * r, 0, -r)
  c.fillStyle = dye
  c.fill()
  c.restore()
}
function spell(c, x, y, r, k, dye, ice) {
  if (r < 8) return
  const rad = r * 0.79
  c.save()
  c.translate(x, y)
  c.rotate(0.5 * k)
  c.strokeStyle = ice ? '#e8fdff' : '#fff6fc'
  c.lineWidth = 1.85
  const count = ice ? 6 : 8
  for (let i = 0; i < count; i++) {
    c.rotate(TAU / count)
    if (ice) {
      c.beginPath()
      c.moveTo(0, -rad)
      c.lineTo(0, -rad * 0.34)
      c.moveTo(-rad * 0.15, -rad * 0.75)
      c.lineTo(0, -rad * 0.6)
      c.lineTo(rad * 0.15, -rad * 0.75)
      c.stroke()
    } else {
      c.beginPath()
      c.arc(0, 0, rad, -0.21, 0.21)
      c.stroke()
    }
    flare(c, rad, 0, Math.min(16, rad * 0.21), i % 2 ? dye : '#fff7ed', 0.78)
  }
  c.restore()
}
function ground(c, b) {
  const p = b.p,
    t = b.t
  const aim = b.command.point
  if (aim) {
    const { x, y } = aim
    c.setLineDash([3, 11])
    segment(c, p.x, p.y, x, y, '#fffee0bf', 3.7)
    c.setLineDash([])
    circle(c, x, y, 12 + sin(t * 8) * 2, '#4cbeac77', '#fff9e6', 2.8)
    circle(c, x, y, 5, '#fff2a0', '#356d53', 1.6)
  }
  for (const o of b.portals) {
    const q = 1 - o.life / o.total
    const r = o.r + 6 + sin(q * PI) * 5
    const col = o.elite ? '#f94347' : '#cc442a'
    circle(c, o.x, o.y, r, o.elite ? '#87162966' : '#7c361238', '#fff5ce', 3)
    c.lineWidth = o.elite ? 5 : 3
    c.strokeStyle = col
    c.beginPath()
    c.arc(o.x, o.y, r, -PI / 2, -PI / 2 + TAU * q)
    c.stroke()
    if (o.pack) {
      sprite(c, o.kind, o.x, o.y - 5, 0.94, 1, t * 2)
      type(c, '×' + o.pack, o.x, o.y + 18, '#fff1ae', 17, '#6e2630', 4)
    } else type(c, '!', o.x, o.y, col, o.elite ? 41 : 23, '#fff4c5', 4)
  }
  for (const h of b.hazards) {
    const { x, y, r } = h
    if (h.delay > 0) {
      const progress = 1 - h.delay / h.total
      circle(c, x, y, r, '#fd35553b', '#f7f9c8', 5)
      circle(c, x, y, r, null, '#e42633', 2.9)
      circle(c, x, y, r * progress, '#e9473977', '#ff937b', 1.4)
      type(c, '!', x, y, '#ffdb5b', 29, '#9d2028', 4.5)
    } else if (h.kind === 'roots' || h.kind === 'treant') {
      const intensity = min(1, h.life * 5)
      c.globalAlpha = intensity
      circle(c, x, y, r, '#7c3a4588', '#b82d32', 3)
      c.setLineDash([7, 7])
      c.lineDashOffset = t * 65
      circle(c, x, y, r - 4, null, '#ffeb93', 1.7)
      c.setLineDash([])
      c.lineDashOffset = 0
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57
        const xx = x + cos(a) * r * 0.86,
          yy = y + sin(a) * r * 0.86
        c.beginPath()
        c.moveTo(x, y)
        c.quadraticCurveTo(x + cos(a + 1.15) * r * 0.53, y + sin(a + 1.15) * r * 0.53, xx, yy)
        c.lineWidth = 6
        c.strokeStyle = '#792f33'
        c.stroke()
        c.lineWidth = 3
        c.strokeStyle = '#d07739'
        c.stroke()
      }
      for (let i = 0; i < 9; i++) {
        const u = x + sin(i * 1.95) * r * 0.72,
          v = y + cos(i * 1.95) * r * 0.7
        c.beginPath()
        c.moveTo(u - 8, v + 3)
        c.lineTo(u + 4, v - 27)
        c.lineTo(u + 10, v + 4)
        c.closePath()
        c.fillStyle = '#bc6933'
        c.fill()
        c.strokeStyle = '#813123'
        c.lineWidth = 2
        c.stroke()
        segment(c, u + 3, v - 21, u + 4, v, '#ffbd4b', 3)
      }
      c.globalAlpha = 1
    } else {
      circle(c, x, y, r, '#9622c096', '#e52147', 3)
      for (let i = 0; i < 7; i++)
        circle(
          c,
          x + sin(i * 2.4) * r * 0.67,
          y + cos(i * 2.4) * r * 0.72,
          4 + 3 * sin(t * 10 + i),
          '#ffc4fc99'
        )
    }
  }
  for (const e of b.mob) {
    if (e.wind > 0) {
      const w = e.r * 1.97
      segment(c, e.ax, e.ay, e.tx, e.ty, '#da303773', w)
      segment(c, e.ax, e.ay, e.tx, e.ty, '#fff7be', 4)
      c.setLineDash([18, 13])
      c.lineDashOffset = -t * 180
      segment(c, e.ax, e.ay, e.tx, e.ty, '#f44031', 5)
      c.setLineDash([])
      c.lineDashOffset = 0
      circle(c, e.tx, e.ty, w * 0.48, '#f944355e', '#f8f5e0', 2.7)
    }
  }
  for (const o of b.loot) {
    ellipse(c, o.x, o.y + 8, 9, 4, '#54263942')
    sprite(c, o.food ? 'food' : 'gold', o.x, o.y - 2 + sin(o.life * 6) * 3, o.food ? 1.25 : 0.88)
  }
  if (b.command.range || b.t < 2.3) {
    const fade = !b.command.range ? max(0, 1 - (t - 1.75) / 0.5) : 1
    c.globalAlpha = min(1, fade)
    circle(c, p.x, p.y, b.S.range, '#ffffff07', '#45452e2e', 1.5)
    c.setLineDash([11, 10])
    c.lineDashOffset = -t * 13
    circle(c, p.x, p.y, b.S.range, null, b.role === 'blade' ? '#fffedd85' : '#fffae276', 2)
    c.setLineDash([])
    c.lineDashOffset = 0
    c.globalAlpha = 1
  }
}
// 角色武器随专属装备升星。剑刃、弓翼与法杖尖端跟随实际攻击方向。
function enchant(c, role, level, t, x, y, a) {
  if (!level) return
  c.save()
  c.translate(x, y)
  c.rotate(a)
  const pulse = sin(t * 7)
  if (role === 'blade') {
    segment(c, 11, 2, 44, 2, '#ff502746', 12 + 4 * level + pulse * 2)
    segment(c, 12, 2, 42, 2, '#ff9f23', 3 + level)
    segment(c, 12, 1, 43, 1, '#fffda9', 2)
    for (let j = 0; j < 2 * level; j++) {
      const q = (t * 2 + j * 0.38) % 1,
        dx = 14 + ((j * 17) % 29)
      const dy = 2 + (j % 2 === 0 ? 1 : -1) * q * (7 + level * 4)
      flare(c, dx + q * 3, dy, (1 - q) * 8 + 2, j % 2 ? '#ff9438' : '#fffdb2', q * 0.6)
    }
  } else if (role === 'bow') {
    for (const dir of [-1, 1]) {
      c.save()
      c.scale(1, dir)
      c.beginPath()
      c.moveTo(-6, -29)
      c.quadraticCurveTo(12, -25, 13, -6)
      c.strokeStyle = '#62edb278'
      c.lineWidth = 4 + 2 * level
      c.stroke()
      c.lineWidth = 2.1
      c.strokeStyle = '#e1ff9c'
      c.stroke()
      for (let j = 0; j < level; j++)
        flare(c, -4 + j * 6, -27 + j * 4, (6 - j) * (0.94 + 0.2 * pulse), '#f7ffb2', 0.4 + j * 0.2)
      c.restore()
    }
  } else {
    circle(c, 29, 0, 15 + pulse * 2, '#cf8bff50', '#fce6ffbb', 1.3)
    for (let j = 0; j < level; j++) {
      const theta = (j * TAU) / level + t * 3
      flare(c, 29 + cos(theta) * 15, sin(theta) * 15, 6.2, '#fffdcc', theta)
    }
  }
  c.restore()
}
function hero(c, b) {
  const p = b.p,
    t = b.t,
    s = 1.18,
    x = p.x,
    y = p.y
  ellipse(c, x, y + 20, 33, 10, '#34213c4d')
  ellipse(c, x, y + 18, 34, 11, '#fff5a151')
  c.strokeStyle = '#fffad4'
  c.lineWidth = 2.3
  c.stroke()
  if (p.iv > 0) circle(c, x, y - 5, 40, '#b2f9ff2b', '#e3fcffb3', 3)
  if (p.spin > 0) circle(c, x, y, b.S.range * 1.2, '#ff963d1a', '#ffe762a9', 2)
  if (p.iv > 0 && p.dash <= 0 && Math.floor(t * 14) % 2 === 0) c.globalAlpha = 0.66
  const offset = p.moving ? 0 : sin(t * 4) * 1.8
  sprite(c, b.role, x, y - 5 + offset, s, p.face, p.moving ? p.walk / TAU : 0)
  const blade = b.role === 'blade',
    moving = p.swing > 0
  const k = clamp(1 - p.swing / 0.205, 0, 1)
  const a = p.spin > 0 ? t * 24 : moving ? p.aim + (blade ? (k - 0.4) * 2.65 : 0) : p.face > 0 ? -0.78 : -2.36
  let hx = cos(a) * (moving ? 26 : 21),
    hy = sin(a) * (moving ? 18 : 12)
  if (!moving && p.spin <= 0) {
    hx = p.face * 21
    hy = 5 + offset
  }
  sprite(c, b.role + 'Hand', x + hx, y + hy, blade ? 1.02 : 0.95, 1, 0, false, a)
  enchant(c, b.role, b.g.sword || b.g.bow || b.g.staff, t, x + hx, y + hy, a)
  c.globalAlpha = 1
  if (b.role === 'orb')
    circle(c, x + hx + 29 * cos(a), y + hy + 29 * sin(a), 10 + 2 * sin(t * 5), '#fff76555')
  for (let i = 0; i < b.S.stars; i++) {
    const u = satellite(p, i, b.S.stars, t)
    for (let j = 1; j < 5; j++) {
      const v = satellite(p, i, b.S.stars, t - j * 0.024)
      circle(c, v.x, v.y, 8 - j, '#fffac164')
    }
    sprite(c, 'star', u.x, u.y, 1.05, 1, 0, false, u.a * 1.7)
  }
  for (let i = 0; i < b.S.bees; i++) {
    const u = satellite(p, i, b.S.bees, t, true)
    sprite(c, 'friend', u.x, u.y, 0.57, p.face, t * 8 + i * 0.17)
  }
  // 头上的指示小箭头在高密度时标记自己。
  const ty = y - (b.role === 'blade' ? 53 : 67) + sin(t * 6) * 2
  c.beginPath()
  c.moveTo(x - 8, ty - 7)
  c.lineTo(x + 8, ty - 7)
  c.lineTo(x, ty + 2)
  c.closePath()
  c.lineWidth = 2.7
  c.strokeStyle = brown
  c.stroke()
  c.fillStyle = '#fff473'
  c.fill()
  if (p.hp < b.S.hp) {
    rect(c, x - 24, y + 32, 48, 7, '#472938', 4)
    rect(c, x - 22, y + 33.5, (44 * p.hp) / b.S.hp, 3.8, p.hp > b.S.hp * 0.28 ? '#7fff85' : '#ff6855', 2.5)
  }
}
function monsters(c, b) {
  const t = b.t
  const ordered = b.mob.slice().sort((a, d) => a.y - d.y)
  for (const e of ordered) {
    if (e.hp <= 0) continue
    const time = t - e.born,
      queen = e.kind === 'queen',
      flying = e.kind === 'bee' || e.kind === 'moth' || queen
    const y = e.y - (flying ? 7 : 0)
    const size = (e.r / 18.6) * min(1, 0.46 + time * 4)
    ellipse(c, e.x, e.y + e.r * 0.74, e.r * 1.01, e.r * 0.38, '#32263749')
    if (e.elite) {
      circle(
        c,
        e.x,
        e.y,
        e.r + 8 + sin(t * 5) * 2,
        e.phase ? '#ff291c4a' : '#ffcb2b3d',
        e.phase ? '#ff3724' : '#ffef8c',
        3
      )
    }
    sprite(
      c,
      e.kind,
      e.x,
      y,
      size,
      e.face,
      e.ice > 0 ? 0 : t * (flying ? 6.4 : e.elite ? 1.6 : 2.24) + e.seed,
      e.flash > 0,
      e.wind > 0 ? 0.075 * sin(t * 44) : 0
    )
    if (e.barkUntil > t) {
      const guard = e.r + 18
      circle(c, e.x, y, guard, '#ecff8b21', '#ecffae', 2.6)
      c.save()
      c.translate(e.x, y)
      c.rotate(t * 1.8)
      for (let i = 0; i < 8; i++) {
        c.rotate(TAU / 8)
        c.beginPath()
        c.arc(0, 0, guard, -0.279, 0.279)
        c.lineWidth = 11
        c.strokeStyle = '#755028'
        c.stroke()
        c.lineWidth = 6
        c.strokeStyle = i % 2 ? '#eebb5b' : '#a4d455'
        c.stroke()
        flare(c, guard, 0, 9, '#fffcc0', 0.45)
      }
      c.restore()
    }
    if (e.ice > 0) circle(c, e.x, y, e.r + 6, '#6edcff91', '#e3fcff', 2.3)
    else if (e.slow > 0) {
      ellipse(c, e.x, e.y + e.r * 0.73, e.r * 0.91, 5, '#97eafa6b')
      c.strokeStyle = '#b3f6ff'
      c.lineWidth = 2
      c.stroke()
    }
    if (e.fire > 0) {
      for (let i = 0; i < 3; i++)
        circle(
          c,
          e.x + sin(i * 3 + t * 6) * e.r * 0.83,
          y - 5 - ((t * 45 + i * 7) % 19),
          3 + i,
          '#ff7a27cb',
          '#ffeb60',
          1
        )
    }
    if (e.hp < e.maxhp && !e.elite) {
      const w = e.r * 1.84
      const v = y - e.r * 1.24 - 6
      rect(c, e.x - w / 2, v, w, 5.3, '#572137')
      rect(c, e.x - w / 2 + 1, v + 1, ((w - 2) * e.hp) / e.maxhp, 3.25, '#ff8562')
    }
  }
}
function projectiles(c, b) {
  for (const s of b.shots) {
    const x = s.x,
      y = s.y,
      dx = cos(s.a),
      dy = sin(s.a)
    if (s.kind === 'arrow' || s.kind === 'rain') {
      const rain = s.kind === 'rain',
        rank = b.g.bow || 0
      if (rank && !rain) {
        const length = 32 + rank * 7
        segment(c, x - dx * length, y - dy * length, x, y, '#52eaac89', 4 + rank * 2)
        if (rank > 1)
          segment(
            c,
            x - dx * length - dy * 5,
            y - dy * length + dx * 5,
            x - 7 * dx,
            y - 7 * dy,
            '#cbff98ba',
            2
          )
        if (rank === 3) flare(c, x - 23 * dx, y - 23 * dy, 7, '#f2ff9b', b.t * 8)
      }
      segment(c, x - dx * 35, y - dy * 35, x, y, rain ? '#50efd38c' : '#fffbbfa6', rain ? 8 : 5)
      c.save()
      c.translate(x, y)
      c.rotate(s.a)
      segment(c, 0, 0, -21, 0, '#66312e', 5)
      segment(c, 0, 0, -22, 0, rain ? '#adfff9' : '#ffe16a', 2.1)
      c.beginPath()
      c.moveTo(8, 0)
      c.lineTo(-5, -6)
      c.lineTo(-3, 0)
      c.lineTo(-5, 6)
      c.closePath()
      c.fillStyle = rain ? '#82fff6' : '#a7f179'
      c.fill()
      c.strokeStyle = '#433042'
      c.lineWidth = 1.7
      c.stroke()
      c.restore()
    } else if (s.kind === 'edge') {
      c.beginPath()
      c.arc(x - dx * 17, y - dy * 17, 22, s.a - 0.92, s.a + 0.92)
      c.strokeStyle = '#fff8a6'
      c.lineWidth = 6
      c.stroke()
    } else {
      const mage = s.kind === 'orb',
        color = mage ? '#a054fa' : '#ffb525',
        r = s.r
      for (let j = 3; j > 0; j--)
        circle(c, x - dx * j * r * 0.84, y - dy * j * r * 0.84, r - j * 0.16 * r, color + '91')
      circle(c, x, y, r * 1.42, color + '61')
      circle(c, x, y, r, color, brown, 2.25)
      circle(c, x - r * 0.1, y - r * 0.22, r * 0.64, mage ? '#ffc9ff' : '#fff789')
      circle(c, x - r * 0.3, y - r * 0.34, r * 0.33, 'white')
      if (mage) {
        flare(c, x, y, r * 1.21, '#fffef3', b.t * 5)
        for (let i = 0; i < (b.g.staff || 0); i++) {
          const a = b.t * 6 + (i * TAU) / b.g.staff
          flare(c, x + cos(a) * 17, y + sin(a) * 17, 6, '#fffacd', a)
        }
      }
    }
  }
}
function hostile(c, b) {
  for (const u of b.danger) {
    const { x, y, r, vx, vy } = u
    segment(c, x, y, x - vx * 0.105, y - vy * 0.105, '#b21e4c73', r * 1.6)
    circle(c, x, y, r + 2.3, '#f72c4e', '#73182c', 2.6)
    circle(c, x, y, r * 0.86, '#ff5341', '#fff5bb', 1.8)
    circle(c, x - 1.3, y - 1.5, r * 0.4, '#fff6ce')
  }
}
function effect(c, f) {
  const { x, y, type: kind, radius: r, color } = f,
    q = 1 - f.life / f.total
  const k = 1 - (1 - q) ** 3
  c.globalAlpha = min(1, 2.1 * (1 - q))
  if (kind === 'laurels') {
    for (let i = 0; i < 13; i++) {
      const angle = (i * TAU) / 13,
        d = (70 + (i % 3) * 32) * k
      sprite(
        c,
        'star',
        x + d * cos(angle),
        y + d * sin(angle) + q * q * 82 - q * 113,
        1.08 - q * 0.76,
        1,
        0,
        false,
        angle + q * 6
      )
    }
  } else if (kind === 'arc') {
    const dir = f.flip ? -1 : 1,
      theta = f.a,
      half = f.half
    const slide = (q - 0.55) * 0.68 * dir
    c.save()
    c.translate(x, y)
    c.rotate(theta + slide)
    const start = -half,
      end = -half + 2 * half * min(1, 0.28 + k)
    const radius = r * (0.84 + k * 0.19)
    c.beginPath()
    c.moveTo(0, 0)
    c.arc(0, 0, radius, start, end)
    c.closePath()
    c.fillStyle = color + '40'
    c.fill()
    c.beginPath()
    c.arc(0, 0, radius - 8, start, end)
    c.strokeStyle = color
    c.lineWidth = 15 * (1 - 0.7 * q)
    c.stroke()
    c.beginPath()
    c.arc(0, 0, radius - 2, start, end)
    c.strokeStyle = '#fffde9'
    c.lineWidth = 5.5 * (1 - 0.6 * q)
    c.stroke()
    c.beginPath()
    c.arc(0, 0, radius - 22, start + 0.13, end - 0.13)
    c.strokeStyle = '#fff6c691'
    c.lineWidth = 3
    c.stroke()
    // 剑光头部沿攻击弧线移动，和近战命中的半径一致。
    const edge = radius - 5
    flare(c, cos(end) * edge, sin(end) * edge, (1 - q * 0.72) * 25, '#fffcbd', end)
    const shards = half > 2 ? 6 : 3
    for (let i = 1; i <= shards; i++) {
      const angle = start + ((end - start) * i) / (shards + 1),
        d = radius - 12 - (i % 3) * 8
      flare(c, cos(angle) * d, sin(angle) * d, 6 + sin(q * PI) * 6, '#fff8ce', angle)
    }
    c.restore()
  } else if (kind === 'pop' || kind === 'boom') {
    circle(c, x, y, r * (0.18 + 0.82 * k), color + (kind === 'pop' ? '22' : '55'), color, 10 * (1 - q) + 0.1)
    circle(c, x, y, r * k * 0.86, null, '#fff7ddcd', 4 * (1 - q) + 0.1)
    if (q < 0.37) circle(c, x, y, r * (0.36 - q * 0.62), '#fff9d6aa')
    if (kind === 'boom' && ['#be8aff', '#81d7ff', '#9afaff'].includes(color))
      spell(c, x, y, r * k, k, color, color === '#9afaff')
    if (kind === 'boom' && color === '#ffae45') {
      for (let i = 0; i < 5; i++) {
        const angle = (i * TAU) / 5 + q * 0.28
        flare(c, x + cos(angle) * r * k * 0.8, y + sin(angle) * r * k * 0.8, 17, '#fff37b', angle)
      }
    }
  } else if (kind === 'spark') {
    c.save()
    c.translate(x, y)
    c.rotate(q * 3.8)
    rect(c, -f.r, -f.r * 0.6, f.r * 2, f.r * 1.25, color, 1.7)
    c.restore()
  } else if (kind === 'number' || kind === 'title') {
    const big = kind === 'title'
    const size = (f.size || 25) * (1 + max(0, 0.27 - q) * 1.5)
    type(
      c,
      f.str,
      clamp(x, big ? 58 : 12, big ? 1222 : 1268),
      max(80, y - (big ? q * 40 : 0)),
      big ? '#fff9c8' : color,
      size,
      big ? '#823527' : brown,
      big ? 6 : 3.4
    )
  } else if (kind === 'bolt') {
    let px = x,
      py = y
    for (let i = 1; i <= 5; i++) {
      const ex = x + ((f.ex - x) * i) / 5 + (i !== 5 ? sin(i * 4) * 16 : 0)
      const ey = y + ((f.ey - y) * i) / 5 + (i !== 5 ? cos(i * 5) * 18 : 0)
      segment(c, px, py, ex, ey, '#8d6cf4', 7)
      segment(c, px, py, ex, ey, '#effaff', 3)
      px = ex
      py = ey
    }
  } else if (kind === 'fall') {
    c.globalAlpha = 1
    circle(c, x, y, r, '#ffee7030', '#fffb91', 2.5)
    const u = x + 125 * (1 - q),
      v = y - 302 * (1 - q)
    segment(c, u, v, u + 26, v - 54, '#ff9c4b94', 23)
    sprite(c, 'star', u, v, 1.32, 1, 0, false, q * TAU)
  }
  c.globalAlpha = 1
}
export function paint(canvas, b, options) {
  const c = canvas.getContext('2d'),
    p = b.p
  c.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0)
  c.globalAlpha = 1
  c.clearRect(0, 0, W, H)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.save()
  if (b.shake && options.shake) c.translate(sin(b.t * 150) * b.shake, cos(b.t * 185) * b.shake)
  ambience(c, b.t, zoneOf(b.wave))
  ground(c, b)
  for (const f of b.fx)
    if (f.type === 'ghost') {
      c.globalAlpha = f.life * 1.55
      sprite(c, b.role, f.x, f.y, 1.13, f.face)
      c.globalAlpha = 1
    }
  monsters(c, b)
  projectiles(c, b)
  for (const f of b.fx) if (f.type !== 'ghost' && f.type !== 'number' && f.type !== 'title') effect(c, f)
  hero(c, b)
  hostile(c, b)
  for (const f of b.fx)
    if (
      f.type === 'title' ||
      (f.type === 'number' && (options.numbers || f.str.startsWith('−') || f.str.startsWith('+')))
    )
      effect(c, f)
  c.restore()
  if (b.red > 0 || p.hp < b.S.hp * 0.24) {
    c.globalAlpha = b.red > 0 ? min(1, b.red * 3) : 0.24 + sin(b.t * 6) * 0.16
    const grad = c.createRadialGradient(640, 360, 255, 640, 360, 713)
    grad.addColorStop(0, '#e3222700')
    grad.addColorStop(1, '#f0222bcb')
    c.fillStyle = grad
    c.fillRect(0, 0, W, H)
    c.globalAlpha = 1
  }
}

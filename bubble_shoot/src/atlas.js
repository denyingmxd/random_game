import { BX, BZ, current, mapNames } from './layout.js'
import { PI, TAU, clamp } from './art.js'

const ink = '#122e55',
  cream = '#fff',
  sky = '#55ecff',
  gold = '#ffdf36',
  red = '#ff3256'
const bases = new Map()

// Texture coordinates are always north-up, in the same X,Z metres as physics.
// The sand, ramps and cover are cached. Only moving markers need a redraw.
function floorTexture(layout) {
  if (bases.has(layout)) return bases.get(layout)
  const canvas = document.createElement('canvas')
  const k = 24
  canvas.width = BX * 2 * k
  canvas.height = BZ * 2 * k
  const c = canvas.getContext('2d')
  c.scale(k, k)
  c.translate(BX, BZ)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const candy = layout.name === mapNames[1],
    space = layout.index === 2 || layout.index === 4,
    valley = layout.index === 3
  const rect = (x, z, w, d, r, col, border = null) => {
    c.beginPath()
    c.roundRect(x - w / 2, z - d / 2, w, d, r)
    c.fillStyle = col
    c.fill()
    if (border) {
      c.lineWidth = 0.205
      c.strokeStyle = border
      c.stroke()
    }
  }
  const circle = (x, z, r, col) => {
    c.beginPath()
    c.arc(x, z, r, 0, TAU)
    c.fillStyle = col
    c.fill()
  }
  const background = c.createLinearGradient(-BX, -BZ, BX, BZ)
  background.addColorStop(0, valley ? '#c2f4d1' : space ? '#d2e4fc' : candy ? '#ffe9f0' : '#fff2c6')
  background.addColorStop(1, valley ? '#6fcec3' : space ? '#a2a1ee' : candy ? '#ffced9' : '#ffD48A')
  c.fillStyle = background
  c.fillRect(-BX, -BZ, BX * 2, BZ * 2)
  for (const s of [-1, 1]) {
    rect(s * (BX - 3), 0, 6, 24, 0.15, valley ? '#bf4738' : space ? '#52669e' : candy ? '#bd7383' : '#de9c55')
    for (let i = -5; i <= 5; i++)
      rect(
        s * (BX - 3),
        i * 1.07,
        5.7,
        1.004,
        0.047,
        valley ? '#ea885a' : space ? '#8088c3' : candy ? '#db95a4' : '#ffc575'
      )
    for (const j of [-1, 1]) {
      for (let m = 0; m < 8; m++)
        rect(
          s * (BX - 3),
          j * (6.36 + m * 0.741),
          5.7,
          0.686,
          0.02,
          valley ? '#ffcd85' : space ? '#84adeb' : candy ? '#f7adbe' : '#ffd698'
        )
      c.strokeStyle = '#fffcdf'
      c.lineWidth = 0.31
      for (let z of [8.3, 9.75]) {
        c.beginPath()
        c.moveTo(s * (BX - 3) - 1.31, j * (z + 0.66))
        c.lineTo(s * (BX - 3), j * (z - 0.32))
        c.lineTo(s * (BX - 3) + 1.31, j * (z + 0.66))
        c.stroke()
      }
    }
  }
  c.strokeStyle = '#ffffff9e'
  c.lineWidth = 0.162
  for (let x = -20; x <= 20; x += 4) {
    c.beginPath()
    c.moveTo(x, -BZ)
    c.lineTo(x, BZ)
    c.stroke()
  }
  for (let z = -20; z <= 20; z += 4) {
    c.beginPath()
    c.moveTo(6 - BX, z)
    c.lineTo(BX - 6, z)
    c.stroke()
  }
  circle(0, 0, 3.55, '#ffffffff')
  circle(0, 0, 3.27, valley ? '#ef7648' : space ? '#636cdf' : candy ? '#efa1d3' : '#74d9d8')
  circle(0, 0, 2.7, valley ? '#ffa937' : space ? '#56e7ff' : candy ? '#ffcae7' : '#90e9dd')
  // A neutral centre mark stays distinct from collectible gold stars.
  circle(0, 0, 1.94, '#fff8da65')
  for (const s of [-1, 1]) circle(0.87 * s, 0, 0.46, '#fffdf6')
  const side = valley ? '#833b54' : space ? '#364491' : candy ? '#845279' : '#446d8f',
    top = valley ? '#cf6e53' : space ? '#5f76bd' : candy ? '#c481b9' : '#71a6c3'
  for (const b of layout.obstructions) {
    const column = b.base > 0 || b.h > 3
    const w = Math.max(b.w, 0.959),
      d = Math.max(b.d, 0.96)
    const round = column || w === d ? 0.72 : 0.265
    rect(b.x, b.z + 0.28, w + 0.24, d + 0.23, round, '#613d5844')
    rect(b.x, b.z, w, d, round, b.h >= 2 ? side : top, side)
    rect(b.x, b.z - 0.22 * d, w * 0.73, d * 0.18, 0.14, '#ffffff99')
  }
  bases.set(layout, canvas)
  return canvas
}

export function mapMetrics(W, touch, big) {
  const width = touch ? (big ? 310 : 188) : big ? 430 : 202
  const x = W - width - (touch ? 27 : 33),
    y = touch ? 21 : 31,
    h = (width * BZ) / BX
  const footer = touch ? (big ? 43 : 28) : big ? 127 : 35
  return { x, y, width, h, footer }
}

export function drawMap(c, g, game, W, time, big, touch) {
  const { pill, circ, line, label, poly } = g
  const { x, y, width, h, footer } = mapMetrics(W, touch, big)
  const k = width / (2 * BX),
    x0 = x + width / 2,
    y0 = y + h / 2
  const X = (x) => x0 + x * k,
    Z = (z) => y0 + z * k
  const pl = game.player,
    selfX = X(pl.x),
    selfZ = Z(pl.z)
  const large = big && !touch
  const r = large ? 9.1 : 5.78
  const floor = floorTexture(current)
  c.save()
  pill(x - 10, y - 6, width + 20, h + footer + 10, 21, '#081e465e')
  pill(x - 8, y - 8, width + 16, h + footer + 8, 20, '#12315cf5', 3.2, cream)
  pill(
    x - 1.5,
    y - 1.5,
    width + 3,
    h + 3,
    14,
    ['#62f7ff', '#fda2ea', '#b591ff', '#ffb348', '#72efff'][game.map]
  )
  c.save()
  c.beginPath()
  c.roundRect(x, y, width, h, 13)
  c.clip()
  c.drawImage(floor, x, y, width, h)

  // View wedge, wave fronts and charging lanes all use the same projection.
  c.save()
  c.translate(selfX, selfZ)
  c.rotate(-pl.yaw)
  const far = k * (pl.zoom ? 13.4 : 11.4)
  const half = pl.zoom ? 0.424 : 0.776
  const cone = c.createRadialGradient(0, 0, 0, 0, 0, far)
  cone.addColorStop(0, '#0086ffe6')
  cone.addColorStop(1, '#00bcff26')
  c.fillStyle = cone
  c.beginPath()
  c.moveTo(0, 0)
  c.arc(0, 0, far, -PI / 2 - half, -PI / 2 + half)
  c.closePath()
  c.fill()
  for (const s of [-1, 1])
    line(0, 0, s * far * Math.sin(half), -far * Math.cos(half), '#177bf9a3', large ? 2 : 1.3)
  c.restore()
  if (game.spring.field) {
    const { point, r } = game.spring.field
    circ(X(point.x), Z(point.z), r * k, '#ff70b98c', large ? 2 : 1, '#ec3690')
  }
  if (game.spring.spec.id === 'leaf' && game.spring.active > 0)
    circ(selfX, selfZ, 2.69 * k, '#ff8f2a40', large ? 2.5 : 1.5, '#ff961b')
  for (const ring of game.rings) circ(X(ring.x), Z(ring.z), ring.r * k, null, large ? 3 : 1.7, '#ff4150')
  for (const e of game.mobs) {
    if (e.dead || e.wind <= 0) continue
    if (e.act === 'fissure')
      for (const lane of e.lanes) {
        pill(
          X(lane.x - lane.w / 2),
          Z(lane.z - lane.d / 2),
          lane.w * k,
          lane.d * k,
          0.28,
          '#ff164e66',
          1.26,
          '#ed1639'
        )
      }
    if (e.act === 'breath') {
      poly(
        [[X(e.x), Z(e.z)], ...e.fan.map((a) => [X(a.x), Z(a.z)])],
        '#ff5b2a7b',
        large ? 1.29 : 0.72,
        '#ef215a'
      )
    }
    if (e.act === 'rain')
      for (const drop of e.drops) {
        circ(X(drop.x), Z(drop.z), drop.r * k, '#ff256a59', large ? 2 : 1.37, '#f91c51')
      }
    if (e.act === 'laser')
      for (const { start, end } of e.beams) {
        line(X(start.x), Z(start.z), X(end.x), Z(end.z), '#eb2657de', large ? 3.69 : 1.91)
      }
    if (!['jump', 'rush'].includes(e.act)) continue
    const a = X(e.x),
      b = Z(e.z)
    line(a, b, X(e.x + e.ax * e.range), Z(e.z + e.az * e.range), '#fc154d89', Math.max(4, e.r * k * 1.28))
  }
  if (large)
    for (const b of game.projectiles) {
      if (b.friendly) continue
      const x = X(b.x),
        z = Z(b.z)
      line(x, z, x - b.dir.x * 7, z - b.dir.z * 7, '#f76a43ab', 3)
      circ(x, z, 2.66, '#ff7800', 1, '#fcead8')
    }
  c.restore()
  function health(x, y, r, cd = 0) {
    const avail = cd <= 0
    pill(
      x - r,
      y - r,
      r * 2,
      r * 2,
      r * 0.47,
      avail ? '#00ae7c' : '#969cad',
      avail ? 1.5 : 1,
      avail ? '#ffffff' : '#d7dce2'
    )
    if (avail || !large) {
      const col = avail ? cream : '#d7dce2'
      line(x - r * 0.503, y, x + r * 0.503, y, col, r * 0.35)
      line(x, y - r * 0.503, x, y + r * 0.503, col, r * 0.35)
    } else label(Math.ceil(cd), x, y, 13.4, cream)
  }
  function spring(x, y, r) {
    circ(x, y, r, gold, 1.47, '#915720')
    for (const d of [-1, 1]) {
      const dy = y + r * 0.229 * d
      line(x - r * 0.456, dy + r * 0.144, x, dy - r * 0.162, ink, r * 0.225)
      line(x, dy - r * 0.162, x + r * 0.456, dy + r * 0.144, ink, r * 0.225)
    }
  }
  for (const it of game.items) health(X(it.x), Z(it.z), r * (it.cd && !large ? 0.882 : 1.218), it.cd)
  for (const [x, z] of current.springs) spring(X(x), Z(z), r * 1.16)
  function gate(x, y, r) {
    circ(x, y, r, '#8b28de', 1.6, cream)
    circ(x, y, r * 0.54, null, 1.71, '#c4ffff')
    circ(x, y, r * 0.245, '#f9a2ff')
  }
  function zone(x, y, r) {
    circ(x, y, r, '#2674f75c', large ? 2.28 : 1.5, '#105be8')
    circ(x, y, r * 0.741, null, large ? 1.96 : 1.31, '#c0faff')
  }
  for (const [x, z] of current.gates) gate(X(x), Z(z), r * 1.305)
  const trial = game.trial
  if (trial && !trial.done) {
    if (trial.stars)
      for (const s of trial.stars)
        if (!s.taken) {
          const x = X(s.x),
            y = Z(s.z)
          circ(x, y, r * (1.72 + 0.288 * Math.sin(time * 6)), '#ffed729c', 1.328, '#ffc916')
          g.badge(x, y, r * 1.356)
        }
    if (trial.index === 1) zone(X(trial.x), Z(trial.z), trial.r * k)
  }
  function enemy(x, y, r, type) {
    if (type === 5) {
      poly(
        [
          [x - r, y - r * 0.79],
          [x, y - 1.23 * r],
          [x + r, y - 0.79 * r],
          [x + 0.92 * r, y + 0.37 * r],
          [x, y + 1.375 * r],
          [x - 0.92 * r, y + 0.37 * r],
        ],
        '#8225d4',
        1.74,
        cream
      )
      line(x, y - r * 0.491, x, y + r * 0.469, cream, 1.92)
    } else if (type === 4) {
      circ(x, y, r, '#fff2fbaf', 1.77, '#ef4774')
      circ(x, y, r * 0.43, '#f04e67')
    } else if (type === 3) {
      c.save()
      c.translate(x, y)
      c.scale(r, r)
      circ(0, 0, 1.32, '#c41b44', 0.21, cream)
      poly(
        [
          [-0.974, -0.634],
          [-0.51, -0.186],
          [0, -0.953],
          [0.51, -0.186],
          [0.974, -0.634],
          [0.73, 0.515],
          [-0.73, 0.515],
        ],
        gold,
        0.083,
        '#98223c'
      )
      line(-0.58, 0.786, 0.58, 0.786, cream, 0.166)
      c.restore()
    } else if (type === 1) {
      poly(
        [
          [x, y - r * 1.31],
          [x + r * 1.1, y],
          [x, y + r * 1.31],
          [x - r * 1.1, y],
        ],
        '#ff7136',
        1.47,
        cream
      )
      circ(x, y, r * 0.364, '#aa1d3e')
    } else if (type === 2) {
      pill(x - r, y - r, 2 * r, 2 * r, 0.36 * r, '#b63391', 1.68, cream)
      line(x - r * 0.45, y, x + r * 0.45, y, cream, r * 0.31)
    } else {
      circ(x, y, r, '#ff3553', 1.66, cream)
      circ(x, y, r * 0.409, '#bd143e')
    }
  }
  for (const e of game.mobs) {
    if (e.dead) continue
    const x = X(e.x),
      z = Z(e.z),
      rr = e.type === 3 || e.elite || e.guard ? r * 1.48 : r
    if (e.guard && game.guarding && game.boss) {
      line(x, z, X(game.boss.x), Z(game.boss.z), '#8d26cf', large ? 3 : 1.86)
      circ(x, z, rr * 1.514, '#c66eff88', 1.83, '#8b16cc')
    }
    if (e.wind > 0 || e.charge > 0 || e.type === 3)
      circ(x, z, rr * (1.57 + 0.217 * Math.sin(time * 14)), '#ff274431', 1.632, red)
    if (e.elite) circ(x, z, rr * 1.65, '#ffdc339c', 2.48, '#ffda24')
    enemy(x, z, rr, e.wait > 0 ? 4 : e.elite ? 3 : e.guard ? 5 : e.type)
  }
  function player(x, y, s, a) {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    c.scale(s, s)
    circ(0, 0, 0.96, '#0075ff', 0.195, ink)
    poly(
      [
        [0, -1.322],
        [-0.796, 0.872],
        [0, 0.474],
        [0.796, 0.872],
      ],
      cream,
      0.147,
      ink
    )
    poly(
      [
        [0, -0.815],
        [-0.31, 0.233],
        [0, 0.104],
        [0.31, 0.233],
      ],
      sky
    )
    c.restore()
  }
  const pulse = 0.48 + 0.19 * Math.sin(time * 5)
  circ(selfX, selfZ, r * (2.01 + pulse * 0.556), '#0085ff2e', 1.46, '#0074ff88')
  player(selfX, selfZ, large ? 13.5 : 8.5, -pl.yaw)
  // A nearby marker can sit directly under the player arrow. Preserve its
  // true position and show the direction of contact around the blue ring.
  for (const mob of game.mobs) {
    if (mob.dead || mob.wait > 0) continue
    const dx = X(mob.x) - selfX,
      dy = Z(mob.z) - selfZ
    if (Math.hypot(dx, dy) > r * 2.18) continue
    const side = Math.atan2(dy, dx)
    circ(selfX, selfZ, r * 2.41, null, 5.4, ink, side - 0.34, side + 0.34)
    circ(selfX, selfZ, r * 2.41, null, 3.16, red, side - 0.34, side + 0.34)
  }
  if (large) {
    const sign = selfZ > y + 50 ? -1 : 1
    label(
      '我',
      clamp(selfX, x + 11, x + width - 11),
      selfZ + sign * 29,
      15.7,
      cream,
      2.6,
      'center',
      '#045abc'
    )
  }
  const center = y + h + (large ? 22 : touch ? 14 : 17.5)
  label(current.name, x + 8, center, large ? 20 : 16, cream, 0, 'left')
  label(
    touch ? (big ? '轻触缩小' : '轻触放大') : big ? 'Tab 缩小' : 'Tab 放大',
    x + width - 7,
    center,
    large ? 18 : 15,
    sky,
    0,
    'right'
  )
  if (large) {
    line(x + 8, center + 17, x + width - 8, center + 17, '#ffffff47', 1.3)
    const names = [
      '自己',
      ...game.campaign.enemies.slice(0, 3).map((e) => e.name),
      '首领',
      '生成中',
      '补给站',
      '跳板',
      '传送门',
      '金星',
      '守护圈',
      game.finalWave && game.settings.level ? '紫色护卫' : '金冠精英',
    ]
    for (let i = 0; i < names.length; i++) {
      const xx = x + 18 + ((i % 4) * width) / 4,
        yy = center + 33 + Math.floor(i / 4) * 27
      if (i === 0) player(xx, yy, 7.8, 0)
      else if (i === 8) gate(xx, yy, 9.06)
      else if (i === 9) g.badge(xx, yy, 10.1)
      else if (i === 10) zone(xx, yy, 9.12)
      else if (i === 11 && game.finalWave && game.settings.level) enemy(xx, yy, 9.12, 5)
      else if (i === 11) {
        circ(xx, yy, 12.1, gold, 1.21, cream)
        enemy(xx, yy, 6.9, 3)
      } else if (i === 6) health(xx, yy, 8.52)
      else if (i === 7) spring(xx, yy, 9.08)
      else enemy(xx, yy, 7.65, i - 1)
      label(names[i], xx + 17, yy, 16.8, cream, 0, 'left')
    }
  }
  c.restore()
  return x - 8
}

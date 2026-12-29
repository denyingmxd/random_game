import { W, H, TAU, STAGES, clamp } from './data.js'
const { sin, cos, abs, PI } = Math
export function makeBoss(g) {
  const s = g.stage,
    spec = STAGES[s],
    hp = spec.hp
  return {
    id: ++g.serial,
    x: W / 2,
    y: -185,
    w: spec.width,
    t: 0,
    time: 0,
    fx: 0,
    phase: 1,
    hp,
    hpMax: hp,
    burst: 0,
    at: 0,
    salvo: 0,
    volley: 0,
    extra: 1.3,
    cycle: 0,
    sweep: 0,
    missiles: 0,
    charge: 0,
    parts: [-1, 1].map((d) => ({
      d,
      x: W / 2 + d * spec.part[0] * spec.width,
      y: -150,
      hp: hp * 0.121,
      hpMax: hp * 0.121,
      fx: 0,
    })),
  }
}
export function positionParts(g, b) {
  const [dx, dy] = STAGES[g.stage].part
  for (const p of b.parts) {
    p.x = b.x + p.d * dx * b.w
    p.y = b.y + dy * b.w
  }
}
export function bossContact(b, x, y, shotR) {
  const a = x - b.x,
    z = y - b.y,
    w = b.w
  if (abs(a) > w * 0.51 + shotR || abs(z) > w * 0.39 + shotR) return null
  for (const p of b.parts) {
    if (p.hp > 0 && Math.hypot(x - p.x, y - p.y) <= w * 0.096 + shotR) return p
  }
  if ((a / (w * 0.18 + shotR)) ** 2 + (z / (w * 0.218 + shotR)) ** 2 < 1) return b
  if ((a / (w * 0.448 + shotR)) ** 2 + (z / (w * 0.084 + shotR)) ** 2 < 1) return 'wing'
  return null
}
export function hurtBoss(g, b, hit, amount) {
  if (b.hp <= 0 || b.t < 1.7) return
  let n = amount
  if (hit === b) {
    n *= 1.08 + 0.16 * b.parts.filter((a) => a.hp <= 0).length
  } else if (hit === 'wing') n *= 0.64
  else if (hit.hp > 0) {
    hit.hp -= amount
    hit.fx = 0.048
    n *= 0.84
    if (hit.hp <= 0) {
      hit.hp = 0
      g.run.parts++
      g.score(900)
      g.fx('blast', hit.x, hit.y, 43)
      g.sound('boom')
      g.fx('text', hit.x, hit.y, '副炮击破', '#ffe387')
      g.gain(10)
      g.drop(hit.x, hit.y, g.run.hp <= 2 ? 'h' : 'p')
    }
  }
  b.hp = Math.max(0, b.hp - n)
  b.fx = 0.032
  if (!b.hp) {
    g.winBoss(b)
    return
  }
  if (b.phase === 1 && b.hp <= b.hpMax * 0.5) {
    b.phase = 2
    b.charge = 0.95
    b.at = 0.93
    b.extra = 1.6
    g.dispel()
    g.sound('alert')
    g.fx('pulse', b.x, b.y, 244, '#ff6f68')
    g.banner = g.stage === 4 ? '天凰 · 涅槃' : '核心过载'
    g.bannerFor = 1.32
  }
}
function feathers(g, b, n, span, speed, theta = 0, kind = 0, y = 0) {
  g.fan(b.x, b.y + y, theta, n, span, speed, kind)
}
function aimed(g, b, n, speed, spread = 0.32, off = 0) {
  g.fan(b.x, b.y, g.aim(b.x, b.y) + off, n, spread, speed, 1)
}
export function tickBoss(g, dt) {
  const b = g.boss,
    s = g.stage,
    k = b.phase === 2,
    t = (b.t += dt),
    r = g.mode.rate
  b.fx = Math.max(0, b.fx - dt)
  for (const p of b.parts) p.fx = Math.max(0, p.fx - dt)
  if (t < 1.8) {
    b.y = -185 + (340 + s * 5) * (1 - (1 - t / 1.8) ** 2.6)
    positionParts(g, b)
    return
  }
  let m = (b.time += dt),
    amp = (W - b.w) * 0.41
  const dive = s === 2 && k ? Math.max(0, sin(m * 0.93 - 1)) ** 7 : 0
  b.x = W / 2 + amp * (0.76 * sin(m * (0.73 + 0.054 * s)) + 0.24 * sin(m * 1.32))
  b.y = 155 + s * 5 + sin(m * 1.21) * 24 + dive * 140
  positionParts(g, b)
  if (b.charge > 0) {
    b.charge = Math.max(0, b.charge - dt)
    return
  }
  b.at -= dt * r
  b.extra -= dt * r
  b.sweep += dt
  if (b.at <= 0) {
    const i = b.salvo++
    switch (s) {
      case 0:
        if (i % 4 === 3) {
          aimed(g, b, k ? 5 : 3, 212, 0.62)
          b.at = 1.35
        } else {
          feathers(g, b, k ? 9 : 7, 1.92, k ? 177 : 150, sin(m * 2) * 0.28, i % 2)
          b.at = k ? 0.82 : 1.1
        }
        break
      case 1:
        if (i % 5 < 3) {
          aimed(g, b, 5, 207, 0.87, ((i % 5) - 1) * 0.168)
          b.at = k ? 0.44 : 0.59
        } else {
          feathers(g, b, k ? 12 : 10, 2.58, 187, i % 2 === 0 ? 0.11 : -0.11)
          b.at = 1.45
        }
        break
      case 2:
        if (i % 7 < 5) {
          feathers(g, b, 5, 1.65, 217, ((i % 7) - 2) * 0.186, 2)
          b.at = k ? 0.29 : 0.39
        } else {
          aimed(g, b, 7, 205, 1.58)
          b.at = 1.33
        }
        break
      case 3:
        if (i % 16 < 13) {
          let theta = i * (k ? 0.174 : 0.151)
          for (let j = 0; j < 6; j++) g.red(b.x, b.y, theta + (j * TAU) / 6, k ? 184 : 164, i % 2)
          b.at = k ? 0.145 : 0.181
        } else {
          aimed(g, b, 5, 242, 0.94)
          b.at = i % 16 === 15 ? 1.25 : 0.62
        }
        break
      case 4:
        if (i % 18 < 9) {
          const w = i % 18
          for (let d of [-1, 1])
            g.fan(
              b.x + d * 42,
              b.y + 29,
              d * (1.48 - w * 0.154),
              3,
              0.76,
              k ? 211 : 180,
              w % 3 === 2 ? 2 : 0
            )
          b.at = k ? 0.169 : 0.225
        } else if (i % 18 < 15) {
          aimed(g, b, k ? 5 : 3, 230, 0.94, sin(i * 2) * 0.15)
          b.at = k ? 0.31 : 0.38
        } else {
          feathers(g, b, k ? 15 : 12, 2.94, 189, 0.11 * cos(m * 2), 1)
          b.at = 1.03
        }
        break
    }
    if (b.at > 0.5) g.sound('fire')
  }
  if (b.extra <= 0) {
    const i = b.cycle++
    for (const p of b.parts)
      if (p.hp > 0) {
        if (s === 0) g.fan(p.x, p.y, g.aim(p.x, p.y), k ? 3 : 2, 0.29, 193, 1)
        if (s === 1) {
          if (i % 2 === 0 || k) g.line(p.x, p.y, 0.86, 0.52, 23)
          else g.fan(p.x, p.y, 0, 5, 1.55, 181, 2)
        }
        if (s === 2) {
          if (i % 2 === 0) g.line(p.x, p.y, 0.98, 0.68, 29)
          else g.fan(p.x, p.y, g.aim(p.x, p.y), k ? 5 : 4, 0.79, 225, 1)
        }
        if (s === 3) g.fan(p.x, p.y, g.aim(p.x, p.y), k ? 4 : 3, 0.69, 216, 2)
        if (s === 4) {
          if (i % 3 === 1) g.line(p.x, p.y, 0.98, 0.72, 26)
          else g.fan(p.x, p.y, g.aim(p.x, p.y), k ? 5 : 3, 1.34, 205, 1)
        }
      }
    if (s === 3 || (s === 4 && k)) {
      if (i % 2 === 0) g.zone(g.p.x, g.p.y, 55, 1.16)
      else if (s === 4) {
        for (let d of [-1, 1]) g.zone(clamp(g.p.x + 106 * d, 46, W - 46), g.p.y, 45, 1.05)
      }
    }
    if (s === 1 && k && i % 2 === 1) g.line(clamp(g.p.x, 24, W - 24), 0, 1.06, 0.4, 19)
    if (s === 2 && i % 2 === 1) g.line(b.x, b.y, 1, 0.61, 23)
    b.extra = [2.5, 2.4, 2.17, 2.3, 2.03][s] * (k ? 0.82 : 1)
  }
  // 久攻不下时投放补给，避免火力不足导致僵局。
  if (b.sweep > 16) {
    b.sweep = 0
    g.drop(b.x, b.y + 60, g.run.hp <= 2 ? 'h' : g.run.bombs < 2 ? 'b' : 'p')
  }
}

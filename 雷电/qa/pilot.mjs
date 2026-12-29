import { initial, nextStage, offer, STEP, STAGES, W, H } from '../src/data.js'
import { Battle } from '../src/combat.js'
import { pathToFileURL } from 'node:url'
const { sin, abs, max, min, hypot } = Math
// 控制器只能读取战场的位置和速度，输出鼠标目的地与按键，不修改对局。
export function fly(g, behaviour = 'safe', seed = 0) {
  const { p, run: r, boss: b, elapsed: t, foes, items, bullets, hazards } = g
  if (behaviour === 'still') return {}
  const phase = seed * 0.73
  let x = 320 + sin(t * 1.5 + phase) * 202,
    y = H - 136 + 48 * sin(t * 0.91 + phase)
  if (behaviour === 'loop') return { to: { x, y } }
  if (b) x = b.x + sin(t * 1.69 + phase) * 56
  else {
    let a = foes.filter((e) => !e.dead && e.y > 5 && e.y < p.y - 45)
    let best = Infinity
    for (const e of a) {
      const d = abs(e.x - p.x) + 0.38 * (p.y - e.y) - (e.supply ? 104 : 0)
      if (d < best) {
        x = e.x
        best = d
      }
    }
  }
  for (const i of items)
    if (i.y > 350 && abs(i.x - p.x) < 275 && !i.seek) {
      x = i.x
      y = Math.min(731, i.y + 90)
      break
    }
  if (behaviour === 'aim') return { to: { x, y } }
  let best = 1e9,
    pt,
    need = false
  const hard = behaviour === 'ace'
  for (let i = -4; i <= 4; i++)
    for (let j = -2; j <= 2; j++) {
      let ax = p.x + 33 * i,
        ay = p.y + j * 34
      if (ax < 27 || ax > W - 27 || ay < 465 || ay > H - 40) continue
      let score = abs(ax - x) * 0.64 + abs(ay - y) * 0.33 + hypot(33 * i, 34 * j) * 0.16
      for (const a of bullets) {
        if (a.y < ay - 183 || a.y > ay + 94 || abs(a.x - ax) > 153) continue
        let u = ax - a.x,
          v = ay - a.y
        let t = min(hard ? 0.43 : 0.27, max(0.01, (u * a.vx + v * a.vy) / (a.vx * a.vx + a.vy * a.vy)))
        let d = (u - t * a.vx) ** 2 + (v - t * a.vy) ** 2
        if (d < 15 * 15) score += 1560
        else if (d < 31 * 31) score += 100
        if (!i && !j && d < 12 * 12 && t < 0.12) need = true
      }
      for (const h of hazards) {
        if (h.t < -0.45) continue
        let dist = h.kind === 'zone' ? hypot(ax - h.x, ay - h.y) : abs(ax - h.x)
        if (dist < 20 + h.r) score += 2900
        if (!i && !j && dist < h.r + 6 && h.t > -0.12) need = true
      }
      for (const e of foes) if (abs(e.x - ax) < 34 && abs(e.y - ay) < 75) score += 340
      if (score < best) {
        best = score
        pt = { x: ax, y: ay }
      }
    }
  const bomb = ((hard && need) || (r.hp <= 2 && need)) && p.inv <= 0 && r.bombs > 0 && g.bomb <= 0
  return { to: pt || { x, y }, bomb }
}
export function trial(mode, jet, behaviour, seed = 0) {
  let run = initial(jet, mode),
    records = []
  for (let n = 0; n < 5; n++) {
    let g = new Battle(run),
      choice = {},
      rate = { still: 20, loop: 10, aim: 15, safe: 16, ace: 7 }[behaviour]
    for (let k = 0; k < 120 * 155 && !['lost', 'clear'].includes(g.status); k++) {
      if (k % rate === 0) choice = fly(g, behaviour, seed)
      g.advance(STEP, choice)
      if (choice.bomb) choice.bomb = false
    }
    const r = g.run
    let record = {
      status: g.status,
      t: Math.round(g.elapsed - STAGES[n].time - 4),
      hp: r.hp,
      hits: r.hit - run.hit,
      defeated: g.kills,
      power: r.power,
      score: r.score,
      used: g.used,
      parts: r.parts - run.parts,
      graze: r.graze - run.graze,
      mods: r.mods.join('/'),
    }
    records.push(record)
    if (g.status !== 'clear' || n >= 4) break
    let ids = offer(n, r.mods)
    const pick = seed === 0 ? 0 : [seed % 3, seed % 3, Math.floor(seed / 2) % 3, 2][n]
    run = nextStage(r, ids[pick])
  }
  return records
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const mode of [0, 1, 2])
    for (const behaviour of ['still', 'loop', 'aim', 'safe', 'ace'])
      for (const jet of [0, 1, 2]) {
        let a = trial(mode, jet, behaviour)
        console.log(
          mode,
          behaviour,
          jet,
          a.at(-1).status === 'clear' ? 'WIN' : 'L' + a.length,
          a
            .map((x) => x.hp + 'h/' + x.hits + 'x/' + x.t + 's/' + x.defeated + 'k/' + x.parts + 'p')
            .join(' ')
        )
      }
}

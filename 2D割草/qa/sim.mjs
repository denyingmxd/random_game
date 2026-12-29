import { Battle, STEP } from '../src/battle.js'
import { createRun, learn, canBuy, purchase, meal, proceed, reroll } from '../src/run.js'
import { stats, ID_LIST } from '../src/data.js'
import { pathToFileURL } from 'node:url'

export function direction(b, strategy) {
  const u = b.command,
    p = b.p
  if (strategy === 'idle') {
    u.x = u.y = 0
    return
  }
  let x = 640 + 405 * Math.cos(b.t * 0.61),
    y = 367 + 190 * Math.sin(b.t * 0.61)
  const close = b.closest(p.x, p.y)
  if (close) {
    const dist = Math.hypot(close.x - p.x, close.y - p.y)
    if (
      (strategy !== 'circle' && b.role === 'blade' && dist > 114) ||
      (b.next === b.schedule.length && b.mob.length < 5 && dist > b.S.range * 0.86)
    ) {
      x = close.x
      y = close.y
    } else if (strategy === 'avoid' && dist < 110) {
      x = p.x * 2 - close.x
      y = p.y * 2 - close.y
    }
  }
  u.x = Math.abs(x - p.x) > 14 ? Math.sign(x - p.x) : 0
  u.y = Math.abs(y - p.y) > 14 ? Math.sign(y - p.y) : 0
  if (
    strategy === 'avoid' &&
    b.dashCd <= 0 &&
    ((close && Math.hypot(close.x - p.x, close.y - p.y) < 60) ||
      b.danger.some((q) => (q.x - p.x) ** 2 + (q.y - p.y) ** 2 < 52 ** 2))
  )
    b.dash()
}
export function shop(r, first = false) {
  const favorites = [
    'ranger',
    'edge',
    'double',
    'pin',
    'fury',
    'nova',
    'fast',
    'strong',
    'orbit',
    'friend',
    'drain',
    'regen',
    'storm',
    'crit',
    'heart',
  ]
  const gear = [
    'sword',
    'bow',
    'staff',
    'fang',
    'glove',
    'stone',
    'leaf',
    'charm',
    'bee',
    'vest',
    'fruit',
    'glass',
    'mine',
    'clock',
  ]
  const s = r.shop
  const top = first ? s.choices[0] : favorites.find((id) => s.choices.includes(id)) || s.choices[0]
  learn(r, top)
  if (r.hp < stats(r).hp * 0.7) meal(r)
  for (let j = 0; j < 3; j++) {
    const pick = first ? s.stock : gear
    let b = false
    for (const item of pick) {
      const i = s.stock.indexOf(item)
      if (i >= 0 && !canBuy(r, i)) b = purchase(r, i) || b
    }
    if (!first && !b && r.coins >= 44 && j < 2) {
      reroll(r)
      continue
    }
    if (!b) break
  }
  proceed(r)
}
export function simulate(role, seed, strategy = 'normal', first = false, details = false) {
  let r = createRun(role, seed),
    end,
    lowest = 1,
    steps = 0,
    loss = 0
  let rows = []
  for (let wave = 1; wave <= 20; wave++) {
    let b = new Battle(r, { effects: false })
    const start = r.hp
    for (let i = 0; i < 60 * 155 && b.state === 'fight'; i++) {
      if (i % 9 === 0) direction(b, strategy)
      b.step(STEP)
      steps++
      lowest = Math.min(lowest, b.p.hp / b.S.hp)
    }
    if (b.state === 'fight')
      throw Error(
        'stuck ' + [role, b.wave, b.ko, b.count, b.mob.map((e) => [e.kind, Math.round(e.hp)]), b.p.x, b.p.y]
      )
    const hp = b.p.hp
    loss += Math.max(0, start - hp)
    rows.push([wave, b.ko, Math.round(b.t), b.S.dmg, b.S.hp, start, hp, b.run.coins])
    end = b.state
    r = b.run
    if (end !== 'camp') break
    shop(r, first)
  }
  if (details)
    console.log(
      role,
      'wave ko t atk max start end gold\n' +
        rows.map((row) => row.map((x) => String(x).padStart(3)).join(' ')).join('\n'),
      r.gear,
      r.skills
    )
  return {
    cleared: end === 'victory' ? 20 : r.wave - 1,
    time: Math.round(steps / 60),
    lowest: Math.round(lowest * 100),
    loss,
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const count = Number(process.argv[2] || 3)
  for (const role of ID_LIST) {
    for (const strategy of ['idle', 'circle', 'normal', 'avoid']) {
      const sample = []
      for (let i = 0; i < count; i++)
        sample.push(
          simulate(
            role,
            1315 + 2345 * i,
            strategy,
            !!(i % 2),
            !!process.argv[3] && i === 0 && strategy === 'normal'
          )
        )
      console.log(
        role.padEnd(6) + strategy.padEnd(8),
        sample.map((r) => [r.cleared, r.time, r.lowest, r.loss].join('/')).join('  ')
      )
    }
  }
}

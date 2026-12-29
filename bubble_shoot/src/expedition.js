import { V } from './art.js'
import { current } from './layout.js'

// Side goals never add an enemy to the clear condition or hold a stage open.
// The checkpoint, score and shield all describe the same instant in the run.
export const bonusScore = 750,
  bonusShield = 35
export const trials = [
  { name: '追星之旅', hint: '收集 3 颗金星', icon: 'star' },
  { name: '守护灯塔', hint: '在蓝圈内累计停留 6 秒', icon: 'shield' },
  { name: '金冠猎手', hint: '限时击败金冠精英', icon: 'cup' },
]
export const medalCount = (mask) => trials.reduce((n, _, i) => n + ((mask >> i) & 1), 0)
export function startTrial(game) {
  const index = game.wave - 2
  if (!trials[index]) return null
  const trial = { ...trials[index], index, done: false, failed: false, progress: 0 }
  if (index === 0) trial.stars = current.stars.map(([x, z]) => ({ x, z, taken: false }))
  if (index === 1) Object.assign(trial, { x: current.zone[0], z: current.zone[1], r: 3.35, inside: false })
  if (index === 2) Object.assign(trial, { remaining: [21, 16, 13][game.settings.level], target: null })
  return trial
}
export function markElite(game, e) {
  const trial = game.trial
  if (trial?.index !== 2 || trial.target || e.type !== 2) return
  trial.target = e
  e.elite = true
  e.name = '金冠' + e.name
  e.maxHp = e.hp = Math.round(e.hp * 2.15)
  e.speed *= 1.18
  e.reward += 190
  e.salvo = 3.8
  e.visible = Infinity
}
export function trialText(trial) {
  if (trial.done) return '挑战完成  ·  护盾 +' + bonusShield
  if (trial.failed) return '挑战超时  ·  继续清场'
  switch (trial.index) {
    case 0:
      return '收集金星   ' + trial.progress + ' / 3'
    case 1:
      return (trial.inside ? '守住蓝圈   ' : '进入蓝圈   ') + trial.progress.toFixed(1) + ' / 6 秒'
    case 2:
      return '击败金冠精英   ' + Math.ceil(trial.remaining) + ' 秒'
  }
}
export function updateTrial(game, dt) {
  const t = game.trial,
    p = game.player
  if (!t || t.done || t.failed || game.lull >= 0 || game.phase !== 'battle') return
  if (t.index === 0) {
    for (const star of t.stars) {
      if (!star.taken && Math.hypot(p.x - star.x, p.z - star.z) < 1.59 && p.y < 2.8) {
        star.taken = true
        game.emit('star', { point: new V(star.x, 1.35, star.z), count: ++t.progress })
      }
    }
    if (t.progress < 3) return
  } else if (t.index === 1) {
    t.inside = Math.hypot(p.x - t.x, p.z - t.z) < t.r && p.y < 2.45
    if (t.inside) t.progress = Math.min(6, t.progress + dt)
    if (t.progress < 6 - 1e-7) return
    t.progress = 6
  } else {
    if (!t.target || t.target.wait > 0) return
    if (!t.target.dead) {
      t.remaining = Math.max(0, t.remaining - dt)
      if (t.remaining <= 0) t.failed = true
      return
    }
  }
  t.done = true
  game.medals |= 1 << t.index
  game.score += bonusScore
  p.shield += bonusShield
  game.emit('bonus', { name: t.name, point: new V(p.x, p.y + 0.81, p.z) })
}

// Preserve the current aim and momentum through the paired gates. Require
// a fresh entry after the cooldown, even if the pilot never left the exit.
export function travel(game, dt) {
  const p = game.player
  p.gateCD = Math.max(0, p.gateCD - dt)
  const near = current.gates.findIndex(([x, z]) => Math.hypot(p.x - x, p.z - z) < 1.47)
  if (near < 0) {
    p.onGate = false
    return
  }
  if (p.onGate || p.y > 1.88 || game.lull >= 0) return
  p.onGate = true
  if (p.gateCD > 0) return
  const from = new V(p.x, 1, p.z)
  const [x, z] = current.gates[1 - near]
  p.x = x
  p.z = z
  p.gateCD = 2
  p.iframe = Math.max(0.86, p.iframe)
  game.reach = 0.33
  for (const e of game.mobs) e.pathCD = 0
  game.emit('gate', { from, point: new V(x, 1, z) })
}

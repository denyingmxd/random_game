import { V } from './art.js'
import { scenery } from './camera.js'
import { terrain } from './layout.js'

// All pads still launch the player every time. Their extra effect has one
// shared cooldown per stage so the player can chain jumps without farming it.
export const springDelay = 11
export const tricks = [
  {
    id: 'tide',
    name: '浪花重击',
    tip: '落地时炸出水花，震退周围敌人',
    color: 0x26efff,
    ink: '#62f6ff',
    icon: 'wave',
  },
  {
    id: 'candy',
    name: '糖浆陷阱',
    tip: '落地留下糖浆，减速并持续伤害敌人',
    color: 0xff69bf,
    ink: '#ffb2e3',
    icon: 'drop',
  },
  {
    id: 'star',
    name: '流星齐射',
    tip: '升空时自动发射 5 颗追踪星弹',
    color: 0xc09fff,
    ink: '#dcc6ff',
    icon: 'star',
  },
  {
    id: 'leaf',
    name: '枫叶护阵',
    tip: '4 秒内把飞来的水弹弹回敌人',
    color: 0xff9d1c,
    ink: '#ffda6a',
    icon: 'shield',
  },
  {
    id: 'floe',
    name: '冰封脉冲',
    tip: '起跳时冻住 13 米内的敌人，首领会更快解冻',
    color: 0x87faff,
    ink: '#a0faff',
    icon: 'ice',
  },
]
export function springState(index) {
  return { spec: tricks[index], cd: 0, onLand: false, active: 0, field: null, shots: 0, shotCD: 0 }
}
export function launch(g) {
  const s = g.spring
  if (s.cd > 0 || g.lull >= 0) return
  s.cd = springDelay
  s.shotCD = 0
  if (s.spec.id === 'tide' || s.spec.id === 'candy') s.onLand = true
  else if (s.spec.id === 'star') {
    s.active = 1.52
    s.shots = 5
  } else if (s.spec.id === 'leaf') s.active = 4
  else if (s.spec.id === 'floe') {
    s.active = 2.65
    for (const e of g.mobs)
      if (!e.dead && e.wait <= 0 && Math.hypot(e.x - g.player.x, e.z - g.player.z) <= 13) {
        e.ice = e.type === 3 ? 0.97 : s.active
        e.visible = Math.max(e.visible, 2.72)
      }
    g.emit('freeze', { point: new V(g.player.x, g.player.y + 0.18, g.player.z) })
  }
  g.emit('trick', s.spec)
}
export function landTrick(g) {
  const s = g.spring,
    p = g.player
  if (!s.onLand) return
  s.onLand = false
  if (g.lull >= 0) return
  const point = new V(p.x, p.y + 0.23, p.z)
  if (s.spec.id === 'tide') {
    g.explode(point, 101, 6.7, null, false)
    g.emit('tide', { point })
  } else {
    s.field = { point, r: 5.37, tick: 0 }
    s.active = 5.3
    g.emit('pool', { point })
  }
}
function nearby(g, pos) {
  let best = null,
    length = Infinity
  for (const e of g.mobs) {
    if (e.dead || e.wait > 0) continue
    const d = Math.hypot(e.x - pos.x, e.z - pos.z, e.y - pos.y)
    if (d < length) {
      length = d
      best = e
    }
  }
  return best
}
export function returnShot(g, b) {
  const s = g.spring
  if (b.friendly || s.spec.id !== 'leaf' || s.active <= 0) return
  const p = g.player
  if (Math.hypot(b.x - p.x, b.y - p.y - 1.01, b.z - p.z) > 2.69) return
  const target = nearby(g, b)
  if (!target) return
  Object.assign(b, {
    friendly: true,
    target,
    speed: 26,
    damage: 36,
    color: 0xffc12e,
    life: 2.4,
    turn: 0,
    r: 0.224,
  })
  g.emit('reflect', { point: new V(b.x, b.y, b.z) })
}
export function tickTrick(g, dt) {
  const s = g.spring
  s.cd = Math.max(0, s.cd - dt)
  if (!s.active) return
  s.active = Math.max(0, s.active - dt)
  if (s.active < 1e-7 || g.lull >= 0) {
    s.active = 0
    s.field = null
    s.shots = 0
    return
  }
  if (s.shots) {
    s.shotCD -= dt
    if (s.shotCD > 0) return
    const a = g.origin(),
      e = nearby(g, a)
    if (!e) return
    const t = s.shots * 2.366
    a.x += Math.sin(t) * 0.71
    a.z += Math.cos(t) * 0.71
    g.projectiles.push({
      x: a.x,
      y: a.y,
      z: a.z,
      dir: new V(0, 1, 0),
      speed: 30,
      life: 2.52,
      r: 0.204,
      friendly: true,
      target: e,
      damage: 31,
      color: 0x9f6cff,
      orb: false,
      id: g.id++,
      age: 0,
    })
    s.shotCD = 0.17
    s.shots--
  }
  if (!s.field) return
  const field = s.field,
    a = field.point
  field.tick -= dt
  if (field.tick > 0) return
  field.tick += 0.48
  for (const e of g.mobs) {
    if (e.dead || e.wait > 0 || Math.abs(terrain(e.x, e.z) + 0.23 - a.y) > 1.42) continue
    const dir = new V(e.x - a.x, 0.13, e.z - a.z)
    const d = dir.length()
    if (d > field.r + e.r * 0.38 || scenery(a, dir.normalize(), d) < d - 0.06) continue
    e.sticky = 0.632
    g.damage(e, 11, false, null, new V(e.x, e.y, e.z), 0, false)
  }
}

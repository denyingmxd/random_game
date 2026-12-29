import { aimAt, clamp, contact, delta, distance, makeBox, rayBox, raySphere, smooth } from './space.js'

// Height and attachment offsets correspond to PatrolCast's local coordinates.
// y is the centre used by the HUD. Feet, hit shapes and sockets follow terrain.
const models = {
  3: {
    body: 0.415,
    r: 0.76,
    height: 1.01,
    center: 0.57,
    width: 0.91,
    depth: 1.56,
    weak: [0, 0.64, -0.67, 0.27],
  },
  4: {
    body: 0.52,
    r: 0.84,
    height: 2.06,
    center: 1.03,
    width: 1.25,
    depth: 0.89,
    weak: [0, 1.37, -0.245, 0.27],
    gun: [0.405, 1.285, -0.715],
  },
  5: {
    body: 1.23,
    r: 1.92,
    height: 4.24,
    center: 2.12,
    width: 3.16,
    depth: 2.14,
    weak: [0, 2.56, -0.675, 0.58],
    gun: [1.015, 3.35, -1.33],
  },
  6: { body: 0.34, r: 0.45, height: 1.82, center: 0.91, width: 0.68, depth: 0.5, gun: [0.13, 1.445, -0.91] },
}
const stopped = (e) => {
  e.moveX = e.moveZ = e.vx = e.vz = e.speed = 0
}
export function groundBody(type) {
  const m = models[type]
  return {
    ...m,
    ground: true,
    feet: 0,
    y: m.center,
    speed: 0,
    moveX: 0,
    moveZ: 0,
    vx: 0,
    vz: 0,
    dash: 0,
    shield: type === 4 ? 1 : 0,
    navTime: 0,
    path: [],
    navGoal: null,
    ramDelay: 0,
    turn: 1,
  }
}
function local(e, x, y, z) {
  const c = Math.cos(e.yaw),
    s = Math.sin(e.yaw)
  return { x: e.x + x * c - z * s, y: e.feet + y, z: e.z + x * s + z * c }
}
export function muzzle(e) {
  if (!e.gun) return { x: e.x, y: e.y, z: e.z }
  const [x, y, z] = e.gun
  return local(e, e.type === 5 ? x * e.side : x, y - z * Math.sin(e.pitch), z * Math.cos(e.pitch))
}
export function bodyHit(e, origin, dir, limit, pad) {
  const hull = makeBox(e.x, e.z, e.width, e.depth, e.feet + e.height, -e.yaw, 'body', e.feet + 0.04)
  const t = rayBox(origin, dir, hull, limit, pad)
  const [x, y, z, r] = e.weak
  const dip = e.type === 3 ? 0.16 * e.charge + (e.dash > 0 ? 0.1 : 0) + (e.stun > 0 ? 0.2 : 0) : 0
  const weak = local(e, x, y - dip, z)
  const core = raySphere(origin, dir, weak.x, weak.y, weak.z, r)
  const dist = Math.min(t, core)
  if (dist >= limit) return null
  let shield = false
  if (e.shield > 0) {
    const dx = origin.x + dir.x * dist - e.x,
      dz = origin.z + dir.z * dist - e.z
    const height = origin.y + dir.y * dist - e.feet
    const c = Math.cos(e.yaw),
      s = Math.sin(e.yaw)
    const side = dx * c + dz * s
    shield = dir.z * c - dir.x * s > 0.3 && side < 0.21 && height >= 0.43 && height < 1.58
  }
  return { dist, crit: !shield && core < limit, shield }
}
export function sees(space, a, b, ignore = null, pad = 0.025) {
  const x = b.x - a.x,
    y = b.y - a.y,
    z = b.z - a.z,
    d = Math.hypot(x, y, z)
  if (d < 0.05) return true
  return space.ray(a, { x: x / d, y: y / d, z: z / d }, d, pad, ignore) >= d - 0.04
}
function turnTo(e, target, dt, pacing = 7.4) {
  const yaw = aimAt(e, target)
  e.yaw += delta(yaw, e.yaw) * (1 - Math.exp(-dt * pacing))
  const h = e.gun?.[1] ?? e.center
  const desired = Math.atan2(target.y - e.feet - h, Math.max(0.15, distance(e, target)))
  e.pitch = smooth(e.pitch, clamp(desired, -1.05, 1.2), dt * 9)
}
function move(sim, e, vx, vz, dt, immediate = false) {
  const lastX = e.x,
    lastZ = e.z
  if (!immediate) {
    const group = e.type === 6 ? sim.allies : sim.enemies
    for (const other of group) {
      if (other === e || other.dead || !other.ground) continue
      const d = distance(e, other),
        r = e.body + other.body + 1.06
      if (d >= r || d < 0.01) continue
      const push = ((r - d) * 2.3) / d
      vx += (e.x - other.x) * push
      vz += (e.z - other.z) * push
    }
    const d = distance(sim.p, e),
      r = e.body + (e.type === 6 ? 1.8 : 0.45)
    if (!sim.car && d < r && d > 0.01) {
      const push = ((r - d) * 4) / d
      vx += (e.x - sim.p.x) * push
      vz += (e.z - sim.p.z) * push
    }
    e.vx = smooth(e.vx, vx, dt * 8.5)
    e.vz = smooth(e.vz, vz, dt * 8.5)
  } else {
    e.vx = vx
    e.vz = vz
  }
  const collision = sim.space.move(e, e.vx * dt, e.vz * dt, e.body, 0, null, e.height)
  const dx = e.x - lastX,
    dz = e.z - lastZ,
    d = Math.hypot(dx, dz)
  e.speed = Math.min(18, d / dt)
  e.moveX = d > 0.0001 ? dx / d : 0
  e.moveZ = d > 0.0001 ? dz / d : 0
  if (collision && e.speed < 0.13) e.navTime = Math.min(e.navTime, 0.15)
  return collision
}

export function startDash(e) {
  const a = aimAt(e, e.lock)
  e.yaw = a
  e.dx = Math.sin(a)
  e.dz = -Math.cos(a)
  e.dash = clamp((distance(e, e.lock) + 1.8) / 15.5, 0.16, 0.74)
  e.charge = 0
  e.kick = 1
  e.lock = null
}
export function carImpact(sim, e, dt) {
  e.ramDelay = Math.max(0, e.ramDelay - dt)
  if (sim.car && !e.ramDelay && Math.abs(sim.car.speed) > 5 && contact(e.x, e.z, e.body + 0.12, sim.car)) {
    const speed = Math.abs(sim.car.speed)
    e.ramDelay = 1.1
    sim.harm(e, Math.round(Math.min(158, speed * 7.2)))
    sim.car.speed *= e.type === 5 ? 0.2 : 0.79
  }
  if (sim.car && !e.dead && e.stun > 0 && contact(e.x, e.z, e.body, sim.car))
    sim.space.move(e, 0, 0, e.body, 0, null, e.height)
}
export function walkEnemy(sim, e, dt, visible) {
  const p = sim.p,
    d = distance(p, e)
  if (e.dash > 0) {
    const collision = move(sim, e, e.dx * 15.5, e.dz * 15.5, dt, true)
    const hit = sim.car ? contact(e.x, e.z, e.body + 0.26, sim.car) : distance(e, p) < 1.03 && p.y < 0.97
    if (hit) sim.damage(e, 15)
    e.dash = collision || hit ? 0 : Math.max(0, e.dash - dt)
    if (e.dash <= 0) {
      stopped(e)
      e.delay = 1.85 * sim.settings.recharge
      e.navTime = 0
    }
    return
  }
  e.mode -= dt
  if (e.mode <= 0) {
    e.turn *= -1
    e.mode = sim.rng(2.4, 4.1)
  }
  const dog = e.type === 3
  const pace = (dog ? 5.05 : e.type === 4 ? 2.72 : 2.2 + e.phase * 0.23) * sim.settings.speed
  const away = sim.tethered || distance(p, sim.target) > 48
  const pursue = away || !visible || dog
  const flank = sim.endless && !visible && !away && sim.ops.flank(e)
  const goal = away ? sim.arena : flank || p
  const dest = pursue ? sim.nav.guide(e, goal, dt, sim.car) : p
  const tx = dest.x - e.x,
    tz = dest.z - e.z,
    hypot = Math.hypot(tx, tz) || 1
  const range = dog ? 3.75 : e.type === 4 ? 12.5 : 16.5
  const standoff = clamp((d - range) * 0.32, -0.72, 1)
  const approach = dest !== goal ? 1 : away ? Math.min(1, hypot * 0.25) : visible ? standoff : 1
  const sidestep = pursue ? 0 : Math.cos(sim.time * 1.1 + e.spin) * 0.26 + e.turn * 0.36
  const k = (pace * (e.charge > 0 ? (dog ? 0 : 0.14) : 1)) / hypot
  move(sim, e, (tx * approach - tz * sidestep) * k, (tz * approach + tx * sidestep) * k, dt)
  const target = e.lock || (visible ? sim.playerTarget() : { x: dest.x, y: e.y, z: dest.z })
  turnTo(e, target, dt, dog ? 11 : 6.3)
}

function patrolUnit(sim, index, anchor, support) {
  const body = groundBody(6)
  const side = index % 2 ? -1 : 1
  const pos = sim.nav.place(
    anchor.x + side * (support ? 2.1 : 7),
    anchor.z + (support ? 1.8 : 6),
    0.42,
    1.82,
    anchor
  )
  const other = support ? pos : sim.nav.place(anchor.x + side * 11, anchor.z - 7, 0.45, 1.82, pos)
  return {
    ...body,
    ...pos,
    id: -index - 1,
    type: 6,
    yaw: aimAt(pos, anchor),
    pitch: 0,
    side,
    hp: 100,
    maxHp: 100,
    dead: false,
    flash: 0,
    stun: 0,
    charge: 0,
    lock: null,
    kick: 0,
    support,
    route: [pos, other],
    goal: 1,
    delay: support ? 0.42 : 0.7 + index * 0.18,
    wait: 0,
    target: null,
    scan: 0,
  }
}
// A disabled hound can be re-tasked once. Allied units live outside the
// hostile roster, so they cannot count twice or keep a cleared arena open.
function recruitable(s, e, near) {
  if (e.dead || e.type !== 3 || e.stun <= 0 || s.companion) return false
  const p = s.p
  return distance(p, e) < near && sees(s.space, { x: p.x, y: p.y + 1.2, z: p.z }, e, s.car)
}
export function findHound(sim) {
  if (sim.car || !sim.active || sim.free || sim.tethered || sim.companion) return null
  let best = null,
    near = 9.5
  for (const e of sim.enemies) {
    if (!recruitable(sim, e, near)) continue
    near = distance(sim.p, e)
    best = e
  }
  return best
}
export function takeHound(sim, e) {
  const a = {
    ...groundBody(3),
    type: 3,
    id: e.id,
    friendly: true,
    name: '机械犬',
    x: e.x,
    z: e.z,
    y: e.y,
    feet: e.feet,
    yaw: e.yaw,
    phase: 1,
    side: 1,
    pitch: 0,
    alert: 0,
    flash: 0,
    charge: 0,
    delay: 0.56,
    kick: 0,
    scan: 0,
    target: null,
    leash: 24,
    stun: 0,
    dead: false,
  }
  sim.companion = a
  sim.harm(e, e.hp, true)
  sim.events.push({ type: 'beacon', at: { x: a.x, y: a.y + 0.44, z: a.z } })
  sim.tell('接管机械犬　+185　·　自动追击并干扰护盾')
}
function escort(s, dt) {
  const dog = s.companion,
    p = s.p
  if (!dog) return
  dog.leash -= dt
  if (dog.leash <= 0 || !s.active || distance(dog, p) > 78) {
    s.companion = null
    if (s.active) s.tell('机械犬支援结束')
    return
  }
  dog.delay = Math.max(0, dog.delay - dt)
  dog.kick = Math.max(0, dog.kick - dt * 5.8)
  dog.scan -= dt
  if (dog.scan <= 0 || dog.target?.dead) {
    dog.target = null
    dog.scan = 0.185
    let best = 34
    for (const e of s.enemies) {
      if (e.dead || s.tethered || distance(p, e) > 44) continue
      const d = distance(dog, e)
      const rank = d - (e.shield > 0 ? 5 : 0) + (e.ground ? 0 : 2)
      if (rank >= best || !sees(s.space, dog, e)) continue
      best = rank
      dog.target = e
    }
  }
  const enemy = dog.target
  const target = enemy || { x: p.x - 1.72 * Math.cos(p.yaw), z: p.z - 1.72 * Math.sin(p.yaw) }
  const d = distance(dog, target),
    gap = enemy ? (enemy.ground ? 3.12 : 5.1) : 1.3
  const chase = d > gap
  const guide = chase ? s.nav.guide(dog, target, dt) : target
  const v = chase ? clamp((d - gap + 0.72) * 1.59, 1.2, 8.9) / Math.max(0.1, distance(guide, dog)) : 0
  move(s, dog, (guide.x - dog.x) * v, (guide.z - dog.z) * v, dt)
  if (enemy) turnTo(dog, enemy, dt, 12)
  else if (chase) turnTo(dog, { ...guide, y: 0.68 }, dt, 9)
  dog.charge = enemy && d < 10 ? clamp(1 - dog.delay / 0.35, 0, 1) : 0
  if (!enemy || dog.delay > 0 || d > 10 || Math.abs(delta(aimAt(dog, enemy), dog.yaw)) > 0.39) return
  const from = local(dog, 0, 0.72, -0.65)
  if (!sees(s.space, dog, from) || !sees(s.space, from, enemy)) return
  dog.charge = 0
  dog.kick = 1
  dog.delay = 1.27
  s.events.push({ type: 'allyShot', from, to: { x: enemy.x, y: enemy.y, z: enemy.z } })
  if (enemy.type === 4 && enemy.shield > 0) {
    enemy.shield = 0
    enemy.stun = Math.max(0.61, enemy.stun)
    enemy.charge = 0
    enemy.lock = null
  }
  s.harm(enemy, enemy.ground ? 32 : 24)
}

export class Patrol {
  constructor(sim) {
    this.sim = sim
    sim.companion = null
    // Only requested support enters a cordoned-off flight test. This also
    // keeps a retry from spawning an extra campaign patrol at the shop.
    sim.allies = sim.incident ? [] : sim.targets.map((target, i) => patrolUnit(sim, i, target, false))
    this.regulars = sim.allies.length
  }
  release() {
    const s = this.sim
    if (!s.active) s.companion = null
    s.allies.length = this.regulars
    s.p.supportTime = 0
    for (const a of s.allies) {
      a.target = null
      a.charge = 0
      a.lock = null
      a.kick = 0
    }
  }
  request() {
    const sim = this.sim,
      p = sim.p
    if (sim.free) {
      sim.tell('行动任务中可呼叫巡警支援')
      return
    }
    if (!sim.active || sim.tethered) {
      sim.tell('进入任务区域后可呼叫巡警支援')
      return
    }
    if (p.support > 0) {
      sim.tell('巡警整备中 · ' + Math.ceil(p.support) + ' 秒')
      return
    }
    this.release()
    const enhanced = sim.perks.includes('dispatch')
    p.support = p.supportMax
    p.supportTime = enhanced ? 15 : 10
    const heal = enhanced ? 40 : 25
    p.hp = Math.min(p.maxHp, p.hp + heal)
    for (let i = 0; i < 2; i++) sim.allies.push(patrolUnit(sim, this.regulars + i, p, true))
    sim.events.push({ type: 'support', at: { x: p.x, y: p.y + 1, z: p.z } })
    sim.tell('巡警抵达 · 恢复 ' + heal + ' 生命，支援 ' + p.supportTime + ' 秒')
  }
  tick(dt) {
    const sim = this.sim,
      p = sim.p
    if (sim.companion) escort(sim, dt)
    if (p.supportTime > 0) {
      p.supportTime = Math.max(0, p.supportTime - dt)
      if (!p.supportTime) this.release()
    }
    for (const a of sim.allies) {
      a.kick = Math.max(0, a.kick - dt * 7.2)
      if (distance(a, p) > 92 && !a.support) {
        stopped(a)
        continue
      }
      a.delay = Math.max(0, a.delay - dt)
      a.scan -= dt
      if (a.scan <= 0 || a.target?.dead) {
        a.scan = a.support ? 0.18 : 0.41
        a.target = null
        let best = a.support ? 38 : 23
        if (sim.active && !sim.tethered)
          for (const e of sim.enemies) {
            if (e.dead || (!sim.car && e.stun > 1.3 && recruitable(sim, e, 12.5))) continue
            const d = distance(a, e)
            if (d >= best || !sees(sim.space, { x: a.x, y: 1.44, z: a.z }, e)) continue
            best = d
            a.target = e
          }
      }
      if (!sim.active || sim.tethered) a.target = null
      const enemy = a.target
      const target = a.support ? { x: p.x + a.side * 2.7, z: p.z + 1.3 } : a.route[a.goal]
      const d = distance(a, target)
      if (!a.support && d < 1.2 && a.wait <= 0) {
        a.goal ^= 1
        a.wait = 1.2
      }
      a.wait = Math.max(0, a.wait - dt)
      const chase = a.support ? d > 2.1 : !enemy && a.wait === 0
      const goal = chase ? sim.nav.guide(a, target, dt, sim.car) : target
      const length = distance(goal, a) || 1
      const rate = chase ? (a.support ? Math.min(7.2, d * 1.4) : 1.51) / length : 0
      move(sim, a, (goal.x - a.x) * rate, (goal.z - a.z) * rate, dt)
      if (enemy) turnTo(a, enemy, dt, 9)
      else if (chase) turnTo(a, { x: goal.x, y: 1.45, z: goal.z }, dt, 5)
      a.charge = enemy ? clamp(1 - a.delay / 0.24, 0, 1) : 0
      if (!enemy || a.delay > 0) continue
      if (Math.abs(delta(aimAt(a, enemy), a.yaw)) > 0.22) continue
      if (!sim.car && enemy.stun > 1.3 && recruitable(sim, enemy, 12.5)) continue
      const from = muzzle(a)
      a.delay = a.support ? 0.68 : 1.55
      if (!sees(sim.space, a, from) || !sees(sim.space, from, enemy)) continue
      a.kick = 1
      a.charge = 0
      sim.events.push({ type: 'allyShot', from, to: { x: enemy.x, y: enemy.y, z: enemy.z } })
      sim.harm(enemy, a.support ? 15 : 8)
    }
  }
}

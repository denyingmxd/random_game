import { group, P } from './kit.js'
import { TAU, clamp, delta, contact, smooth } from './space.js'
import { Unit, step } from './patrol-rig.js'
import { makePerson, animatePerson, wardrobes } from './patrol-people.js'

// Scenery only. None of these people is registered with the collision world,
// targeting lists, mission state or damage system.
function loop(x, z, length, r, horizontal = false) {
  return { x, z, length, r, horizontal, total: length * 2 + TAU * r }
}
function place(route, d, offset, out) {
  const { length, r, total, horizontal } = route
  const half = length / 2
  let a = 0,
    u = r,
    v = 0
  d = ((d % total) + total) % total
  if (d < length) v = half - d
  else if (d < length + Math.PI * r) {
    a = -(d - length) / r
    u = r * Math.cos(a)
    v = -half + r * Math.sin(a)
  } else if (d < 2 * length + Math.PI * r) {
    a = -Math.PI
    u = -r
    v = d - length - Math.PI * r - half
  } else {
    a = -Math.PI - (d - 2 * length - Math.PI * r) / r
    u = r * Math.cos(a)
    v = half + r * Math.sin(a)
  }
  if (horizontal) a += P
  out.x = route.x + (horizontal ? -v : u) + offset * Math.cos(a)
  out.z = route.z + (horizontal ? u : v) + offset * Math.sin(a)
  out.yaw = a
  return out
}
const routes = {
  baoan: [
    // Keep the exhibition's central photo axis clear at the south entrance.
    { route: loop(5.84, -60, 15.58, 1.51), start: 1.79, speed: 1.18, members: [['shopper', 0]] },
    {
      x: -9.8 + Math.sin(0.93) * 0.36,
      z: -51.3 + Math.cos(0.93) * 0.36,
      yaw: Math.PI - 0.93,
      members: [['break', 0]],
    },
    // The service windows begin 1.07 metres above the pavement. Only the
    // employees' upper bodies are visible in the recess behind the pass.
    { x: -49.282, z: 185.863, yaw: Math.PI, members: [['barista', 0]] },
    { x: -26.718, z: 202.137, yaw: 0, members: [['cook', 0]] },
    {
      route: loop(-53.59, 189.38, 6.76, 1.24, true),
      start: 6.94,
      speed: 1.09,
      pauseAt: 8.65,
      members: [['visitor', 0]],
    },
  ],
  campus: [
    { x: 4.795, z: 43.826, yaw: 0, members: [['study', 0]] },
    { x: -10.42, z: 43.25, yaw: 0, members: [['shelf', 0]] },
    // Lanes three and four pass behind the designated camera at the south
    // turn. The classmates keep the central view of the college gate clear.
    { route: loop(-109, 55, 28, 25), start: 5.5, speed: 3.26, members: [['sprinter', 0]] },
    { route: loop(-109, 55, 28, 26.16), start: 16.72, speed: 2.9, members: [['pacer', 0]] },
    {
      route: loop(0, -132.5, 28.1, 4.47),
      start: 8.5,
      speed: 1.18,
      members: [
        ['reader', -0.474],
        ['artist', 0.474],
      ],
    },
  ],
}
function makeGroup(spec) {
  return {
    spec,
    d: spec.start || 0,
    rate: 1,
    bend: 0,
    lean: 0,
    wait: 0,
    lastPause: -1,
    actors: [],
    spot: {},
    check: {},
  }
}
function makeActor(parent, name, lane) {
  const outfit = wardrobes[name]
  const serial = Object.keys(wardrobes).indexOf(name)
  const u = new Unit(parent, makePerson(outfit))
  u.root.name = name
  u.root.scale.setScalar(outfit.scale)
  u.reset({ id: 901 + serial })
  u.shadow.visible = !outfit.job
  const feet = [{ key: null }, { key: null }]
  return { name, lane, outfit, u, feet, beat: 0, gait: 0, bank: 0, phase: (0.372 * serial) % 1 }
}

const target = {},
  next = {}
// Measure footfall phase by distance along the lane. A planted foot owns a
// fixed world-space contact until toe-off, even on a curve or during a dodge.
function feet(actor, pack) {
  const { u, phase, outfit: o, lane, gait } = actor
  const { spec, d, bend } = pack
  const yaw = -u.root.rotation.y,
    c = Math.cos(yaw),
    s = Math.sin(yaw),
    scale = o.scale
  const cycle = (o.run ? 2.04 : o.drink ? 1.14 : 1.235) * scale
  const stance = o.run ? 0.327 : 0.575
  const phaseNow = d / cycle + phase
  actor.beat = phaseNow % 1
  for (let i = 0; i < 2; i++) {
    const side = i ? 1 : -1,
      offset = i * 0.5 + phase
    const q = phaseNow + i * 0.5,
      index = Math.floor(q),
      part = q - index
    const anchor = actor.feet[i],
      foot = u.j['foot' + side]
    const width = (o.run ? 0.082 : 0.113) * side
    const plant = (index - offset + 0.5 * stance) * cycle
    const projected = pack.v || 0,
      lean = pack.lean
    const out = lane + bend + Math.cos(lean) * width * scale
    const shift = Math.sin(lean) * width * scale
    const lateral = clamp((plant - d) / spec.speed, -0.28, 0.36) * projected
    if (index !== anchor.key) {
      place(spec.route, plant - shift, out + lateral, anchor)
      anchor.key = index
    }
    const swing = clamp((part - stance) / (1 - stance), 0, 1)
    const f = swing * swing * (3 - 2 * swing)
    place(
      spec.route,
      plant + cycle - shift,
      out + projected * clamp((plant + cycle - d) / spec.speed, 0, 0.34),
      next
    )
    const dx = anchor.x + (next.x - anchor.x) * f - u.root.position.x
    const dz = anchor.z + (next.z - anchor.z) * f - u.root.position.z
    const x = (dx * c + dz * s) / scale
    const z = (-dx * s + dz * c) / scale
    const rise = Math.sin(Math.PI * swing) * gait
    foot.position.set(
      width + (x - width) * gait,
      0.088 + rise * (o.run ? 0.181 : 0.091),
      z * gait + side * 0.061 * (1 - gait)
    )
    const heading = anchor.yaw + delta(next.yaw, anchor.yaw) * f
    const pitch = -Math.cos(Math.PI * swing) * rise * (o.run ? 0.994 : 0.403)
    foot.rotation.set(pitch, -delta(heading, yaw) - side * 0.057, 0, 'YXZ')
  }
}

const nearEnough = (a, b, r) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < r * r
function obstructed(sim, p) {
  if (!sim.p.driving && nearEnough(sim.p, p, 0.633)) return true
  for (const a of sim.allies || []) if (nearEnough(a, p, 0.62)) return true
  for (const c of sim.cars || []) if (contact(p.x, p.z, 0.411, c)) return true
  return false
}
function steer(pack, sim, dt) {
  const { spec, spot } = pack
  const pair = spec.members.length > 1
  const s = Math.sin(spot.yaw),
    c = Math.cos(spot.yaw)
  const limit = spec.route.horizontal ? 0.62 : pair ? 1.98 : 1.47
  let turn = 0,
    rate = 1
  const avoid = (a, rad) => {
    const x = a.x - spot.x,
      z = a.z - spot.z
    const along = x * s - z * c,
      across = x * c + z * s
    const clearance = (pair ? 1.14 : 0.59) + rad
    if (
      along < -clearance - 1.34 ||
      along > clearance + spec.speed * 3.62 ||
      Math.abs(across) > clearance + 0.18
    )
      return
    const sign = Math.abs(across) < 0.19 ? Math.sign(pack.bend) || 1 : -Math.sign(across)
    const side = sign * Math.min(limit, clearance + 0.18 - Math.abs(across))
    const fade = 1 - step(clearance * 0.85, clearance + spec.speed * (pair ? 3.32 : 2.18), Math.abs(along))
    if (Math.abs(side * fade) > Math.abs(turn)) turn = side * fade
    if (along > -0.36 && Math.abs(across - side) < clearance) {
      rate = Math.min(rate, step(clearance + 0.51, clearance + 1.43, along))
    }
  }
  if (!sim.p.driving) avoid(sim.p, 0.46)
  for (const a of sim.allies || []) avoid(a, 0.441)
  for (const car of sim.cars || []) avoid(car, car.rad)
  if (spec.pauseAt !== undefined) {
    const lap = Math.floor(pack.d / spec.route.total)
    if (lap !== pack.lastPause && pack.d >= lap * spec.route.total + spec.pauseAt - 0.13) {
      pack.wait = 3.48
      pack.lastPause = lap
    }
    if (pack.wait > 0) {
      rate = 0
      pack.wait -= dt
    }
  }
  const maxTravel = Math.min(1.12, spec.speed * 0.52) * dt
  const change = clamp((turn - pack.bend) * dt * 3.3, -maxTravel, maxTravel)
  let permitted = true
  if (Math.abs(pack.bend + change) > 0.012 && sim.space?.free) {
    for (const [, lane] of spec.members) {
      const p = place(spec.route, pack.d + 0.44, lane + pack.bend + change, pack.check)
      if (!sim.space.free(p.x, p.z, 0.38)) {
        permitted = false
        break
      }
    }
  }
  if (permitted) pack.bend += change
  else rate = 0
  pack.v = smooth(pack.v || 0, permitted && dt > 0 ? change / dt : 0, dt * 12)
  const lean = Math.atan2(pack.v, spec.speed)
  pack.lean = smooth(pack.lean, clamp(lean, -0.39, 0.39), dt * 11)
  pack.rate = smooth(pack.rate, rate, dt * 7.6)
}
function show(pack, sim, t) {
  const { spec, d, rate, bend, lean } = pack
  for (const a of pack.actors) {
    const { u, outfit: o } = a
    const p = spec.route ? place(spec.route, d, bend + a.lane, target) : spec
    const dx = sim.p.x - p.x,
      dz = sim.p.z - p.z
    const ds = dx * dx + dz * dz
    if (ds > 86 * 86 || (!o.job && (o.seated ? ds < 0.115 && sim.p.y > 0.42 : obstructed(sim, p)))) {
      u.root.visible = false
      continue
    }
    u.root.visible = true
    const shape = u.template
    u.mesh.geometry = ds > shape.range * shape.range ? shape.far : shape.near
    u.root.position.set(p.x, 0, p.z)
    u.root.rotation.y = -p.yaw - lean
    a.gait = spec.route ? clamp(rate * 1.36, 0, 1) : 0
    a.bank = -lean * 0.125
    if (o.shelf) {
      u.j['foot-1'].position.set(-0.117, 0.088, -0.068)
      u.j.foot1.position.set(0.114, 0.088, 0.109)
    }
    if (spec.route) {
      const later = place(spec.route, d + 1.69, 0, next)
      a.bank -= delta(later.yaw, p.yaw) * (o.run ? 0.41 : 0.055) * a.gait
      feet(a, pack)
    }
    animatePerson(a, t)
  }
}
export class StreetLife {
  constructor(parent) {
    this.root = group(parent)
    this.root.name = 'Free roam · passers-by'
    this.root.visible = false
    this.pools = new Map()
    this.groups = []
    this.source = null
  }
  clear() {
    for (const pack of this.groups) for (const a of pack.actors) a.u.root.visible = false
    this.groups = []
    this.root.visible = false
    this.source = null
  }
  update(sim, dt, t) {
    const id = sim.profile?.id
    if (!sim.free || !routes[id]) {
      if (this.source) this.clear()
      return
    }
    if (sim !== this.source || id !== this.id) {
      this.clear()
      this.source = sim
      this.id = id
      this.groups = routes[id].map(makeGroup)
      this.root.visible = true
    }
    for (const pack of this.groups) {
      const { spec } = pack
      const p = spec.route ? place(spec.route, pack.d, 0, pack.spot) : spec
      const nearby = nearEnough(p, sim.p, 90)
      if (spec.route) {
        if (nearby) steer(pack, sim, dt)
        else {
          pack.v = pack.bend = pack.lean = 0
          pack.rate = 1
        }
        pack.d += spec.speed * pack.rate * dt
      }
      if (!nearby) {
        for (const a of pack.actors) a.u.root.visible = false
        continue
      }
      if (!pack.actors.length) {
        for (const [name, lane] of spec.members) {
          if (!this.pools.has(name)) this.pools.set(name, makeActor(this.root, name, lane))
          const a = this.pools.get(name)
          for (const foot of a.feet) foot.key = null
          pack.actors.push(a)
        }
      }
      show(pack, sim, t)
    }
  }
  dispose() {
    this.clear()
    for (const { u } of this.pools.values()) {
      u.mesh.skeleton.dispose()
      u.mesh.material.dispose()
      u.shadow.material.dispose()
      u.template.near.dispose()
      u.template.far.dispose()
    }
    this.pools.clear()
    this.root.clear()
    this.root.removeFromParent()
  }
}

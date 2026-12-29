import {
  PI,
  abs,
  max,
  min,
  mix,
  sin,
  cos,
  hypot,
  clamp,
  level,
  noise,
  distance,
  delta,
  project,
} from './geo.js'
import { lane } from './pilot.js'
import { smoothHeading } from './journeys.js'

const next = (v, target, amount) => v + clamp(target - v, -amount, amount)
const align = (p, h) => p.dx * sin(h) - p.dz * cos(h)
const approachSpeed = [18.6, 15, 12.4, 9.6, 7.9, 5.1]

function speed(r) {
  return min(r.maxspeed?r.maxspeed/3.6:Infinity,r.bridge ? 19 : approachSpeed[r.k])
}

// Distant traffic is instanced from a deterministic timetable. Neighbouring
// cars become persistent agents that can leave their original road, wait
// behind the visitor and slow for signals or other vehicles on their lane.
export class Traffic {
  constructor(g) {
    this.g = g
    this.active = new Map()
    this.clock = 0
    this.near = 235
    this.last = null
    this.stats = { red: 0, joined: 0, stopped: 0, board: 0 }
  }
  start(dt, p, clock) {
    this.clock = clock
    this.reseed = !this.last || distance(this.last, p) > 145 || abs(this.last.y - p.y) > 158
    if (this.reseed) this.active.clear()
    this.last = { x: p.x, z: p.z, y: p.y }
    this.on = p.y < 205
    if (!this.on) this.active.clear()
    this.limit = this.on ? this.near ** 2 : 0
  }
  capture(seed, s, q, d2, p) {
    if (!this.on) return false
    if (this.active.has(seed.id)) return true
    if (d2 > this.limit) return false
    if ((!this.reseed && d2 < 150 ** 2) || this.active.size >= 105) return true
    const y = seed.r.bridge
      ? seed.r.bridge.height(s)
      : seed.r.tube ? seed.r.roadY(s,q.x,q.z)-.2 : level(q.x, q.z) + (seed.r.profile ? seed.r.rise(s) : 0)
    if (
      (abs(p.y - y) < 3.8 && d2 < 67) ||
      (!seed.r.bridge && !seed.r.tube && ((!(seed.r.f & 2) && this.g.wet(q.x, q.z)) || this.g.collision(q.x, q.z, 1, y)))
    )
      return true
    for (const v of this.active.values())
      if (
        abs(q.x - v.x) < 8 &&
        abs(q.z - v.z) < 8 &&
        abs(v.y - y) < 3.5 &&
        distance(v, q) < (seed.coach || v.coach ? 10 : 5.6)
      )
        return true
    const yaw = q.yaw + (seed.dir < 0 ? PI : 0)
    this.active.set(seed.id, {
      ...seed,
      s,
      yaw,
      x: q.x,
      z: q.z,
      y,
      pace: seed.r.maxspeed ? min(abs(seed.v),seed.r.maxspeed/3.6) : abs(seed.v),
      velocity: abs(seed.v),
      stay: 0,
      timer: 0,
      prevStop: null,
      stopTime: 0,
      hop: 0,
      offX: 0,
      offZ: 0,
    })
    return true
  }
  exit(c, end) {
    const { g } = this,
      r = c.r,
      q = r.path.at(end),
      yaw = q.yaw + (c.dir < 0 ? PI : 0)
    let best = -1.18,
      target = null
    const test = (t, s, d, bonus = 0) => {
      if (
        t === r ||
        t.rule & 1 ||
        abs((r.profile ? r.rise(end) : 0) - (t.profile ? t.rise(s) : 0)) > 1.2 ||
        t.f & 8 ||
        t.k > 5 ||
        (d < 0 && t.f & 1) ||
        !d ||
        t.path.len < 4 ||
        (d > 0 ? t.path.len - s : s) < 0.52
      )
        return
      let pos = t.path.at(s + d * 1.5),
        a = align(pos, yaw) * d
      if (a < -0.43) return
      const score =
        a +
        (r.name && r.name === t.name ? 0.33 : 0) -
        abs(r.k - t.k) * 0.092 +
        bonus +
        noise(t.idx, c.id) * 0.083
      if (score > best) {
        target = { r: t, s, dir: d }
        best = score
      }
    }
    for (let e of g.rg.point(q.x, q.z)) {
      let t = e.r
      if (t.f & 8 || t.k > 5 || r === t) continue
      const near = project(q.x, q.z, e.x, e.z, e.X, e.Z)
      if (near.d > (r.bridge ? 13.5 : 1.1)) continue
      const s = e.start + near.v * e.l
      test(t, s, 1)
      test(t, s, -1)
    }
    if (!target) return false
    const t = target.r
    this.stats.joined++
    c.r = t
    c.dir = target.dir
    c.s = target.s
    c.hop++
    c.off = lane(t, c.dir, noise(c.id, c.hop))
    c.pace = speed(t) * (0.83 + noise(c.id, t.idx) * 0.31)
    const a = t.path.at(target.s, c.off)
    c.offX = c.x - a.x
    c.offZ = c.z - a.z
    c.velocity = min(c.velocity, 5 + abs(align(a, yaw)) * c.velocity)
    return true
  }
  approach(c) {
    if (c.r.bridge || c.r.k > 3) return
    let p = this.g.nearbyBridge(c.x, c.z, 1.5)
    if (!p || min(p.s, p.b.len - p.s) > 6 || abs(p.y - c.y) > 2.65) return
    const d = p.s < 6 ? 1 : -1
    if (align(p, c.yaw) * d < 0.895 || distance(p.b.ends[d > 0 ? 0 : 1], c) > max(13, p.b.w * 0.42)) return
    const r = p.b.road
    if (!r) return
    const a = p.b.at(p.s, lane(r, d))
    c.r = r
    c.dir = d
    c.s = p.s
    c.off = lane(r, d)
    c.offX = c.x - a.x
    c.offZ = c.z - a.z
    c.pace = 18
    c.hop++
    this.stats.joined++
  }

  desired(c, p, dt) {
    let room = 115,
      front = c.coach ? 5.9 : 2.43
    const sx = sin(c.yaw),
      sz = -cos(c.yaw)
    for (let mark of c.r.signals || []) {
      if(mark.dir&&mark.dir!==c.dir)continue
      const d = (mark.s - c.s) * c.dir
      let red = (this.clock + mark.phase) % 24 >= 10
      if (!red || d > 65 || d < front + 1.62) continue
      if (d < front + 3 + min(6, c.velocity * 0.51) && c.velocity > 7.5) continue
      room = min(room, max(0, d - front - 3.18))
      if (c.velocity < 0.4) this.stats.red++
    }
    if (c.coach && c.stopTime <= 0) {
      for (let k of c.r.halts || []) {
        if (k === c.prevStop || k.d !== c.dir) continue
        const d = (k.s - c.s) * c.dir
        if (d < -0.2 || d > 55) continue
        if (d < 1.35 && c.velocity < 2.1) {
          c.stopTime = 3.75
          c.prevStop = k
          this.stats.board++
        }
        room = min(room, max(0, d))
      }
    }
    if (c.stopTime > 0) {
      c.stopTime -= dt
      return 0
    }
    // The signed distance ahead is measured in the local lane frame.
    for (const v of this.active.values()) {
      if (v === c || abs(v.x - c.x) > 54 || abs(v.z - c.z) > 54 || abs(c.y - v.y) > 2.8) continue
      let x = v.x - c.x,
        z = v.z - c.z,
        along = x * sx + z * sz
      if (along <= 0.02 || along > 51) continue
      const lateral = abs(-x * sz + z * sx)
      if (lateral > 2.09) continue
      const direction = cos(c.yaw - v.yaw)
      if (direction < -0.38) continue
      if (direction < 0.53 && along > 12) continue
      if (c.r === v.r && c.dir === v.dir && abs(c.off - v.off) > 2.15) continue
      const l = front + 1.75 + (v.coach ? 5.83 : 2.34)
      const closing = max(0, along - l + max(0, direction * v.velocity) * 0.47)
      room = min(room, closing)
    }
    if (p.mode < 2 && abs(p.y - c.y) < 2.6) {
      let x = p.x - c.x,
        z = p.z - c.z,
        along = x * sx + z * sz,
        lateral = abs(-x * sz + z * sx)
      if (along > 0 && along < 68 && lateral < (p.mode === 0 ? 1.6 : 2.43)) {
        const gap = along - front - (p.mode === 0 ? 2.16 : p.coach ? 7.68 : 4.36)
        room = min(room, max(0, gap))
        if (c.velocity < 0.6 && gap < 3) this.stats.stopped++
      }
    }
    let path = c.r.path,
      s = c.s
    const a = path.at(s + min(18, c.velocity * 1.26 + 7) * c.dir)
    const curve = abs(delta(c.yaw, a.yaw + (c.dir < 0 ? PI : 0)))
    return min(c.pace, Math.sqrt(9.1 * room), Math.sqrt(42 / (curve + 0.023)))
  }
  update(p, dt, draw) {
    if (!this.on) return
    const g = this.g
    for (const [id, c] of this.active) {
      const d2 = (p.x - c.x) ** 2 + (p.z - c.z) ** 2
      if (d2 > 285 ** 2) {
        this.active.delete(id)
        continue
      }
      if (!c.r.bridge) this.approach(c)
      const desired = this.desired(c, p, dt)
      c.velocity = next(c.velocity, desired, dt * (desired > c.velocity ? 3.26 : desired < 0.5 ? 15 : 6.65))
      const move = c.velocity * dt
      c.stay = c.velocity < 0.15 ? c.stay + dt : 0
      if (c.stay > 21 && d2 > 7400) {
        this.active.delete(id)
        continue
      }
      const before = c.s,
        oldLane = c.r
      c.s += move * c.dir
      const len = c.r.path.len
      if (c.s > len || c.s < 0) {
        if (!this.exit(c, c.dir === 1 ? len : 0)) {
          if (d2 < 90 ** 2) {
            c.s = clamp(before, 0, len)
            c.velocity = 0
            c.stay += dt
          } else {
            this.active.delete(id)
            continue
          }
        }
      }
      const path = c.r.path,
        dir = c.dir
      const a = path.at(c.s, c.off)
      const angle = smoothHeading(path, c.s, 3.2) + (dir === 1 ? 0 : PI)
      c.yaw += delta(c.yaw, angle) * (1 - Math.exp(-dt * 7.4))
      let k = Math.exp(-dt * 3.16)
      c.offX *= k
      c.offZ *= k
      const x = a.x + c.offX,
        z = a.z + c.offZ
      const y = c.r.bridge ? c.r.bridge.height(c.s) : c.r.tube ? c.r.roadY(c.s,x,z)-.2 : level(x, z) + (c.r.profile ? c.r.rise(c.s) : 0)
      if (!c.r.bridge && !c.r.tube && ((!(c.r.f & 2) && g.wet(x, z)) || g.collision(x, z, 0.92, y))) {
        if (d2 > 75 ** 2 || oldLane !== c.r) {
          this.active.delete(id)
          continue
        }
        c.s = before
        c.velocity = 0
      } else {
        c.x = x
        c.z = z
        c.y = y
      }
      draw(c)
    }
  }
}

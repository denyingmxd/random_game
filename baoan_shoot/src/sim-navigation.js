// Walkable routes for ground units. A short direct segment covers most updates.
// Only units that lose their route use a bounded local grid search. Free space
// comes from the same oriented solids as player movement, including parked cars.
import { TAU, contact, distance } from './space.js'

const CELL = 7
const STEP = 1.35
const bucketKey = (x, z) => x * 2048 + z
const offsets = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
]
const fallback = { minX: -157, maxX: 157, minZ: -142, maxZ: 142 }

export class Pavement {
  constructor(space) {
    this.space = space
    this.buckets = new Map()
    const steps = space.walls.filter((b) => b.kind === 'riser')
    if (steps.length) {
      this.bridge = {
        x: steps[0].x,
        r: steps[0].w * 0.5,
        low: Math.min(...steps.map((b) => b.z)) - 1.3,
        high: Math.max(...steps.map((b) => b.z)) + 1.3,
      }
    }
    for (const b of space.walls) {
      if (b.h < 0.03 || b.base > 4.3) continue
      const dx = (Math.abs(b.c) * b.w + Math.abs(b.s) * b.d) * 0.5 + 2.6
      const dz = (Math.abs(b.s) * b.w + Math.abs(b.c) * b.d) * 0.5 + 2.6
      for (let x = Math.floor((b.x - dx) / CELL); x <= Math.floor((b.x + dx) / CELL); x++) {
        for (let z = Math.floor((b.z - dz) / CELL); z <= Math.floor((b.z + dz) / CELL); z++) {
          const id = bucketKey(x, z)
          if (!this.buckets.has(id)) this.buckets.set(id, [])
          this.buckets.get(id).push(b)
        }
      }
    }
  }
  free(x, z, r, h, ignore = null) {
    const limit = this.space.bounds || fallback
    if (x < limit.minX + r || x > limit.maxX - r || z < limit.minZ + r || z > limit.maxZ - r) return false
    const bucket = this.buckets.get(bucketKey(Math.floor(x / CELL), Math.floor(z / CELL)))
    if (bucket) for (const b of bucket) if (b.base < h && contact(x, z, r, b)) return false
    for (const car of this.space.cars) if (car !== ignore && contact(x, z, r, car)) return false
    return true
  }
  clear(a, b, r, h, ignore = null) {
    const d = distance(a, b),
      n = Math.max(1, Math.ceil(d / 0.56))
    for (let i = 1; i <= n; i++) {
      const t = i / n
      if (!this.free(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, r, h, ignore)) return false
    }
    return true
  }
  // Search an open ring rather than letting a ground unit appear in a wall.
  // If available, favour positions connected to the central combat area.
  place(x, z, r, h, anchor = null, exclude = null) {
    let fallbackSpot = null
    for (let ring = 0; ring < 23; ring++) {
      const n = ring ? 6 + ring * 3 : 1
      for (let i = 0; i < n; i++) {
        const angle = ring * 1.72 + (TAU * i) / n
        const p = { x: x + Math.cos(angle) * ring * 0.86, z: z + Math.sin(angle) * ring * 0.86 }
        if (!this.free(p.x, p.z, r, h) || exclude?.(p)) continue
        if (!anchor || this.clear(p, anchor, Math.min(0.38, r), Math.min(h, 1.75))) return p
        fallbackSpot ??= p
      }
      if (ring >= 5 && fallbackSpot) return fallbackSpot
    }
    return fallbackSpot || { x, z }
  }
  // Return a string-pulled section of an A* path. The final node may be a
  // reachable neighbour when the destination is inside a car or on a planter.
  route(a, b, r, h, limit = 460, step = STEP) {
    const gx = (b.x - a.x) / step,
      gz = (b.z - a.z) / step
    const start = { x: a.x, z: a.z, i: 0, j: 0, cost: 0, rank: 0, prev: null }
    const open = [start],
      seen = new Map([[0, 0]])
    let best = start,
      remaining = Math.hypot(gx, gz)
    for (let count = 0; open.length && count < limit; count++) {
      let q = 0
      for (let i = 1; i < open.length; i++) if (open[i].rank < open[q].rank) q = i
      const node = open[q]
      open[q] = open[open.length - 1]
      open.pop()
      if (node.cost > seen.get(bucketKey(node.i, node.j))) continue
      const d = Math.hypot(gx - node.i, gz - node.j)
      if (d < remaining) {
        best = node
        remaining = d
      }
      if (count > 0 && (d < 1.8 || count % 5 === 0) && this.clear(node, b, r, h)) {
        best = node
        break
      }
      for (const [di, dj] of offsets) {
        const i = node.i + di,
          j = node.j + dj
        const cost = node.cost + (di && dj ? Math.SQRT2 : 1)
        const key = bucketKey(i, j)
        if ((seen.get(key) ?? Infinity) <= cost) continue
        const next = {
          i,
          j,
          x: a.x + i * step,
          z: a.z + j * step,
          cost,
          rank: cost + 1.15 * Math.hypot(gx - i, gz - j),
          prev: node,
        }
        if (!this.clear(node, next, r, h)) continue
        seen.set(key, cost)
        open.push(next)
      }
    }
    const path = []
    let node = best
    while (node.prev) {
      path.push({ x: node.x, z: node.z })
      if (this.clear(a, node, r, h)) break
      node = node.prev
    }
    return path
  }
  guide(unit, goal, dt, ignore = null) {
    const r = unit.body + 0.025,
      h = unit.height
    unit.navTime -= dt
    if (unit.navTime <= 0 || !unit.navGoal || distance(goal, unit.navGoal) > 4.5) {
      unit.navGoal = { x: goal.x, z: goal.z }
      unit.navTime = 0.48 + (unit.id % 7) * 0.053
      const free = this.free(goal.x, goal.z, r, h, ignore)
      unit.navEnd = free ? null : this.place(goal.x, goal.z, r, h)
      const end = unit.navEnd || goal
      unit.path = this.clear(unit, end, r, h, ignore) ? [] : this.route(unit, end, unit.body, h)
    }
    const path = unit.path
    while (path.length && distance(unit, path[path.length - 1]) < 0.9) path.pop()
    return path.length ? path[path.length - 1] : unit.navEnd || goal
  }
  // Small-map directions are independent of NPC route caches. Keep only
  // corners that a pedestrian really needs, including clearance for the body.
  directions(player, goal) {
    const route = [{ x: player.x, z: player.z }]
    const bridge = this.bridge
    if (
      bridge &&
      player.y > 0.08 &&
      Math.abs(player.x - bridge.x) < bridge.r &&
      player.z > bridge.low &&
      player.z < bridge.high
    ) {
      // A walker already on the upper deck must use the stairs to come down.
      const { x, low, high } = bridge
      const score = (z) => Math.abs(player.z - z) + distance({ x, z }, goal)
      const z = score(low) < score(high) ? low : high
      route.push({ x, z: player.z }, { x, z })
    }
    const origin = route[route.length - 1]
    const r = 0.34,
      h = 1.76
    const end = this.free(goal.x, goal.z, r, h) ? { x: goal.x, z: goal.z } : this.place(goal.x, goal.z, 0.42, h)
    if (this.clear(origin, end, r, h)) {
      route.push(end)
      return route
    }
    // A coarse mesh covers detours around the whole mall with a small search
    // budget. Shorter legs use a fine mesh to fit between the market stalls.
    const far = distance(origin, end) > 120
    let reverse = this.route(origin, end, r, h, 1950, far ? 2.65 : STEP)
    if (!reverse.length || !this.clear(reverse[0], end, r, h)) {
      const other = this.route(origin, end, r, h, 2100, far ? 1.45 : 3.15)
      if (other.length && this.clear(other[0], end, r, h)) reverse = other
    }
    reverse.unshift(end)
    while (reverse.length) {
      const start = route[route.length - 1]
      const next = reverse.findIndex((p) => this.clear(start, p, r, h))
      if (next < 0) break
      route.push(reverse[next])
      reverse.length = next
    }
    return route
  }
}

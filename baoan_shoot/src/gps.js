import { clamp, distance, delta, aimAt } from './space.js'

// Insert the two projected endpoints into the orthogonal street network for
// each query. A motorway segment is never inferred across a gap or building.
function roadPoint(r, p) {
  const x = clamp(p.x, Math.min(r.x1, r.x2), Math.max(r.x1, r.x2))
  const z = clamp(p.z, Math.min(r.z1, r.z2), Math.max(r.z1, r.z2))
  return { x, z }
}
const horiz = (r) => r.z1 === r.z2
function within(r, p) {
  return (
    p.x >= Math.min(r.x1, r.x2) &&
    p.x <= Math.max(r.x1, r.x2) &&
    p.z >= Math.min(r.z1, r.z2) &&
    p.z <= Math.max(r.z1, r.z2)
  )
}
function drop(points) {
  const out = []
  for (const b of points) {
    if (out.length && distance(out.at(-1), b) < 0.085) continue
    const a = out.at(-2),
      m = out.at(-1)
    if (a && Math.abs(delta(aimAt(a, m), aimAt(m, b))) < 0.03) {
      out.pop()
      // Keep the street at the corner, even if it changes its name further on.
      if (m.road && b.road !== m.road) {
        out.push({ ...b, road: m.road })
        continue
      }
    }
    out.push(b)
  }
  return out
}
export function streetPath(profile, from, to) {
  const roads = profile.roads,
    nodes = new Map()
  const point = (p) => {
    const key = p.x + '|' + p.z
    let o = nodes.get(key)
    if (!o) {
      o = { x: p.x, z: p.z, next: [], cost: Infinity }
      nodes.set(key, o)
    }
    return o
  }
  const start = { ...from, next: [], cost: 0 },
    end = { x: to.x, z: to.z, cost: Infinity, next: [] }
  const links = roads.map((r) => new Set())
  let minA = Infinity,
    minB = Infinity
  const points = roads.map((r, i) => {
    const a = point(roadPoint(r, from)),
      b = point(roadPoint(r, to))
    links[i].add(a)
    links[i].add(b)
    minA = Math.min(minA, distance(from, a))
    minB = Math.min(minB, distance(to, b))
    for (const [j, k] of roads.entries()) {
      if (i >= j || horiz(r) === horiz(k)) continue
      const q = { x: horiz(r) ? k.x1 : r.x1, z: horiz(r) ? r.z1 : k.z1 }
      if (!within(r, q) || !within(k, q)) continue
      const o = point(q)
      links[i].add(o)
      links[j].add(o)
    }
    return [a, b]
  })
  for (const [i, r] of roads.entries()) {
    const [a, b] = points[i],
      distA = distance(from, a),
      distB = distance(to, b)
    if (distA <= minA + 6) start.next.push({ target: a, road: r, length: distA * 2.25 })
    if (distB <= minB + 11) b.next.push({ target: end, road: r, length: distB * 2.7 })
    const seq = [...links[i]].sort((a, b) => a.x - b.x || a.z - b.z)
    for (let j = 1; j < seq.length; j++) {
      const q = seq[j - 1],
        n = seq[j],
        length = distance(q, n)
      q.next.push({ target: n, road: r, length })
      n.next.push({ target: q, road: r, length })
    }
  }
  const queue = [start]
  while (queue.length) {
    queue.sort((a, b) => b.cost - a.cost)
    const node = queue.pop()
    if (node === end) break
    if (node.visited) continue
    node.visited = true
    for (const { target, length, road } of node.next) {
      const cost = node.cost + length
      if (cost >= target.cost) continue
      target.cost = cost
      target.prev = node
      target.street = road
      queue.push(target)
    }
  }
  const route = []
  for (let q = end.prev; q && q !== start; q = q.prev)
    route.unshift({ x: q.x, z: q.z, road: q.street?.name || '' })
  return drop(route)
}
export class RoadGuide {
  constructor(g) {
    this.g = g
    this.clear()
  }
  clear() {
    this.points = []
    this.to = null
    this.parking = null
    this.next = null
    this.tip = ''
    this.wait = 0
  }
  update(dt) {
    const { sim, circuit, profile, destination: goal } = this.g
    const vehicle = sim.car
    if (
      !vehicle ||
      !goal ||
      circuit.started ||
      sim.endless ||
      (this.g.pursuit?.started && this.g.pursuit.gap < 41)
    ) {
      if (this.to) this.clear()
      return
    }
    if (goal !== this.to || this.wait <= 0) {
      this.to = goal
      this.wait = 0.29
      this.path = streetPath(profile, vehicle, goal)
      this.parking = this.path.at(-1)
    }
    this.wait -= dt
    if (!this.parking) {
      this.clear()
      return
    }
    const { path, parking } = this
    const out = Math.abs(vehicle.speed) > 1.6 ? '靠边停车' : '按 E 下车'
    const at = distance(vehicle, parking),
      end = distance(vehicle, goal)
    const ready = at < 10 || end < 13 || end <= distance(parking, goal) + 2
    const line = [{ x: vehicle.x, z: vehicle.z }, ...path]
    if (line.length >= 3 && distance(vehicle, line[1]) < 9) line.splice(1, 1)
    this.points = drop(line)
    this.walk = distance(parking, goal) > 9
    let q = this.points[1] || parking
    const d = distance(vehicle, q)
    if (d < 7 && this.points[2]) q = this.points[2]
    this.next = q
    this.tip = ''
    if (ready) {
      this.tip = this.walk ? out + '　·　步行 ' + Math.ceil(end) + ' m' : '即将抵达'
      this.next = null
      this.walk = end > 9
      this.points = []
      return
    }
    const turn = delta(aimAt(vehicle, q), vehicle.yaw)
    if (Math.abs(turn) > 1.99) {
      this.tip = '前方掉头'
      return
    }
    if (Math.abs(turn) > 1.08 && d > 8) {
      this.tip = (turn > 0 ? '向右转' : '向左转') + (q.road ? ' · ' + q.road : '')
      return
    }
    const after = this.points[2]
    const upcoming = after && after !== q ? delta(aimAt(q, after), aimAt(vehicle, q)) : 0
    const range = Math.round(distance(vehicle, q))
    this.tip =
      range +
      ' m  ' +
      (Math.abs(upcoming) > 0.74
        ? (upcoming > 0 ? '右转' : '左转') + ' · ' + after.road
        : this.walk
          ? '靠边停车'
          : '沿路直行')
  }
}

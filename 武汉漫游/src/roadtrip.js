import { routeLights } from './junctions.js'
import { Path, abs, clamp, delta, distance, level, min, max, mix, project } from './geo.js'
import { smoothHeading } from './journeys.js'
import { lane } from './pilot.js'

// The street network has separate carriageways. At a bridge both of them
// connect to one centreline. Some of those graph edges double back along the
// deck. Trim each approach to the point where its lane joins the shared deck.
function spliceRamp(segments, idx, dir) {
  const deck = segments[idx],
    join = segments[idx + dir]
  if (!join || !(join.r.f & 8)) return
  const end = dir < 0 ? deck.a : deck.b
  let best = null,
    d = 0
  for (let i = idx + dir * 2; segments[i] && d < join.len + 45; i += dir) {
    const v = segments[i]
    if (v.r.f & 24) break
    const a = project(end.x, end.z, v.a.x, v.a.z, v.b.x, v.b.z)
    d += v.len
    if (!best || a.d < best.point.d) best = { i, point: a }
  }
  if (!best || best.point.d > 26) return
  for (let i = idx + dir; i !== best.i; i += dir) segments[i].skip = true
  const s = segments[best.i]
  s[dir < 0 ? 'b' : 'a'] = best.point
  s.len = distance(s.a, s.b)
}
function samples(t) {
  const segs = []
  for (let i = 1; i < t.steps.length; i++) {
    const r = t.steps[i].r,
      a = t.steps[i - 1].n,
      b = t.steps[i].n
    segs.push({ a, b, r, len: distance(a, b) })
  }
  for (let i = 0; i < segs.length; i++)
    if (segs[i].r.bridge) {
      spliceRamp(segs, i, -1)
      spliceRamp(segs, i, 1)
    }
  const raw = []
  const append = (v) => {
    let l = raw.at(-1)
    if (l && distance(l, v) < 0.63) {
      if (v.r.bridge) raw[raw.length - 1] = v
      return
    }
    raw.push(v)
  }
  for (let s of segs) {
    const { r, a, b, len } = s
    if (s.skip || len < 0.22) continue
    const off = r.f & 8 ? 0 : lane(r,1,t.publicBus && !r.bridge ? .947 : null)
    const dx = (b.x - a.x) / len,
      dz = (b.z - a.z) / len,
      n = Math.ceil(len / 2.12)
    const push = (x, z) => append({ x, z, r, dx, dz, off })
    let prev = raw.at(-1)
    if (prev) {
      // Transition between different lane widths instead of jumping sideways.
      let gap = distance(prev, a),
        count = Math.ceil(gap / 2.1)
      for (let i = 1; i < count; i++) {
        let k = i / count
        append({
          x: mix(prev.x, a.x, k),
          z: mix(prev.z, a.z, k),
          r: k < 0.5 ? prev.r : r,
          dx: mix(prev.dx, dx, k),
          dz: mix(prev.dz, dz, k),
          off: mix(prev.off, off, k),
        })
      }
    }
    for (let j = 0; j <= n; j++) push(mix(a.x, b.x, j / n), mix(a.z, b.z, j / n))
  }
  return raw
}

const w = [1, 2, 3, 4, 3, 2, 1]
export function prepare(g, t, skip, v) {
  const raw = samples(t)
  if (raw.length < 5) return
  const pts = [],
    xx = [],
    flags = [],
    heights = [],
    speeds = [], roads=[]
  let bad = false
  for (let i = 0; i < raw.length; i++) {
    let p = raw[i],
      r = p.r,
      b = r.bridge,
      x = 0,
      z = 0
    for (let j = -3; j <= 3; j++) {
      const q = raw[clamp(i + j, 0, raw.length - 1)],
        k = w[j + 3] / 16
      x += (q.x - q.dz * q.off) * k
      z += (q.z + q.dx * q.off) * k
    }
    const check = (x, z) => {
      if (!g.inside(x, z, 16)) return
      if (b) {
        const q = b.nearest(x, z)
        if (q.d <= b.w / 2 - 3.22) return { x, z, y: b.height(q.s) + 0.04, bridge: b.i }
      }
      if (r.profile) {
        const q = r.path.nearest(x, z)
        if (q.d > r.w * 0.5 - 0.58 && q.s > 3 && q.s < r.path.len - 3 &&
            !(r.rise(q.s)<.25 && r.f&4 && q.d<r.w*.5+5.5))return
        const y = r.roadY(q.s, x, z)
        if (!r.tube && g.collision(x, z, 1.42, y)) return
        return { x, z, y, bridge: -1 }
      }
      const y = level(x, z),
        ground = g.surface(x, z, -1, y + 0.16, 1)
      if((ground.wet && !(r.f&2))||ground.port)return
      // A surface route may cross another road's ramp in projection.
      // Follow this way rather than snapping up to the nearby flyover.
      const height=ground.way||ground.bridge>=0||ground.wet ?
        y+[.274,.248,.225,.207,.192,.175,.163][r.k]+(r.f&2?.05:0) : ground.y
      if(g.collision(x,z,1.61,height))return
      return {x,z,y:height,bridge:-1}
    }
    let q = check(x, z)
    if (!q) {
      q = check(mix(x, p.x, 0.5), mix(z, p.z, 0.5)) || check(p.x, p.z)
      const m = clamp(r.w * 0.5 - 1, 1, 4.65)
      for (let off = 1; !q && off <= m + 0.01; off += 0.75)
        q = check(p.x - p.dz * off, p.z + p.dx * off) || check(p.x + p.dz * off, p.z - p.dx * off)
    }
    if (!q) {
      bad = true
      if(t.rejected)t.rejected.push([r.sid,x,z])
      skip.add(r)
      continue
    }
    const prev = pts.at(-1)
    const span = prev ? distance(prev, q) : 0
    if (prev && span < 0.34) continue
    const add = (u, pace) => {
      pts.push(u)
      xx.push(u.x, u.z)
      flags.push(u.bridge)
      heights.push(u.y)
      speeds.push(r.maxspeed?min(pace,r.maxspeed/3.6):pace)
      roads.push(r)
    }
    // Lane-width changes can leave two safe samples either side of a projecting
    // building corner. Test the intervening chord as well as the two samples.
    if (span > 2.19 && !b && !r.tube && q.bridge < 0 && prev.bridge < 0) {
      const dx = (q.x - prev.x) / span,
        dz = (q.z - prev.z) / span
      const n = Math.ceil(span / 1.59)
      for (let k = 1; k < n; k++) {
        const frac = k / n,
          cx = mix(prev.x, q.x, frac),
          cz = mix(prev.z, q.z, frac)
        if (!g.collision(cx, cz, 1.31, mix(prev.y, q.y, frac))) continue
        let alt
        for (let d = 0.46; !alt && d <= min(3.45, r.w * 0.42); d += 0.46) {
          alt = check(cx - d * dz, cz + d * dx) || check(cx + d * dz, cz - d * dx)
        }
        if (!alt) {
          bad = true
          skip.add(r)
          break
        }
        if (distance(pts.at(-1), alt) > 0.34 && distance(q, alt) > 0.34) add(alt, 7.66)
      }
    }
    add(q, b ? 24.5 : [23, 21, 18, 16, 12, 9][r.k] || 9)
  }
  if (bad || pts.length < 4) return
  const path = new Path(xx),
    len = path.len,
    D = path.ds,
    last = D.length - 1
  // Curvature and a backward braking pass slow the car before each turn.
  for (let i = last; i >= 0; i--) {
    const s = D[i],
      a = smoothHeading(path, s - 3.5, 3.6),
      b = smoothHeading(path, s + 3.5, 3.6)
    let turn = abs(delta(a, b))
    let cap = min(speeds[i], Math.sqrt(43 / (turn + 0.024)))
    for (let j = i; j > 0 && D[i] - D[j] < 6; j--) {
      if (abs(heights[j] - heights[j - 1]) > 0.62) cap = min(cap, 9)
    }
    speeds[i] = i === last ? 1.2 : min(cap, Math.sqrt(speeds[i + 1] ** 2 + 11.6 * (D[i + 1] - D[i])))
  }
  // Keep the vehicle's tangent continuous through roundabouts and very
  // tight turns. Unwrap before filtering so north is not a discontinuity.
  const heading = []
  for (let i = 0; i <= last; i++) {
    const yaw = smoothHeading(path, D[i] + min(0.85, speeds[i] * 0.087), clamp(speeds[i] * 0.45, 2.45, 7.4))
    heading.push(!i ? yaw : heading[i - 1] + delta(heading[i - 1], yaw))
  }
  const smooth = heading.map((h, i) => {
    let sum = 0,
      k = 0
    for (let j = max(i - 4, 0); j <= min(i + 4, last); j++) {
      const weight = max(0, 4.5 - abs(D[i] - D[j]))
      sum += weight * heading[j]
      k += weight
    }
    return sum / k
  })
  for (let i = 1; i <= last; i++) {
    const limit = (D[i] - D[i - 1]) * 0.39
    smooth[i] = clamp(smooth[i], smooth[i - 1] - limit, smooth[i - 1] + limit)
  }
  for (let i = last - 1; i >= 0; i--) {
    const rate = abs(smooth[i] - smooth[i + 1]) / (D[i + 1] - D[i])
    speeds[i] = min(
      speeds[i],
      1.6 / max(0.03, rate),
      Math.sqrt(speeds[i + 1] ** 2 + 11.6 * (D[i + 1] - D[i])),
    )
  }
  function index(s) {
    let a = 0,
      b = last
    while (a + 1 < b) {
      let k = (a + b) >> 1
      if (D[k] < s) a = k
      else b = k
    }
    return a
  }
  return {
    mode: 1,
    name: v.name,
    end: v.name + '附近',
    desc: '沿路游览',
    taxi: true,
    lights:routeLights(path,roads,t.publicBus),
    roadAt(s){return roads[index(s)]},
    destination: v,
    path,
    len,
    speed: 22,
    aim: 0.19,
    speedAt(s) {
      const a = index(s)
      return mix(speeds[a], speeds[a + 1], clamp((s - D[a]) / (D[a + 1] - D[a]), 0, 1))
    },
    at(s) {
      let i = index(s),
        v = clamp((s - D[i]) / (D[i + 1] - D[i]), 0, 1),
        q = path.at(s)
      q.bridge = flags[i + (v > 0.5 ? 1 : 0)]
      q.y = mix(heights[i], heights[i + 1], v)
      q.yaw = mix(smooth[i], smooth[i + 1], v)
      return q
    },
  }
}
// Refuse to send a tour through an impassable road. The map can still
// display the destination if there is no satisfactory connected route.
export function roadTrip(g, nav, from, v) {
  const skip = new Set(),
    end = v.access || v.dest || v
  for (let trial = 0; trial < 5; trial++) {
    const route = nav.find(from, end, false, skip)
    if (!route || route.len < 14 || distance(route.finish, end) > 540) return null
    const count = skip.size
    const trip = prepare(g, route, skip, v)
    if (trip) {
      trip.itinerary = route
      return trip
    }
    if (skip.size === count) return null
  }
  return null
}

// Scenic rides follow the same offline street network as a car journey.
// Stops, route names and speed are for the simulation only.
export function busTrips(g, nav, sites) {
  const lines = [
    ['沿江观光巴士', '龙王阁', '武汉天地', '从龙王阁沿江到武汉天地，途经江汉关'],
    ['三镇穿行巴士', '江汉关', '黄鹤楼', '从汉口出发，过江汉桥和长江大桥到黄鹤楼'],
    ['武昌东行巴士', '红楼', '湖北省博物馆', '从首义广场驶向东湖边的湖北省博物馆'],
  ]
  const rides = []
  for (let [name, a, b, desc] of lines) {
    const dest = sites.find((v) => v.name === b),
      start = sites.find((v) => v.name === a)
    if (!start || !dest) continue
    const ride = roadTrip(g, nav, start, dest)
    if (!ride) continue
    const speedAt = ride.speedAt
    rides.push({
      ...ride,
      name,
      desc,
      coach: true,
      taxi: false,
      aim: 0.19,
      speed: 15.4,
      speedAt: (s) => min(15.4, speedAt(s) * 0.85),
    })
  }
  return rides
}

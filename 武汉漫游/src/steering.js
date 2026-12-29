import { angle, level, delta, project, abs, clamp, min, max, sin, cos, laneCount } from './geo.js'

// Optional gentle lane centring for free driving. Use the player's current
// direction to select a nearby through lane. Never choose a sharp turn or
// apply throttle. This deliberately ignores the destination on the map.
function target(p) {
  const theta = p.yaw,
    v = p.speed,
    L = clamp(v * 0.52, 5.3, 18.4)
  const f = sin(theta),
    h = -cos(theta),
    x = p.x + L * f,
    z = p.z + L * h
  let best = Infinity,
    result = null
  for (const a of p.g.rg.point(x, z)) {
    const r = a.r
    if (r.k > 4 || r.f & 8 || r.bridge || r.w < 4) continue
    const sign = f * a.dx + h * a.dz < 0 ? -1 : 1
    if (sign < 0 && r.f & 1) continue
    const heading = angle(a.dx * sign, a.dz * sign)
    const bend = abs(delta(theta, heading))
    const same = p.laneRef?.r === r
    if (bend > (same ? 0.69 : 0.42)) continue
    const q = project(x, z, a.x, a.z, a.X, a.Z)
    if (q.d > r.w * 0.5 + 1.4) continue
    const y = r.profile ? r.roadY(a.start + q.v * a.l, q.x, q.z) : level(q.x, q.z) + 0.2
    if (abs(p.y - y) > 2.5) continue
    const n = laneCount(r),
      w = r.w / n
    const off = (z - q.z) * a.dx - (x - q.x) * a.dz
    const at = clamp(Math.round(off / w + n * 0.5 - 0.5), 0, n - 1)
    const center = (at + 0.5 - n * 0.5) * w
    const tx = q.x - a.dz * center,
      tz = q.z + a.dx * center
    const along = (tx - p.x) * f + (tz - p.z) * h
    if (along < L * 0.47) continue
    const turn = delta(theta, angle(tx - p.x, tz - p.z))
    if (abs(turn) > (same ? 0.68 : 0.44)) continue
    const cost = abs(turn) * 8 + bend * 4 + abs(along - L) * 0.66 + (same ? -0.52 : 0) + r.k * 0.09
    if (cost < best) {
      best = cost
      result = { r, x: tx, z: tz, heading }
    }
  }
  return result
}
export function steer(p, dt, input) {
  if (!p.assist || input.side || p.speed < 3.3 || p.bridge >= 0 || input.brake) {
    p.laneRef = null
    p.sampleDelay = 0
    if (input.side) p.manualDelay = 0.48
    return
  }
  p.manualDelay -= dt
  if (p.manualDelay > 0 || abs(p.turn) > 0.07) return
  p.sampleDelay -= dt
  if (p.sampleDelay <= 0) {
    p.laneRef = target(p)
    p.sampleDelay = 0.061
  }
  const a = p.laneRef
  if (!a) return
  const aim = angle(a.x - p.x, a.z - p.z)
  const difference = delta(p.yaw, aim) * 0.82 + delta(p.yaw, a.heading) * 0.18
  const limit = dt * clamp(1.24 - p.speed * 0.018, 0.37, 1.13)
  p.yaw += clamp(difference * (1 - Math.exp(-dt * 6.56)), -limit, limit)
}

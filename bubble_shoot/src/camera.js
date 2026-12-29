import { V, clamp } from './art.js'
import { BX, BZ, DECK, obstructions as blocks, current } from './layout.js'
const EPS = 0.0001
export function front(yaw, pitch) {
  return new V(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch))
}

function slab(l, r, b, f, y0, y1, src, dir) {
  const dx = 1 / (dir.x || 1e-9),
    dy = 1 / (dir.y || 1e-9),
    dz = 1 / (dir.z || 1e-9)
  const a = (l - src.x) * dx,
    A = (r - src.x) * dx,
    c = (b - src.z) * dz,
    C = (f - src.z) * dz,
    d = (y0 - src.y) * dy,
    D = (y1 - src.y) * dy
  let t = Math.max(0, Math.min(a, A), Math.min(c, C), Math.min(d, D))
  if (t > Math.min(Math.max(a, A), Math.max(c, C), Math.max(d, D))) return Infinity
  return t
}
export function scenery(src, dir, max = 75) {
  let d = dir.y < 0 ? Math.min(max, -src.y / dir.y) : max
  for (const o of blocks) d = Math.min(d, slab(o.l, o.r, o.b, o.f, o.base, o.h, src, dir))
  for (let s of [-1, 1]) {
    let l = s < 0 ? -BX : DECK,
      r = s < 0 ? -DECK : BX
    d = Math.min(d, slab(l, r, -6, 6, 0, 2, src, dir))
    for (let j of [-1, 1]) {
      const t = slab(l, r, j === 1 ? 6 : -12, j === 1 ? 12 : -6, 0, 2, src, dir)
      if (t >= d) continue
      let slope = dir.y + (dir.z * j) / 3,
        clear = src.y - 4 + (src.z * j) / 3
      let hit = clear + slope * t <= 0 ? t : slope < 0 ? -clear / slope : Infinity
      if (hit >= t && hit < d) {
        let x = src.x + dir.x * hit,
          z = j * (src.z + dir.z * hit)
        if (x >= l - EPS && x <= r + EPS && z >= 6 - EPS && z <= 12 + EPS) d = hit
      }
    }
  }
  return d
}

// Sweep from the pilot to the lens. Props have a small guard band so the
// edges of the near plane cannot stick through cover during a pan.
function safeBoom(eye, ray, length) {
  const margin = 0.19
  const bottom = eye.clone()
  bottom.y -= margin
  let safe = scenery(bottom, ray, length + 0.05)
  // Raised lanes and ramps also have a vertical inner face.
  if (Math.abs(eye.x) > DECK - 5.2 && Math.abs(eye.x) < DECK) {
    const side = bottom.clone()
    side.x += Math.sign(eye.x) * Math.min(margin, DECK - 0.001 - Math.abs(eye.x))
    safe = Math.min(safe, scenery(side, ray, length + 0.05))
  }
  for (const o of blocks) {
    const gap = o.base > 0 ? 0.27 : margin
    safe = Math.min(safe, slab(o.l - gap, o.r + gap, o.b - gap, o.f + gap, o.base - gap, o.h + gap, eye, ray))
  }
  // Keep the lens on the playable side of the houses, trees and rails.
  if (Math.abs(ray.x) > EPS) safe = Math.min(safe, (Math.sign(ray.x) * (BX - 0.11) - eye.x) / ray.x)
  if (Math.abs(ray.z) > EPS) safe = Math.min(safe, (Math.sign(ray.z) * (BZ - 0.1) - eye.z) / ray.z)
  if (current.index === 0) {
    // Cloth canopies are wider than the two collidable parasol poles.
    for (const s of [-1, 1]) {
      const x = (BX - 1.37) * s,
        z = -0.75 * s
      const roof = slab(x - 2.4, x + 2.4, z - 2.4, z + 2.4, 4.69, 6.14, eye, ray)
      if (roof > 0) safe = Math.min(safe, roof)
    }
  }
  return clamp((safe - 0.05) / length, 0, 1)
}

// The camera converges at medium range rather than selecting a different
// pivot every time an enemy runs under the reticle. The actual shot is
// resolved in two steps in Match.aimSolution.
export function cameraPose(eye, player, third, ads = 0, reach = 1) {
  const { yaw, pitch } = player,
    forward = front(yaw, pitch)
  if (!third) return { position: eye, dir: forward, forward, distance: 0, limit: 1 }
  const right = new V(Math.cos(yaw), 0, -Math.sin(yaw)),
    up = right.clone().cross(forward)
  const boom = right
    .clone()
    .multiplyScalar(1.885 - 0.505 * ads)
    .addScaledVector(up, 0.857 - 0.247 * ads)
    .addScaledVector(forward, -4.52 + 1.68 * ads)
  const len = boom.length()
  boom.normalize()
  const limit = safeBoom(eye, boom, len)
  const extension = len * Math.min(reach, limit)
  // Near hard cover, blend the lens back into the player's sight line.
  // The first-person weapon comes back up over this same interval.
  const t = clamp((extension - 0.68) / 0.86, 0, 1)
  const distance = extension * t * t * (3 - 2 * t)
  const position = eye.clone().addScaledVector(boom, distance)
  const dir = eye.clone().addScaledVector(forward, 10.85).sub(position).normalize()
  return { position, dir, forward, distance, limit }
}

import { maps, mapFor, roadContains, districtFor } from './maps.js'
// Metres, Y up. Heading zero looks along -Z, positive angles turn to the right.
export const TAU = Math.PI * 2
export const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))
export const mix = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, t) => mix(a, b, 1 - Math.exp(-t))
export const delta = (to, from) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const aimAt = (from, to) => Math.atan2(to.x - from.x, from.z - to.z)
export const XMAX = 157,
  ZMAX = 142
export const streets = { x: [-78, 82], z: [-108, 26, 110] }
export const home = maps.baoan.home
export const carStart = maps.baoan.cars[0]
export const districts = maps.baoan.districts
export const district = (p) => districtFor(maps.baoan, p)
export function random(seed) {
  return (min = 0, max = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return mix(min, max, seed / 4294967296)
  }
}
export const roadAt = (x, z) => maps.baoan.roads.some((r) => roadContains(r, x, z))
export function makeBox(x, z, w, d, h, a = 0, kind = 'prop', base = 0) {
  return { x, z, w, d, h, a, c: Math.cos(a), s: Math.sin(a), kind, base, rad: 0.5 * Math.sqrt(w * w + d * d) }
}
export function boxPoint(o, x, z) {
  return [o.x + o.c * x + o.s * z, o.z - o.s * x + o.c * z]
}
export function contact(x, z, r, b) {
  const dx = x - b.x,
    dz = z - b.z
  if (Math.abs(dx) > b.rad + r || Math.abs(dz) > b.rad + r) return null
  const u = dx * b.c - dz * b.s,
    v = dx * b.s + dz * b.c
  let nx = u - clamp(u, -b.w * 0.5, b.w * 0.5),
    nz = v - clamp(v, -b.d * 0.5, b.d * 0.5)
  const dd = nx * nx + nz * nz
  if (dd >= r * r) return null
  let depth
  if (dd > 1e-10) {
    const mag = Math.sqrt(dd)
    nx /= mag
    nz /= mag
    depth = r - mag
  } else if (b.w * 0.5 - Math.abs(u) < b.d * 0.5 - Math.abs(v)) {
    nx = u >= 0 ? 1 : -1
    nz = 0
    depth = r + b.w * 0.5 - Math.abs(u)
  } else {
    nx = 0
    nz = v >= 0 ? 1 : -1
    depth = r + b.d * 0.5 - Math.abs(v)
  }
  return { x: (nx * b.c + nz * b.s) * depth, z: (-nx * b.s + nz * b.c) * depth }
}
// Slab intersection for solids and sightlines, including cars rotated off the world axes.
export function rayBox(p, d, b, far = 1e3, pad = 0) {
  const xx = p.x - b.x,
    zz = p.z - b.z
  if (Math.abs(xx) > far + b.rad + pad || Math.abs(zz) > far + b.rad + pad) return Infinity
  let lo = 0,
    hi = far
  let origin = xx * b.c - zz * b.s,
    speed = d.x * b.c - d.z * b.s,
    extent = b.w * 0.5 + pad
  for (let axis = 0; axis < 3; axis++) {
    if (axis === 1) {
      origin = xx * b.s + zz * b.c
      speed = d.x * b.s + d.z * b.c
      extent = b.d * 0.5 + pad
    }
    if (axis === 2) {
      origin = p.y - (b.h + b.base) * 0.5
      speed = d.y
      extent = (b.h - b.base) * 0.5 + pad
    }
    if (Math.abs(speed) < 0.000001) {
      if (Math.abs(origin) > extent) return Infinity
    } else {
      const n = (-extent - origin) / speed,
        f = (extent - origin) / speed
      lo = Math.max(lo, Math.min(n, f))
      hi = Math.min(hi, Math.max(n, f))
      if (hi < lo) return Infinity
    }
  }
  return lo
}
export function raySphere(p, d, x, y, z, r) {
  let dx = x - p.x,
    dy = y - p.y,
    dz = z - p.z
  const t = dx * d.x + dy * d.y + dz * d.z
  if (t < 0) return Infinity
  const h = r * r - (dx * dx + dy * dy + dz * dz - t * t)
  return h < 0 ? Infinity : Math.max(0, t - Math.sqrt(h))
}
export class Space {
  constructor(mapId = 'baoan') {
    this.profile = mapFor(mapId)
    this.mapId = this.profile.id
    this.bounds = this.profile.bounds
    this.walls = []
    this.cars = []
    this.traffic = []
    this.world = []
  }
  roadAt(x, z) {
    return this.profile.roads.some((r) => roadContains(r, x, z))
  }
  district(p) {
    return districtFor(this.profile, p)
  }
  contains(x, z, r = 0) {
    const b = this.bounds
    return x >= b.minX + r && x <= b.maxX - r && z >= b.minZ + r && z <= b.maxZ - r
  }
  add(...args) {
    const b = makeBox(...args)
    this.walls.push(b)
    return b
  }
  compile() {
    this.world = this.walls.concat(this.cars, this.traffic)
  }
  ray(p, dir, far = 250, pad = 0, ignore = null) {
    let t = far
    if (dir.y < -0.0001) t = Math.min(t, Math.max(0, (p.y - pad) / -dir.y))
    for (const b of this.world)
      if (b !== ignore && b.kind !== 'water') {
        const hit = rayBox(p, dir, b, t, pad)
        if (hit < t) t = hit
      }
    return t
  }
  free(x, z, r, ignore = null, y = 0) {
    if (!this.contains(x, z, r)) return false
    return !this.world.some((b) => b !== ignore && y < b.h - 0.03 && y + 1.65 > b.base && contact(x, z, r, b))
  }
  move(p, dx, dz, r, y = 0, ignore = null, high = 1.76) {
    p.x += dx
    p.z += dz
    let hit = false
    for (let pass = 0; pass < 3; pass++) {
      let changed = false
      for (const b of this.world) {
        if (
          b === ignore ||
          (b.kind === 'riser' && y >= b.h - 0.139) ||
          y >= b.h - 0.02 ||
          y + high < b.base ||
          Math.abs(p.x - b.x) > b.rad + r
        )
          continue
        const v = contact(p.x, p.z, r, b)
        if (v) {
          p.x += v.x
          p.z += v.z
          hit = changed = true
        }
      }
      if (!changed) break
    }
    const b = this.bounds
    if (!this.contains(p.x, p.z, r)) hit = true
    p.x = clamp(p.x, b.minX + r, b.maxX - r)
    p.z = clamp(p.z, b.minZ + r, b.maxZ - r)
    return hit
  }
  floor(x, z, r, y) {
    let h = 0
    for (const b of this.world) if (b.h > h && b.h <= y + 0.14 && contact(x, z, r, b)) h = b.h
    return h
  }
}

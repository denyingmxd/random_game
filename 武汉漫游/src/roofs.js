import * as T from 'three'
import { Batch, M } from './mesh.js'
import { distance, noise, polyInside, max, min, abs, cos, sin, PI } from './geo.js'

// Roof details are only instanced around the view. Their shadows and roof
// plates are baked into the same little mesh, leaving the city batch intact.
function cooling() {
  const b = new Batch()
  b.box(0.23, 0.028, 0.23, 5.93, 0.04, 3.11, 0x5e615f)
  for (const x of [-1.26, 1.26]) {
    b.box(x, 0.654, 0, 2.27, 1.205, 1.89, 0xd5d5cd, 21)
    for (const d of [-1, 1]) {
      b.box(x, 0.592, d * 0.957, 2.02, 0.79, 0.046, 0x515a62, 21)
      for (let i = 0; i < 4; i++) b.box(x, 0.226 + i * 0.2, d * 0.986, 2.012, 0.037, 0.043, 0x9caaaf)
    }
    b.cyl(x, 1.331, 0, 0.812, 0.152, 0x969b97, 12, 21)
    b.cyl(x, 1.419, 0, 0.672, 0.047, 0x36424b, 12)
    for (let i = 0; i < 4; i++) {
      let t = (i * PI) / 4
      b.box(x, 1.454, 0, 0.063, 0.027, 1.35, 0x7a8687, 21, t)
    }
    b.cyl(x, 1.461, 0, 0.153, 0.069, 0x818887, 6)
  }
  return b
}
function panel() {
  const b = new Batch()
  b.box(0.2, 0.03, 0.14, 7.408, 0.05, 4.221, 0x485354)
  for (let n = -1; n <= 1; n++) {
    for (let j = 0; j < 2; j++) {
      let x = n * 2.345,
        h = 0.307 + 0.42 * j,
        z = 1.01 - 2.024 * j
      b.box(x, h - 0.109, z, 1.83, 0.215, 1.22, 0x7b8385, 21)
      b.face(
        [x - 1.149, h - 0.2, z + 0.993],
        [x + 1.149, h - 0.2, z + 0.993],
        [x + 1.149, h + 0.2, z - 0.993],
        [x - 1.149, h + 0.2, z - 0.993],
        0x264461,
      )
      for (let k = -1; k <= 1; k++) {
        b.beam(
          [x + k * 0.596, h - 0.18, z + 0.993],
          [x + k * 0.596, h + 0.22, z - 0.993],
          0.022,
          0x8fa6b2,
          4,
          21,
        )
      }
      for (let s of [-1, 1]) b.box(x, h + 0.019 - s * 0.2, z + s * 0.992, 2.311, 0.051, 0.078, 0xb0bfba, 21)
      b.box(x, h + 0.021, z, 2.308, 0.038, 0.032, 0x789490)
    }
  }
  return b
}
function utility() {
  const b = new Batch()
  b.box(0.4, 0.045, 0.38, 6.932, 0.032, 5.03, 0x707271)
  b.box(0, 0.853, 0, 5.66, 1.678, 3.443, 0xbcb7a8, 23)
  b.box(0, 1.742, 0, 5.954, 0.174, 3.73, 0xede8dd, 21)
  for (let x of [-1.795, -0.895, 0]) b.box(x, 0.845, 1.73, 0.686, 0.889, 0.046, 0x404f54)
  b.box(1.389, 0.839, 1.738, 0.944, 1.599, 0.071, 0x798287, 21)
  b.cyl(1.89, 0.76, -2.07, 0.326, 1.515, 0xc4c9bd, 6)
  return b
}
class SetOfRoofs {
  constructor(r, build) {
    const mesh = (this.mesh = new T.InstancedMesh(build().geo(), r.mat, 1100))
    mesh.frustumCulled = false
    mesh.count = 0
    mesh.name = '屋面设施'
    mesh.visible = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    r.noShadow.push(mesh)
    r.scene.add(mesh)
  }
}
export class Roofs {
  constructor(r, g) {
    this.r = r
    this.g = g
    this.q = -1
    this.m = [cooling, panel, utility].map((fn) => new SetOfRoofs(r, fn).mesh)
    this.matrix = new T.Matrix4()
  }
  update(p) {
    const q = this.r.quality
    if (p.y < 15 || p.y > 820 || q === 0) {
      if (this.last) {
        this.last = null
        for (let m of this.m) m.visible = false
      }
      return
    }
    if (this.last && distance(this.last, p) < 152 && abs(this.last.y - p.y) < 70 && this.q === q) return
    this.last = { x: p.x, z: p.z, y: p.y }
    this.q = q
    for (let m of this.m) m.count = 0
    const range = q === 2 ? 1020 : 808
    for (let b of this.g.bg.query(p.x, p.z, range)) {
      if (!b.flat || b.top > p.y + 11 || b.h < 5.65 || b.h > 110) continue
      const f = noise(b.cx, b.cz + 37)
      if (f < 0.22) continue
      const x = b.cx,
        z = b.cz
      if ((p.x - x) ** 2 + (p.z - z) ** 2 > range * range || min(b.X - b.x, b.Z - b.z) < 10.52) continue
      const pts = b.p
      let theta = 0,
        L = 0
      for (let j = pts.length - 2, i = b.start; i < pts.length; j = i, i += 2) {
        const dx = pts[i] - pts[j],
          dz = pts[i + 1] - pts[j + 1],
          D = dx * dx + dz * dz
        if (D > L) {
          L = D
          theta = Math.atan2(dz, dx)
        }
      }
      const c = cos(theta),
        s = sin(theta)
      const inner = (u, v) => polyInside(x + u * c - v * s, z + u * s + v * c, pts, b.start)
      const wide = L > 980,
        high = b.h > 63 || (b.h > 27 && (b.kind === 3 || b.kind === 8))
      const add = (kind, u, v, k) => {
        // Keep the full equipment footprint on the roof of irregular blocks.
        for (let a of [-1, 1]) for (let d of [-1, 1]) if (!inner(u + a * 3.68 * k, v + d * 2.45 * k)) return
        const t = this.m[kind]
        if (t.count >= 1100) return
        this.matrix.set(
          c * k,
          0,
          -s * k,
          x + u * c - v * s,
          0,
          k,
          0,
          b.top + 0.052,
          s * k,
          0,
          c * k,
          z + u * s + v * c,
          0,
          0,
          0,
          1,
        )
        t.setMatrixAt(t.count++, this.matrix)
      }
      const k = 0.69 + 0.34 * noise(z, x)
      if (!high) add(f < 0.596 ? 2 : f < 0.805 ? 1 : 0, wide ? -6.1 : 0, 0, k)
      if (wide) add(f < 0.53 ? 0 : 1, high ? 11.7 : 5.11, 0, k)
      if (!high && L > 1660 && f > 0.5) add(1, 13.72, 0, k)
    }
    for (let m of this.m) {
      m.visible = m.count > 0
      if (!m.visible) continue
      m.instanceMatrix.clearUpdateRanges()
      m.instanceMatrix.addUpdateRange(0, m.count * 16)
      m.instanceMatrix.needsUpdate = true
    }
  }
}

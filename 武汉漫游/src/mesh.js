import * as T from 'three'
import { TAU, PI, floor, sin, cos, hypot, min, max, round, abs } from './geo.js'
export const M = {
  SOLID: 0,
  ROAD: 1,
  PAVE: 2,
  GRASS: 3,
  WOODLAND: 4,
  FLAT: 5,
  HOME: 6,
  BRICK: 7,
  GLASS: 8,
  TOWER: 9,
  STONE: 10,
  SHOP: 11,
  CAFE: 12,
  SIGN: 13,
  TREE: 14,
  SPRING: 15,
  LAMP: 16,
  TILE: 17,
  ROOF: 18,
  CARGLASS: 19,
  NEON: 20,
  METAL: 21,
  PANE: 22,
  WALL: 23,
  WHITE: 24,
  BULB: 25,
  CLOCK: 26,
  LIGHT: 27,
  SHADE: 28,
  BARK: 29,
  GROUND: 30,
  LED: 31,
  SCREEN: 32,
  ROAD_MARK: 33,
  RAIL: 34,
  COURT: 35,
  STRIPE: 36,
  FLASH: 37,
  BOAT: 38,
  SIGNAL_ALT: 39,
  TUBE: 57,
  LINER: 58,
  VERMILION: 59,
  STEP: 60,
  LIMESTONE: 64,
  RED_BRICK: 73,
  GALAXY: 74,
  MARQUEE: 75,
  OFFICE: 76,
  RIBBON: 77,
  SAND: 63,
  SANDSTONE: 62, // 61 is reserved by the instanced foliage vertex shader
}
// Colors are authored directly in sRGB for one mapped material used by all meshes.
export function tint(c, f = 1) {
  return (
    (min(255, (c >> 16) * f) << 16) | (min(255, ((c >> 8) & 255) * f) << 8) | min(255, (c & 255) * f) | 0
  )
}
export const offset = (p, v, s) => [p[0] + v[0] * s, p[1] + v[1] * s, p[2] + v[2] * s]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const unit = (a) => {
  let len = hypot(...a) || 1
  return a.map((v) => v / len)
}
export const world = (x, y, z, t) => {
  const c = cos(t),
    s = sin(t)
  return (a, b, d) => [x + c * a - s * d, y + b, z + s * a + c * d]
}
export class Batch {
  constructor() {
    this.pos = []
    this.uv = []
    this.rgba = []
    this.ind = []
    this.cs = 1
    this.sn = 0
    this.x = 0
    this.y = 0
    this.z = 0
  }
  origin(x = 0, y = 0, z = 0, t = 0) {
    this.x = x
    this.y = y
    this.z = z
    this.cs = cos(t)
    this.sn = sin(t)
    return this
  }
  loc(a, b, d) {
    return [this.x + this.cs * a - this.sn * d, this.y + b, this.z + this.sn * a + this.cs * d]
  }
  vert(x, y, z, u, v, c, m) {
    this.pos.push(this.x + this.cs * x - this.sn * z, this.y + y, this.z + this.sn * x + this.cs * z)
    this.uv.push(u, v)
    this.rgba.push(c >> 16, (c >> 8) & 255, c & 255, m)
  }
  point(q, u, v, c, m) {
    this.vert(q[0], q[1], q[2], u, v, c, m)
  }
  face(a, b, c, d, col, mat = 0, w = 1, h = 1, x = 0, y = 0, bottom = col) {
    const n = this.pos.length / 3
    this.point(a, x, y, bottom, mat)
    this.point(b, x + w, y, bottom, mat)
    this.point(c, x + w, y + h, col, mat)
    this.point(d, x, y + h, col, mat)
    this.ind.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  tri(a, b, c, col, mat = 0, w = 1, h = 1) {
    const n = this.pos.length / 3
    this.point(a, 0, 0, col, mat)
    this.point(b, w, 0, col, mat)
    this.point(c, w * 0.5, h, col, mat)
    this.ind.push(n, n + 1, n + 2)
  }
  // Ground polygon, including courtyards, water holes, and islands.
  polygon(rings, y, col, mat = 0, base = 0) {
    if (!rings[0] || rings[0].length < 6) return
    const ns = this.pos.length / 3,
      vs = []
    for (const ring of rings) {
      let r = []
      for (let i = 0; i < ring.length; i += 2) {
        let x = ring[i],
          z = ring[i + 1]
        r.push({ x: x, y: z })
        this.vert(x, typeof y === 'function' ? y(x, z) + base : y, z, x, z, col, mat)
      }
      vs.push(r)
    }
    if (vs.length === 1 && vs[0].length === 4) {
      this.ind.push(ns, ns + 1, ns + 2, ns + 2, ns + 3, ns)
      return
    }
    let ix = T.ShapeUtils.triangulateShape(
      vs[0].map((q) => new T.Vector2(q.x, q.y)),
      vs.slice(1).map((items) => items.map((q) => new T.Vector2(q.x, q.y))),
    )
    for (let i of ix) this.ind.push(ns + i[0], ns + i[1], ns + i[2])
  }
  plane(x, y, z, w, l, col, m = 0, t = 0) {
    let a = w * 0.5 * cos(t),
      b = w * 0.5 * sin(t),
      c = -l * 0.5 * sin(t),
      d = l * 0.5 * cos(t)
    this.face(
      [x - a + c, y, z - b + d],
      [x + a + c, y, z + b + d],
      [x + a - c, y, z + b - d],
      [x - a - c, y, z - b - d],
      col,
      m,
    )
  }
  wall(x, y, z, w, h, col, m = 0, t = 0, uv = [0, 0, 1, 1]) {
    // A missing optional sign must not abort the model or subsequent frames.
    if(uv===null)return
    let a = w * 0.5 * cos(t),
      b = w * 0.5 * sin(t),
      p = y - h * 0.5,
      q = y + h * 0.5
    this.face(
      [x - a, p, z - b],
      [x + a, p, z + b],
      [x + a, q, z + b],
      [x - a, q, z - b],
      col,
      m,
      uv[2],
      uv[3],
      uv[0],
      uv[1],
    )
  }
  box(x, y, z, w, h, l, col, m = 0, t = 0, top = null) {
    let u = w * 0.5 * cos(t),
      v = w * 0.5 * sin(t),
      a = -l * 0.5 * sin(t),
      b = l * 0.5 * cos(t),
      lo = y - h * 0.5,
      hi = y + h * 0.5
    let A = [x - u + a, lo, z - v + b],
      B = [x + u + a, lo, z + v + b],
      C = [x + u - a, lo, z + v - b],
      D = [x - u - a, lo, z - v - b]
    let E = [A[0], hi, A[2]],
      F = [B[0], hi, B[2]],
      G = [C[0], hi, C[2]],
      I = [D[0], hi, D[2]]
    const physical = [5, 6, 7, 8, 9, 10, 17, 18, 22, 23, 24, 29, 31].includes(m)
    let tw = physical ? w : 1,
      th = physical ? h : 1,
      tl = physical ? l : 1
    this.face(A, B, F, E, col, m, tw, th)
    this.face(B, C, G, F, col, m, tl, th)
    this.face(C, D, I, G, col, m, tw, th)
    this.face(D, A, E, I, col, m, tl, th)
    this.face(E, F, G, I, top ?? col, physical ? 0 : m, tw, tl)
    this.face(D, C, B, A, tint(col, 0.78), 0)
  }
  cyl(x, y, z, r, h, col, n = 12, m = 0, rt = r, t = 0, caps = true) {
    // y is the centre of the cylinder.
    let y0 = y - h / 2,
      y1 = y + h / 2,
      px = x + cos(t) * r,
      pz = z + sin(t) * r,
      tx = x + cos(t) * rt,
      tz = z + sin(t) * rt
    let A = [px, y0, pz],
      D = [tx, y1, tz],
      len = (TAU * ((r + rt) * 0.5)) / n
    for (let i = 1; i <= n; i++) {
      let a = t + (i * TAU) / n,
        c = cos(a),
        s = sin(a),
        B = [x + c * r, y0, z + s * r],
        C = [x + c * rt, y1, z + s * rt]
      this.face(A, B, C, D, col, m, len, h, (i - 1) * len, 0)
      if (caps && rt > 0.005) this.tri(C, D, [x, y1, z], col)
      if (caps && r > 0.005) this.tri(A, B, [x, y0, z], col)
      A = B
      D = C
    }
  }
  // Arbitrary 3-D strut. Four sides for most distant cables, extra sides for close-up details.
  beam(a, b, r, col, n = 4, m = 0, r2 = r) {
    const dir = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
    const h = unit(cross(dir, abs(dir[1]) < 0.88 ? [0, 1, 0] : [0, 0, 1])),
      v = cross(dir, h)
    let e = [a[0] + r * h[0], a[1] + r * h[1], a[2] + r * h[2]],
      f = offset(b, h, r2)
    for (let i = 1; i <= n; i++) {
      let c = cos((i * TAU) / n),
        s = sin((i * TAU) / n),
        d = [c * h[0] + s * v[0], c * h[1] + s * v[1], c * h[2] + s * v[2]]
      let u = offset(a, d, r),
        w = offset(b, d, r2)
      this.face(e, u, w, f, col, m)
      e = u
      f = w
    }
  }
  capsule(a, b, r, c, n = 6, m = 0, r2 = r) {
    this.beam(a, b, r, c, n, m, r2)
    this.ball(...b, r2, r2, r2, c, n, 4, m)
  }
  ball(x, y, z, w, h, l, c, n = 10, rows = 6, m = 0) {
    let prev
    for (let i = 0; i <= rows; i++) {
      let a = PI * (i / rows - 0.5),
        k = cos(a),
        ring = []
      for (let j = 0; j <= n; j++) {
        let ang = (TAU * j) / n,
          p = [x + cos(ang) * w * k, y + sin(a) * h, z + sin(ang) * l * k]
        ring.push(p)
        if (i && j) this.face(prev[j - 1], prev[j], p, ring[j - 1], c, m)
      }
      prev = ring
    }
  }
  torus(x, y, z, rad, r, c, n = 32, m = 0, plane = 0, start = 0, arc = TAU) {
    let p
    for (let i = 0; i <= n; i++) {
      let a = start + (arc * i) / n,
        u = rad * cos(a),
        v = rad * sin(a)
      let q = plane === 0 ? [x + u, y, z + v] : plane === 1 ? [x + u, y + v, z] : [x, y + u, z + v]
      if (p) this.beam(p, q, r, c, 6, m)
      p = q
    }
  }
  // Loft horizontal or vertical cross sections in world coordinates.
  loft(rows, c, m = 0, close = true, cap = true) {
    const n = rows[0].length
    for (let i = 1; i < rows.length; i++)
      for (let j = 0; j < (close ? n : n - 1); j++) {
        let k = (j + 1) % n
        this.face(
          rows[i - 1][j],
          rows[i - 1][k],
          rows[i][k],
          rows[i][j],
          typeof c === 'function' ? c(i - 1, j) : c,
          m,
        )
      }
    if (cap)
      for (let row of [rows[0], rows[rows.length - 1]])
        for (let j = 2; j < n; j++)
          this.tri(row[0], row[j - 1], row[j], typeof c === 'function' ? c(0, 0) : c, m)
  }
  tree(x, y, z, h, k = 0, rot = 0, many = true) {
    let r = k >= 2 ? h * 0.962 : h * 0.755,
      s = k % 2,
      m = k >= 2 ? 15 : 14
    if (k === 2) r = h * 0.96
    const col = k === 1 ? 0xd3ebdb : k === 3 ? 0xd4f0d3 : 0xffffff
    const u = s * 0.5 + 0.002,
      w = 0.496
    for (let i = 0; i < (many ? 3 : 2); i++) {
      let t = rot + (i * PI) / (many ? 3 : 2)
      let a = cos(t) * r * 0.5,
        b = sin(t) * r * 0.5,
        p = y - (k >= 2 ? 0.015 : 0.035) * h
      this.face(
        [x - a, p, z - b],
        [x + a, p, z + b],
        [x + a, p + h, z + b],
        [x - a, p + h, z - b],
        col,
        m,
        w,
        0.997,
        u,
        0.001,
        tint(col, 0.55),
      )
    }
  }
  geo() {
    if (!this.pos.length) return null
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('look', new T.Uint8BufferAttribute(this.rgba, 4, false))
    g.setIndex(this.ind)
    g.computeBoundingSphere()
    return g
  }
  mesh(mat, parent, tag = '') {
    const g = this.geo()
    if (!g) return null
    const mesh = new T.Mesh(g, mat)
    if (parent) parent.add(mesh)
    mesh.name = tag
    return mesh
  }
}
export class Tiles {
  constructor(size = 740) {
    this.s = size
    this.tiles = new Map()
  }
  get(x, z) {
    const ix = floor(x / this.s),
      iz = floor(z / this.s),
      key = ix * 1000 + iz
    let m = this.tiles.get(key)
    if (!m) this.tiles.set(key, (m = new Batch()))
    return m
  }
  finish(renderer, dist, tag) {
    for (let [key, b] of this.tiles) {
      const obj = b.mesh(renderer.mat, renderer.scene, tag)
      if (obj) renderer.limit(obj, dist)
      this.tiles.delete(key)
    }
  }
}

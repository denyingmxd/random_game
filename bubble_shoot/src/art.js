import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export { T }
export const PI = Math.PI,
  TAU = PI * 2,
  V = T.Vector3
export const clamp = (a, b, c) => Math.min(c, Math.max(b, a)),
  mix = (a, b, t) => a + (b - a) * t
export const damp = (a, b, k, t) => mix(a, b, 1 - Math.exp(-k * t))
export const rand = (a, b) => a + (b - a) * Math.random()
export function rng(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}
export const pick = (a) => a[Math.floor(Math.random() * a.length)]
export const p = {
  ink: 0x15284b,
  night: 0x102141,
  gray: 0x47577b,
  teal: 0x04cbbb,
  mint: 0x5bfbe0,
  sky: 0x51dfff,
  blue: 0x168aff,
  cobalt: 0x1855cc,
  cream: 0xfff4cc,
  white: 0xfffefa,
  red: 0xff4756,
  rose: 0xff396c,
  pink: 0xff78ad,
  yellow: 0xffda27,
  orange: 0xff8425,
  lime: 0xa1e744,
  grape: 0x944dfa,
}
const geomCache = new Map(),
  matCache = new Map()
function geo(id, init) {
  let a = geomCache.get(id)
  if (!a) {
    a = init()
    geomCache.set(id, a)
  }
  return a
}
export function mat(color) {
  if (color.isMaterial) return color
  let a = matCache.get(color)
  if (!a) {
    a = new T.MeshPhongMaterial({ color, specular: 0x303033, shininess: 30 })
    matCache.set(color, a)
  }
  return a
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  if (parent) parent.add(g)
  return g
}
export function solid(parent, geometry, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const o = new T.Mesh(geometry, mat(color))
  o.position.set(x, y, z)
  o.scale.set(sx, sy, sz)
  parent.add(o)
  return o
}
export function box(g, c, x, y, z, w, h, d, r = 0, s = 1) {
  return r
    ? solid(
        g,
        geo(['r', w, h, d, r, s].join(), () => new RoundedBoxGeometry(w, h, d, s, r)),
        c,
        x,
        y,
        z
      )
    : solid(
        g,
        geo('b', () => new T.BoxGeometry()),
        c,
        x,
        y,
        z,
        w,
        h,
        d
      )
}
export function ball(g, c, x, y, z, w, h = w, d = w, n = 16) {
  return solid(
    g,
    geo('s' + n, () => new T.SphereGeometry(1, n, Math.max(5, (n * 0.625) | 0))),
    c,
    x,
    y,
    z,
    w,
    h,
    d
  )
}
export function cyl(g, c, x, y, z, rt, rb, h, n = 20) {
  let k = rb || rt || 1
  return solid(
    g,
    geo(['t', rt / k, rb / k, n].join(), () => new T.CylinderGeometry(rt / k, rb / k, 1, n)),
    c,
    x,
    y,
    z,
    k,
    h,
    k
  )
}
export function tube(g, c, x, y, z, r, len, n = 20) {
  let o = cyl(g, c, x, y, z, r, r, len, n)
  o.rotation.x = PI / 2
  return o
}
const UP = new V(0, 1, 0)
export function rod(g, c, a, b, r, r2 = r, n = 10) {
  const dir = new V(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
    v = cyl(g, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, r2, r, dir.length(), n)
  v.quaternion.setFromUnitVectors(UP, dir.normalize())
  return v
}
export function tor(g, c, x, y, z, r, t, flat = false, n = 24, s = 8, arc = TAU) {
  const a = solid(
    g,
    geo(['o', r, t, n, s, arc].join(), () => new T.TorusGeometry(r, t, s, n, arc)),
    c,
    x,
    y,
    z
  )
  if (flat) a.rotation.x = PI / 2
  return a
}
export function ring(g, c, x, y, z, r, t, flat = true, n = 48) {
  const a = solid(
    g,
    geo(['o2', r, t, n].join(), () => new T.RingGeometry(r - t, r, n)),
    c,
    x,
    y,
    z
  )
  if (flat) a.rotation.x = -PI / 2
  return a
}
export function curve(g, c, pts, width, segments = 18, n = 7) {
  const path = new T.CatmullRomCurve3(pts.map((v) => new V(...v)))
  return solid(g, new T.TubeGeometry(path, segments, width, n), c)
}
export function poly(g, c, points, x, y, z, depth = 0.03, bevel = 0.01) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  })
  return solid(g, geo, c, x, y, z)
}
export function star(g, c, x, y, z, r, inner = 0.54) {
  const pts = Array.from({ length: 10 }, (_, i) => [
    Math.sin((i * PI) / 5) * r * (i % 2 ? inner : 1),
    Math.cos((i * PI) / 5) * r * (i % 2 ? inner : 1),
  ])
  return poly(g, c, pts, x, y, z, r * 0.11, r * 0.06)
}
export function custom(g, c, coords, indices, normals) {
  const a = new T.BufferGeometry()
  a.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  a.setIndex(indices)
  if (normals) a.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  else a.computeVertexNormals()
  return solid(g, a, c)
}
// Batch all the rigid parts of a toy in its own local space. Vertex colours keep
// a striped lighthouse or an entire robot to a single draw call.
const skin = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x353239, shininess: 38 })
const dull = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x11151a, shininess: 18 })
const plastic = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x565457, shininess: 54 })
const unlit = new T.MeshBasicMaterial({ vertexColors: true })
export function fuse(g, kind = 'skin', casts = false, receives = true) {
  g.updateWorldMatrix(true, true)
  const inv = g.matrixWorld.clone().invert(),
    items = []
  let vn = 0,
    tn = 0
  g.traverse((o) => {
    if (!o.isMesh) return
    const a = o.geometry
    items.push(o)
    vn += a.attributes.position.count
    tn += a.index ? a.index.count : a.attributes.position.count
  })
  if (!vn) return g
  const positions = new Float32Array(vn * 3),
    normals = new Float32Array(vn * 3),
    colors = new Float32Array(vn * 3)
  const idx = vn > 65535 ? new Uint32Array(tn) : new Uint16Array(tn)
  let offset = 0,
    id = 0
  const m = new T.Matrix4(),
    mn = new T.Matrix3(),
    v = new V()
  for (const o of items) {
    const a = o.geometry,
      at = a.attributes,
      c = o.material.color
    m.multiplyMatrices(inv, o.matrixWorld)
    mn.getNormalMatrix(m)
    for (let i = 0; i < at.position.count; i++) {
      const pos = (offset + i) * 3
      v.fromBufferAttribute(at.position, i).applyMatrix4(m).toArray(positions, pos)
      v.fromBufferAttribute(at.normal, i).applyNormalMatrix(mn).toArray(normals, pos)
      if (at.color) v.fromBufferAttribute(at.color, i).toArray(colors, pos)
      else c.toArray(colors, pos)
    }
    if (a.index) {
      for (const i of a.index.array) idx[id++] = i + offset
    } else {
      for (let i = 0; i < at.position.count; i++) idx[id++] = i + offset
    }
    offset += at.position.count
  }
  const merged = new T.BufferGeometry()
  for (const [name, arr] of Object.entries({ position: positions, normal: normals, color: colors }))
    merged.setAttribute(name, new T.BufferAttribute(arr, 3))
  merged.setIndex(new T.BufferAttribute(idx, 1))
  merged.computeBoundingSphere()
  const mesh = new T.Mesh(
    merged,
    kind === 'flat' ? unlit : kind === 'dull' ? dull : kind === 'gloss' ? plastic : skin
  )
  mesh.castShadow = casts
  mesh.receiveShadow = receives
  g.clear()
  g.add(mesh)
  return g
}
export function canvasTex(w, h, paint, srgb = true) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(canvas)
  if (srgb) tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
export function billboard(g, tex, x, y, z, w, h, opacity = 1) {
  let a = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity })
  )
  g.add(a)
  a.position.set(x, y, z)
  return a
}
let shadowTex
export function shadow(g, x, y, z, w, h = w, strength = 0.42) {
  if (!shadowTex)
    shadowTex = canvasTex(128, 128, (c, w, h) => {
      const r = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      r.addColorStop(0, '#162859')
      r.addColorStop(0.45, '#142548bb')
      r.addColorStop(0.74, '#14234b55')
      r.addColorStop(1, '#14234b00')
      c.fillStyle = r
      c.fillRect(0, 0, w, h)
    })
  const a = billboard(g, shadowTex, x, y, z, w * 2, h * 2, strength)
  a.rotation.x = -PI / 2
  a.renderOrder = 1
  return a
}
export function lights(world, cast = false) {
  const hemi = new T.HemisphereLight(0xfffaff, 0xc6dfff, 1.69)
  const sun = new T.DirectionalLight(0xfff2d2, 1.96)
  sun.position.set(-24, 36, 16)
  const rim = new T.DirectionalLight(0xb2eaff, 1.13)
  rim.position.set(2, 5, -7)
  world.add(hemi, sun, rim)
  if (cast) {
    sun.castShadow = true
    Object.assign(sun.shadow.camera, { near: 1, far: 106, left: -39, right: 39, bottom: -37, top: 37 })
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.bias = -0.0004
    sun.shadow.normalBias = 0.03
    sun.shadow.radius = 2.2
  }
  return sun
}

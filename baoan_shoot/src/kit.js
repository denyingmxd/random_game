import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { random, TAU } from './space.js'
export { T }
export const D = Math.PI / 180,
  P = Math.PI / 2,
  V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const tex = {},
  mat = {}
export const makeMaterial = (o, lit = false) => (lit ? new T.MeshPhongMaterial(o) : new T.MeshBasicMaterial(o))
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  if (parent) parent.add(g)
  return g
}
export const canvas = (w, h) => {
  const cvs = document.createElement('canvas')
  cvs.width = w
  cvs.height = h
  return cvs.getContext('2d')
}
export function canvasTexture(c, srgb = true) {
  const t = new T.CanvasTexture(c.canvas)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export async function loadTextures(media) {
  const loader = new T.TextureLoader()
  await Promise.all(
    Object.entries(media)
      .filter((x) => !x[1].startsWith('data:audio'))
      .map(async ([k, url]) => {
        const t = await loader.loadAsync(url)
        t.colorSpace = T.SRGBColorSpace
        t.anisotropy = 4
        t.wrapS = t.wrapT = T.RepeatWrapping
        tex[k] = t
      })
  )
  const c = canvas(128, 128)
  const grad = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [n, a] of [
    [0, 1],
    [0.05, 0.84],
    [0.15, 0.41],
    [0.34, 0.16],
    [0.6, 0.057],
    [1, 0],
  ])
    grad.addColorStop(n, 'rgba(255,255,255,' + a + ')')
  c.fillStyle = grad
  c.fillRect(0, 0, 128, 128)
  tex.halo = canvasTexture(c)
  const sh = canvas(96, 96)
  const sg = sh.createRadialGradient(48, 48, 0, 48, 48, 48)
  sg.addColorStop(0, '#fff')
  sg.addColorStop(0.5, '#ffffffbd')
  sg.addColorStop(1, '#fff0')
  sh.fillStyle = sg
  sh.fillRect(0, 0, 96, 96)
  tex.shadow = canvasTexture(sh)
  const env = new T.WebGLCubeRenderTarget(256, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter })
  tex.env = env
  const mk = (k, o, lit = false) => (mat[k] = makeMaterial({ vertexColors: true, ...o }, lit))
  mk('solid', { specular: 0x171921, shininess: 15 }, true)
  mk('cloth', { specular: 0x11151b, shininess: 9 }, true)
  mk('light', {})
  mk(
    'metal',
    { specular: 0xb6c4da, shininess: 45, envMap: env.texture, reflectivity: 0.31, combine: T.MixOperation },
    true
  )
  mk(
    'paint',
    { specular: 0xbfcdda, shininess: 76, envMap: env.texture, reflectivity: 0.45, combine: T.MixOperation },
    true
  )
  mk(
    'glass',
    { specular: 0x8699aa, shininess: 70, envMap: env.texture, reflectivity: 0.67, combine: T.MixOperation },
    true
  )
  mk('mirror', { envMap: env.texture, reflectivity: 0.94, combine: T.MixOperation })
  mk('hedge', { map: tex.banyan, alphaTest: 0.42, side: T.DoubleSide })
  mk('decal', {
    map: tex.shadow,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  })
  mk('glow', {
    map: tex.halo,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  })
  for (const k of ['shop', 'office', 'flats', 'ads']) mk(k, { map: tex[k] || tex.shop })
}
export function capture(scene, renderer, pos) {
  const camera = new T.CubeCamera(0.25, 620, tex.env)
  camera.position.copy(pos)
  const hidden = []
  const reflective = new Set()
  // The scene may be re-entered after all cameras and materials have
  // already been bound. Include cloned bodywork and local glass materials.
  // No surface may sample a face of the cubemap while we're writing to it.
  scene.traverseVisible((o) => {
    if (o.userData.noProbe || o.isPoints) {
      o.visible = false
      hidden.push(o)
      return
    }
    const check = (m) => {
      if (m?.envMap === tex.env.texture) reflective.add(m)
    }
    if (Array.isArray(o.material)) o.material.forEach(check)
    else if (o.material) check(o.material)
  })
  try {
    for (const m of reflective) {
      m.envMap = null
      m.needsUpdate = true
    }
    camera.update(renderer, scene)
  } finally {
    for (const m of reflective) {
      m.envMap = tex.env.texture
      m.needsUpdate = true
    }
    for (const ob of hidden) ob.visible = true
  }
}
export const mtext = (text, sub = '', color = '#ffffff', bg = '#192236', w = 1024, h = 192, opt = {}) => {
  const key = JSON.stringify([text, sub, color, bg, w, h, opt])
  if (mat[key]) return mat[key]
  const c = canvas(w, h)
  if (bg) {
    c.fillStyle = bg
    c.fillRect(0, 0, w, h)
  }
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = color
  if (opt.glow) {
    c.shadowColor = color
    c.shadowBlur = 16
  }
  c.font =
    (opt.weight || 800) +
    ' ' +
    Math.round(h * (opt.scale || (sub ? 0.56 : 0.69))) +
    'px ' +
    (opt.face || '"Microsoft YaHei",sans-serif')
  c.fillText(text, w / 2, h * (sub ? 0.372 : 0.516), w * 0.963)
  if (sub) {
    c.font = '600 ' + Math.round(h * 0.225) + 'px Arial,"Microsoft YaHei",sans-serif'
    c.fillStyle = opt.subColor || color
    c.fillText(sub, w * 0.5, h * 0.817, w * 0.9)
  }
  return (mat[key] = makeMaterial({
    vertexColors: true,
    map: canvasTexture(c),
    alphaTest: bg ? 0 : 0.21,
    side: opt.side || T.FrontSide,
  }))
}
const unitBox = new T.BoxGeometry(1, 1, 1),
  quad = new T.PlaneGeometry(1, 1),
  ball = new T.SphereGeometry(1, 12, 8),
  cache = new Map()
const tmp = new T.Object3D(),
  c = new T.Color(),
  identity = new T.Matrix4(),
  nm = new T.Matrix3(),
  v = new T.Vector3(),
  n = new T.Vector3()
function cached(key, fn) {
  if (!cache.has(key)) cache.set(key, fn())
  return cache.get(key)
}
function trs(x, y, z, sx, sy, sz, a = 0, rx = 0, rz = 0) {
  tmp.position.set(x, y, z)
  tmp.scale.set(sx, sy, sz)
  if (a?.isQuaternion) tmp.quaternion.copy(a)
  else tmp.rotation.set(rx, a, rz, 'YXZ')
  tmp.updateMatrix()
  return tmp.matrix
}
// Each static part is folded into vertex buffers by material. A car or a whole
// city block is drawn in a handful of calls instead of one per window/bolt.
export class Kit {
  constructor() {
    this.groups = new Map()
    this.mx = identity
  }
  local(x, y, z, a, fn, rx = 0, rz = 0) {
    const prev = this.mx
    this.mx = prev.clone().multiply(trs(x, y, z, 1, 1, 1, a, rx, rz))
    fn(this)
    this.mx = prev
  }
  add(geo, mx, color, material = 'solid', uv = null) {
    const m = typeof material === 'string' ? mat[material] : material
    if (!m) throw Error('Unknown material ' + material)
    let b = this.groups.get(m)
    if (!b) {
      b = { p: [], n: [], uv: [], c: [], ix: [], ends: [] }
      this.groups.set(m, b)
    }
    const { position, normal, uv: sourceUV } = geo.attributes,
      offset = b.p.length / 3
    if (this.mx !== identity) mx.premultiply(this.mx)
    nm.getNormalMatrix(mx)
    c.set(color)
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(mx)
      n.fromBufferAttribute(normal, i).applyNormalMatrix(nm)
      b.p.push(v.x, v.y, v.z)
      b.n.push(n.x, n.y, n.z)
      b.c.push(c.r, c.g, c.b)
      const s = sourceUV?.getX(i) || 0,
        t = sourceUV?.getY(i) || 0
      if (uv) b.uv.push(uv[0] + s * uv[2], uv[1] + t * uv[3])
      else b.uv.push(s, t)
    }
    if (geo.index) for (const i of geo.index.array) b.ix.push(offset + i)
    else for (let i = 0; i < position.count; i++) b.ix.push(offset + i)
    b.ends.push(b.ix.length)
  }
  box(x, y, z, w, h, d, col, m = 'solid', a = 0, rx = 0, rz = 0) {
    this.add(unitBox, trs(x, y, z, w, h, d, a, rx, rz), col, m)
  }
  soft(x, y, z, w, h, d, r, col, m = 'solid', a = 0, rx = 0, rz = 0) {
    const g = cached('r' + [w, h, d, r], () => new RoundedBoxGeometry(w, h, d, 1, r))
    this.add(g, trs(x, y, z, 1, 1, 1, a, rx, rz), col, m)
  }
  plane(x, y, z, w, h, col, m, a = 0, rx = 0, uv = null, rz = 0) {
    this.add(quad, trs(x, y, z, w, h, 1, a, rx, rz), col, m, uv)
  }
  ell(x, y, z, sx, sy, sz, col, m = 'solid', a = 0, rx = 0, rz = 0) {
    this.add(ball, trs(x, y, z, sx, sy, sz, a, rx, rz), col, m)
  }
  cyl(x, y, z, top, bot, h, col, m = 'solid', segs = 10, rx = 0, rz = 0, a = 0) {
    const scale = Math.max(top, bot)
    const ratio = top / scale,
      other = bot / scale
    const g = cached('c' + [ratio, other, segs], () => new T.CylinderGeometry(ratio, other, 1, segs))
    this.add(g, trs(x, y, z, scale, h, scale, a, rx, rz), col, m)
  }
  rod(p, q, r, col, m = 'solid', segs = 7, rb = r) {
    const d = V(...q).sub(V(...p)),
      v = V(...p).lerp(V(...q), 0.5),
      len = d.length()
    if (len < 0.0001) return
    this.cyl(
      v.x,
      v.y,
      v.z,
      r,
      rb,
      len,
      col,
      m,
      segs,
      0,
      0,
      new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())
    )
  }
  ring(x, y, z, r, thick, col, m = 'solid', rx = 0, a = 0, segs = 36) {
    const g = cached('t' + [r, thick, segs], () => new T.TorusGeometry(r, thick, 6, segs))
    this.add(g, trs(x, y, z, 1, 1, 1, a, rx), col, m)
  }
  mesh(g, x, y, z, col, m = 'solid', a = 0, rx = 0, rz = 0) {
    this.add(g, trs(x, y, z, 1, 1, 1, a, rx, rz), col, m)
  }
  build(parent, x = 0, y = 0, z = 0) {
    const g = group(parent, x, y, z)
    for (const [m, b] of this.groups) {
      const geo = new T.BufferGeometry()
      for (const [key, data, d] of [
        ['position', b.p, 3],
        ['normal', b.n, 3],
        ['uv', b.uv, 2],
        ['color', b.c, 3],
      ])
        geo.setAttribute(key, new T.Float32BufferAttribute(data, d))
      geo.setIndex(b.ix)
      if (b.ix.length > 12_000 && b.ends.length > 14 && !m.transparent) geo.userData.ends = b.ends
      geo.computeBoundingSphere()
      const mesh = new T.Mesh(geo, m)
      mesh.matrixAutoUpdate = false
      if (m === mat.glow) mesh.renderOrder = 7
      if (m === mat.decal) mesh.renderOrder = 1
      g.add(mesh)
    }
    this.groups.clear()
    return g
  }
}
export function build(parent, fn, x = 0, y = 0, z = 0) {
  const k = new Kit()
  fn(k)
  return k.build(parent, x, y, z)
}
export function glow(parent, x, y, z, color, size, opacity = 1, stretch = 1) {
  const m = new T.SpriteMaterial({
    map: tex.halo,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    color,
    opacity,
  })
  const o = new T.Sprite(m)
  o.renderOrder = 9
  o.position.set(x, y, z)
  o.scale.set(size, size * stretch, 1)
  parent.add(o)
  return o
}
export function shadow(parent, width, depth, opacity = 0.63) {
  const m = new T.MeshBasicMaterial({
    color: 0x060714,
    map: tex.shadow,
    opacity,
    transparent: true,
    depthWrite: false,
  })
  const o = new T.Mesh(quad, m)
  o.rotation.x = -P
  o.scale.set(width, depth, 1)
  o.position.y = 0.027
  parent.add(o)
  return o
}
// Sectioned mesh, e.g. a sewn sleeve, hard shell, or body panels.
export function loft(rows, segments = 14, axis = 'y', pow = 1, smooth = true) {
  const coords = [],
    idx = [],
    uv = [],
    sign = (a) => Math.sign(a) * Math.pow(Math.abs(a), pow)
  for (const [i, [along, rx, rz, offset = 0, offset2 = 0]] of rows.entries()) {
    for (let j = 0; j < segments; j++) {
      const t = (j * TAU) / segments,
        px = offset + rx * sign(Math.cos(t)),
        pz = offset2 + rz * sign(Math.sin(t))
      if (axis === 'y') coords.push(px, along, pz)
      else coords.push(px, pz, along)
      uv.push(j / segments, i / (rows.length - 1))
      if (i > 0) {
        const a = (i - 1) * segments + j,
          b = (i - 1) * segments + ((j + 1) % segments)
        if (axis === 'y') idx.push(a, a + segments, b, b, a + segments, b + segments)
        else idx.push(a, b, a + segments, b, b + segments, a + segments)
      }
    }
  }
  const o = new T.BufferGeometry()
  o.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  o.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  o.setIndex(idx)
  const g = smooth ? o : o.toNonIndexed()
  g.computeVertexNormals()
  return g
}

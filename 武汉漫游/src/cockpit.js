import * as T from 'three'
import { Batch, M } from './mesh.js'
import { sin, cos, PI, TAU, abs, min, max, clamp, mix } from './geo.js'

const graphite = 0x222d37,
  ebony = 0x121b24,
  gum = 0x13191e,
  cream = 0xede8d6,
  iron = 0x77848e,
  steel = 0xb6c6ca
const ruby = 0xff6841,
  cold = 0x88ebff,
  amber = 0xffbe60,
  indigo = 0x13465e

function dial(b, x, y, z, r, color = cream, horizon = false) {
  b.beam([x, y, z - 0.015], [x, y, z], r * 1.18, ebony, 24)
  b.torus(x, y, z, r * 1.076, r * 0.039, iron, 28, 21, 1)
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU,
      t = ((i + 1) / 28) * TAU
    const hue = horizon ? (i < 14 ? 0x2e95c2 : 0x9e6033) : 0x10181e
    b.tri(
      [x, y, z],
      [x + cos(t) * r, y + sin(t) * r, z],
      [x + cos(a) * r, y + sin(a) * r, z],
      hue,
      horizon ? 27 : 0,
    )
    if (i > 16 && i < 26 && !horizon) continue
    const d = i % 3 ? 0.923 : 0.8
    b.beam(
      [x + cos(a) * r * d, y + sin(a) * r * d, z + 0.0002],
      [x + cos(a) * r * 0.99, y + sin(a) * r * 0.99, z + 0.0002],
      r * (i % 3 ? 0.012 : 0.024),
      !horizon && i < 3 ? ruby : color,
      4,
      27,
    )
  }
  if (horizon) {
    for (let j = -2; j <= 2; j++)
      b.box(x, y + r * 0.21 * j, z + 0.001, r * (j ? 0.57 : 1.89), r * 0.029, 0.0003, cream, 27)
    b.box(x, y + r * 0.3, z + 0.0013, r * 0.021, r * 0.34, 0.0004, amber, 27)
    b.box(x, y, z + 0.002, r * 0.87, r * 0.057, 0.0005, amber, 27)
  }
}
function vents(b, x, y, z) {
  b.box(x, y, z, 0.139, 0.064, 0.021, ebony)
  for (let j = 0; j < 5; j++) b.box(x, y - 0.023 + j * 0.011, z + 0.011, 0.131, 0.002, 0.008, iron, 21)
}
function steering(b) {
  for (const s of [-1, 1]) {
    b.beam([s * 0.023, 0, 0], [s * 0.166, 0.038, 0], 0.021, graphite, 6)
    b.beam([s * 0.038, -0.024, 0], [s * 0.093, -0.145, 0], 0.014, iron, 6, 21)
    for (let j = 0; j < 3; j++)
      b.box(s * (0.081 + j * 0.019), 0.021 + j * 0.004, 0.021, 0.011, 0.006, 0.003, steel, 27)
  }
  b.torus(0, 0, 0, 0.169, 0.0179, gum, 46, 0, 1)
  b.torus(0, 0, 0.001, 0.148, 0.0023, iron, 44, 21, 1)
  b.ball(0, 0, 0, 0.084, 0.064, 0.038, graphite, 18, 6)
  b.torus(0, 0, 0.038, 0.021, 0.0024, steel, 16, 21, 1)
  b.box(0, 0.167, 0.002, 0.016, 0.03, 0.033, amber)
}
function car(b, sg) {
  const body = 0xd94b1f
  // Driver's eye is above the left half of the windshield.
  b.box(0.238, -0.561, -0.944, 2.137, 0.376, 0.584, graphite)
  b.box(0.238, -0.398, -1.128, 2.054, 0.041, 0.44, 0x303c44)
  b.box(0.238, -0.443, -0.638, 2.095, 0.014, 0.033, iron, 21)
  b.box(0.238, -0.459, -0.64, 2.08, 0.007, 0.027, 0x47b1bf, 27)
  b.box(0.08, -0.516, -0.719, 2.62, 0.105, 2.51, ebony)
  b.face(
    [-0.8, -0.403, -1.24],
    [1.29, -0.403, -1.24],
    [1.12, -0.57, -2.24],
    [-0.62, -0.57, -2.24],
    body,
    21,
  )
  for (let side of [-1, 1]) {
    const x = 0.238 + side * 1.061
    b.beam([x, -0.406, -1.25], [0.238 + side * 0.84, 0.486, -0.407], 0.055, graphite, 8)
    b.beam([x, -0.402, -1.25], [0.238 + side * 0.84, 0.486, -0.407], 0.061, 0x324149, 7, 21)
    b.box(x, -0.562, 0.166, 0.139, 0.646, 2.72, graphite)
    b.box(x, -0.245, 0.166, 0.152, 0.028, 2.74, iron, 21)
    b.box(x, -0.537, -0.766, 0.14, 0.108, 0.417, ebony)
    b.box(x, 0.092, 0.663, 0.147, 1.038, 0.201, graphite)
    b.box(x, -0.17, -0.843, 0.327, 0.099, 0.131, body, 21, side * 0.21)
    b.box(x, -0.157, -0.801, 0.27, 0.081, 0.072, pane, 19, side * 0.21)
  }
  b.box(0.238, 0.503, 0.28, 2.101, 0.078, 1.604, graphite)
  b.box(0.297, 0.241, -0.749, 0.338, 0.099, 0.037, gum)
  b.box(0.297, 0.509, -0.758, 0.024, 0.46, 0.035, gum)
  b.box(0.238, -0.509, 1.491, 2.02, 1.099, 0.423, graphite)
  b.box(-0.109, -0.389, -0.773, 0.518, 0.174, 0.158, ebony)
  b.box(-0.109, -0.298, -0.791, 0.543, 0.021, 0.191, graphite)
  for (let i = 0; i < 2; i++) dial(b, -0.224 + i * 0.223, -0.383, -0.69, 0.071, i ? cold : cream)
  vents(b, -0.529, -0.418, -0.638)
  vents(b, 0.569, -0.418, -0.638)
  vents(b, 0.788, -0.418, -0.638)
  b.box(0.292, -0.378, -0.697, 0.313, 0.151, 0.039, ebony)
  b.box(0.292, -0.377, -0.675, 0.293, 0.13, 0.006, 0x153d4c, 27)
  b.wall(
    0.294,
    -0.359,
    -0.671,
    0.228,
    0.054,
    0xffffff,
    32,
    0,
    sg.get('江 城 · 武 汉', '#153d4c', '#fed393'),
  )
  for (let j = 0; j < 13; j++) {
    b.box(0.168 + j * 0.018, -0.419, -0.67, 0.014, 0.009, 0.004, j > 7 ? cold : steel, 27)
  }
}
const pane = 0x44616b
function boat(b, sg) {
  for (let side of [-1, 1]) {
    const s = side
    b.face(
      [0, -0.963, -4.32],
      [1.53 * s, -0.985, -2.62],
      [1.55 * s, -1.091, -0.131],
      [0, -1.091, -0.131],
      0xe4ddcb,
    )
    const a = [s * 1.42, -0.994, -0.571],
      d = [s * 1.444, -0.949, -2.616],
      q = [0, -0.875, -4.328]
    for (const [w, v] of [
      [a, d],
      [d, q],
    ]) {
      b.beam(w, v, 0.107, cream, 8, 21)
      for (let i = 0; i < 3; i++) {
        let p = w.map((k, j) => mix(k, v[j], i / 3))
        b.beam(p, [p[0], p[1] + 0.507, p[2]], 0.016, steel, 6, 21)
      }
      b.beam([w[0], w[1] + 0.499, w[2]], [v[0], v[1] + 0.499, v[2]], 0.026, steel, 8, 21)
    }
    b.ball(s * 1.438, -0.368, -2.407, 0.056, 0.049, 0.064, s < 0 ? 0xff3238 : 0x78efb1, 8, 4, 16)
  }
  b.box(0, -0.755, -0.945, 2.018, 0.669, 0.417, 0xf4efe3)
  b.box(0, -0.474, -0.893, 1.966, 0.106, 0.437, indigo)
  b.box(-0.04, -0.452, -0.82, 0.473, 0.246, 0.165, graphite)
  dial(b, -0.147, -0.439, -0.728, 0.074, amber)
  dial(b, 0.059, -0.439, -0.728, 0.073, cold)
  b.wall(0.367, -0.492, -0.664, 0.212, 0.049, 0xffffff, 13, 0, sg.get('江 城 游 览', '#153450', '#ffedc8'))
}
function aircraft(b, plane) {
  const accent = plane ? 0xffaa32 : 0xee6217
  // A recessed instrument console and a pair of curved canopy pillars.
  const w = plane ? 0.776 : 0.918
  b.box(0, -0.915, -0.838, 2.07, 0.726, 0.497, graphite)
  b.box(0, -0.402, -0.816, 1.536, 0.166, 0.283, ebony)
  b.box(0, -0.313, -0.789, 1.458, 0.019, 0.248, graphite)
  b.box(0, -0.364, -0.684, 1.52, 0.004, 0.017, iron)
  b.box(0, -0.449, -0.73, 1.533, 0.016, 0.094, accent)
  for (let side of [-1, 1]) {
    const x = w * side
    b.box(x, -0.687, 0.432, 0.131, 0.741, 2.368, graphite)
    b.beam([x, -0.546, -1.105], [x * 0.852, 0.014, -0.869], 0.028, graphite, 8)
    b.beam([x * 0.852, 0.014, -0.869], [x * 0.857, 0.744, -0.248], 0.028, graphite, 8)
    b.beam([x * 0.866, 0.718, -0.249], [x * 0.98, 0.68, 0.975], 0.041, graphite, 8)
    b.beam([x * 0.92, -0.45, 0.677], [x * 0.925, 0.684, 0.699], 0.053, graphite, 8)
    b.beam([x, -0.319, 0.744], [x, -0.359, -0.955], 0.03, accent, 8)
    for (let i = 0; i < 4; i++) {
      const u = side * (0.425 + i * 0.078)
      b.box(u, -0.409, -0.672, 0.052, 0.056, 0.035, gum)
      b.box(u, -0.398, -0.652, 0.029, 0.009, 0.007, i === 0 ? ruby : i === 2 ? cold : amber, 27)
      b.box(u, -0.426, -0.651, 0.014, 0.019, 0.013, iron)
    }
    if (plane) {
      b.box(side * 4.331, -0.763, 0.355, 7.65, 0.157, 1.797, cream, 21)
      b.box(side * 7.714, -0.746, 0.357, 0.542, 0.209, 1.809, accent, 21)
      b.box(side * 7.184, -0.68, 0.359, 0.39, 0.024, 1.807, indigo, 21)
    }
  }
  b.box(0, -0.565, 1.237, 1.966, 1.16, 0.119, graphite)
  dial(b, 0, -0.414, -0.668, 0.084, cold, true)
  dial(b, -0.217, -0.408, -0.663, 0.073, amber)
  dial(b, 0.217, -0.408, -0.663, 0.073, cream)
  if (plane) {
    b.ball(0, -0.857, -1.584, 0.753, 0.439, 1.065, accent, 24, 8, 21)
    b.box(0, -0.489, -1.483, 0.147, 0.011, 0.836, navy, 21)
  }
}
const navy = 0x173549

export class Cockpit {
  constructor(r) {
    this.scene = new T.Scene()
    this.eye = new T.PerspectiveCamera(68, 1, 0.025, 26)
    this.root = new T.Group()
    this.scene.add(this.root)
    this.vehicles = [null]
    for (let i = 1; i <= 4; i++) {
      const b = new Batch()
      if (i === 1) car(b, r.signs)
      else if (i === 2) boat(b, r.signs)
      else aircraft(b, i === 4)
      this.vehicles.push(b.mesh(r.mat, this.root, '舱内'))
    }
    // A live backward view in the small interior mirror. This texture is
    // produced from the world alone, never from a recursive cockpit pass.
    this.rear = new T.PerspectiveCamera(24, 3.69, 0.37, 5000)
    this.mirror = new T.WebGLRenderTarget(338, 92, { depthBuffer: true })
    this.glass = new T.Mesh(
      new T.PlaneGeometry(0.319, 0.086),
      new T.ShaderMaterial({
        uniforms: { tex: { value: this.mirror.texture } },
        vertexShader:
          'varying vec2 st;void main(){st=vec2(1.-uv.x,uv.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'uniform sampler2D tex;varying vec2 st;void main(){gl_FragColor=vec4(texture2D(tex,st).rgb*vec3(.84,.90,.94)+vec3(.009,.013,.018),1.);}',
      }),
    )
    this.glass.position.set(0.297, 0.241, -0.7285)
    this.root.add(this.glass)
    this.frame = 0
    this.last = null
    const b = new Batch()
    steering(b)
    this.wheel = b.mesh(r.mat, this.root, '方向盘')
    this.needle = [0, 1].map(() => {
      const n = new Batch()
      n.beam([-0.013, 0, 0], [0.065, 0, 0], 0.0022, ruby, 5, 27)
      n.ball(0, 0, 0, 0.007, 0.007, 0.003, iron, 6, 4, 21)
      return n.mesh(r.mat, this.root, '指针')
    })
  }
  render(r, p) {
    if (p.view !== 1 || p.mode === 0 || p.lookout || p.liner || p.coach) return
    const m = p.mode,
      air = m >= 3
    const eye = this.eye,
      a = r.renderer,
      main = r.camera
    eye.position.copy(main.position)
    eye.quaternion.copy(main.quaternion)
    eye.aspect = main.aspect
    eye.fov = main.fov
    eye.updateProjectionMatrix()
    this.root.position.copy(eye.position)
    this.root.rotation.set(p.pitch, -p.yaw, p.bank, 'YXZ')
    for (let i = 1; i <= 4; i++) this.vehicles[i].visible = m === i
    this.glass.visible = m === 1
    if (
      m === 1 &&
      cos(p.focus - p.yaw) > 0.1 &&
      (this.frame++ % 3 === 0 ||
        !this.last ||
        abs(this.last.y - p.y) > 3 ||
        abs(this.last.x - p.x) + abs(this.last.z - p.z) > 13 ||
        abs(this.last.yaw - p.yaw) > 0.11)
    ) {
      const cam = this.rear
      cam.position.copy(eye.position)
      cam.position.y += 0.22
      cam.lookAt(p.x - sin(p.yaw) * 20, cam.position.y - 1.48 - p.pitch * 13, p.z + cos(p.yaw) * 20)
      const refl = r.u.reflectActive.value
      r.u.reflectActive.value = 0
      a.setRenderTarget(this.mirror)
      a.render(r.scene, cam)
      a.setRenderTarget(null)
      r.u.reflectActive.value = refl
      this.last = { x: p.x, y: p.y, z: p.z, yaw: p.yaw }
    }
    this.wheel.visible = m === 1 || m === 2
    this.wheel.position.set(m === 1 ? -0.133 : -0.044, m === 1 ? -0.359 : -0.449, -0.536)
    this.wheel.rotation.set(-0.205, 0, -p.turn * 0.985 + p.bank * 1.31)
    let v = clamp(abs(p.speed) / p.config.fast, 0, 1)
    const d = air ? 0.217 : m === 1 ? 0.1115 : 0.103
    for (let i = 0; i < 2; i++) {
      const n = this.needle[i],
        x = (air ? 0 : m === 1 ? -0.1125 : -0.044) + (i === 0 ? -d : d)
      n.position.set(x, air ? -0.408 : m === 1 ? -0.383 : -0.439, air ? -0.658 : m === 1 ? -0.686 : -0.724)
      n.rotation.z =
        3.736 -
        4.34 *
          (i ? (air ? clamp(p.y / 1280, 0, 1) : v * 0.75 + 0.122 + 0.017 * sin(r.u.clock.value * 7)) : v)
    }
    // A dedicated near pass keeps instruments in focus hundreds of metres up.
    const clear = a.autoClear,
      k = r.u.useShadows.value
    r.u.useShadows.value = 0
    a.autoClear = false
    a.clearDepth()
    a.render(this.scene, eye)
    a.autoClear = clear
    r.u.useShadows.value = k
  }
}

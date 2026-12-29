// A separate, fully articulated toy for the chase camera. The view-model in
// weapons.js and these world-space blasters share the same three meshes.
import {
  T,
  V,
  PI,
  TAU,
  p,
  group,
  box,
  ball,
  tube,
  cyl,
  tor,
  curve,
  poly,
  star,
  shadow,
  fuse,
  clamp,
  damp,
} from './art.js'
import { terrain, obstructions, DECK } from './layout.js'
import { helmetPin } from './paint.js'
import { createGun, arsenal } from './weapons.js'

const navy = 0x133564,
  blue = 0x0074e2,
  aqua = 0x09cfe8,
  light = 0xd8fdff,
  cream = 0xfffcf0,
  tangerine = 0xff7826
const up = new V(0, 1, 0)
function helmet(root) {
  const g = group(root, 0, 0.858, -0.014)
  // A cat-eared life guard helmet. The big buckle and little paw print
  // face the camera, even when the toy is standing still.
  for (const s of [-1, 1]) {
    const ear = group(g, 0.304 * s, 0.331, 0.015)
    ear.rotation.z = -s * 0.159
    const shape = [
      [-0.159, -0.06],
      [0.161, -0.06],
      [0.121, 0.246],
      [0.084, 0.279],
      [0.04, 0.258],
    ]
    const pts = shape.map(([x, y]) => [x * s, y])
    poly(ear, navy, pts, 0, 0, -0.107, 0.22, 0.026)
    poly(
      ear,
      blue,
      pts.map(([x, y]) => [x * 0.911, y * 0.9]),
      0,
      0.006,
      -0.134,
      0.273,
      0.013
    )
    poly(
      ear,
      cream,
      pts.map(([x, y]) => [x * 0.659, y * 0.653]),
      0.029 * s,
      0.018,
      -0.151,
      0.298,
      0.012
    )
    poly(
      ear,
      p.yellow,
      pts.map(([x, y]) => [x * 0.422, y * 0.42]),
      0.046 * s,
      0.044,
      -0.169,
      0.325,
      0.009
    )
  }
  box(g, navy, 0, 0, 0, 1.015, 0.799, 0.85, 0.298, 4)
  box(g, blue, 0, 0.046, 0.026, 1.025, 0.79, 0.844, 0.308, 4)
  box(g, 0x03bbfa, 0, 0.117, 0.033, 1.035, 0.711, 0.855, 0.3, 4)
  box(g, cream, 0, -0.092, 0.012, 1.028, 0.608, 0.869, 0.258, 4)
  box(g, 0x0c9cea, 0, 0.092, 0.036, 1.042, 0.679, 0.872, 0.289, 4)
  // Ribbed crown and wraparound goggle strap.
  box(g, light, 0, 0.093, 0.039, 0.191, 0.71, 0.897, 0.095, 4)
  box(g, aqua, 0, 0.096, 0.04, 0.094, 0.716, 0.905, 0.046, 4)
  box(g, navy, 0, 0.003, 0.023, 1.066, 0.17, 0.942, 0.078, 3)
  box(g, 0x354f89, 0, 0.007, 0.031, 1.071, 0.085, 0.945, 0.036, 2)
  for (const s of [-1, 1]) {
    let unit = group(g, s * 0.493, -0.011, 0.017)
    unit.rotation.y = PI * 0.5 * s
    tube(unit, navy, 0, 0, 0.026, 0.221, 0.146, 28)
    tube(unit, cream, 0, 0, 0.108, 0.191, 0.079, 28)
    tube(unit, tangerine, 0, 0, 0.151, 0.156, 0.043, 28)
    tube(unit, p.yellow, 0, 0, 0.177, 0.116, 0.028, 28)
    star(unit, cream, 0, 0, 0.197, 0.082)
    box(g, p.sky, 0.301 * s, 0.009, 0.504, 0.1, 0.094, 0.016, 0.007)
    box(g, navy, 0.301 * s, 0.009, 0.514, 0.052, 0.033, 0.011, 0.003)
    for (let i = 0; i < 3; i++)
      box(g, navy, s * (0.173 + i * 0.042), -0.19, 0.444, 0.023, 0.061, 0.023, 0.01).rotation.z = -s * 0.256
    box(g, cream, s * 0.285, 0.29, 0.416, 0.135, 0.038, 0.021, 0.01, 2).rotation.z = -0.284 * s
  }
  tube(g, navy, 0, 0, 0.489, 0.181, 0.072, 32)
  tube(g, tangerine, 0, 0, 0.533, 0.153, 0.033, 32)
  tube(g, p.yellow, 0, 0, 0.552, 0.131, 0.023, 32)
  ball(g, navy, 0, -0.024, 0.574, 0.057, 0.046, 0.013)
  for (let i = -1; i <= 1; i++)
    ball(g, navy, i * 0.063, 0.052 - Math.abs(i) * 0.026, 0.574, 0.021, 0.026, 0.013, 12)
  box(g, cream, 0, 0, -0.336, 0.997, 0.662, 0.36, 0.181, 4)
  box(g, 0x0a2142, 0, 0.017, -0.385, 0.926, 0.549, 0.316, 0.166, 4)
  for (const s of [-1, 1]) {
    box(g, p.mint, 0.183 * s, 0.04, -0.543, 0.066, 0.143, 0.03, 0.015, 2)
    ball(g, p.rose, s * 0.306, -0.057, -0.532, 0.056, 0.027, 0.013)
  }
  curve(
    g,
    light,
    [
      [-0.056, -0.047, -0.549],
      [0, -0.078, -0.552],
      [0.056, -0.047, -0.549],
    ],
    0.013,
    8
  )
  fuse(g, 'gloss')
  return g
}

function jacket(root) {
  const g = group(root)
  box(g, navy, 0, 0.225, 0, 0.639, 0.616, 0.475, 0.165, 3)
  box(g, blue, 0, 0.24, 0.012, 0.641, 0.568, 0.482, 0.155, 2)
  box(g, p.yellow, 0, 0.366, 0, 0.683, 0.375, 0.49, 0.146, 2)
  box(g, navy, 0, 0.028, 0.013, 0.649, 0.161, 0.489, 0.076, 2)
  box(g, p.orange, 0, 0.052, 0.014, 0.652, 0.068, 0.5, 0.034)
  for (const s of [-1, 1]) {
    box(g, cream, s * 0.207, 0.31, 0.031, 0.096, 0.49, 0.499, 0.048, 2)
    box(g, navy, s * 0.207, 0.236, -0.212, 0.15, 0.124, 0.057, 0.026)
    // Twin pressure tanks and ribbed jet nozzles
    const a = group(g, 0.273 * s, 0.23, 0.275)
    a.rotation.z = -s * 0.122
    cyl(a, navy, 0, 0, 0, 0.098, 0.106, 0.485)
    cyl(a, aqua, 0, 0.025, 0, 0.109, 0.109, 0.37)
    cyl(a, cream, 0, 0.16, 0, 0.119, 0.119, 0.08)
    ball(a, tangerine, 0, 0.212, 0, 0.094, 0.062, 0.094)
    box(a, light, 0.026, 0.027, 0.103, 0.042, 0.159, 0.019, 0.008)
    cyl(a, blue, 0, -0.14, 0, 0.117, 0.123, 0.069)
    cyl(a, navy, 0, -0.221, 0, 0.091, 0.132, 0.106)
    cyl(a, tangerine, 0, -0.262, 0, 0.13, 0.13, 0.043)
    cyl(a, p.sky, 0, -0.284, 0, 0.107, 0.107, 0.013)
    curve(
      g,
      navy,
      [
        [s * 0.261, 0.36, 0.26],
        [s * 0.281, 0.493, 0.213],
        [s * 0.179, 0.49, 0.142],
      ],
      0.033,
      8
    )
  }
  box(g, navy, 0, 0.229, 0.291, 0.428, 0.486, 0.262, 0.093, 2)
  box(g, tangerine, 0, 0.249, 0.365, 0.383, 0.426, 0.185, 0.074, 2)
  box(g, p.yellow, 0, 0.29, 0.381, 0.39, 0.348, 0.183, 0.079, 2)
  tube(g, cream, 0, 0.298, 0.471, 0.147, 0.046)
  tube(g, blue, 0, 0.298, 0.496, 0.124, 0.028)
  star(g, p.yellow, 0, 0.3, 0.516, 0.091)
  box(g, navy, 0, 0.071, 0.453, 0.244, 0.079, 0.055, 0.021)
  for (let j = -1; j < 2; j++) box(g, p.mint, j * 0.065, 0.073, 0.484, 0.037, 0.045, 0.013, 0.006)
  tor(g, 0xff4736, 0, 0.491, 0.004, 0.304, 0.068, true)
  tor(g, 0xff7735, 0, 0.524, 0.004, 0.3, 0.052, true)
  ball(g, 0xff4928, -0.29, 0.474, 0.167, 0.111, 0.114, 0.145)
  fuse(g, 'gloss')
  const ribbons = []
  for (let i = 0; i < 2; i++) {
    const a = group(root, -0.3, 0.484, 0.211)
    const len = i ? 0.395 : 0.566
    poly(
      a,
      i ? 0xff8b22 : 0xff4933,
      [
        [-len, 0.049],
        [-0.14, 0.092],
        [0.048, 0.037],
        [0.046, -0.034],
        [-0.116, -0.054],
        [-len, -0.079],
        [-len + 0.071, -0.015],
      ],
      0,
      0,
      0,
      0.031,
      0.007
    )
    box(a, p.yellow, -len + 0.128, -0.003, 0.018, 0.038, 0.119, 0.044, 0.009).rotation.z = -0.089
    fuse(a)
    ribbons.push(a)
  }
  return ribbons
}

function segment(parent, color, radius, secondary) {
  const part = group(parent)
  cyl(part, color, 0, 0.5, 0, radius, radius * 0.94, 1, 14)
  if (secondary) cyl(part, secondary, 0, 0.67, 0, radius * 1.046, radius * 1.046, 0.198, 14)
  fuse(part, 'gloss')
  const axis = new V()
  return function connect(start, end) {
    axis.subVectors(end, start)
    part.position.copy(start)
    part.scale.y = axis.length()
    part.quaternion.setFromUnitVectors(up, axis.normalize())
  }
}
function boot(parent, s) {
  const thigh = segment(parent, navy, 0.106, blue)
  const shin = segment(parent, p.orange, 0.119, cream)
  const knee = group(parent)
  ball(knee, blue, 0, 0, 0, 0.119, 0.128, 0.119)
  fuse(knee)
  const shoe = group(parent)
  ball(shoe, navy, 0, 0.094, 0, 0.126, 0.148, 0.132)
  box(shoe, navy, 0, -0.067, -0.052, 0.329, 0.133, 0.472, 0.066, 2)
  box(shoe, 0x12b3e3, 0, -0.041, -0.047, 0.348, 0.096, 0.474, 0.047, 2)
  box(shoe, tangerine, 0, 0.04, -0.058, 0.341, 0.194, 0.461, 0.094, 2)
  box(shoe, p.yellow, 0, 0.061, -0.072, 0.348, 0.17, 0.452, 0.086, 2)
  box(shoe, cream, 0, 0.014, 0.144, 0.234, 0.073, 0.063, 0.027)
  box(shoe, navy, 0, 0.084, 0.117, 0.116, 0.101, 0.043, 0.02)
  box(shoe, p.mint, 0, 0.086, 0.142, 0.065, 0.048, 0.019, 0.009)
  fuse(shoe, 'gloss')
  const hip = new V()
  return (stride, lift, drift, squat, airborne, dash) => {
    hip.set(0.17 * s, 0.674 + squat, 0)
    shoe.position.set(
      s * 0.19 + drift,
      0.14 + lift + 0.087 * airborne,
      stride + (s < 0 ? 0.27 : -0.173) * airborne + (0.19 * s + 0.221) * dash
    )
    knee.position.lerpVectors(hip, shoe.position, 0.475)
    knee.position.z -= 0.099 + lift * 0.48 + 0.132 * airborne
    knee.position.x += s * 0.037
    shoe.rotation.set(
      -lift * 1.36 - 0.439 * airborne * (s < 0 ? 1 : 0.043) - 0.37 * dash,
      -s * 0.106,
      -drift * 0.51,
      'YXZ'
    )
    thigh(hip, knee.position)
    shin(knee.position, shoe.position)
  }
}

function arm(parent, s) {
  const upper = segment(parent, blue, 0.107, cream)
  const lower = segment(parent, tangerine, 0.119, p.yellow)
  const joint = group(parent)
  ball(joint, navy, 0, 0, 0, 0.119, 0.12, 0.128)
  box(joint, cream, s * 0.078, 0, 0.05, 0.099, 0.133, 0.156, 0.049)
  fuse(joint, 'gloss')
  const glove = group(parent)
  box(glove, navy, 0, 0, 0, 0.237, 0.209, 0.225, 0.081, 2)
  for (let j = 0; j < 3; j++)
    box(glove, 0x2867a0, -0.046 * s, 0.049, 0.06 - 0.062 * j, 0.194, 0.15, 0.064, 0.028)
  ball(glove, navy, -s * 0.086, 0.066, 0.034, 0.057, 0.069, 0.088)
  fuse(glove, 'gloss')
  const shoulder = new V()
  return (chest, gun, load) => {
    shoulder.set(s * 0.267, 0.37, 0).applyMatrix4(chest.matrix)
    glove.position
      .set(s === 1 ? 0.01 : -0.073, s === 1 ? -0.19 : -0.183, s === 1 ? 0.21 : -0.243)
      .applyMatrix4(gun)
    glove.rotation.x = load * 0.63
    joint.position.lerpVectors(shoulder, glove.position, 0.445)
    joint.position.x += s === 1 ? 0.231 : -0.243
    joint.position.y -= s === 1 ? 0.178 : 0.107
    joint.position.z += s === 1 ? 0.032 : -0.071
    upper(shoulder, joint.position)
    lower(joint.position, glove.position)
  }
}

function makeJet(parent, x) {
  const jet = group(parent, x, -0.027, 0.266)
  const flame = new T.MeshBasicMaterial({
    color: 0x0ff7ff,
    transparent: true,
    opacity: 0.79,
    depthWrite: false,
  })
  ball(jet, flame, 0, -0.176, 0.028, 0.099, 0.27, 0.095, 12)
  ball(jet, new T.MeshBasicMaterial({ color: 0xfffcd4 }), 0, -0.086, 0.019, 0.056, 0.151, 0.059, 10)
  return jet
}

// Preview the same parts used in the over-the-shoulder camera. A separate
// display rig keeps menu dragging independent of the in-game aim and recoil.
export function displayPilot() {
  const root = group(),
    model = group(root, 0, -0.34, 0)
  model.scale.setScalar(0.324)
  const chest = group(model, 0, 0.66, 0),
    ribbons = jacket(chest),
    head = helmet(chest)
  helmetPin(head)
  for (const s of [-1, 1]) boot(model, s)(s * 0.118, 0, 0.085 * s, 0, 0, 0)
  const arms = [-1, 1].map((s) => arm(model, s)),
    pivot = group(model, 0.511, 1.021, -0.046)
  const grip = group(pivot, 0, 0, -0.528)
  grip.scale.setScalar(1.146)
  const guns = arsenal.map((_, i) => createGun(i, false))
  for (const gun of guns) grip.add(gun.model)
  const transform = new T.Matrix4()
  function update(t, index) {
    const breathe = Math.sin(t * 2.317)
    chest.position.y = 0.66 + 0.024 * breathe
    chest.rotation.set(0.026, -0.164, 0.025 * breathe)
    chest.updateMatrix()
    head.rotation.set(
      0.035 + 0.043 * Math.sin(t * 1.634),
      0.177 + 0.077 * Math.sin(t * 1.612),
      0.048 * breathe
    )
    head.position.y = 0.874 + 0.009 * breathe
    ribbons.forEach((r, i) => r.rotation.set(0.044, 0.291 + 0.082 * breathe, 0.337 + i * 0.356))
    pivot.rotation.set(0.105 + 0.043 * breathe, 0.762, 0.174, 'YXZ')
    pivot.updateMatrix()
    grip.updateMatrix()
    transform.multiplyMatrices(pivot.matrix, grip.matrix)
    for (const setArm of arms) setArm(chest, transform, 0)
    guns.forEach(({ model, jewel }, i) => {
      model.visible = i === index
      jewel.rotation.z = 0.148 * Math.sin(t * 2.634)
    })
  }
  update(0, 0)
  return { root, update }
}
export class Pilot {
  constructor(parent) {
    this.deckShadow = shadow(parent, 0, 0.01, 0, 0.881, 0.737, 0.57)
    this.root = group(parent)
    this.chest = group(this.root, 0, 0.648, 0)
    this.ribbons = jacket(this.chest)
    this.head = helmet(this.chest)
    helmetPin(this.head)
    this.feet = [-1, 1].map((s) => boot(this.root, s))
    this.arms = [-1, 1].map((s) => arm(this.root, s))
    this.pivot = group(this.root)
    this.grip = group(this.pivot, 0, 0, -0.501)
    this.grip.scale.setScalar(1.127)
    this.guns = arsenal.map((_, i) => createGun(i, false))
    for (let { model } of this.guns) this.grip.add(model)
    // Only these local copies can be faded by a close wall.
    const materials = new Map()
    this.root.traverse((m) => {
      if (!m.isMesh) return
      if (!materials.has(m.material)) materials.set(m.material, m.material.clone())
      m.material = materials.get(m.material)
    })
    this.mats = [...materials.values()]
    // A short depth prepass during the fade hides the interior of the
    // helmet, tank and joints, even though their outer shell is translucent.
    this.depthParts = []
    const mask = new T.MeshBasicMaterial({ colorWrite: false })
    this.root.traverse((m) => {
      if (m.isMesh) this.depthParts.push(m)
    })
    this.depthParts = this.depthParts.map((m) => {
      const prepass = new T.Mesh(m.geometry, mask)
      prepass.visible = false
      m.add(prepass)
      return prepass
    })
    this.jets = [-1, 1].map((s) => makeJet(this.chest, s * 0.246))
    this.flash = group(this.grip, 0, 0.034, -0.63)
    this.flare = new T.MeshBasicMaterial({
      color: p.sky,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
    ball(this.flash, this.flare, 0, 0, -0.12, 0.172, 0.172, 0.203)
    ball(this.flash, new T.MeshBasicMaterial({ color: 0xf4ffff }), 0, 0, -0.092, 0.111, 0.111, 0.236)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU
      ball(this.flash, this.flare, 0.172 * Math.cos(a), 0.172 * Math.sin(a), -0.109, 0.037, 0.037, 0.133, 8)
    }
    this.muzzle = new V()
    this.reset()
  }
  reset() {
    this.run = this.air = this.dash = this.kick = this.land = this.spark = this.turn = 0
    this.deckShadow.visible = this.root.visible = false
    this.oldYaw = null
  }
  handle(kind, e) {
    if (kind === 'shoot') {
      this.kick = Math.min(this.kick + e.amount * 2, 0.22)
      this.spark = 0.077
    } else if (kind === 'land') this.land = 0.204
  }
  update(game, pose, hit, time, dt) {
    const pl = game.player
    const w = clamp((pose.distance - 1.24) / 1.3, 0, 1)
    const alpha = w * w * (3 - 2 * w)
    this.root.visible = this.deckShadow.visible = alpha > 0.005
    this.spark = Math.max(0, this.spark - dt)
    this.kick = damp(this.kick, 0, 15, dt)
    this.land = Math.max(0, this.land - dt)
    if (!this.root.visible) {
      this.oldYaw = null
      return
    }
    const fresh = this.oldYaw === null
    for (const depth of this.depthParts) depth.visible = alpha < 1
    for (const mat of this.mats) {
      if (mat.transparent !== alpha < 1) {
        mat.transparent = alpha < 1
        mat.needsUpdate = true
      }
      mat.opacity = alpha
      mat.emissive.setRGB(
        pl.injury * 0.79 + (game.rapid ? 0.066 : 0),
        pl.boost > 0 ? 0.17 : 0,
        pl.boost > 0 ? 0.18 : 0
      )
    }
    const smooth = (old, target, speed) => (fresh ? target : damp(old, target, speed, dt))
    const v = Math.hypot(pl.vx, pl.vz)
    this.run = smooth(this.run, clamp(v / 6.4, 0, 1), 11)
    this.air = smooth(this.air, pl.grounded ? 0 : 1, 15)
    this.dash = smooth(this.dash, pl.dash > 0 ? 1 : 0, 21)
    this.turn = smooth(this.turn, clamp((pl.yaw - this.oldYaw) / Math.max(0.001, dt), -5, 5), 12)
    this.oldYaw = pl.yaw
    this.root.position.set(pl.x, pl.y, pl.z)
    this.root.rotation.y = pl.yaw
    this.root.updateMatrix()
    this.root.updateWorldMatrix(true, false)
    const sin = Math.sin(pl.yaw),
      cos = Math.cos(pl.yaw)
    const forward = -(sin * pl.vx + cos * pl.vz) / Math.max(v, 0.1)
    const side = (cos * pl.vx - sin * pl.vz) / Math.max(v, 0.1)
    const rhythm = pl.step * 1.624
    const gait = this.run * (1 - this.air) * (1 - this.dash)
    const squat =
      0.039 * gait * Math.sin(rhythm * 2) - 0.092 * this.dash - 0.087 * Math.sin((PI * this.land) / 0.204)
    const half = 0.641 + squat
    const reload = pl.reload > 0 ? Math.sin((PI * pl.reload) / pl.reloadTime) : 0
    const swap = pl.switch > 0 ? Math.sin((PI * pl.switch) / 0.32) : 0
    const sway = 0.022 * gait * Math.cos(rhythm)
    this.chest.position.set(sway, half + 0.011 * Math.sin(time * 3), 0.028)
    this.chest.rotation.set(
      -this.run * forward * 0.138 - this.dash * 0.29,
      -0.161 + side * 0.077 * gait + 0.064 * gait * Math.sin(rhythm),
      -0.092 * side * this.run + this.turn * 0.019 - sway,
      'YXZ'
    )
    this.chest.updateMatrix()
    this.head.rotation.set(
      0.51 * pl.pitch + 0.075 * this.run - 0.127 * reload + 0.043 * this.kick,
      0.118 + this.turn * 0.041,
      Math.sin(time * 2.8) * 0.021 + this.turn * 0.015,
      'YXZ'
    )
    this.head.position.y = 0.864 + 0.012 * Math.sin(rhythm * 2) * gait
    this.ribbons.forEach((a, i) => {
      a.rotation.set(
        Math.sin(time * 5 + i) * 0.135,
        0.27 + 0.939 * this.run + 0.361 * this.dash,
        0.344 + i * 0.377 - 0.531 * this.run + 0.124 * Math.sin(time * 11 + i * 2),
        'YXZ'
      )
    })
    for (let i = 0; i < 2; i++) {
      const foot = i ? 1 : -1
      const step = foot * gait * Math.sin(rhythm)
      const lift = Math.max(0, foot * Math.cos(rhythm)) * 0.181 * gait
      this.feet[i](-0.316 * step * forward, lift, side * 0.225 * step, squat, this.air, this.dash)
      const jet = this.jets[i]
      jet.visible = (game.sprinting || pl.dash > 0 || pl.boost > 0) && alpha > 0.8
      jet.scale.y = 0.79 + 0.2 * Math.sin(time * 31 + i) + this.dash * 1.12
      jet.rotation.x = -0.29 - this.run * 0.362
    }
    // Point the blaster at the actual hit. The rear grip stays at the
    // shoulder and each arm follows its own attachment point.
    const aim = this.root.worldToLocal(hit.point.clone())
    this.pivot.position.set(
      0.557 + sway,
      1.152 + squat + 0.014 * Math.sin(time * 2.89) - swap * 0.169,
      -0.067 + this.kick * 0.41
    )
    aim.sub(this.pivot.position)
    const yaw = clamp(Math.atan2(-aim.x, Math.max(0.3, -aim.z)), -0.439, 0.62)
    const pitch = clamp(Math.atan2(aim.y, Math.hypot(aim.x, aim.z)), -1.09, 1.07)
    this.pivot.rotation.set(
      pitch + this.kick - 0.14 * this.dash + 0.357 * reload - 0.84 * swap,
      yaw + 0.254 * reload,
      -0.034 + reload * 0.956 - 0.246 * swap,
      'YXZ'
    )
    this.pivot.updateMatrix()
    this.grip.updateMatrix()
    this.grip.updateWorldMatrix(true, false)
    const gunMatrix = this.pivot.matrix.clone().multiply(this.grip.matrix)
    for (const arm of this.arms) arm(this.chest, gunMatrix, reload)
    this.guns.forEach(({ model, moving, jewel }, i) => {
      model.visible = i === pl.gun
      if (!model.visible) return
      jewel.rotation.z = 0.131 * Math.sin(time * 3.633) + gait * 0.146 * 0.9 + this.kick - 0.636 * reload
      if (i === 0) moving.rotation.z = 1.93 - 3.86 * (1 - pl.ammo[i] / game.capacity[i])
      else if (i === 1) moving.position.z = this.kick * 0.79 + reload * 0.116
      else moving.rotation.z -= dt * (1.4 + this.kick * 58 + reload * 7)
    })
    this.flash.position.y = pl.gun === 2 ? 0.063 : 0.033
    this.muzzle.copy(this.flash.position).applyMatrix4(this.grip.matrixWorld)
    this.flash.visible = this.spark > 0 && alpha > 0.8
    this.flash.scale.setScalar(Math.sqrt(this.spark / 0.077) * (pl.gun === 0 ? 0.83 : 1.46))
    this.flare.color.setHex(game.rapid ? 0xffa125 : arsenal[pl.gun].colorN)
    this.flash.rotation.z = time * 38
    let floor = terrain(pl.x, pl.z),
      slope = 0
    if (Math.abs(pl.x) > DECK && Math.abs(pl.z) > 6 && Math.abs(pl.z) < 12)
      slope = Math.sign(pl.z) * Math.atan(1 / 3)
    for (const b of obstructions) {
      if (pl.x > b.l && pl.x < b.r && pl.z > b.b && pl.z < b.f && b.h <= pl.y + 0.15 && b.h > floor) {
        floor = b.h
        slope = 0
      }
    }
    this.deckShadow.position.set(pl.x, floor + 0.076, pl.z)
    this.deckShadow.rotation.x = -PI / 2 + slope
    this.deckShadow.material.opacity = (0.62 * alpha) / (1 + 0.25 * Math.max(0, pl.y - floor))
  }
}

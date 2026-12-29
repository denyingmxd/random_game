import { P, V } from './kit.js'
import { clamp, TAU } from './space.js'
import { Rig, M, C, both, hinge } from './patrol-rig.js'
import { profile, panel, disc, mark, grille, core, cable, piston, hingeCap, warning } from './patrol-forms.js'

const ochre = 0xd67a25,
  honey = 0xffae37,
  bronze = 0x92522c
function chassis(b) {
  panel(b, 0, -0.005, 0.006, 0.334, 0.245, 0.717, C.carbon, M.metal)
  panel(b, 0, -0.104, -0.054, 0.282, 0.13, 0.484, C.graphite, M.armor, 0, 0.06)
  // Exposed spinal rail and a battery cradle, protected by two shoulder yokes.
  for (const end of both) {
    panel(b, 0, 0.015, end * 0.247, 0.429, 0.279, 0.239, ochre, M.paint, 0, end * 0.12)
    b.box(0, 0.148, end * 0.233, 0.277, 0.034, 0.147, C.black, M.rubber, 0, end * 0.12)
    for (const side of both) {
      b.cyl(0.215 * side, -0.023, end * 0.255, 0.11, 0.11, 0.085, C.graphite, M.metal, 12, 0, P)
      b.box(0.176 * side, 0.118, end * 0.238, 0.026, 0.056, 0.163, C.grey, M.metal, 0, end * 0.12)
    }
  }
  panel(b, 0, 0.109, 0.009, 0.258, 0.094, 0.329, C.steel, M.metal)
  panel(b, 0, 0.154, 0.024, 0.211, 0.057, 0.364, C.graphite, M.armor)
  b.box(0, 0.187, 0.005, 0.036, 0.011, 0.317, C.carbon, M.rubber)
  for (let i = -2; i <= 2; i++) b.box(0, 0.194, 0.002 + i * 0.049, 0.021, 0.006, 0.032, C.hot, M.heat)
  for (const s of both) {
    b.local(0.174 * s, 0.005, 0.0, s * P, () => {
      panel(b, 0, 0.009, 0, 0.28, 0.196, 0.039, bronze, M.paint)
      panel(b, 0, 0.043, 0.018, 0.276, 0.099, 0.042, honey, M.paint)
      mark(b, 0.002, 0.042, 0.04, 0.158, 0.071, 'hound', 0)
      grille(b, 0, -0.056, 0.023, 0.206, 0.066, 3)
      for (const i of both) b.box(i * 0.106, 0.043, 0.039, 0.009, 0.077, 0.008, C.carbon, M.armor, 0, 0, -0.34)
    })
    cable(
      b,
      [
        [s * 0.125, -0.045, -0.29],
        [s * 0.167, -0.105, -0.106],
        [s * 0.149, -0.145, 0.065],
        [s * 0.121, -0.073, 0.291],
      ],
      0.014
    )
    b.detail(() => {
      cable(
        b,
        [
          [s * 0.131, -0.062, -0.291],
          [s * 0.169, -0.121, -0.111],
          [s * 0.147, -0.159, 0.065],
          [s * 0.121, -0.092, 0.281],
        ],
        0.006,
        bronze,
        M.metal
      )
      b.box(s * 0.068, -0.158, -0.066, 0.026, 0.019, 0.276, C.steel, M.metal, 0, 0.06)
      for (let i = 0; i < 3; i++)
        b.box(s * 0.122, 0.16, 0.198 + 0.029 * i, 0.029, 0.014, 0.01, C.black, M.rubber, 0, 0.12)
    })
    b.box(s * 0.132, 0.06, 0.367, 0.073, 0.034, 0.028, C.black, M.rubber)
    b.box(s * 0.132, 0.06, 0.384, 0.055, 0.014, 0.012, C.hot, M.lamp)
    b.cyl(s * 0.123, 0.189, 0.29, 0.018, 0.029, 0.067, C.carbon, M.rubber, 8)
  }
  grille(b, 0, -0.012, 0.375, 0.159, 0.11, 4)
  warning(b, 0, 0.113, 0.363, 0.166, 0.036, 0, 0.12)
}
function face(b) {
  // A forward projecting sensor with a short, undercut physical jaw.
  panel(b, 0, 0.023, -0.164, 0.314, 0.22, 0.27, C.graphite, M.armor, 0, -0.025)
  panel(b, 0, 0.1, -0.174, 0.334, 0.107, 0.255, ochre, M.paint, 0, -0.23)
  panel(b, 0, 0.079, -0.293, 0.351, 0.067, 0.102, honey, M.paint, 0, -0.19)
  b.box(0, 0.083, -0.348, 0.218, 0.021, 0.015, C.black, M.rubber, 0, -0.14)
  panel(b, 0, -0.018, -0.28, 0.289, 0.161, 0.117, C.black, M.rubber)
  core(b, 0, -0.013, -0.334, 0.08, C.steel)
  panel(b, 0, -0.116, -0.258, 0.198, 0.078, 0.158, C.carbon, M.metal, 0, 0.14)
  b.box(0, -0.115, -0.342, 0.114, 0.029, 0.019, C.grey, M.metal, 0, 0.14)
  for (const s of both) {
    b.box(s * 0.106, 0.014, -0.343, 0.064, 0.046, 0.025, C.graphite, M.armor, 0, 0, -s * 0.21)
    b.box(s * 0.106, 0.015, -0.358, 0.054, 0.016, 0.009, C.hot, M.core, 0, 0, -s * 0.21)
    disc(b, s * 0.131, 0.082, -0.347, 0.013, 0.024, C.steel, M.steel, 8)
    b.local(s * 0.153, -0.024, -0.208, s * P, () => {
      profile(
        b,
        0,
        0,
        0,
        [
          [-0.107, -0.051],
          [-0.039, -0.086],
          [0.09, -0.072],
          [0.128, 0.039],
          [0.068, 0.106],
          [-0.086, 0.049],
        ],
        0.058,
        ochre,
        M.paint
      )
      for (let i = 0; i < 3; i++)
        b.box(-0.038 + i * 0.034, -0.014, 0.03, 0.018, 0.072, 0.006, C.black, M.rubber, 0, 0, s * 0.33)
    })
    b.rod([s * 0.091, -0.089, -0.318], [s * 0.079, -0.166, -0.365], 0.006, C.silver, M.steel, 5, 0.023)
    b.cyl(s * 0.094, 0.138, -0.132, 0.039, 0.039, 0.075, C.black, M.rubber, 9)
    cable(
      b,
      [
        [s * 0.058, 0.134, -0.254],
        [s * 0.066, 0.17, -0.188],
        [s * 0.045, 0.185, -0.104],
        [s * 0.052, 0.161, -0.059],
      ],
      0.009,
      C.carbon,
      M.rubber,
      5
    )
  }
  warning(b, 0, 0.148, -0.183, 0.12, 0.031, 0, -P - 0.21)
}
function thigh(b, s) {
  hingeCap(b, s, 0.038, 0, 0, 0.102, ochre)
  panel(b, 0, -0.157, 0, 0.102, 0.248, 0.132, C.graphite, M.metal)
  b.local(s * 0.051, -0.132, 0, s * P, () => {
    profile(
      b,
      0,
      0,
      0,
      [
        [-0.044, -0.138],
        [0.046, -0.121],
        [0.083, 0.042],
        [0.064, 0.103],
        [-0.062, 0.096],
        [-0.081, 0.011],
      ],
      0.035,
      ochre,
      M.paint
    )
    b.box(0, -0.038, 0.017, 0.048, 0.123, 0.008, C.carbon, M.rubber, 0, 0, -0.16)
    b.box(0, -0.039, 0.022, 0.014, 0.096, 0.007, C.steel, M.metal, 0, 0, -0.16)
    b.detail(() => {
      for (const i of both) disc(b, i * 0.033, 0.043, 0.024, 0.008, 0.007, C.black, M.rubber, 6)
    })
  })
  piston(b, [-s * 0.034, -0.036, -0.061], [-s * 0.03, -0.296, -0.048], 0.023)
  b.cyl(0, -0.305, 0, 0.066, 0.066, 0.125, C.carbon, M.metal, 10, 0, P)
}
function shin(b, s) {
  hingeCap(b, s, 0.058, 0, 0, 0.057, C.steel)
  b.box(0, -0.143, 0, 0.06, 0.275, 0.074, C.carbon, M.armor)
  b.box(0.029 * s, -0.1, 0, 0.024, 0.167, 0.082, C.grey, M.metal)
  b.box(0.042 * s, -0.092, 0, 0.012, 0.074, 0.044, ochre, M.paint)
  b.box(0.046 * s, -0.102, 0, 0.01, 0.016, 0.049, C.black, M.rubber)
  piston(b, [0, -0.039, 0.039], [0, -0.306, 0.022], 0.019, C.grey)
  b.cyl(0, -0.291, 0, 0.037, 0.037, 0.078, C.black, M.rubber, 8)
  b.cyl(0, -0.323, 0, 0.043, 0.043, 0.076, C.steel, M.metal, 9, 0, P)
}
function paw(b, s) {
  panel(b, 0, -0.036, -0.014, 0.114, 0.072, 0.153, C.graphite, M.armor)
  b.box(0, -0.078, -0.016, 0.104, 0.023, 0.142, C.black, M.rubber)
  b.cyl(s * 0.042, 0, 0, 0.026, 0.026, 0.021, C.black, M.rubber, 8, 0, P)
  for (const i of both) {
    b.box(i * 0.029, -0.058, -0.086, 0.045, 0.05, 0.069, C.carbon, M.rubber, 0, -0.22)
    b.box(i * 0.029, -0.052, -0.111, 0.028, 0.021, 0.033, C.steel, M.metal, 0, -0.22)
  }
}
export function makeHound() {
  const form = new Rig(3, 0.0075, 1.24, 0.57)
  form.part('base', null, 0, 0.624, 0, chassis)
  form.part('head', 'base', 0, 0.028, -0.291, face)
  form.light('head', 0, -0.013, -0.399, 0.73)
  form.part('tail', 'base', 0, 0.063, 0.301, (b) => {
    b.cyl(0, 0, 0, 0.042, 0.042, 0.123, C.carbon, M.metal, 10, 0, P)
    b.rod([0, 0, 0], [0, 0.134, 0.182], 0.025, ochre, M.paint, 7, 0.041)
    b.rod([0, 0.134, 0.182], [0, 0.161, 0.341], 0.012, C.carbon, M.rubber, 7, 0.024)
    b.rod([0, 0.159, 0.328], [0, 0.163, 0.352], 0.016, C.hot, M.lamp, 7)
  })
  for (const s of both) {
    form.part('ear' + s, 'head', s * 0.111, 0.124, -0.139, (b) => {
      profile(
        b,
        0,
        0,
        0,
        [
          [-0.037, 0],
          [0.036, 0],
          [0.038, 0.113],
          [0.024, 0.139],
          [-0.027, 0.105],
        ],
        0.052,
        C.graphite,
        M.metal
      )
      b.box(0, 0.072, -0.027, 0.037, 0.058, 0.011, C.black, M.rubber)
      b.box(0, 0.092, -0.035, 0.019, 0.015, 0.005, C.hot, M.heat)
    })
    form.part('fin' + s, 'base', s * 0.054, 0.183, 0.013, (b) => {
      for (let i = 0; i < 5; i++) {
        b.box(s * 0.043, 0, -0.105 + i * 0.052, 0.106, 0.019, 0.032, ochre, M.paint, 0, -0.12)
        b.box(s * 0.056, -0.01, -0.124 + i * 0.052, 0.061, 0.008, 0.008, C.hot, M.heat)
      }
    })
    for (const end of both) {
      const key = s + '_' + end
      form.part('hip' + key, null, 0, 0, 0, (b) => thigh(b, s))
      form.part('shin' + key, null, 0, 0, 0, (b) => shin(b, s))
      form.part('foot' + key, null, 0, 0, 0, (b) => paw(b, s))
    }
  }
  return form.build([1.46, 2.08], 31)
}

const from = V(),
  to = V(),
  pole = V()
export function animateHound(u, e, dt) {
  const { j, wave: t, gait: k, emp, dash, charge: q, kick, impact } = u
  const speed = clamp(u.speed / 6, 0, 1)
  const stance = 0.46 - speed * 0.168 - dash * 0.09
  const stride = 0.104 + 0.101 * speed
  u.step = (u.step + Math.min(4.5, (u.speed * stance) / (2 * stride)) * dt) % 1
  const bob = k * Math.cos(TAU * 2 * u.step + 0.41)
  const turn = k * Math.sin(TAU * u.step)
  const noise = Math.sin(t * 35) * emp
  j.base.position.set(
    -0.015 * turn,
    0.624 - 0.021 * bob - 0.119 * q - 0.08 * dash - 0.158 * emp + 0.006 * Math.sin(t * 3.9),
    0.062 * q - 0.036 * dash + 0.024 * impact
  )
  j.base.rotation.set(
    -0.085 * q + 0.04 * bob - 0.097 * dash + 0.074 * kick + 0.072 * impact,
    -0.045 * turn,
    0.038 * turn - 0.073 * u.dx * k + 0.014 * noise + 0.074 * impact,
    'YXZ'
  )
  j.base.updateMatrix()
  j.head.rotation.set(
    (0.22 - 0.12 * emp) * u.head +
      0.034 * Math.sin(t * 2) -
      0.085 * emp +
      0.031 * noise +
      0.096 * dash -
      0.072 * bob,
    0.116 * (1 - k - q) * Math.sin(t * 1.17) + 0.052 * turn,
    0.025 * Math.cos(t * 3.75),
    'YXZ'
  )
  j.tail.rotation.set(
    -0.09 + 0.15 * Math.cos(4 * t) + 0.14 * turn + 0.32 * q - 0.65 * emp,
    0.23 * turn + 0.12 * Math.sin(t * 2.8),
    0
  )
  for (const side of both) {
    j['ear' + side].rotation.set(
      0.33 + 0.12 * Math.sin(t * 2.82 + side) - 0.24 * u.brace + 0.59 * dash + 0.87 * emp,
      0,
      -side * 0.28
    )
    j['fin' + side].rotation.z = side * (0.098 + 0.82 * u.brace - 0.104 * emp)
    for (const end of both) {
      const id = side + '_' + end
      const tick = (u.step + (side * end > 0 ? 0.5 : 0)) % 1
      const swing = clamp((tick - stance) / (1 - stance), 0, 1)
      const step = tick < stance ? 1 - (2 * tick) / stance : -Math.cos(swing * Math.PI)
      const height = Math.sin(swing * Math.PI) * k
      const push = step * stride * k
      const foot = j['foot' + id]
      from.set(0.258 * side, -0.023, 0.255 * end).applyMatrix4(j.base.matrix)
      to.set(
        side * (0.282 + 0.048 * emp + 0.024 * q) + push * u.dx * 0.33,
        0.09 + height * (0.09 + 0.048 * speed) * (1 - 0.65 * dash) + dash * (end < 0 ? 0.043 : 0.023),
        end * (0.331 + 0.055 * q + 0.148 * dash) + push * u.dz * (1 - dash * 0.62)
      )
      pole.set(side * (0.25 + 0.25 * height + 0.28 * q + 0.37 * emp - 0.041 * dash), 0.061, -end)
      hinge(j['hip' + id], j['shin' + id], from, to, pole, 0.305, 0.323, 0, 0, 0.092 * end)
      foot.position.copy(to)
      foot.rotation.set(-0.39 * Math.sin(swing * TAU) * height, -0.09 * side, 0)
    }
  }
}

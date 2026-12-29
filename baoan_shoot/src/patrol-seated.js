import { V } from './kit.js'
import { both, M, link, hinge } from './patrol-rig.js'
import { cable } from './patrol-forms.js'

// The reading table already carries two closed books. The open volume lies
// on top of the nearer one, with tilted pages and an inset binding.
export function openBook(b) {
  for (const s of both) {
    b.local(
      s * 0.085,
      0,
      0,
      0,
      () => {
        b.box(0, -0.009, 0, 0.173, 0.012, 0.234, 0x563f3e, M.fabric)
        b.box(0, 0.002, 0, 0.168, 0.013, 0.225, 0xf3ecd9, M.fabric)
        b.box(0, 0.011, -0.083, 0.115, 0.002, 0.009, 0x885047, M.fabric)
        for (let j = 0; j < 10; j++) {
          const w = j === 9 ? 0.069 : 0.123 - 0.006 * (j % 3)
          b.box(0.5 * s * (0.123 - w), 0.01, -0.061 + j * 0.016, w, 0.0017, 0.0037, 0x766b5d, M.fabric)
        }
      },
      0,
      s * 0.136
    )
  }
  b.box(0, -0.019, 0, 0.026, 0.021, 0.237, 0x704038, M.fabric)
  b.box(0.038, 0.014, 0.098, 0.014, 0.002, 0.097, 0x9b3621, M.fabric)
}
export function shopperBag(b, x, y, z, color) {
  b.local(x, y, z, 0, () => {
    b.box(0, 0, 0, 0.145, 0.293, 0.311, color, M.fabric)
    b.box(0, 0.139, 0, 0.151, 0.022, 0.32, 0x6a5247, M.fabric)
    b.box(0, 0.152, 0, 0.131, 0.005, 0.299, 0x42392e, M.fabric)
    for (const s of both) {
      b.box(s * 0.076, -0.016, 0, 0.008, 0.088, 0.214, 0x826447, M.fabric)
      for (let j = 0; j < 3; j++)
        b.box(s * 0.081, 0.002 - j * 0.018, 0, 0.004, 0.007, 0.153 - j * 0.031, 0xf2ebd4, M.fabric)
      cable(
        b,
        [
          [s * 0.061, 0.139, -0.081],
          [s * 0.032, 0.238, -0.059],
          [0, 0.269, 0],
          [s * 0.029, 0.238, 0.061],
          [s * 0.061, 0.139, 0.081],
        ],
        0.006,
        0xf3e3bf,
        M.fabric,
        8
      )
    }
  })
}
const from = V(),
  to = V(),
  pole = V(),
  knee = V()
export function seated(a, t) {
  const { u, outfit: o } = a,
    j = u.j
  const beat = Math.sin(t * 1.84 + u.seed),
    idle = Math.cos(t * 0.994 + u.seed)
  const y = o.study ? 0.636 : 0.619
  j.base.position.set(0, y, 0)
  j.trunk.position.set(0.007 * idle, y - 0.004 + 0.0036 * beat, 0)
  j.trunk.rotation.set(
    o.study ? -0.174 + 0.017 * idle : -0.135 + 0.021 * idle,
    0.039 * idle,
    0.017 * beat,
    'YXZ'
  )
  j.trunk.updateMatrix()
  j.head.rotation.set(
    (o.study ? -0.485 : -0.442) + 0.032 * idle,
    o.study ? 0.17 + 0.17 * beat : -0.109 + 0.035 * beat,
    0.041 * idle,
    'YXZ'
  )
  if (o.study) j.book.rotation.x = 0.034
  for (const s of both) {
    // The library chairs and the slatted atrium bench both have a seat close
    // to half a metre. The two shins stay beyond the edge of the seat.
    const foot = j['foot' + s]
    foot.position.set(s * 0.146, 0.088, -0.509 + 0.038 * s)
    foot.rotation.y = -s * 0.172
    from.set(s * 0.086, y, 0.012)
    knee.set(s * 0.134, 0.543, -0.414)
    link(j['thigh' + s], from, knee, 0.441)
    link(j['shin' + s], knee, foot.position, 0.436)
    from.set(s * 0.177, 0.442, 0).applyMatrix4(j.trunk.matrix)
    const hand = j['hand' + s]
    if (o.study) {
      if (s < 0) to.set(-0.225, 0.967 + 0.006 * beat, -0.362)
      else to.set(0.066 + 0.017 * idle, 0.963 + 0.006 * beat, -0.355 - 0.021 * beat)
      hand.rotation.set(1.316, -0.435 * s, s * 0.248, 'YXZ')
    } else {
      if (s > 0) to.set(0.093, 0.94 + 0.013 * beat, -0.421)
      else to.set(-0.052, 0.93 + 0.013 * beat, -0.367 - 0.006 * idle)
      if (s > 0) hand.rotation.set(0.024, -0.167, 0.163, 'YXZ')
      else hand.rotation.set(1.39, -0.271, 0.543 + 0.136 * idle, 'YXZ')
    }
    pole.set(s * 0.793, o.study ? 0.071 : -0.334, o.study ? 0.317 : 0.89)
    hinge(j['sleeve' + s], j['arm' + s], from, to, pole, 0.302, 0.263)
    hand.position.copy(to)
  }
}

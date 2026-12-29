import { T, p, PI, TAU, group, box, ball, tor, rod, tube, poly, star, curve, fuse } from './art.js'

// Appearance, including mastery, is derived from the normal records. An older
// save can claim all of its rewards without replaying the five chapters.
export const kits = [
  { name: '经典水蓝', swatch: ['#1061b9', '#12cef4', '#ffae1f'] },
  {
    name: '深海船长',
    tones: [0x0e2e4e, 0x009888, 0x02cfaa, 0x65ffd2, 0xff9832, 0xffde47, 0xf9ffdd, 0xe64639],
  },
  {
    name: '蜜桃软糖',
    tones: [0x5b2467, 0xe0357f, 0xff69ad, 0x85fbeb, 0x58c5fd, 0xffed7a, 0xfff0f8, 0xc957eb],
  },
  {
    name: '星际脉冲',
    tones: [0x190f46, 0x4e25b3, 0x9258ff, 0x31fde2, 0xd12bff, 0xb2fe39, 0xe9dbff, 0xff3569],
  },
  {
    name: '枫火流金',
    tones: [0x391d34, 0xbc2027, 0xff482e, 0x3ae4bf, 0xfa8615, 0xffdc57, 0xffe6b0, 0x16827c],
  },
  {
    name: '极光冰晶',
    tones: [0x1d306f, 0x62b6ee, 0xb8efff, 0x5efef4, 0x6b55dd, 0xaffff4, 0xffffff, 0x9e5fff],
  },
]
for (const kit of kits.slice(1)) {
  kit.swatch = [1, 2, 5].map((i) => '#' + kit.tones[i].toString(16).padStart(6, '0'))
  kit.linear = kit.tones.map((hex) => new T.Color(hex))
}
export const unlocked = (records, index) => index === 0 || !!(kits[index] && records[index - 1]?.cleared)
export const mastery = (records, index) =>
  index > 0 && unlocked(records, index) && records[index - 1].medals === 7

// Each unique fused part is painted in place. The original colours stay intact
// in a compact run list so toggling back to the default is lossless. This
// avoids duplicating materials or uploading six copies of the weapon geometry.
const role = new Map()
;[
  [0x153059, 0x133564, 0x194674, 0x162b59, 0x354f89, 0x1e5086, p.ink, 0x296098],
  [0x0074e2, 0x0b88df, 0x4934a3, 0x4b329f, p.cobalt, p.blue, 0x2867a0, 0x8349fe],
  [0x19b8fb, 0x03bbfa, 0x0c9cea, 0x12b3e3, 0x9964ff, p.sky],
  [0x09cfe8, 0x0ed4ff, 0x0ff7ff, 0x11d9ca, p.teal, p.mint, 0xeb49fc, 0xed5afe],
  [0xff7826, 0xff7841, 0xff8b13, 0xff8b22, 0xff7735, p.orange],
  [p.yellow, 0xbb86ff],
  [0xfffcf0, 0xfffbe9, 0xd8fdff, p.cream],
  [0xff4736, 0xff4928, 0xff4933, 0xff5229, p.red, p.rose, p.pink],
].forEach((colors, k) => colors.forEach((c) => role.set(c, k)))
const originals = new WeakMap()
function partsOf(attribute) {
  const a = attribute.array,
    list = []
  for (let i = 0; i < a.length; ) {
    const c = new T.Color(a[i], a[i + 1], a[i + 2]),
      k = role.get(c.getHex()),
      start = i
    do i += 3
    while (i < a.length && a[i] === c.r && a[i + 1] === c.g && a[i + 2] === c.b)
    if (k !== undefined) list.push({ start, end: i, c, k })
  }
  const rec = { list, index: 0 }
  originals.set(attribute, rec)
  return rec
}
export function paint(root, index, master = false) {
  const colors = kits[index]?.linear
  root.traverse((o) => {
    if (o.userData.badge != null) o.visible = o.userData.badge === index
    if (o.userData.ribbon) o.visible = master && index > 0
    if (o.userData.hook) o.visible = index > 0
    const attribute = o.geometry?.attributes.color
    if (!attribute || o.geometry.userData.badge || !o.material.colorWrite) return
    let parts = originals.get(attribute)
    if (!parts) {
      if (!colors) return
      parts = partsOf(attribute)
    }
    if (parts.index === index) return
    const a = attribute.array
    for (const { start, end, c, k } of parts.list) {
      const col = colors ? colors[k] : c
      for (let j = start; j < end; j += 3) {
        a[j] = col.r
        a[j + 1] = col.g
        a[j + 2] = col.b
      }
    }
    attribute.needsUpdate = true
    parts.index = index
  })
}
const templates = []
function enamel(kind) {
  const a = group(),
    [navy, deep, bright, glow, accent, gold, , extra] = kits[kind].tones
  tube(a, navy, 0, 0, 0, 1.01, 0.181, 24)
  tor(a, glow, 0, 0, 0.05, 0.883, 0.087, false, 26, 7)
  tube(a, deep, 0, 0, 0.075, 0.828, 0.136, 24)
  // Coloured enamel emblems are fully dimensional, including the reverse side.
  for (const s of [-1, 1]) {
    const n = group(a, 0, 0, 0.145 * s)
    if (s < 0) n.rotation.y = PI
    if (kind === 1) {
      tor(n, p.white, 0, 0.448, 0, 0.181, 0.069, false, 13, 6)
      rod(n, p.white, [0, 0.379, 0], [0, -0.501, 0], 0.081)
      rod(n, p.white, [-0.374, 0.173, 0], [0.374, 0.173, 0], 0.071)
      curve(
        n,
        gold,
        [
          [-0.547, -0.113, 0],
          [0, -0.509, 0],
          [0.547, -0.113, 0],
        ],
        0.103,
        11,
        6
      )
      for (const x of [-0.53, 0.53])
        poly(
          n,
          gold,
          [
            [-0.171, -0.185],
            [0, 0.111],
            [0.177, -0.185],
          ],
          x,
          -0.054,
          0,
          0.041,
          0.011
        )
    } else if (kind === 2) {
      const sweet = group(n)
      sweet.rotation.z = 0.389
      ball(sweet, p.white, 0, 0, 0.062, 0.459, 0.444, 0.138, 14)
      for (const k of [-1, 1])
        poly(
          sweet,
          gold,
          [
            [0, 0],
            [k * 0.324, 0.314],
            [k * 0.324, -0.31],
          ],
          k * 0.334,
          0,
          0.024,
          0.067,
          0.026
        )
      for (let j = -1; j <= 1; j++)
        box(
          sweet,
          j ? bright : extra,
          j * 0.195,
          0,
          0.17,
          0.107,
          j ? 0.643 : 0.827,
          0.087,
          0.041
        ).rotation.z = -0.26
    } else if (kind === 3) {
      ball(n, accent, 0, 0, 0.091, 0.473, 0.473, 0.373, 13)
      const orbit = group(n)
      orbit.rotation.set(0.285, 0, 0.473, 'ZXY')
      tor(orbit, gold, 0, 0, 0.047, 0.688, 0.069, true, 22, 6)
      star(n, glow, 0.398, 0.49, 0.107, 0.171)
    } else if (kind === 4) {
      poly(
        n,
        gold,
        [
          [0, 0.722],
          [0.191, 0.23],
          [0.491, 0.438],
          [0.393, 0.029],
          [0.728, 0.043],
          [0.348, -0.379],
          [0.06, -0.336],
          [0.042, -0.681],
          [-0.042, -0.681],
          [-0.061, -0.336],
          [-0.363, -0.355],
          [-0.731, 0.035],
          [-0.412, 0.04],
          [-0.505, 0.433],
          [-0.178, 0.245],
        ],
        0,
        0,
        0.029,
        0.074,
        0.026
      )
      box(n, accent, 0, -0.058, 0.134, 0.053, 0.611, 0.055)
    } else {
      for (let i = 0; i < 6; i++) {
        const arm = group(n)
        arm.rotation.z = (TAU * i) / 6
        box(arm, p.white, 0, 0.326, 0.053, 0.089, 0.744, 0.088)
        for (const q of [-1, 1])
          box(arm, p.white, 0.124 * q, 0.459, 0.052, 0.083, 0.32, 0.078).rotation.z = -q * 0.784
      }
      ball(n, extra, 0, 0, 0.084, 0.147, 0.147, 0.114, 8)
    }
  }
  fuse(a, 'gloss', false, false)
  a.children[0].geometry.userData.badge = true
  return a
}
function goldBand() {
  const a = group()
  tor(a, 0xffc621, 0, 0, 0.095, 0.952, 0.093, false, 24)
  for (const x of [-1, 0, 1]) star(a, 0xffec68, x * 0.479, 0.904 - 0.135 * Math.abs(x), 0.19, 0.195)
  fuse(a, 'gloss', false, false)
  a.children[0].geometry.userData.badge = true
  return a
}
function medallion(parent) {
  if (!templates.length) templates.push(goldBand(), ...kits.slice(1).map((_, i) => enamel(i + 1)))
  templates.forEach((template, i) => {
    const item = template.clone()
    item.visible = false
    if (i) item.userData.badge = i
    else item.userData.ribbon = true
    parent.add(item)
  })
}
export function helmetPin(head) {
  const a = group(head, 0, 0, 0.591)
  a.scale.setScalar(0.172)
  medallion(a)
}
export function charm(model, i, firstPerson) {
  const hook = group(
    model,
    [-0.182, -0.218, -0.27][i],
    firstPerson ? 0.153 : 0.074,
    firstPerson ? 0.171 : 0.197
  )
  hook.rotation.y = -1.142
  hook.scale.setScalar(firstPerson ? 0.053 : 0.067)
  hook.visible = false
  hook.userData.hook = true
  const metal = group(hook)
  rod(metal, 0xffc330, [0.032, 0.012, -1.285], [0, 0, 0], 0.089, 0.098)
  tor(metal, 0xffe470, 0, -0.24, 0, 0.316, 0.081, false, 16)
  fuse(metal, 'gloss', false, false)
  metal.children[0].geometry.userData.badge = true
  const joint = group(hook, 0, -0.382, 0)
  medallion(group(joint, 0, -1.016, 0))
  return joint
}

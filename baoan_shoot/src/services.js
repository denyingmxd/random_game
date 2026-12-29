import { Kit, P, glow, mtext } from './kit.js'
import { buildJobSite } from './job-sites.js'
import { parked } from './machines.js'

// The shelters and vehicle bays sit alongside the two transfer pads. The
// centre of each pad remains accessible from both directions on foot.
const chalk = 0xf6f5ea,
  navy = 0x132031,
  rubber = 0x15191f,
  chrome = 0xa2b8bf
const sides = [-1, 1]
function tire(k, x, s) {
  const y = 0.445,
    z = 1.038 * s
  k.cyl(x, y, z, 0.441, 0.441, 0.246, rubber, 'solid', 22, P)
  k.cyl(x, y, z + 0.129 * s, 0.289, 0.289, 0.021, 0xa3b4c0, 'metal', 18, P)
  k.cyl(x, y, z + 0.147 * s, 0.137, 0.137, 0.026, 0x52606b, 'metal', 12, P)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    k.cyl(
      x + 0.217 * Math.cos(a),
      y + 0.217 * Math.sin(a),
      z + 0.146 * s,
      0.034,
      0.034,
      0.018,
      navy,
      'solid',
      6,
      P
    )
  }
}
function shuttle(k, campus, terminus) {
  const color = campus ? 0x68365d : 0x087f85
  const edge = campus ? 0xe7b456 : 0x85efda
  k.plane(0, 0.019, 0, 10.6, 4.38, 0x04080a, 'decal', 0, -P)
  k.box(0, 0.354, 0, 6.41, 0.31, 1.982, 0x232936)
  k.soft(0, 1.68, 0, 6.94, 2.66, 2.169, 0.21, chalk, 'paint')
  k.soft(0, 2.012, 0, 6.969, 1.591, 2.208, 0.166, 0x152634, 'glass')
  k.soft(0, 0.592, 0, 6.971, 0.584, 2.201, 0.093, color, 'paint')
  k.soft(-0.38, 3.056, 0, 4.13, 0.29, 1.71, 0.08, 0xc7c9c3)
  for (let i = 0; i < 10; i++) k.box(-1.86 + 0.279 * i, 3.2, 0, 0.177, 0.03, 1.37, 0x65727f)
  const nm = campus ? '校 巴  ·  CAMPUS LINK' : '滨 海  ·  BAY LINK'
  for (const s of sides) {
    for (const x of [-2.278, 2.03]) tire(k, x, s)
    k.box(0, 1.153, s * 1.092, 6.6, 0.081, 0.025, color)
    for (let x of [-3.22, -2.126, -0.89, 0.21, 1.166, 2.464, 3.21])
      k.box(x, 2.02, s * 1.104, 0.059, 1.5, 0.021, rubber)
    k.box(-0.1, 2.614, s * 1.104, 6.35, 0.035, 0.021, 0x8998a0, 'metal')
    k.plane(
      -0.78,
      1.004,
      s * 1.101,
      2.99,
      0.286,
      0xffffff,
      mtext(nm, '', '#fff7d9', campus ? '#5c2454' : '#09646d', 768, 86),
      s > 0 ? 0 : Math.PI
    )
    k.box(0, 0.724, s * 1.111, 2.94, 0.031, 0.024, edge, 'light')
    k.box(1.23, 1.533, s * 1.118, 1.079, 2.35, 0.046, 0x1b2328)
    for (const sign of sides) {
      k.box(1.23 + 0.258 * sign, 1.664, s * 1.143, 0.428, 1.89, 0.023, 0x1e3442, 'glass')
      k.box(1.23 + 0.258 * sign, 0.707, 1.16 * s, 0.42, 0.042, 0.027, 0xfabc69, 'light')
      k.box(1.23 + 0.061 * sign, 1.552, s * 1.165, 0.027, 0.41, 0.03, chrome, 'metal')
    }
    k.box(1.226, 0.313, s * 1.134, 1.118, 0.071, 0.23, chrome)
    k.box(2.827, 2.05, s * 1.112, 0.747, 1.136, 0.019, 0x26363e, 'glass')
    k.rod([3.06, 2.672, s * 0.955], [3.486, 2.635, s * 1.329], 0.041, navy)
    k.box(3.45, 2.42, s * 1.316, 0.11, 0.44, 0.216, 0x22292d)
    k.box(3.381, 2.42, s * 1.316, 0.026, 0.354, 0.193, 0x91b2c0, 'mirror')
    for (const x of [-3.25, -1.47, 0.42, 2.94]) k.box(x, 0.862, s * 1.11, 0.14, 0.068, 0.042, 0xffac4c, 'light')
    k.box(3.473, 0.945, 0.767 * s, 0.043, 0.252, 0.456, navy)
    k.box(3.499, 0.957, 0.766 * s, 0.021, 0.143, 0.367, 0xfff3ce, 'light')
    k.box(3.495, 0.773, 0.771 * s, 0.025, 0.038, 0.356, 0xc9f9ff, 'light')
    k.plane(3.56, 0.943, 0.762 * s, 1.543, 0.715, 0xffe5a4, 'glow', P)
    k.box(-3.472, 0.966, 0.836 * s, 0.052, 0.592, 0.19, rubber)
    for (let i = 0; i < 3; i++)
      k.box(-3.505, 0.78 + 0.186 * i, 0.836 * s, 0.025, 0.131, 0.136, i === 2 ? 0xffb644 : 0xed342a, 'light')
    k.rod([3.499, 1.327, s * 0.733], [3.499, 1.57, s * 0.31], 0.021, 0x15181e)
    k.rod([3.504, 1.458, s * 0.095], [3.504, 1.685, s * 0.75], 0.024, 0x15181e)
  }
  for (let sign of sides) {
    k.plane(
      sign * 3.498,
      2.508,
      0,
      1.924,
      0.346,
      0xffffff,
      mtext('直达  ' + terminus, '', '#ffd77e', '#091521', 512, 82, { glow: true }),
      sign * P
    )
    k.plane(
      sign * 3.512,
      0.678,
      0,
      0.5,
      0.145,
      0xffffff,
      mtext(campus ? '粤B·U612' : '粤B·B028', '', '#152629', '#8de9a8', 256, 72),
      sign * P
    )
  }
  for (let i = 0; i < 4; i++) k.box(3.482, 0.866 + 0.055 * i, 0, 0.042, 0.025, 1.026, 0x303543)
  for (let i = 0; i < 5; i++) k.box(-3.485, 1.019 + i * 0.055, 0, 0.027, 0.031, 1.2, 0x35404c)
}
function totem(k, name, dest, campus) {
  k.box(0, 0.092, 0, 1.34, 0.182, 0.638, 0x686b6d)
  k.box(0, 1.89, 0, 1.21, 3.54, 0.278, navy, 'metal')
  k.box(0, 3.662, 0, 1.27, 0.088, 0.328, 0x63fff0, 'light')
  for (let s of sides) {
    const a = s > 0 ? 0 : Math.PI
    k.plane(
      0,
      3.2,
      0.147 * s,
      1.16,
      0.724,
      0xffffff,
      mtext(campus ? '校 巴' : '接 驳', 'SHUTTLE', '#002431', '#7fffea', 256, 156),
      a
    )
    k.plane(0, 2.599, 0.148 * s, 1.16, 0.407, 0xffffff, mtext(name, '', '#ffffff', '#192333', 396, 124), a)
    k.plane(
      0,
      2.202,
      0.148 * s,
      1.147,
      0.328,
      0xffffff,
      mtext('往 ' + dest, '', '#ffd888', '#192333', 396, 104),
      a
    )
    k.plane(
      0,
      1.452,
      0.148 * s,
      1.077,
      1.039,
      0xffffff,
      mtext('E', '乘车  /  RIDE', '#86fff3', '#094252', 340, 314),
      a
    )
    k.box(s * 0.603, 1.964, 0, 0.028, 3.332, 0.303, 0x62dcd3, 'light')
    k.plane(0, 3.72, 0.185 * s, 2.5, 1.12, 0x41d5f5, 'glow', a)
  }
}
function cruiser(k) {
  parked(k, 0xd2dce1, 0)
  k.box(0, 1.479, 0.14, 1.264, 0.093, 0.289, navy)
  for (const s of sides) {
    k.box(0.331 * s, 1.563, 0.14, 0.6, 0.103, 0.263, s > 0 ? 0x508dfb : 0xff545d, 'light')
    k.box(0.923 * s, 0.692, 0, 0.033, 0.317, 1.92, 0x162f62)
    k.plane(
      0.947 * s,
      0.713,
      0,
      1.778,
      0.294,
      0xffffff,
      mtext('巡 警   POLICE', '', '#fafffe', '#12396e', 512, 87),
      s * P
    )
    k.box(0.931 * s, 0.51, 0, 0.014, 0.034, 1.92, 0xc0e8ff, 'light')
  }
}
export class Services {
  constructor(root, space) {
    this.lights = []
    const campus = space.mapId === 'campus'
    const { stops } = space.profile
    for (const [i, s] of stops.entries()) {
      const k = new Kit(),
        des = stops[1 - i].name
      const x = s.x + (campus ? 0 : i ? 0 : 0.49),
        z = s.z - s.face * (campus ? 3.7 : 3.64)
      const tx = x - 3.08 * s.face,
        tz = s.z - s.face * 1.82
      k.local(x, 0, z, s.face < 0 ? Math.PI : 0, (q) => shuttle(q, campus, des))
      k.local(tx, 0, tz, s.face < 0 ? Math.PI : 0, (q) => totem(q, s.name, des, campus))
      space.add(x, z, 6.985, 2.29, 3.05, 0, 'shuttle')
      space.add(tx, tz, 1.248, 0.389, 3.7, 0, 'stop')
      for (let side of sides) {
        k.box(x + side * 3.938, 0.02, z, 0.084, 0.021, 2.682, 0xffd483, 'light')
        for (let j = 0; j < 6; j++)
          k.box(x + side * (0.37 + 0.65 * j), 0.022, z - s.face * 1.35, 0.356, 0.012, 0.091, 0xffd978, 'light')
      }
      const group = k.build(root)
      this.lights.push([glow(group, tx, 3.65, tz, 0x84ffed, 2.43, 0.52), false])
    }
    for (const [x, z, a] of campus
      ? [
          [44, 102.42, P],
          [-17.46, -103.82, -P],
        ]
      : [
          [30, -94, P],
          [17.86, 174.6, -P],
        ]) {
      const k = new Kit()
      cruiser(k)
      const g = k.build(root, x, 0, z)
      g.rotation.y = a
      space.add(x, z, 1.918, 4.623, 1.521, a, 'patrol')
      for (const s of sides)
        this.lights.push([glow(g, s * 0.342, 1.583, 0.14, s > 0 ? 0x3282ff : 0xfe2938, 2.72, 0.61), s])
    }
    buildJobSite(root, space)
    space.compile()
  }
  update(t) {
    for (const [o, s] of this.lights)
      o.material.opacity = s
        ? 0.28 + 0.68 * Math.pow(Math.max(0, s * Math.sin(t * 5.2)), 3)
        : 0.54 + 0.14 * Math.sin(t * 2)
  }
}

import { T, P, mat, canvas, canvasTexture, makeMaterial, V } from './kit.js'
import { TAU } from './space.js'

const brown = 0x77422b,
  stone = 0x8c8881,
  gold = 0xdeb469
function pavilion(g, x, z, a = 0) {
  const k = g.k
  k.local(x, 0, z, a, () => {
    k.cyl(0, 0.026, 0, 5.7, 5.83, 0.06, 0xd8ba8f, 'solid', 8)
    for (let i = 0; i < 8; i++) {
      const b = (i * TAU) / 8 + 0.3927
      k.local(0, 0, 0, b, () => {
        k.cyl(0, 2.22, 4.24, 0.152, 0.178, 4.46, 0x7c3628, 'solid', 8)
        k.cyl(0, 0.314, 4.24, 0.286, 0.4, 0.628, 0x89847c, 'solid', 8)
        k.box(0, 4.17, 3.87, 3.59, 0.33, 0.28, 0x79321d, 'solid', 0.39)
        for (let t = 0; t < 4; t++)
          k.box(0, 3.98 + 0.166 * t, 4.24, 0.56 + 0.237 * t, 0.168, 0.54 + 0.18 * t, brown, 'solid', 0.39)
        k.rod([0, 6.22, 0], [0, 4.46, 4.41], 0.102, 0x535764, 'solid', 6)
        k.rod([0, 4.46, 4.41], [0, 4.84, 5.47], 0.117, 0x414454, 'solid', 6)
        k.rod([0, 4.84, 5.47], [0, 5.26, 5.84], 0.114, 0x52505d, 'solid', 6)
        if (i % 2 === 0) {
          k.rod([0, 4.5, 4.8], [0, 3.41, 4.8], 0.019, 0x2f2430)
          k.ell(0, 3.38, 4.82, 0.273, 0.375, 0.273, 0xff5d29, 'light')
          k.cyl(0, 3.02, 4.82, 0.096, 0.085, 0.21, 0x8f3128)
          k.plane(0, 3.38, 4.91, 2.86, 2.86, 0x8d351e, 'glow')
        }
      })
      g.solid(x + Math.sin(a + b) * 4.24, z + Math.cos(a + b) * 4.24, 0.47, 0.47, 4.17, 0, 'post', 0, false)
    }
    for (let j = 0; j < 8; j++)
      k.cyl(
        0,
        4.45 + j * 0.224,
        0,
        4.68 - j * 0.576,
        5.48 - j * 0.6,
        0.28,
        j % 2 ? 0x373947 : 0x474954,
        'solid',
        8,
        0,
        0,
        0.3927
      )
    k.cyl(0, 6.68, 0, 0.086, 0.46, 0.88, 0x483a39, 'solid', 8)
    k.ell(0, 7.078, 0, 0.16, 0.17, 0.16, gold)
    g.plate(0, 3.82, 4.215, 0, 2.89, 0.82, '听 风 亭', '', '#ffdf9c', '#36262b', {
      face: 'KaiTi, Microsoft YaHei',
    })
  })
  g.solid(x, z, 8.8, 8.8, 5.75, a, 'canopy', 4.1, false)
  g.street.shade(x, z, 7.9, 7.9, 0.87)
  g.street.glow(x, z, 4.7, 4.7, '#ffc677', 0.43)
}
// Both stair flights use 12.5-cm rises. The motor and camera use the very
// same solids as the treads. There is also a path at grade on both sides.
function skywalk(g) {
  const { k, street } = g
  const rise = 0.125,
    count = 36,
    h = count * rise,
    len = count * 0.48
  const zmid = -45
  for (let side of [-1, 1]) {
    const start = zmid + side * 35,
      end = start - side * len
    for (let i = 0; i < count; i++) {
      const z = start - side * (i + 0.5) * 0.48,
        y = rise * (i + 1)
      k.box(0, y / 2, z, 8.4, y, 0.483, 0xb1a895)
      k.box(
        0,
        y - 0.011,
        z + side * 0.224,
        8.44,
        0.033,
        0.051,
        i % 5 === 0 ? 0xffd78a : 0xe8d0af,
        i % 5 === 0 ? 'light' : 'solid'
      )
      g.solid(0, z, 8.44, 0.48, y, 0, 'riser', 0, false)
      for (let s of [-1, 1]) {
        k.box(s * 4.227, y + 0.13, z, 0.197, 0.263, 0.488, 0x716252)
        if (i % 3 === 0) k.box(s * 4.225, y + 0.534, z, 0.063, 1.081, 0.068, 0x5b5149)
        if (i % 3 === 0) g.solid(s * 4.22, z - side * 0.48, 0.189, 1.465, y + 1.14, 0, 'rail', 0, false)
      }
    }
    for (let s of [-1, 1]) {
      for (let y of [0.42, 0.72, 1.14])
        k.rod(
          [s * 4.226, y, start],
          [s * 4.226, h + y, end],
          y === 1.14 ? 0.066 : 0.031,
          y === 1.14 ? brown : stone
        )
      k.rod([s * 4.327, 0.122, start], [s * 4.327, h + 0.13, end], 0.047, 0xffc579, 'light')
      g.lamp(s * 5.67, start + side * 0.96, 0, 0.94, true)
      g.tree(s * 10.3, start - side * 2, 9.76)
    }
    g.plate(
      0,
      7.35,
      end - side * 0.72,
      side > 0 ? 0 : Math.PI,
      6.71,
      0.99,
      side > 0 ? '上园   ·   书院区' : '下园   ·   图书馆',
      side > 0 ? 'UPPER CAMPUS' : 'LOWER CAMPUS',
      '#ffdda6',
      '#412e32'
    )
    street.shade(0, (start + end) / 2, 6, 17, 0.74)
  }
  const run = 70 - 2 * len
  k.box(0, h - 0.33, zmid, 8.54, 0.66, run + 0.016, stone)
  g.solid(0, zmid, 8.56, run + 0.028, h, 0, 'bridge', h - 0.66, false)
  for (let i = 0; i < 94; i++)
    k.box(
      0,
      h + 0.001,
      zmid + ((i - 46.5) * run) / 94,
      8.28,
      0.023,
      run / 94 - 0.017,
      i % 3 ? 0x965d38 : 0x9c6641
    )
  for (let s of [-1, 1]) {
    k.box(s * 4.225, h + 1.12, zmid, 0.147, 0.135, run, brown)
    k.box(s * 4.225, h + 0.16, zmid, 0.155, 0.357, run, 0x635a54)
    k.box(s * 4.29, h - 0.236, zmid, 0.128, 0.181, run + 0.05, 0xffcd87, 'light')
    k.box(s * 4.21, h + 0.68, zmid, 0.042, 0.82, run, 0x9ac5d3, 'cuPane')
    g.solid(s * 4.21, zmid, 0.219, run, h + 1.11, 0, 'rail', h - 0.24, false)
  }
  for (let i = 0; i <= 10; i++) {
    const z = zmid + run * (i / 10 - 0.5)
    for (let s of [-1, 1]) {
      k.box(s * 4.23, h + 0.6, z, 0.097, 1.2, 0.117, 0x363333)
      if (i % 5 === 0) {
        k.box(s * 3.18, 2.03, z, 0.78, 4.06, 1.48, 0x7d7978)
        g.solid(s * 3.18, z, 0.82, 1.48, 4.17, 0, 'post', 0, false)
      }
      if (i < 3 || i > 7) {
        k.box(s * 4.2, h + 1.86, z, 0.226, 3.73, 0.23, 0x75462e)
        k.box(s * 4.2, h + 2.48, z, 0.246, 0.34, 0.249, 0xffe3a7, 'light')
        g.solid(s * 4.178, z, 0.26, 0.26, h + 3.71, 0, 'post', h, false)
      }
    }
    if (i < 3 || i > 7) {
      k.box(0, h + 3.74, z, 9.48, 0.27, 0.24, brown)
      k.box(0, h + 3.578, z, 7.14, 0.1, 0.12, 0xffdda8, 'light')
    }
  }
  for (let i of [-1, 1])
    for (let j = 0; j < 17; j++)
      k.box(j * 0.52 - 4.16, h + 3.93, zmid + i * 14.22, 0.201, 0.184, 8.58, 0x7d4d34)
  street.shade(0, -45, 9, 37, 0.75)
}
function lake(g) {
  const { k, r, street } = g
  street.slab(-129, -43.72, 110, 68, '#a48765')
  street.slab(-129, -43.72, 101.14, 59.18, '#00e7ff')
  // Two pools open into each other below a walkable timber causeway.
  for (let s of [-1, 1]) {
    g.solid(-129 + s * 26.82, -43.72, 47.57, 59.16, 2, 0, 'water', 0, false)
    g.rail(-129 + s * 3.02, -43.72, 58.74, P)
    for (let i of [-1, 1]) g.rail(-129 + s * 26.91, -43.72 + i * 29.68, 47.44)
    g.rail(-129 + s * 50.42, -43.72, 59.51, P)
    for (let j = 0; j < 9; j++) g.lamp(-129 + s * 2.96, -69.47 + j * 6.55, 0, 0.79, true)
  }
  for (let i = 0; i < 160; i++)
    k.box(-129, 0.018, -73 + (i + 0.5) * 0.367, 6.07, 0.047, 0.35, i % 4 ? 0xa37755 : 0x8e6448)
  k.box(-129, 0.017, -43.72, 5.9, 0.014, 59.39, 0x433935)
  for (let i = 0; i < 12; i++) {
    const x = r(-175, -141),
      z = r(-69, -16)
    for (let j = 0; j < 8; j++) {
      const u = x + r(-1.46, 1.46),
        v = z + r(-1.6, 1.6)
      k.cyl(u, 0.026, v, r(0.183, 0.38), 0.1, 0.023, 0x577039, 'solid', 7)
      if (j === 0) k.ell(u, 0.196, v, 0.21, 0.18, 0.22, 0xffabbd)
    }
  }
  for (let j = 0; j < 8; j++) g.tree(-186.1, -73 + j * 8.43, r(8, 14))
  for (let j = 0; j < 8; j++) {
    g.tree(-72.36, -73 + j * 8.16, r(6, 11))
    if (j % 2 === 0) g.bench(-75.32, -69 + j * 8.16, -P)
  }
  g.sign(-78.09, -81.08, Math.PI, '湖畔步道', 'LAKESIDE PATH')
}
function hill(g, x, z, rx, rz, height) {
  const { k, r } = g
  const gridX = 18,
    gridZ = 14
  const a = new T.PlaneGeometry(2 * rx, 2 * rz, gridX, gridZ)
  a.rotateX(-P)
  const p = a.attributes.position
  const val = (a, b) => Math.max(0, 1 - a * a) * Math.max(0, 1 - b * b)
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) / rx,
      b = p.getZ(i) / rz
    p.setY(i, height * Math.pow(val(a, b), 0.51) * r(0.78, 1.07) - 0.18)
  }
  a.computeVertexNormals()
  k.mesh(a, x, 0, z, 0x354c35)
  for (let i = 0; i < 6; i++) {
    const z0 = ((i + 0.5) / 6 - 0.5) * 2 * rz
    g.solid(x, z + z0, rx * 1.97, rz / 3, height * Math.pow(val(0, z0 / rz), 0.5) * 0.85, 0, 'hill', 0, false)
  }
  for (let j = 0; j < 49; j++) {
    const u = r(-0.98, 0.98),
      v = r(-0.96, 0.96),
      y = height * Math.pow(val(u, v), 0.54) * 0.92
    const h = r(5, 12),
      turn = r(-P, P)
    for (let s of [0, P]) k.plane(x + u * rx, y + h * 0.34, z + v * rz, h, h, 0xcdd69a, 'hedge', turn + s)
  }
  g.street.shade(x, z, rx * 1.27, rz * 1.48, 0.74)
}
export function middlePark(g) {
  lake(g)
  skywalk(g)
  for (let s of [-1, 1]) {
    for (let i = 0; i < 6; i++) g.tree(7.64 * s, -26.38 - i * 6.48, g.r(7, 11))
    hill(g, s * 34.22, -26.06, 14.66, 12.68, s < 0 ? 11.59 : 8.77)
    hill(g, s * 35.47, -62.29, 15, 12.08, s > 0 ? 12.4 : 8.46)
    for (let i = 0; i < 9; i++) g.tree(53.73 * s, -13.26 - i * 8.69, g.r(7, 13))
    for (let i = 0; i < 6; i++) {
      const x = (17 + 6.6 * i) * s
      g.lamp(x, -41.9, 0, 0.893, true)
      g.lamp(x, -50.7, 0, 0.894, true)
    }
  }
  pavilion(g, -29, -46.04)
  g.sign(9.6, -8, 0, '上园   ·   书院', 'UPPER CAMPUS', '↑  ')
  g.sign(-10.1, -80, Math.PI, '下园   ·   中轴', 'LOWER CAMPUS', '↑  ')
  g.flush()
}
// Mesh ridge bands around the whole play space, with a tall crest behind the
// colleges. The horizon must also hold up from the photo-mode aerial camera.
export function ridge(g) {
  const { r, k } = g
  const bands = 3
  for (let layer = 0; layer < bands; layer++) {
    const n = 206,
      m = 17,
      verts = [],
      ids = [],
      cols = []
    for (let i = 0; i <= n; i++) {
      const a = (TAU * i) / n,
        c = Math.cos(a),
        s = Math.sin(a)
      const section = Math.min(190 / (Math.abs(c) + 0.0001), 230 / (Math.abs(s) + 0.0001))
      const level =
        0.61 +
        0.16 * Math.sin(9 * a) +
        0.13 * Math.sin(14 * a + layer) +
        0.11 * Math.sin(29 * a) +
        r(-0.04, 0.04)
      const peak = (33 + (1 - s) * 26 + layer * 26) * level
      const tint = new T.Color(layer === 0 ? 0x354937 : layer === 1 ? 0x415144 : 0x675c66)
      for (let j = 0; j <= m; j++) {
        const f = j / m,
          rr = section + 1.6 + layer * 74 + f * 188
        const y = Math.pow(Math.max(0, Math.sin(f * Math.PI)), 1.86) * peak * r(0.84, 1.13) - 0.16
        verts.push(c * rr, y, s * rr - 15)
        const color = tint.clone().multiplyScalar(0.72 + r(0, 0.38) + 0.37 * f)
        cols.push(color.r, color.g, color.b)
        if (i > 0 && j > 0) {
          const id = i * (m + 1) + j
          ids.push(id - m - 2, id - 1, id, id - m - 2, id, id - m - 1)
        }
        if (layer === 0 && j > 0 && j < 11) {
          const h = r(7.9, 18)
          k.plane(c * rr, y + 0.27 * h, s * rr - 15, h * 1.39, h, 0xa9b28b, 'hedge', P - a + r(-0.18, 0.18))
        }
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3))
    geo.setIndex(ids)
    geo.computeVertexNormals()
    g.scene.add(new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })))
  }
  for (let j = 0; j < 78; j++) {
    const x = r(-340, 340),
      z = r(247, 367),
      h = r(30, 94)
    if (Math.abs(x) < 57) continue
    const w = r(14, 34)
    k.box(x, h * 0.5, z, w, h, w * 0.54, 0x87858a)
    k.plane(x, h * 0.5, z - w * 0.27 - 0.05, w, h, 0xdcd2c8, 'flats', Math.PI, 0, [0, 0, w / 31, h / 42])
    k.box(x, h, z, 4.9, 1.4, 5.48, 0x494d53)
  }
  for (let j = 0; j < 300; j++) {
    const a = (j * TAU) / 300,
      s = Math.sin(a),
      c = Math.cos(a)
    const d = Math.min(191 / (Math.abs(c) + 0.0001), 231 / (Math.abs(s) + 0.0001)) + r(1, 11)
    g.tree(d * c, d * s - 15, r(8.25, 18), false, true)
  }
  g.flush()
}

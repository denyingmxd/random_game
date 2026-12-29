import { T, P, canvas, canvasTexture, makeMaterial, mtext } from './kit.js'
import { TAU } from './space.js'
const steel = 0x454551,
  brass = 0xc99b60,
  trim = 0xeee2cf,
  W = 0xffffff,
  red = 0x963634,
  cream = 0xebe2d3
function banner(g, x, y, z, a, text, colour = '#7c2926', w = 2.14, h = 10.5) {
  const width = 224,
    height = 1024,
    c = canvas(width, height)
  c.fillStyle = colour
  c.fillRect(0, 0, width, height)
  c.lineWidth = 3
  c.strokeStyle = '#ffe7b9'
  c.strokeRect(12, 14, width - 24, height - 28)
  c.fillStyle = '#ffe7b9'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = 'bold ' + Math.min(147, 818 / text.length) + 'px KaiTi, Microsoft YaHei'
  Array.from(text).forEach((t, i) => c.fillText(t, width / 2, 76 + ((i + 0.5) * 868) / text.length, 170))
  const m = makeMaterial({ map: canvasTexture(c), vertexColors: true })
  g.k.local(x, y, z, a, (k) => {
    k.plane(0, 0, 0, w, h, W, m)
    for (let j of [-1, 1]) k.box(0, j * h * 0.5, -0.026, w + 0.19, 0.1, 0.138, brass)
  })
}
// Curtain panels are set behind structural fins, with a separate warm ground
// floor and roof equipment. A façade repeats at a consistent scale per storey.
function block(g, x, z, w, d, floors, opt = {}) {
  const { k, street, r } = g
  const {
    dorm = false,
    label,
    en,
    front = 0,
    accent = 0xb17d59,
    facade = 0xd9cbb8,
    stripe = 0xe1d8cb,
    base = 0,
    thick = 0,
    wood = false,
    cafe = 2,
    shade,
  } = opt
  const dy = dorm ? 3.29 : 3.88,
    podium = 4.32,
    h = podium + floors * dy
  k.box(x, base + h / 2, z, w, h, d, facade)
  g.solid(x, z, w + 0.24, d + 0.24, base + h, 0, 'block', base, shade)
  k.box(x, base + h + 0.25, z, w + 0.85, 0.51, d + 0.9, trim)
  k.box(x, base + h + 0.625, z, w + 0.45, 0.23, d + 0.44, steel)
  k.box(x, base + podium + 0.09, z, w + 0.33, 0.62, d + 0.32, stripe)
  for (let j = 0; j < 4; j++) {
    let a = j * P,
      width = j % 2 ? d : w,
      len = (j % 2 ? w : d) * 0.5
    const broad = width > 18
    const focal = j === front
    const sides = opt.simpleSides && !broad
    k.local(x, base, z, a, () => {
      const f = len + 0.046
      k.box(0, podium * 0.46, len, width + 0.058, podium * 0.95, 0.192, 0x292634)
      const lower = Math.max(1, Math.round(width / 16.3))
      for (let b = 0; b < lower; b++) {
        const cx = ((b + 0.5) * width) / lower - width / 2
        const idx = focal ? cafe : dorm ? 2 : 1
        k.plane(cx, 2.11, f + 0.075, width / lower - 0.16, 3.76, focal ? 0xe4d8c7 : 0x969aab, 'cuBooks', 0, 0, [
          0,
          (2 - idx) / 3 + 0.008,
          1,
          0.317,
        ])
      }
      const n = Math.round(width / (dorm ? 4.01 : 3.95))
      for (let b = 0; b <= n; b++) {
        k.box((b / n - 0.5) * width, 2.05, len + 0.19, 0.36, 4.1, 0.52, facade)
      }
      if (dorm) {
        const num = Math.max(3, Math.round(width / 3.63))
        const offset = Math.floor(r(0, 8)) / 8
        k.plane(0, podium + floors * dy * 0.5, f, width - 0.05, floors * dy, 0xf2e5de, 'cuDorm', 0, 0, [
          offset,
          0,
          num / 8,
          floors / 6,
        ])
        for (let u = 0; u <= num; u++) {
          const cx = (u / num - 0.5) * width
          if (u === 0 || u === num || u % 4 === 0)
            k.box(cx, podium + floors * dy * 0.5, len + 0.12, 0.32, floors * dy, 0.51, accent)
        }
        for (let i = 1; i < floors; i++) {
          if (i % 3 === 0 || broad) k.box(0, podium + dy * i, len + 0.154, width + 0.1, 0.126, 0.39, stripe)
        }
      } else {
        k.plane(0, podium + floors * dy * 0.5, f, width, floors * dy, 0xcac9c9, 'office', 0, 0, [
          0.024,
          0.022,
          width / 39,
          floors / 12,
        ])
        if (!sides) {
          for (let b = 0; b < floors; b++) {
            const y = podium + dy * b
            if ((focal || wood) && b % 3 === 1) {
              for (let part = 0; part < lower; part++)
                k.plane(
                  ((part + 0.5) * width) / lower - width / 2,
                  y + dy * 0.52,
                  f + 0.043,
                  width / lower - 0.16,
                  dy * 0.8,
                  (part + b) % 3 === 0 ? 0x808899 : 0xd6c7ac,
                  'cuBooks',
                  0,
                  0,
                  [0, 0.339, 1, 0.318]
                )
            }
            k.box(0, y + 0.25, len + 0.099, width + 0.23, 0.68, 0.37, facade)
            k.box(0, y + 0.57, len + 0.241, width + 0.28, 0.105, 0.32, stripe)
            if (b === 0 || b === floors - 1)
              k.box(0, y + 0.05, len + 0.238, width, 0.074, 0.075, 0xe4b581, 'light')
          }
          const num = Math.max(4, Math.round(width / (wood ? 0.975 : 1.45)))
          for (let i = 0; i <= num; i++) {
            let ext = i % 5 === 0 ? 0.65 : wood ? 0.49 : 0.31
            k.box(
              (i / num - 0.5) * width,
              podium + (floors * dy) / 2,
              f + 0.18,
              i % 5 ? 0.088 : 0.205,
              floors * dy + 0.04,
              ext,
              i % 5 ? accent : facade,
              'solid',
              wood ? 0.18 : 0
            )
          }
        }
      }
      if (focal && label) {
        const b = Math.min(width * 0.86, 15.6)
        k.box(0, 4.57, len + 1.35, b + 0.69, 0.51, 3.19, accent)
        k.box(0, 4.29, len + 1.45, b + 0.23, 0.058, 2.82, 0xffe6be, 'light')
        k.box(0, 5.13, len + 2.95, b, 1.69, 0.17, steel)
        k.box(0, 6.04, len + 2.95, b + 0.15, 0.132, 0.24, brass)
        g.plate(0, 5.15, len + 3.042, 0, b - 0.2, 1.46, label, en, '#ffe4a6', '#292731', { scale: 0.52 })
        const dx = Math.sin(a) * (len + 1.47),
          dz = Math.cos(a) * (len + 1.47)
        g.solid(x + dx, z + dz, b + 0.62, 3.12, base + 6.06, a, 'canopy', base + 4.24, false)
        for (let s of [-1, 1]) k.box((b * 0.5 - 0.36) * s, 2.27, len + 0.47, 0.27, 4.54, 0.54, brass)
      }
      if (thick && broad) {
        k.box(-width * 0.5 + 1.87, h * 0.51, f + 0.29, 3.92, h + 0.04, 0.89, accent)
        k.plane(-width * 0.5 + 1.87, h * 0.51, f + 0.752, 3.82, h - 0.17, accent, 'cuStone', 0, 0, [
          0,
          0,
          0.96,
          h / 5,
        ])
      }
    })
    const dx = Math.sin(a) * (len + 0.43),
      dz = Math.cos(a) * (len + 0.43)
    street.glow(x + dx, z + dz, width * 0.68, 4.17, '#ffbf78', focal ? 0.56 : 0.34, a)
  }
  for (let s of [-1, 1]) {
    k.box(x + w * 0.43 * s, base + h + 1.09, z - d * 0.36, 2.84, 1.38, 3.5, 0xbab0a4)
    for (let i = 0; i < 4; i++)
      k.box(x + w * 0.43 * s, base + h + 0.714 + i * 0.246, z - d * 0.36 + 1.773, 2.47, 0.068, 0.085, steel)
  }
  return h + base
}
function bridge(g, x, z, w, a = 0, y = 8.18, h = 3.6, d = 3.94) {
  const { k } = g
  g.solid(x, z, w, d, y + h, a, 'bridge', y - 0.24, false)
  k.local(x, y, z, a, () => {
    k.box(0, 0, 0, w, 0.52, d + 0.48, 0xc8b599)
    k.box(0, h, 0, w, 0.41, d + 0.88, 0xdbd4c5)
    k.box(0, h * 0.5, 0, w, h, d - 0.38, 0x252337)
    for (let s of [-1, 1]) {
      k.plane(0, h * 0.5, s * d * 0.488, w, h - 0.48, 0xc8beb3, 'cuBooks', s === 1 ? 0 : Math.PI, 0, [
        0,
        0.338,
        w / 18,
        0.32,
      ])
      k.box(0, -0.14, s * d * 0.51, w, 0.092, 0.098, 0xffd48e, 'light')
      const n = Math.ceil(w / 1.9)
      for (let i = 0; i <= n; i++) k.box((i / n - 0.5) * w, h * 0.5, s * d * 0.5, 0.138, h, 0.28, 0x624a3d)
    }
    const count = Math.ceil(w / 12.1)
    for (let i = 0; i <= count; i++)
      k.box((i / count - 0.5) * w, h * 0.5, d * 0.53, 0.35, h + 0.37, 0.45, 0xe2c796)
    k.box(0, -0.281, 0, w - 0.15, 0.08, 0.27, 0xffe2b0, 'light')
  })
  g.street.shade(x, z, w * 0.57, d * 1.64, 0.62, a)
}
function flag(g, x, z, height = 13) {
  const { k } = g
  k.cyl(x, 0.25, z, 0.628, 0.76, 0.5, 0xb8b0a3, 'solid', 9)
  k.cyl(x, height / 2, z, 0.059, 0.115, height, 0xaeb5bb, 'metal', 8)
  k.ell(x, height, z, 0.127, 0.127, 0.127, brass)
  g.solid(x, z, 0.31, 0.31, height, 0, 'post', 0, false)
  const geo = new T.PlaneGeometry(4.16, 2.43, 18, 4)
  const m = makeMaterial({ color: 0x77275f, side: T.DoubleSide }, true)
  const f = new T.Mesh(geo, m)
  f.position.set(x + 2.06, height - 1.44, z)
  g.scene.add(f)
  const pos = geo.attributes.position
  g.time.push((t, cam) => {
    if (Math.hypot(cam.x - x, cam.z - z) > 145) return
    for (let i = 0; i < pos.count; i++) {
      const u = (pos.getX(i) + 2.08) / 4.16
      pos.setZ(i, u * (0.62 * Math.sin(5 * u - t * 4) + 0.21 * Math.cos(11 * u - 7 * t + pos.getY(i))))
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  })
}
export function lowerBuildings(g) {
  const { k } = g
  // Deep blades, vertical banners, brass trim and the open administrative forecourt.
  block(g, 104, 49, 53.4, 23.5, 7, {
    label: '行政楼',
    en: 'ADMINISTRATION BUILDING',
    wood: true,
    accent: 0x9a693f,
    facade: 0xc8b598,
    thick: 1,
    cafe: 1,
  })
  block(g, 103, 21, 40, 13.25, 4, { accent: 0x936641, cafe: 1 })
  bridge(g, 104, 33.5, 13, P, 8.73)
  banner(g, 96.4, 18.22, 61.65, 0, '博文约礼', '#792047', 4.89, 19.2)
  banner(g, 103.6, 18.22, 61.65, 0, '知行合一', '#70233b', 4.89, 19.2)
  g.plate(115.34, 27.61, 61.64, 0, 12.42, 2.48, '香 港 中 文 大 学', 'SHENZHEN', '#ffedc0', '#362533')
  flag(g, 116, 72, 13.3)
  g.bed(87, 70, 11, 3, 0.466)
  g.bed(117, 80, 19.82, 3.46, 0.456)
  g.bed(90, 90, 17.51, 3.16, 0.46)
  g.sign(76.22, 95.6, 0, '行政楼', 'ADMINISTRATION', '↑ ')
  g.cycle(127, 68, 0, 6)
  for (let j = 0; j < 7; j++) {
    g.tree(138, 17 + 12.53 * j, 9 + g.r(0, 5))
    g.tree(74, 22 + 10.36 * j, 8.3 + g.r(0, 4.4))
  }
  for (let x of [87, 121, 132]) g.tree(x, 98.3, 8.6)
  for (let i = 0; i < 5; i++) g.bench(133, 32 + i * 12, -P)
  g.flush()
  for (let [x, z, w, d, n, label, en, accent] of [
    [-118, 144, 40, 25, 7, '教学楼 A', 'TEACHING A', 0xb8855d],
    [-65, 151, 32, 25, 5, '教学楼 B', 'TEACHING B', 0xab7043],
    [-25, 142, 22.4, 26, 6, '知新楼', 'ZHI XIN BUILDING', 0xad6650],
    [42, 149, 31, 17, 4, '逸夫书院', 'SHAW COLLEGE', 0x884337],
    [98, 146, 50, 23, 4, '学生中心', 'STUDENT CENTRE', 0x976744],
  ]) {
    block(g, x, z, w, d, n, {
      label,
      en,
      front: 2,
      accent,
      facade: 0xd2bc9d,
      dorm: x === 42,
      cafe: x > 0 ? 2 : 1,
      thick: 1,
      wood: x > 60,
    })
  }
  bridge(g, -89.6, 148, 17.27, 0, 9.33)
  bridge(g, -42.2, 142, 13.63, 0, 8.25)
  bridge(g, 65.3, 145, 16.41, 0, 7.59)
  for (let s of [-1, 1]) {
    for (let i = 0; i < 6; i++) g.tree(s * (17 + i * 22.9), 166.58, g.r(7, 10))
    g.bed(s * 10.1, 155, 3.5, 17, 0.61)
    g.bed(s * 16.54, 191.17, 17, 3.14, 0.73)
    g.tree(s * 26.1, 191, 8.23)
    g.lamp(s * 6.23, 130.87, 0, 5.76)
    g.lamp(s * 6.23, 165.18, Math.PI, 5.76)
    g.bench(s * 7, 151, -s * P)
  }
  for (let x of [-107, -76, -33, 42, 93, 128]) g.cycle(x, 125.3, 0, 4)
  k.box(0, 1.44, 193.27, 21.88, 2.88, 1.42, 0xb1a28c)
  g.solid(0, 193.27, 22, 1.41, 3, 0, 'block')
  k.plane(0, 1.465, 192.54, 21.89, 2.87, 0xe1c9aa, 'cuStone', Math.PI, 0, [0, 0, 2, 0.46])
  for (let s of [-1, 1]) {
    g.plate(
      0,
      1.54,
      193.27 + s * 0.76,
      s < 0 ? Math.PI : 0,
      19.59,
      2.17,
      '香港中文大学（深圳）',
      'THE CHINESE UNIVERSITY OF HONG KONG, SHENZHEN',
      '#532549',
      '',
      { face: 'KaiTi, Microsoft YaHei', scale: 0.584 }
    )
    g.street.glow(0, 193.27 + s, 11, 2.64, '#ffd089', 0.49)
  }
  g.flush()
}
export function upperBuildings(g) {
  const { k, street } = g
  const dorm = (x, z, w, d, floors, label, en, front = 0, accent = 0xad613e) =>
    block(g, x, z, w, d, floors, {
      dorm: true,
      label,
      en,
      front,
      accent,
      facade: 0xd6b898,
      stripe: 0xf5e9d6,
      cafe: 2,
      thick: 1,
    })
  dorm(-107, -119, 55.62, 17, 9, '思廷书院', 'MUSE COLLEGE', 0, 0x954834)
  dorm(-126, -147, 16, 39, 11, '', '', 1)
  dorm(-108, -181, 57, 20, 10, '祥波书院', 'HARMONIA COLLEGE', 0, 0x994131)
  dorm(-84, -147.6, 13, 23, 7, '', '', 3)
  bridge(g, -103, -128.75, 5.84, P, 7.98)
  bridge(g, -107, -166.5, 12.3, P, 8.15)
  for (let i = 0; i < 3; i++) {
    g.bed(-105, -136 - 11.38 * i, 8, 2.06, 0.51)
    g.tree(-105, -136 - 11.38 * i, 7.77)
  }
  g.sign(-90, -131, Math.PI, '思廷书院', 'MUSE COLLEGE')
  g.cycle(-114, -132, 0, 6)
  g.cycle(-98, -166, 0, 6)
  g.flush()
  // The upper college has two flanking wings, a deep gate and a walkable court.
  dorm(-34.33, -159, 24.6, 44, 10, '', '', 0, 0x974837)
  dorm(34.33, -159, 24.6, 44, 9, '', '', 0, 0x9b452a)
  dorm(0, -184.5, 56.1, 18.7, 11, '学勤书院', 'DILIGENTIA COLLEGE', 0, 0xbc7540)
  bridge(g, -31.94, -178, 17.6, P, 7.62)
  bridge(g, 31.94, -178, 17.6, P, 7.62)
  for (let s of [-1, 1]) {
    k.box(16.6 * s, 4.97, -142.3, 13.4, 9.94, 7.9, 0xe7dfcd)
    g.solid(16.6 * s, -142.3, 13.4, 7.9, 9.94)
    k.box(9.37 * s, 4.92, -139.19, 1.67, 9.85, 2.3, cream)
    g.solid(9.37 * s, -139.19, 1.67, 2.3, 9.85, 0, 'post')
    const face = 16.6 * s
    k.plane(face, 4.88, -138.31, 13.2, 9.59, 0xece4d8, 'cuStone', 0, 0, [0, 0, 1.74, 1.1])
    for (let j = 0; j < 24; j++) k.box(face - 5.84 + j * 0.5, 3.91, -138, 0.19, 7.68, 0.43, 0xaa744a)
    banner(g, 11.87 * s, 5.11, -137.61, 0, s < 0 ? '修己以善群' : '力行致良知', '#993f31', 1.96, 8.92)
    g.bed(s * 14.66, -135.2, 6.45, 1.96, 0.55)
    g.bed(s * 25.9, -130, 2.34, 8.16, 0.64)
    g.tree(s * 25.9, -130.7, 8.54)
    g.tree(s * 12.03, -154.5, 9.43)
    g.bed(s * 12.03, -154.5, 5.37, 4.28, 0.46, true, true)
    g.bench(s * 9, -164.3, -s * P)
    g.lamp(s * 10, -169.6, Math.PI, 5.31)
    g.lamp(s * 8.4, -108.5, Math.PI, 4.67)
    g.cycle(s * 38, -132, 0, 8)
    g.cycle(s * 16, -169, Math.PI, 4)
    for (let x of [15.6, 24.9]) g.bed(x * s, -110.2, 6.36, 1.49, 0.59)
    g.tree(20.16 * s, -110.1, 9.9)
    for (let i = 0; i < 4; i++) g.tree(s * 52.18, -115.7 - i * 23.3, 9 + g.r(0, 4))
  }
  k.box(0, 8.82, -141.95, 21.18, 5.6, 8.93, cream)
  g.solid(0, -141.95, 21.18, 8.93, 11.62, 0, 'bridge', 6.02, false)
  k.box(0, 11.65, -141.95, 21.99, 0.29, 9.48, 0xaaa495)
  k.box(0, 6.12, -137.39, 21.22, 0.25, 0.29, 0xcfb081)
  k.box(0, 5.94, -139.32, 18.73, 0.06, 3.27, 0xffce95, 'light')
  g.plate(0, 9.03, -137.41, 0, 15.4, 4.12, '学 勤 书 院', 'DILIGENTIA COLLEGE', '#42271f', '', {
    face: 'KaiTi, Microsoft YaHei',
    scale: 0.61,
  })
  g.plate(0, 8.67, -146.47, Math.PI, 14.6, 2.26, '下园接驳    ↖', 'LOWER CAMPUS  /  SHUTTLE', '#382b21', '')
  street.glow(0, -138, 12.64, 6.84, '#ffc780', 0.74)
  g.sign(39.4, -109.8, 0, '上园球场', 'SPORTS COURTS', '→  ')
  g.sign(-50.6, -108.4, 0, '思廷书院', 'MUSE COLLEGE', '←  ')
  g.flush()
  for (let [x, w, f, label, en] of [
    [-110, 55, 11, '道扬书院', 'LING COLLEGE'],
    [-32, 56, 9, '', ''],
    [38, 49, 12, '', ''],
    [108, 52, 10, '厚含书院', 'MINERVA COLLEGE'],
  ]) {
    dorm(x, -226.7, w, 18, f, label, en)
    for (let u of [-1, 1]) g.tree(x + u * w * 0.39, -214.55, 9.82)
  }
  for (let i = 0; i < 8; i++) {
    g.tree(-170.5, -105 - 14 * i, g.r(7, 13))
    g.tree(170.5, -105 - 14 * i, g.r(7, 13))
  }
  g.flush()
}
export function sportsHall(g) {
  const { k } = g
  block(g, 113, -46, 58, 48, 4, {
    label: '大学体育馆',
    en: 'UNIVERSITY SPORTS HALL',
    wood: true,
    accent: 0x8d6440,
    facade: 0x947869,
    thick: 1,
    cafe: 1,
  })
  k.box(113, 20.58, -46, 60, 1.1, 50, trim)
  for (let s of [-1, 1]) {
    k.box(113, 14.9, -46 + 24.87 * s, 61, 1.44, 2.28, 0xc9ac71)
    k.box(113, 14.09, -46 + 25.38 * s, 60, 0.133, 0.87, 0xffd883, 'light')
    g.bed(113, -46 + 33.19 * s, 33.43, 2.34, 0.57)
    g.cycle(86, -46 + 33.4 * s, 0, 6)
  }
  for (let i = 0; i < 8; i++) {
    g.tree(76, -11 - i * 9.55, 9.67)
    g.tree(149, -13 - i * 9.55, 8.61)
  }
  g.flush()
}

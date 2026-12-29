import { Kit, P, T, mtext, canvas, canvasTexture, makeMaterial, glow } from './kit.js'

// These are fictional street-level sets, built in the same local coordinates
// as the shops and teaching blocks. Their centre aisles stay walkable.
const white = 0xffffff,
  dark = 0x122030,
  brass = 0xbd8852,
  yellow = 0xffcc15,
  light = 0xffedc5
const sides = [-1, 1]
function sign(k, x, y, z, w, h, text, sub = '', color = '#fff', bg = null, angle = 0, style = {}) {
  const res = w > 8 ? 1024 : 512
  const material = mtext(
    text,
    sub,
    color,
    bg,
    res,
    Math.max(80, Math.min(640, Math.round((res * h) / w))),
    style
  )
  k.plane(x, y, z, w, h, white, material, angle)
}
function panel(w, h, paint) {
  const c = canvas(w, h)
  paint(c, w, h)
  return makeMaterial({ map: canvasTexture(c), vertexColors: true })
}
function type(c, text, x, y, size, color, weight = 700) {
  c.fillStyle = color
  c.font = weight + ' ' + size + 'px Arial,"Microsoft YaHei",sans-serif'
  c.fillText(text, x, y)
}
function line(c, points, color, width = 2) {
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
function disc(c, x, y, r, color, stroke = 0) {
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  if (stroke) {
    c.lineWidth = stroke
    c.strokeStyle = color
    c.stroke()
  } else {
    c.fillStyle = color
    c.fill()
  }
}
function windowPane(k, x, y, z, w, h) {
  const pane = makeMaterial({
    transparent: true,
    opacity: 0.135,
    depthWrite: false,
    vertexColors: true,
    envMap: null,
    side: T.DoubleSide,
  })
  k.plane(x, y, z, w, h, 0x8fbded, pane)
}
function backdrop(c, w, h) {
  // An original panoramic landscape wraps behind the lens display.
  const sky = c.createLinearGradient(0, 0, 0, h)
  for (const [p, v] of [
    [0, '#1e3263'],
    [0.34, '#486fc9'],
    [0.64, '#ff9460'],
    [0.7, '#ffcd72'],
    [1, '#1c3358'],
  ])
    sky.addColorStop(p, v)
  c.fillStyle = sky
  c.fillRect(0, 0, w, h)
  disc(c, 724, 299, 48, '#fff4c2')
  for (let layer = 0; layer < 3; layer++) {
    c.beginPath()
    for (let x = 0; x <= w; x += 4) {
      const y =
        298 +
        layer * 47 +
        49 * Math.sin(0.009 * x + layer) +
        15 * Math.sin(x * 0.024 + layer * 2) +
        4 * Math.sin(0.16 * x + layer) +
        7 * Math.sin(0.071 * x)
      c.lineTo(x, y)
    }
    c.lineTo(w, h)
    c.lineTo(0, h)
    c.fillStyle = ['#564677', '#31385e', '#131f38'][layer]
    c.fill()
  }
  type(c, '360°', 53, 158, 138, '#fff', 850)
  type(c, '全景影像', 60, 220, 42, '#fff')
  type(c, 'DUAL   /   FISHEYE', 61, 266, 20, '#fff7de')
  line(
    c,
    [
      [61, 286],
      [218, 286],
    ],
    '#ffcd30',
    5
  )
  type(c, 'SHENZHEN    •    01', 757, 463, 20, '#ffdfa9')
}
function flightChart(c, w, h) {
  c.fillStyle = '#0e202f'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < w; i += 28)
    line(
      c,
      [
        [i, 0],
        [i, h],
      ],
      '#192f40'
    )
  for (let i = 0; i < h; i += 28)
    line(
      c,
      [
        [0, i],
        [w, i],
      ],
      '#192f40'
    )
  type(c, 'AERO', 56, 143, 105, '#ffffff', 850)
  type(c, 'LAB', 56, 239, 105, '#ffcc12', 850)
  type(c, '全景航拍测试', 61, 305, 39, '#e6faff')
  for (let i = 0; i < 5; i++) {
    const x = 62 + i * 46
    line(
      c,
      [
        [x, 376],
        [x + 28, 376],
      ],
      i < 3 ? '#fbc336' : '#7c968e',
      8
    )
  }
  type(c, 'FIELD  TEST    /    03', 61, 425, 22, '#a4c8d8')
  const cx = 693,
    cy = 245
  for (const r of [65, 118, 174, 217]) disc(c, cx, cy, r, '#47c1c078', 2)
  for (const s of sides)
    for (const j of sides) {
      const x = cx + s * 147,
        y = cy + j * 115
      line(
        c,
        [
          [cx, cy],
          [x, y],
        ],
        '#8de6d2',
        15
      )
      disc(c, x, y, 78, '#b1ddf0', 3)
      disc(c, x, y, 10, '#ffbc3c')
      line(
        c,
        [
          [x - 47, y + s * j * 43],
          [x + 47, y - s * j * 43],
        ],
        '#abdbef',
        7
      )
    }
  c.fillStyle = '#17253c'
  c.fillRect(cx - 49, cy - 85, 98, 170)
  c.strokeStyle = '#d0edff'
  c.lineWidth = 4
  c.strokeRect(cx - 49, cy - 85, 98, 170)
  disc(c, cx, cy, 31, '#ffc928', 6)
  disc(c, cx, cy, 12, '#ffc928')
}
function lens(k, x, y, z, r) {
  for (const [o, rr, color, mat] of [
    [0, 1, 0x1d2432, 'solid'],
    [0.12, 0.91, 0x7f8794, 'metal'],
    [0.16, 0.85, 0x040b16, 'solid'],
    [0.19, 0.72, 0x212f4e, 'metal'],
  ])
    k.cyl(x, y, z + o * r, rr * r, rr * r, 0.13 * r, color, mat, 26, P)
  k.ell(x, y, z + 0.215 * r, 0.72 * r, 0.72 * r, 0.447 * r, 0x142554, 'glass')
  k.ell(x - r * 0.24, y + r * 0.32, z + 0.59 * r, r * 0.15, r * 0.08, r * 0.024, 0x96d5ee, 'light', 0, 0, 0.3)
  k.ell(x + r * 0.24, y - r * 0.21, z + 0.61 * r, r * 0.07, r * 0.061, r * 0.022, 0x618aff, 'light')
}
function pano(k, x, y, z, h, a) {
  const w = 0.444 * h
  k.local(x, y, z, a, () => {
    k.soft(0, 0.5 * h, 0, w, h, 0.258 * h, 0.085 * h, 0x171e2b, 'solid')
    k.soft(0, 0.32 * h, 0.121 * h, 0.368 * h, 0.45 * h, 0.05 * h, 0.017 * h, 0x071426, 'glass')
    lens(k, 0, 0.78 * h, 0.126 * h, h * 0.193)
    k.cyl(0.23 * h, 0.52 * h, 0, h * 0.041, h * 0.041, 0.032 * h, yellow, 'light', 14, 0, P)
    k.box(0, 0.309 * h, 0.151 * h, 0.321 * h, 0.3 * h, 0.01 * h, 0x17243d, 'light')
    k.ring(0, 0.324 * h, 0.163 * h, 0.073 * h, 0.011 * h, 0xffbd17, 'light')
    k.box(0, 0.186 * h, 0.16 * h, 0.2 * h, 0.01 * h, 0.016 * h, 0x92d6e8, 'light')
    k.cyl(0, h * 0.065, h * 0.128, h * 0.024, h * 0.024, 0.01 * h, 0xee463b, 'light', 14, P)
    for (const s of sides)
      k.box(s * 0.176 * h, 0.609 * h, 0.131 * h, 0.04 * h, 0.013 * h, 0.016 * h, yellow, 'light')
  })
}
function demoCopter(k, x, y, z) {
  k.local(
    x,
    y,
    z,
    -0.32,
    () => {
      k.soft(0, 0, 0, 0.96, 0.32, 0.56, 0.104, 0xd9e3eb, 'paint')
      k.soft(0, -0.17, 0.13, 0.33, 0.27, 0.36, 0.046, 0x222d42)
      lens(k, 0, -0.197, 0.311, 0.113)
      for (const s of sides)
        for (const j of sides) {
          const u = 0.83 * s,
            v = 0.54 * j
          k.rod([s * 0.22, 0, 0], [u, 0.087, v], 0.058, 0x555f67, 'metal')
          k.cyl(u, 0.12, v, 0.115, 0.116, 0.175, 0x28364a, 'metal', 12)
          k.cyl(u, 0.085, v, 0.12, 0.12, 0.035, j < 0 ? 0xfc6041 : 0x7dffb6, 'light')
          k.soft(u, 0.226, v, 0.93, 0.024, 0.097, 0.01, 0x263746, 'solid', s * j * 0.46)
          k.cyl(u, 0.24, v, 0.057, 0.06, 0.054, brass, 'metal')
        }
    },
    0.07,
    0.062
  )
}
function store(k, add) {
  const edge = 14.23,
    height = 6.77
  // Recessed showroom, continuous lintel, illuminated return fascia.
  k.box(0, height * 0.5, 0.41, edge * 2, height, 0.93, 0x142033)
  k.box(0, 0.046, 2.73, 28.4, 0.092, 4, 0x536373, 'paint')
  k.plane(0, 0.094, 2.85, 27.9, 3.54, 0x80929b, 'light', 0, -P)
  k.box(0, 4.29, 2.74, 28.5, 0.29, 4.88, 0xe5e5db, 'light')
  k.box(0, 5.62, 2.57, 28.51, 2.49, 5.17, 0x151d29, 'light')
  k.box(0, 6.9, 2.63, 28.62, 0.143, 5.4, 0x323f4b, 'metal')
  k.box(0, 6.987, 2.67, 28.51, 0.081, 5.27, yellow, 'light')
  k.box(0, 4.39, 5.176, 28.5, 0.084, 0.12, yellow, 'light')
  sign(k, 0, 5.69, 5.171, 13.57, 2.26, 'Insta360   影石', '', '#ffcd13', null, 0, { weight: 900, scale: 0.81 })
  for (let i = 0; i < 28; i++) {
    k.box(i - 13.5, 4.119, 2.66, 0.027, 0.064, 4.4, 0x8e9298, 'metal')
    if (i % 2 === 0)
      for (const z of [1.45, 3.73]) k.cyl(i - 13.5, 4.098, z, 0.095, 0.095, 0.08, white, 'light', 9)
  }
  add(0, 0.46, 28.5, 0.94, 6.96)
  add(0, 2.6, 28.5, 5.2, 6.99, 4.1)
  for (const side of sides) {
    const x = side * edge
    k.box(x, 2.12, 2.65, 0.16, 4.28, 4.6, dark, 'metal')
    k.box(x, 2.22, 4.99, 0.12, 4.26, 0.142, yellow, 'light')
    k.box(side * 12.78, 5.62, 5.188, 0.085, 1.18, 0.066, yellow, 'light')
    sign(
      k,
      side * 10.31,
      5.655,
      5.187,
      4.27,
      0.97,
      side < 0 ? '全景影像' : '航拍体验',
      side < 0 ? '360°  CAMERAS' : 'FLIGHT  LAB',
      '#f2f4f8'
    )
    sign(k, side * 14.28, 5.64, 2.84, 4.2, 1.4, 'Insta360', '', '#ffcc16', null, side * P, { weight: 850 })
    // End caps, glazed display cases and a 4 m wide open entrance.
    k.box(side * 8.18, 0.235, 4.55, 12.01, 0.34, 0.23, 0x122131, 'metal')
    k.box(side * 8.18, 0.39, 4.72, 12.02, 0.055, 0.054, 0xffefc0, 'light')
    windowPane(k, side * 8.17, 2.21, 4.58, 12.01, 3.84)
    for (let i = 0; i < 5; i++) {
      const u = side * (2.12 + i * 3.01)
      k.box(u, 2.2, 4.6, i === 0 ? 0.155 : 0.062, 4.11, 0.135, 0x283449, 'metal')
      k.box(u + 0.022, 2.19, 4.685, 0.016, 4.06, 0.011, 0xb8c5cd, 'light')
    }
    add(side * 8.18, 2.68, 12.17, 4.1, 4.2)
    k.plane(side * 8.13, 2.39, 0.921, 11.74, 3.4, white, panel(1024, 512, side < 0 ? backdrop : flightChart))
    for (const dx of [2.17, 14.04]) k.box(dx * side, 2.36, 0.989, 0.066, 3.55, 0.128, white, 'light')
    for (let i = 0; i < 3; i++) {
      const u = side * (4.06 + i * 3.81),
        v = 2.83
      k.soft(u, 0.53, v, 2.46, 0.99, 1.05, 0.05, 0x172839)
      k.box(u, 0.942, v, 2.48, 0.09, 1.1, 0xfff3d4, 'light')
      k.box(u, 0.48, v + 0.53, 1.27, 0.051, 0.032, 0xffc20e, 'light')
      k.plane(u, 0.104, v, 3.96, 2.8, 0x272d42, 'decal', 0, -P)
      if (side > 0 && i === 1) {
        k.cyl(u, 1.38, v, 0.022, 0.056, 0.8, 0x718a9b, 'metal')
        demoCopter(k, u, 1.84, v)
      } else {
        pano(k, u, 1.031, v, i === 1 ? 1.54 : 1.16, -0.26 * side)
        for (const d of [-1, 1]) pano(k, u + d * 0.74, 1.03, v + 0.05, 0.515, d * -0.21)
      }
      k.box(u + 0.71, 1.094, v + 0.37, 0.31, 0.162, 0.032, white, 'light', 0, -0.24)
    }
  }
  // A recessed dispatch station at the end of the centre aisle.
  k.box(0, 2.09, 0.966, 4.16, 4.12, 0.16, 0x0c1d2a, 'light')
  for (let i = 0; i < 21; i++) k.box(-1.98 + i * 0.198, 2.12, 1.1, 0.085, 4.07, 0.063, 0x404351, 'metal')
  k.box(0, 2.49, 1.27, 3.69, 1.97, 0.25, 0x050d1b, 'metal')
  sign(k, 0, 2.49, 1.41, 3.53, 1.78, '试飞控制台', 'FLIGHT  CONTROL  /  03', '#141b26', '#faca17', 0, {
    scale: 0.313,
  })
  k.soft(0, 0.638, 1.85, 3, 1.19, 1.06, 0.05, 0x111d2c)
  k.box(0, 1.25, 1.85, 3.09, 0.067, 1.12, light, 'light')
  k.box(0, 0.7, 2.384, 2.53, 0.1, 0.04, yellow, 'light')
  k.box(0, 1.415, 1.77, 0.86, 0.4, 0.042, dark, 'metal', 0, -0.52)
  k.box(0, 1.415, 1.803, 0.76, 0.32, 0.027, 0x4dafc8, 'light', 0, -0.52)
  add(0, 1.7, 3.09, 1.48, 1.59)
  for (let s of sides) {
    k.box(s * 1.87, 0.105, 2.89, 0.068, 0.027, 3.77, yellow, 'light')
    k.box(s * 2.08, 2.2, 4.79, 0.069, 4.15, 0.12, yellow, 'light')
  }
  k.ring(0, 0.11, 3.55, 0.942, 0.028, 0xffde61, 'light', P)
  // A projecting yellow blade is legible when approaching along the street.
  k.box(-13.5, 7.29, 3.41, 0.32, 3.02, 3.39, 0x232c33, 'metal')
  for (const signSide of sides) {
    k.plane(
      -13.5 + signSide * 0.176,
      7.29,
      3.41,
      3.32,
      2.94,
      white,
      mtext('影石', 'Insta360', '#192232', '#ffcd17', 384, 336, { scale: 0.415 }),
      signSide * P
    )
  }
  k.box(-13.5, 7.29, 5.13, 0.27, 2.95, 0.05, yellow, 'light')
}

// The chalk drawing and the quiz use the same three subjects, but the
// diagrams don't give away a particular question.
function board(c, w, h) {
  const chalk = '#f6f1da',
    mint = '#98e0d3',
    gold = '#f8d16f'
  const grad = c.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, '#255447')
  grad.addColorStop(1, '#0f3839')
  c.fillStyle = grad
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 76; i++) {
    const x = (i * 139) % w,
      y = (i * 287) % h
    line(
      c,
      [
        [x - 160, y],
        [x + 80, y - 4],
      ],
      '#f5fff908',
      (i % 5) + 1
    )
  }
  type(c, '计算机视觉小考', 57, 100, 73, chalk, 650)
  type(c, 'B  ·  101', w - 331, 100, 67, gold)
  line(
    c,
    [
      [54, 142],
      [w - 50, 142],
    ],
    mint,
    3
  )
  type(c, 'ImageNet', 65, 218, 47, mint)
  for (let i = 0; i < 3; i++) {
    const x = 64 + i * 125
    c.strokeStyle = chalk
    c.lineWidth = 3
    c.strokeRect(x, 263, 108, 86)
    disc(c, x + 80, 283, 9, gold)
    line(
      c,
      [
        [x + 8, 334],
        [x + 39, 295 + i * 6],
        [x + 58, 315],
        [x + 73, 306],
        [x + 99, 336],
      ],
      chalk,
      3
    )
  }
  type(c, 'CNN', 561, 218, 47, mint)
  for (let i = 0; i < 5; i++) {
    line(
      c,
      [
        [566 + i * 26, 252],
        [566 + i * 26, 356],
      ],
      chalk
    )
    line(
      c,
      [
        [566, 252 + i * 26],
        [670, 252 + i * 26],
      ],
      chalk
    )
  }
  c.strokeStyle = gold
  c.lineWidth = 6
  c.strokeRect(592, 253, 77, 77)
  line(
    c,
    [
      [674, 253],
      [864, 291],
      [674, 330],
    ],
    gold
  )
  line(
    c,
    [
      [864, 291],
      [851, 281],
    ],
    gold,
    3
  )
  line(
    c,
    [
      [864, 291],
      [851, 303],
    ],
    gold,
    3
  )
  type(c, 'F(x) + x', 717, 362, 33, chalk, 500)
  type(c, 'Transformer', 1025, 218, 47, mint)
  for (let i = 0; i < 4; i++) {
    const x = 1050 + i * 91
    for (let j = 0; j < 4; j++)
      line(
        c,
        [
          [x, 338],
          [1050 + j * 91, 267],
        ],
        '#c0fbdeae',
        2
      )
    disc(c, x, 266, 9, gold)
    disc(c, x, 341, 9, mint)
  }
  line(
    c,
    [
      [56, 396],
      [w - 51, 396],
    ],
    '#bbe4da80',
    2
  )
  type(c, '3 道判断题    /    答对 2 题通过', 66, 461, 36, chalk)
  type(c, 'COMPUTER   VISION', 1064, 456, 32, gold)
}
function desk(k, x, z, index) {
  const wood = 0xcc985f,
    steel = 0x424d51
  k.local(x, 0, z, 0, () => {
    const s = index % 2 ? 1 : -1
    k.plane(0, 0.063, 0.19, 2.52, 1.86, 0x323a3e, 'decal', 0, -P)
    k.box(0, 0.756, 0, 1.42, 0.071, 0.68, wood)
    k.box(0, 0.672, 0, 1.31, 0.102, 0.59, 0x77482f)
    k.box(0, 0.59, -0.26, 1.31, 0.164, 0.038, steel, 'metal')
    for (let j of sides) {
      k.box(0.587 * j, 0.329, 0, 0.052, 0.652, 0.074, steel, 'metal')
      k.box(0.587 * j, 0.046, 0, 0.052, 0.063, 0.62, steel, 'metal')
      for (const l of sides)
        k.box(s * 0.083 + j * 0.246, 0.238, 0.49 + l * 0.182, 0.041, 0.467, 0.048, steel, 'metal')
      k.box(s * 0.083 + j * 0.246, 0.683, 0.684, 0.041, 0.47, 0.05, steel, 'metal')
    }
    k.soft(s * 0.083, 0.465, 0.49, 0.562, 0.064, 0.469, 0.025, 0x8b5631)
    k.soft(s * 0.083, 0.849, 0.702, 0.57, 0.225, 0.053, 0.023, 0xae7546, 'solid', 0, 0.108)
    k.local(s * 0.102, 0.797, 0.028, s * 0.069, () => {
      k.box(0, 0, 0, 0.323, 0.008, 0.447, 0xfff6df, 'light')
      for (let i = 0; i < 6; i++)
        k.box(-0.025, 0.006, -0.163 + i * 0.042, i % 2 ? 0.152 : 0.207, 0.003, 0.005, steel, 'light')
      k.cyl(s * 0.207, 0.016, -0.032, 0.011, 0.011, 0.233, dark, 'solid', 6, P, 0, 0.28)
    })
    if (index % 3 !== 2) {
      for (let i = 0; i < 2; i++) {
        const col = i ? 0xffcb74 : index % 3 ? 0x7a3041 : 0x27587b
        k.local(-s * 0.448, 0.819 + i * 0.051, 0, 0.057 * i, () => {
          k.box(0, 0, 0, 0.26, 0.039, 0.342, 0xf6e8c8)
          k.box(0, 0.022, 0, 0.271, 0.009, 0.353, col)
          k.box(-0.13, 0, 0, 0.017, 0.049, 0.351, col)
          k.box(0, 0.029, -0.046, 0.166, 0.006, 0.027, white)
        })
      }
    }
  })
}
function classroom(k, add) {
  const wood = 0x845133
  k.box(0, 0.026, 2.04, 15.51, 0.065, 4.35, 0xac987e)
  for (let j = 0; j < 22; j++) k.box(-7.35 + j * 0.7, 0.059, 2.12, 0.014, 0.002, 4.15, 0x7c6551)
  k.box(0, 2.24, 0.385, 8.06, 2.92, 0.34, wood)
  k.box(0, 2.24, 0.573, 7.93, 2.81, 0.074, 0x253232)
  k.plane(0, 2.24, 0.616, 7.74, 2.62, white, panel(1536, 512, board))
  k.box(0, 0.887, 0.702, 8.1, 0.065, 0.23, brass, 'metal')
  for (let x of [-2.74, 0.96, 1.24]) k.cyl(x, 0.938, 0.722, 0.02, 0.02, 0.16, white, 'light', 6, 0, P)
  k.box(-1.83, 0.938, 0.7, 0.24, 0.056, 0.11, 0xf1cc76)
  k.box(0, 3.89, 0.62, 8.17, 0.123, 0.335, 0x655749)
  k.box(0, 3.813, 0.62, 8.08, 0.038, 0.24, 0xfff3c8, 'light')
  add(0, 0.306, 8.06, 1, 3.91)
  for (let s of sides) {
    // Open teaching alcove and a central passage. The podium and desk rows
    // are separate low obstacles, never an invisible wall across the aisle.
    for (const x of [1.92, 3.62, 5.32]) {
      for (let j = 0; j < 2; j++) {
        const z = 1.42 + j * 1.49
        desk(k, x * s, z, Math.round(x * 6) + s + j)
        add(x * s, z + 0.21, 1.41, 1.15, 0.968)
      }
    }
    k.box(7.28 * s, 2.18, 1.966, 0.31, 4.36, 0.34, 0x865335)
    k.box(7.28 * s, 2.12, 2.175, 0.157, 3.99, 0.052, 0xe8b16b, 'light')
    k.box(7.28 * s, 3.86, 2.7, 1.42, 0.061, 0.071, brass, 'metal')
    k.box(7.28 * s, 2.432, 2.71, 1.24, 2.77, 0.059, 0x6a2442, 'light')
    k.box(7.28 * s, 1.08, 2.753, 1.25, 0.12, 0.034, 0xfbd281, 'light')
    k.plane(
      7.28 * s,
      2.446,
      2.756,
      1.19,
      2.62,
      white,
      panel(228, 512, (c) => {
        c.textAlign = 'center'
        c.fillStyle = '#67233e'
        c.fillRect(0, 0, 228, 512)
        type(c, 'B', 114, 130, 112, '#ffe0a1')
        type(c, '101', 114, 217, 74, '#ffe0a1')
        line(
          c,
          [
            [37, 245],
            [191, 245],
          ],
          '#ffdea1',
          4
        )
        type(c, '考 场', 114, 335, 51, '#fffae7')
        type(c, 'E X A M', 114, 391, 28, '#ffba92')
        type(c, '↓', 114, 469, 64, '#ffe6b1')
      })
    )
    add(7.28 * s, 2.04, 0.31, 0.42, 4.35)
    add(7.28 * s, 2.7, 1.24, 0.09, 3.83, 1.04)
    k.box(10.1 * s, 0.21, 1.12, 1.13, 0.45, 1.12, 0x795242)
    for (let j = 0; j < 9; j++) {
      const a = j * 2.39
      k.ell(
        10.1 * s + 0.246 * Math.sin(a),
        0.71 + 0.09 * (j % 3),
        1.12 + 0.31 * Math.cos(a),
        0.18,
        0.417,
        0.177,
        0x385c35,
        'solid',
        a,
        0.83
      )
    }
    add(10.1 * s, 1.12, 1.13, 1.12, 1.1)
  }
  k.box(0, 0.53, 1.168, 1.67, 1.09, 0.591, wood)
  k.box(0, 0.99, 1.204, 1.79, 0.158, 0.726, brass, 'metal')
  k.box(0, 1.111, 1.205, 1.85, 0.091, 0.732, 0x431c26)
  sign(k, 0, 0.589, 1.472, 1.47, 0.54, 'B  /  101', '', '#ffe8bd', '#68273b')
  k.box(0, 1.166, 1.21, 0.53, 0.028, 0.37, dark)
  k.box(0, 1.364, 1.04, 0.526, 0.38, 0.021, 0x132334, 'metal', 0, 0.124)
  k.box(0, 1.364, 1.062, 0.485, 0.33, 0.012, 0x597994, 'light', 0, 0.124)
  k.box(0.54, 1.17, 1.16, 0.33, 0.024, 0.47, 0xfffaea, 'light', 0.13)
  k.rod([-0.677, 1.153, 1.202], [-0.561, 1.639, 1.079], 0.019, dark)
  k.ell(-0.561, 1.639, 1.079, 0.045, 0.042, 0.087, 0x192632)
  add(0, 1.18, 1.86, 0.79, 1.55)
}

export function buildJobSite(root, space) {
  const job = space.profile.job,
    exam = job.id === 'exam'
  const k = new Kit(),
    face = exam ? -1 : 1
  const z = exam ? 138.23 : 9.09
  const add = (x, d, w, depth, h, base = 0) =>
    space.add(job.x + x * face, z + d * face, w, depth, h, 0, exam ? 'exam' : 'shop', base)
  if (exam) classroom(k, add)
  else store(k, add)
  const site = k.build(root, job.x, 0, z)
  site.rotation.y = job.yaw
  if (!exam) {
    for (const x of [-6, 6]) glow(site, x, 4.26, 5.34, 0xffd685, 3, 0.42, 0.43)
    glow(site, 0, 5.7, 5.39, 0xffbe36, 11, 0.14, 0.31)
  }
}

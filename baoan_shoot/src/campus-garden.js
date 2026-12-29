import { T, P, tex, mat, V, Kit, canvas, canvasTexture, makeMaterial, mtext, group } from './kit.js'
import { random, TAU } from './space.js'

const white = 0xffffff,
  brass = 0xb98d57,
  metal = 0x3d4147
function stone() {
  const c = canvas(512, 512),
    r = random(52468)
  c.fillStyle = '#e6e1df'
  c.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 12000; i++) {
    c.fillStyle = r() < 0.5 ? '#512a2517' : '#fffcea9e'
    c.fillRect(r(0, 512), r(0, 512), r(0.4, 2), r(0.4, 2))
  }
  for (let j = 0; j < 8; j++) {
    c.fillStyle = '#867e74'
    c.fillRect(0, j * 64, 512, 1)
    for (let i = 0; i < 4; i++) {
      c.fillRect(i * 128 + (j % 2) * 64, j * 64, 1.2, 64)
    }
  }
  const t = canvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  return makeMaterial({ map: t, vertexColors: true, specular: 0x202027, shininess: 12 }, true)
}
function foliage() {
  const c = canvas(256, 256),
    r = random(7317)
  for (let i = 0; i < 3650; i++) {
    const a = r(0, TAU),
      u = Math.sqrt(r()) * r(0.74, 1.02),
      x = 128 + 118 * Math.cos(a) * u,
      y = 128 + 116 * Math.sin(a) * u
    c.fillStyle = ['#182219', '#495136', '#526132', '#606f3b', '#798145', '#79884d', '#a49c64'][
      Math.floor(r(0, 4) + (1 - y / 256) * 3)
    ]
    c.beginPath()
    c.ellipse(x, y, r(2, 8), r(2, 5), a * 4, 0, TAU)
    c.fill()
  }
  return makeMaterial({ map: canvasTexture(c), alphaTest: 0.49, side: T.DoubleSide, vertexColors: true })
}
function surfaces() {
  if (mat.cuStone) return
  mat.cuStone = stone()
  mat.cuBush = foliage()
  mat.cuPane = makeMaterial(
    {
      vertexColors: true,
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
      side: T.DoubleSide,
      specular: 0xcde4ff,
      shininess: 90,
    },
    true
  )
  mat.cuBooks = makeMaterial({ map: tex.reading || tex.shop, vertexColors: true })
  mat.cuDorm = makeMaterial({ map: tex.residence || tex.flats, vertexColors: true })
  const n = canvas(96, 96)
  n.strokeStyle = '#d7dac7'
  n.lineWidth = 3
  n.strokeRect(0, 0, 96, 96)
  const t = canvasTexture(n)
  t.wrapS = t.wrapT = T.RepeatWrapping
  mat.cuNet = makeMaterial({ vertexColors: true, map: t, alphaTest: 0.18, side: T.DoubleSide })
}
export class Garden {
  constructor(scene, space, street) {
    this.scene = scene
    this.space = space
    this.street = street
    this.r = random(958265)
    this.k = new Kit()
    this.time = []
    surfaces()
  }
  flush(x = 0, z = 0, limit = 0) {
    const b = this.k.build(this.scene)
    if (limit)
      this.time.push((t, cam) => {
        b.visible = (cam.x - x) ** 2 + (cam.z - z) ** 2 < limit ** 2
      })
    return b
  }
  solid(x, z, w, d, h, a = 0, kind = 'block', base = 0, shade = true) {
    if (shade && base < 0.1 && h > 0.26) this.street.shadow(x, z, w, d, h, a)
    return this.space.add(x, z, w, d, h, a, kind, base)
  }
  plate(x, y, z, angle, w, h, cn, en, fg = '#fff6da', bg = '#262434', opt = {}) {
    const m = mtext(
      cn,
      en,
      fg,
      bg,
      Math.min(1280, Math.max(320, Math.round(w * 134))),
      Math.min(384, Math.max(96, Math.round(h * 134))),
      opt
    )
    this.k.plane(x, y, z, w, h, white, m, angle)
  }
  sign(x, z, a, cn, en, arrow = '') {
    const k = this.k
    k.local(x, 0, z, a, () => {
      k.box(0, 1.39, 0, 3.48, 2.1, 0.24, 0x383442)
      k.box(0, 2.53, 0, 3.5, 0.18, 0.27, brass)
      k.box(0, 2.44, 0.123, 3.26, 0.035, 0.029, 0xffe2a3, 'light')
      for (let s of [-1, 1]) {
        k.box(1.49 * s, 0.61, 0, 0.19, 1.22, 0.37, 0x424445)
        this.plate(0, 1.76, 0.13 * s, s > 0 ? 0 : Math.PI, 3.27, 0.93, (s > 0 ? arrow : '') + cn, en)
      }
      this.plate(0, 0.748, 0.131, 0, 3.26, 0.5, '香港中文大学（深圳）', '', '#efcc8d', '#302944', {
        scale: 0.47,
      })
    })
    this.solid(x, z, 3.5, 0.36, 2.54, a, 'sign')
    this.street.glow(x, z, 2.95, 1.9, '#ffb867', 0.27, a)
  }
  tree(x, z, h = 8, collision = true, distant = false) {
    const k = this.k,
      r = this.r,
      a = r(0, Math.PI),
      u = r(0.8, 1.14)
    if (!distant) {
      k.cyl(x, h * 0.19, z, h * 0.008, h * 0.0117, h * 0.39, 0x54463c, 'solid', 6)
      if (collision) this.solid(x, z, h * 0.04, h * 0.04, h * 0.54, 0, 'tree', 0, false)
      this.street.shade(x + 0.64, z + 0.79, h * 0.57, h * 0.49, 0.63)
      this.street.shade(x, z, 1.34, 1.34, 0.82)
      if (h > 5.1)
        for (let q of [a, a + Math.PI])
          k.rod(
            [x, h * 0.21, z],
            [x + 0.09 * h * Math.cos(q), h * 0.4, z + 0.09 * h * Math.sin(q)],
            0.06,
            0x544037,
            'solid',
            4,
            0.12
          )
    }
    const tint = r() < 0.26 ? 0xe7dcab : r() < 0.41 ? 0xc8d79f : 0xd6dfbd
    for (let j = 0; j < (distant ? 2 : 3); j++)
      k.plane(x, h * 0.49, z, h * 0.96 * u, h, tint, 'hedge', a + (j * Math.PI) / (distant ? 2 : 3))
  }
  bed(x, z, w, d, h = 0.52, flowers = true, wood = false) {
    const k = this.k,
      r = this.r
    this.solid(x, z, w, d, h, 0, 'garden')
    k.box(x, h * 0.46, z, w, h * 0.94, d, 0xa99f94)
    k.box(x, h * 0.95, z, w + 0.14, 0.12, d + 0.14, 0xd3c7b3)
    k.box(x, h + 0.042, z, w - 0.22, 0.08, d - 0.22, 0x343c22)
    const length = Math.max(w, d) - 0.75,
      side = w > d
    if (wood) {
      for (let s of [-1, 1])
        k.box(
          x + (side ? 0 : s * w * 0.5),
          h + 0.085,
          z + (side ? s * d * 0.5 : 0),
          side ? w + 0.16 : 0.36,
          0.08,
          side ? 0.36 : d + 0.16,
          0x875234
        )
    }
    for (let i = 0; i < length; i += 0.72) {
      const tx = x + (side ? i - length / 2 + 0.24 : 0),
        tz = z + (side ? 0 : i - length / 2 + 0.24)
      const g = r(0.72, 1.26)
      for (let a of [0, P]) k.plane(tx, h + 0.236, tz, 1.89, 0.81 * g, 0xdedcb0, 'cuBush', a)
      if (!flowers) continue
      const color = [0xf67745, 0xee5b8d, 0xffb54e, 0xe18bb1][Math.floor(r(0, 4))]
      for (let j = 0; j < 4; j++) {
        const size = r(0.103, 0.25)
        k.plane(
          tx + r(-0.37, 0.37),
          h + 0.4 * g + r(-0.046, 0.21),
          tz + r(-0.4, 0.4),
          size * 1.67,
          size,
          color,
          'cuBush',
          r(0, P),
          r(-0.5, 0.5)
        )
      }
    }
    if (side && w >= 4) {
      k.box(x, 0.17, z + d / 2 + 0.012, w - 0.34, 0.041, 0.03, 0xf1bd72, 'light')
      this.street.glow(x, z + d / 2, w * 0.51, 0.95, '#ffad61', 0.32)
    }
  }
  lamp(x, z, a = 0, h = 5.5, low = false) {
    const k = this.k
    k.local(x, 0, z, a, () => {
      k.cyl(0, h * 0.464, 0, 0.055, 0.108, h * 0.925, 0x45403e, 'solid', 7)
      k.cyl(0, 0.231, 0, 0.145, 0.178, 0.467, 0x413f40, 'solid', 7)
      if (!low) {
        k.rod([0, h * 0.82, 0], [0, h, 1.23], 0.048, 0x515257)
        k.box(0, h, 1.4, 0.49, 0.118, 1.09, 0x333035)
        k.box(0, h - 0.069, 1.4, 0.42, 0.038, 1, 0xffe7bc, 'light')
      } else {
        k.cyl(0, h - 0.02, 0, 0.14, 0.125, 0.29, 0xffce82, 'light', 8)
        k.cyl(0, h + 0.139, 0, 0.17, 0.17, 0.064, 0x484342, 'solid', 8)
      }
      for (let b of [0, P])
        k.plane(
          0,
          h - 0.114,
          low ? 0 : 1.43,
          low ? 2.04 : 4.36,
          low ? 1.83 : 3.34,
          low ? 0xb27139 : 0xbf936a,
          'glow',
          b
        )
    })
    this.solid(x, z, 0.245, 0.245, h, 0, 'post', 0, false)
    this.street.glow(
      x + Math.sin(a) * 1.52,
      z + Math.cos(a) * 1.52,
      low ? 2.7 : 7.1,
      low ? 2.7 : 7,
      '#ffbe70',
      low ? 0.32 : 0.46
    )
    this.street.shade(x, z, 0.72, 0.73, 0.77)
  }
  bench(x, z, a = 0) {
    const k = this.k
    k.local(x, 0, z, a, () => {
      for (let s of [-1, 1]) {
        k.box(s * 0.94, 0.24, 0, 0.12, 0.47, 0.56, metal)
        k.box(s * 0.94, 0.625, -0.276, 0.09, 0.59, 0.084, metal, 'solid', 0, -0.176)
      }
      for (let b = 0; b < 4; b++) k.box(0, 0.49, -0.242 + b * 0.156, 2.51, 0.076, 0.128, 0xa15c33)
      for (let b = 0; b < 3; b++)
        k.box(0, 0.628 + b * 0.134, -0.27 - b * 0.021, 2.51, 0.116, 0.06, 0xa36239, 'solid', 0, -0.176)
    })
    this.solid(x, z, 2.45, 0.64, 0.86, a, 'prop')
  }
  rail(x, z, w, a = 0, height = 1.13) {
    const k = this.k
    k.local(x, 0, z, a, () => {
      const num = Math.ceil(w / 2.86)
      for (let j = 0; j <= num; j++) k.box((j / num - 0.5) * w, height * 0.5, 0, 0.089, height, 0.086, 0x42494b)
      k.box(0, height, 0, w, 0.083, 0.119, 0x774531)
      for (let y of [0.23, 0.46, 0.68, 0.86]) k.box(0, y * height, 0, w, 0.021, 0.03, 0x8d9092, 'metal')
    })
    this.solid(x, z, w, 0.113, height, a, 'rail', 0, false)
  }
  cycle(x, z, a = 0, n = 4) {
    const k = this.k,
      r = this.r
    k.local(x, 0, z, a, () => {
      for (let i = 0; i < n; i++) {
        const offset = (i - (n - 1) / 2) * 0.74
        k.local(offset, 0, 0.1 * r(-1, 1), r(-0.13, 0.13), () => {
          const col = [0xe2b01c, 0x228bbc, 0xe9c326, 0x328db3][i % 4]
          for (let s of [-1, 1]) {
            k.ring(0, 0.319, s * 0.536, 0.31, 0.029, 0x191e21, 'solid', 0, P, 14)
            k.rod([0, 0.317, s * 0.536], [0, 0.81, s === 1 ? 0.36 : -0.23], 0.034, col)
            k.rod([0, 0.317, s * 0.536], [0, 0.34, -0.12], 0.023, col)
          }
          k.rod([0, 0.36, -0.131], [0, 0.628, 0.44], 0.048, col)
          k.rod([0, 0.33, -0.11], [0, 0.91, -0.26], 0.029, metal)
          k.box(0, 0.92, -0.265, 0.223, 0.081, 0.251, 0x25232c)
          k.cyl(0, 0.91, 0.356, 0.026, 0.03, 0.246, metal, 'solid', 5)
          k.box(0, 1.04, 0.36, 0.54, 0.046, 0.052, 0x211f23)
          k.box(0, 0.807, 0.588, 0.36, 0.214, 0.246, 0x464141)
        })
      }
    })
    this.solid(x, z, n * 0.74, 1.67, 0.965, a, 'bikes')
  }
}

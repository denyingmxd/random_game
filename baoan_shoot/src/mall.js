import { T, Kit, V, P, canvas, canvasTexture, tex, mtext, makeMaterial, glow, build } from './kit.js'
import { TAU, random } from './space.js'
import { distantDistricts } from './harbor-vista.js'

const W = 0xffffff,
  warm = 0xffdfa1,
  ink = 0x22242b,
  champagne = 0xc5ad8e
const rand = random(75319)
export const crop = (id) => [(id % 2) * 0.5 + 0.004, (id < 2 ? 0.5 : 0) + 0.004, 0.492, 0.492]
function signName() {
  const c = canvas(1536, 330)
  c.fillStyle = '#fffefa'
  c.textAlign = 'left'
  c.textBaseline = 'middle'
  c.font = '1000 140px Arial Black,Arial'
  c.fillText('UNI', 47, 91, 420)
  c.fillText('WALK', 45, 227, 430)
  c.font = '800 292px "Microsoft YaHei",sans-serif'
  c.fillText('壹 方 城', 583, 162, 913)
  c.fillRect(520, 38, 6, 251)
  return makeMaterial({ map: canvasTexture(c), alphaTest: 0.24, vertexColors: true })
}
function screen() {
  const c = canvas(1536, 640)
  c.fillStyle = '#0075b3'
  c.fillRect(0, 0, 1536, 640)
  const image = tex.ads.image,
    w = image.width * 0.5,
    h = image.height * 0.5
  c.drawImage(image, w * 0.008, h * 0.065, w * 0.982, h * 0.84, 0, 0, 1536, 640)
  let g = c.createLinearGradient(0, 0, 1080, 45)
  g.addColorStop(0, '#091b4dda')
  g.addColorStop(0.4, '#10205677')
  g.addColorStop(0.9, '#0d366500')
  c.fillStyle = g
  c.fillRect(0, 0, 1536, 640)
  c.fillStyle = 'white'
  c.font = '800 108px Microsoft YaHei'
  c.fillText('蔚 蓝 之 境', 91, 344)
  c.font = 'bold 41px Arial'
  c.fillText('O C E A N   /   0 7', 97, 227)
  c.font = '600 34px Microsoft YaHei'
  c.fillText('深 圳  ·  城 市 光 影 展', 97, 433)
  c.fillRect(98, 374, 421, 4)
  c.fillStyle = '#1c082356'
  for (let i = 0; i < 640; i += 4) c.fillRect(0, i, 1536, 0.94)
  return makeMaterial({ map: canvasTexture(c), vertexColors: true })
}
export function store(k, x, z, w, a = 0, style = 0, h = 5.8) {
  k.local(x, 0, z, a, () => {
    k.plane(0, h * 0.5 + 0.08, 0.05, w, h, W, 'shop', 0, 0, [0.004, (2 - style) / 3 + 0.006, 0.992, 0.321])
    k.box(0, 0.12, 0.12, w, 0.23, 0.25, ink)
    k.box(0, h + 0.14, 0.56, w, 0.25, 1.28, ink)
    k.box(0, h, 0.97, w, 0.082, 0.1, warm, 'light')
    for (const side of [-1, 1]) {
      k.box(side * (w / 2 - 0.16), h / 2, 0.22, 0.3, h, 0.48, 0x423e40)
      k.box(side * (w / 2 - 0.08), h / 2, 0.48, 0.034, h, 0.044, champagne, 'light')
      k.box(side * 0.88, 2.45, 0.165, 0.062, 4.8, 0.082, ink)
      k.box(side * 0.162, 1.26, 0.22, 0.082, 1.18, 0.078, champagne, 'metal')
    }
  })
}
// Barrel curtain wall, composed of narrow tangential glazing and folded metal fins.
function arc(k, cx, cz, r, lo, hi, count, fn) {
  const step = (hi - lo) / count,
    w = Math.tan(step / 2) * r * 2
  for (let i = 0; i < count; i++) {
    const t = lo + step * (i + 0.5)
    k.local(cx + r * Math.sin(t), 0, cz + r * Math.cos(t), t, () => fn(w, i, i / count, t, step))
  }
}
export function tower(k, x, z, w, d, base, h, type = 0, seed = 0) {
  const flat = type === 1,
    tech = type === 2
  const glass = flat ? 'flats' : 'office'
  const tint = flat ? 0xb9c8de : tech ? 0x9dacc8 : 0xd8e3f4
  const height = h - base
  const times = height / (flat ? 27 : 42)
  const repeat = rand(0, 1)
  if (!flat && !tech) {
    // Subtly tapered glazed shafts with an angled illuminated crown.
    const N = 28,
      rx = w * 0.5,
      rz = d * 0.5
    const radial = (t) => {
      const p = Math.cos(t),
        q = Math.sin(t),
        power = 0.69
      return [
        x + rx * Math.sign(q) * Math.pow(Math.abs(q), power),
        z + rz * Math.sign(p) * Math.pow(Math.abs(p), power),
      ]
    }
    for (let i = 0; i < N; i++) {
      const [xx, zz] = radial((i / N) * TAU),
        [bx, bz] = radial(((i + 1) / N) * TAU)
      const a = Math.atan2(zz - bz, bx - xx),
        len = Math.hypot(xx - bx, zz - bz)
      const dh = Math.max(-0.01, (8 * (xx - x)) / w + (5 * (zz - z)) / d),
        eave = h + dh
      k.local((xx + bx) * 0.5, 0, (zz + bz) * 0.5, a, () => {
        k.plane(0, (eave + base) / 2, 0, len + 0.02, eave - base, tint, glass, 0, 0, [
          (i * 2) / N,
          repeat,
          2 / N,
          times + dh / 46,
        ])
        const n = Math.max(2, Math.round(len / 1.5))
        for (let j = 0; j < n; j++) {
          const off = -len * 0.5 + (len * j) / n
          k.box(off, (base + eave) / 2, 0.147, 0.14, eave - base, 0.32, 0x818e9f)
          if (j === 0 && i % 2 === 0)
            k.box(off, (base + eave) / 2, 0.345, 0.069, eave - base, 0.04, 0x8babc7, 'light')
        }
        for (let j = base + 21; j < h - 5; j += 24.5) {
          k.box(0, j, 0.21, len, 0.52, 0.28, 0x344050)
          k.box(0, j + 0.26, 0.165, len, 0.08, 0.14, 0x839fae, 'light')
        }
        k.box(0, eave - 0.1, 0.12, len + 0.04, 0.44, 0.57, 0xb2d7ff, 'light')
        k.box(0, base + 3, 0.04, len, 0.48, 0.34, warm, 'light')
      })
    }
    return
  }
  k.box(x, (base + h) / 2, z, w - 0.13, height, d - 0.13, 0x434857)
  for (let j = 0; j < 4; j++) {
    const len = j % 2 ? d : w,
      face = (j % 2 ? w : d) / 2
    k.local(x, 0, z, j * P, () => {
      k.plane(0, (base + h) / 2, face, len, height, tint, glass, 0, 0, [
        seed * 0.17,
        0,
        len / (flat ? 37 : 45),
        times,
      ])
      const n = flat ? 4 : 6
      for (let i = 0; i <= n; i++) {
        const u = -len / 2 + (i * len) / n
        k.box(u, (base + h) * 0.5, face + 0.07, flat ? 0.51 : 0.22, height, 0.36, flat ? 0x808286 : 0x424e68)
      }
      if (flat) {
        for (let y = base + 3.1; y < h; y += 3.1) k.box(0, y, face + 0.2, len, 0.124, 0.47, 0x505362)
      } else {
        k.box(0, h - 0.44, face + 0.19, len, 0.21, 0.26, seed % 2 ? 0xffad67 : 0x9bfaff, 'light')
        k.box(len / 2, h * 0.5 + base * 0.5, face + 0.32, 0.12, height, 0.16, 0xd5aa89, 'light')
      }
    })
  }
  k.box(x, h + 0.33, z, w + 0.4, 0.83, d + 0.4, 0x41434e)
  k.box(x, h + 1.45, z, w * 0.62, 2.2, d * 0.7, 0x272939)
}
export function mall(scene, space, street) {
  const k = new Kit(),
    sign = signName(),
    ad = screen(),
    cx = 0,
    cz = -40.6
  const plate = (x, z, w, d, h) => {
    k.box(x, h / 2, z, w, h, d, 0x524850)
    space.add(x, z, w, d, h, 0, 'mall')
  }
  // Split the podium so the two-sided concourse is actually traversable.
  for (const side of [-1, 1]) plate(41.3 * side, -63.4, 41.4, 51.2, 25.8)
  k.box(0, 25.48, -63.4, 41.29, 0.64, 51.2, 0x514c50)
  space.add(0, -63.4, 41.29, 51.2, 25.8, 0, 'cover', 24.95)
  for (const side of [-1, 1]) {
    plate(side * 33, -35.7, 40, 12.2, 24.1)
    k.local(side * 34, 0, -29.5, 0, () => {
      for (const part of [-1, 1]) store(k, part * 9.89, 0, 19.75, 0, part === side ? 2 : side < 0 ? 0 : 1, 6.04)
      k.box(0, 14.91, 0.08, 40, 17.1, 0.61, 0x9a826e)
      k.plane(0, 14.94, 0.405, 39.9, 16.6, 0xb88156, 'flats', 0, 0, [0, 0, 1.28, 0.48])
      for (let j = 0; j < 62; j++) {
        const u = (j - 30.5) * 0.644
        k.box(u, 15.1, 0.676, 0.155, 16.55, 0.51, j % 4 === 0 ? 0x866f61 : 0xa99277)
        if (j % 3 === 0) k.box(u - 0.089, 15.14, 0.935, 0.055, 16.32, 0.074, 0xfdb775, 'light')
      }
      for (const height of [6.71, 7.49, 18.91, 22.86, 23.68]) {
        k.box(0, height, 0.723, 40, 0.64, 1.42, champagne)
        k.box(0, height - 0.32, 1.44, 40, 0.108, 0.118, 0xffdc86, 'light')
      }
      // Two recessed multimedia windows.
      const x = -side * 2.7
      k.box(x, 13.24, 1.06, 11.75, 11.84, 1.36, ink)
      k.plane(x, 13.36, 1.76, 11.2, 11.15, W, 'ads', 0, 0, crop(side < 0 ? 1 : 2))
      k.box(side * 9.76, 10.74, 1.1, 10.25, 5.01, 0.92, 0xb8ad9d)
      k.plane(
        side * 9.76,
        10.92,
        1.6,
        9.62,
        3.07,
        W,
        mtext(
          side < 0 ? 'A T E L I E R' : 'LIGHT  /  17',
          side < 0 ? 'M  A  I  S  O  N' : 'STUDIO',
          side < 0 ? '#ffdaa3' : '#fffef0',
          '#262731',
          716,
          232
        )
      )
      street.glow(side * 33, -27, 20, 10, side > 0 ? '#ffaf64' : '#f6bb7b', 0.9)
    })
    for (let r = 0; r < 3; r++) {
      const z = -46.35 - r * 17
      k.local(side * 62.14, 0, z, side * P, () => {
        store(k, 0, 0, 16.96, 0, (r + (side > 0 ? 1 : 0)) % 3)
        k.box(0, 15.96, 0.06, 17, 19.32, 0.62, 0xae9076)
        for (let i = 0; i < 23; i++) k.box(-8.15 + i * 0.74, 16, 0.45, 0.25, 18.7, 0.21, 0x624f43)
        for (let i = 0; i < 7; i++) {
          const y = 7 + i * 2.87
          k.box(0, y, 0.83, 17, 0.32, 1.6, champagne)
          k.box(0, y - 0.2, 1.62, 17, 0.124, 0.13, warm, 'light')
        }
        if (r === 1) k.plane(0, 16, 1.78, 13, 14, W, 'ads', 0, 0, crop(side > 0 ? 3 : 1))
      })
      street.glow(side * 64, z, 5, 13, '#edb772', 0.64)
    }
    const mid = side * 53.15
    arc(k, mid, -38.3, 8.83, side < 0 ? -P : 0, side < 0 ? 0 : P, 12, (w, i, t) => {
      k.box(0, 12.5, -2, w + 0.02, 25, 4, 0xb79a83)
      k.plane(0, 3, 0.04, w + 0.02, 5.95, W, 'shop', 0, 0, [t, 1 / 3, 1 / 12, 0.32])
      for (let j = 0; j < 8; j++) {
        const y = 6.6 + j * 2.48
        k.box(0, y, 0.47, w * 1.19, 0.52, 1.33, champagne)
        k.box(0, y - 0.27, 1.14, w * 1.17, 0.146, 0.16, warm, 'light')
      }
    })
    space.add(mid + side * 3.59, -34.28, 7.39, 7.68, 25, 0, 'mall')
  }
  // Main north-east entrance. Stacked illuminated metallic ribbons span the LED drum.
  arc(k, cx, cz, 15.36, -1.275, 1.275, 38, (w, i, t, a, step) => {
    const offset = Math.abs(a)
    if (offset < 0.54) {
      k.box(0, 15.02, -2.58, w + 0.025, 21.02, 5.11, 0x342d32)
      k.box(0, 6.2, 0.094, w + 0.042, 3.68, 0.27, 0x38333b)
      k.box(0, 6.51, 0.296, w * 0.34, 3.01, 0.13, 0x9e8e82, 'metal')
    } else {
      k.box(0, 12.8, -2.58, w + 0.025, 25.55, 5.11, 0x342d32)
      k.plane(0, 4.05, 0.005, w + 0.026, 8.04, 0xe9c291, 'shop', 0, 0, [t, 1 / 3, 1 / 38, 0.327])
      k.box(-w * 0.5, 4, 0.096, 0.095, 8.06, 0.18, 0x413b33)
    }
    k.box(0, 8.33, 0.91, w * 1.115, 0.65, 1.92, champagne)
    k.box(0, 8.16, 1.88, w * 1.14, 0.166, 0.15, 0xffefb1, 'light')
    k.box(0, 8.82, 0.73, w * 1.138, 0.4, 1.65, 0x745939)
    if (i >= 5 && i <= 32) {
      k.plane(0, 14.71, 0.05, w + 0.033, 11.18, W, ad, 0, 0, [(i - 5) / 28, 0, 1 / 28, 1])
    } else
      for (let j = 0; j < 5; j++) {
        k.box(0, 10 + j * 2.1, 0.47, w * 1.12, 0.41, 1.19, champagne)
        k.box(0, 9.79 + j * 2.1, 1.05, w * 1.1, 0.08, 0.15, warm, 'light')
      }
    for (let j = 0; j < 7; j++) {
      const y = 20.54 + j * 1.32,
        reach = 0.67 + j * 0.093
      k.box(0, y, reach * 0.5, w * 1.16, 0.98, reach + 0.41, 0x978370)
      k.box(0, y - 0.5, reach + 0.21, w * 1.146, 0.14, 0.12, 0xffc579, 'light')
    }
    if (offset > 0.5 && offset < 0.92 && i % 3 === 0)
      k.cyl(0, 3.96, 1.25, 0.18, 0.215, 7.92, 0xc9b18a, 'metal', 12)
  })
  for (const side of [-1, 1]) {
    space.add(side * 10.04, -33.06, 6.33, 17.39, 25.14, 0, 'mall')
    k.box(side * 10.04, 2.32, -35.47, 6.33, 4.57, 12.73, 0x584b49)
  }
  k.box(0, 6.22, -21.285, 10.56, 2.7, 0.66, 0x36363a)
  k.box(0, 7.59, -21.02, 10.82, 0.096, 0.22, 0xf0c781, 'light')
  k.box(0, 6.48, -24.57, 19.13, 4.04, 1.28, 0x3a3539)
  k.box(0, 4.79, -23.25, 17.29, 0.39, 4.62, 0x383743)
  k.box(0, 4.69, -20.92, 17.4, 0.16, 0.16, 0xffecb4, 'light')
  for (const x of [-7.2, -3.61, 0, 3.61, 7.2]) {
    k.cyl(x, 2.34, -21.61, 0.121, 0.17, 4.68, 0xccbc9e, 'metal')
    space.add(x, -21.61, 0.32, 0.32, 4.73)
  }
  space.add(0, -22.98, 17.39, 4.6, 5, 0, 'cover', 4.45)
  k.plane(0, 5.68, -20.84, 8.2, 1.77, W, sign)
  k.plane(0, 24.08, -22.15, 21.79, 4.66, W, sign)
  k.box(0, 24.19, -22.44, 22.35, 5.61, 0.48, 0x3a3638)
  k.box(0, 26.81, -22.1, 22.46, 0.14, 0.2, 0xffe097, 'light')
  k.box(0, 21.53, -22.1, 22.46, 0.14, 0.2, 0xffe097, 'light')
  for (const side of [-1, 1]) {
    k.box(side * 8.64, 2.27, -24.39, 3.62, 4.54, 0.62, 0x695b4f)
    k.plane(side * 8.62, 2.29, -24.064, 2.47, 3.76, W, 'ads', 0, 0, crop(side > 0 ? 3 : 0))
  }
  street.glow(0, -23, 14, 12, '#78cffe', 0.93)
  street.glow(0, -22, 10, 4, '#ffc985', 0.96)
  // Rear pedestrian shopping arcade.
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 17.66
    if (i !== 3) store(k, x, -89.05, 17.62, Math.PI, i % 3)
    k.plane(x, 15.7, -89.13, 17.5, 18.8, 0x8d867f, 'office', Math.PI, 0, [0, 0, 0.55, 0.51])
    for (let j = 0; j < 8; j++) {
      k.box(x, 6.15 + j * 2.67, -89.45, 17.76, 0.42, 1.31, champagne)
      k.box(x, 5.95 + j * 2.67, -90.12, 17.76, 0.115, 0.09, 0xeec38e, 'light')
    }
    street.glow(x, -90, 10, 6, '#ffa779', 0.52)
  }
  k.plane(-2, 15, -90.36, 24, 5.16, W, sign, Math.PI)
  // Seven towers define the complex skyline.
  for (const side of [-1, 1]) tower(k, side * 32, -47, 30, 26, 24, side === 1 ? 137 : 116, 0)
  for (const [x, z, w, d, h] of [
    [-49, -74, 18, 19, 96],
    [-25, -77, 21, 18, 87],
    [0.5, -74, 20, 20, 102],
    [25, -77, 18, 18, 79],
    [48, -75, 19, 19, 90],
  ])
    tower(k, x, z, w, d, 25, h, 1, x + 50)
  k.build(scene)
}

// An original folded-metal wave, staged in the same plaza as the local silver landmark.
export function plaza(scene, space, street) {
  const x = 5.5,
    z = -1,
    pool = new Kit()
  pool.local(x, 0, z, 0, () => {
    pool.cyl(0, 0.21, 0, 5.54, 5.68, 0.42, 0x514e54, 'solid', 72)
    pool.cyl(0, 0.45, 0, 5.12, 5.14, 0.12, 0x21546b, 'glass', 64)
    pool.ring(0, 0.51, 0, 5.34, 0.225, 0xe1d4b7, 'metal', P, 0, 72)
    pool.ring(0, 0.16, 0, 5.65, 0.056, 0xffdbac, 'light', P, 0, 72)
    for (let j = 0; j < 36; j++) {
      const a = (TAU * j) / 36,
        px = Math.cos(a),
        pz = Math.sin(a)
      pool.cyl(px * 4.89, 0.55, pz * 4.89, 0.074, 0.1, 0.072, 0x89eeff, 'light', 7)
    }
    // Sweep changing, sharply bevelled cross sections along two bent spines.
    const curve = (points, width) => {
      const path = new T.CatmullRomCurve3(points.map((q) => V(...q)))
      const steps = 61,
        seg = 10,
        verts = [],
        idx = []
      const frames = path.computeFrenetFrames(steps, false)
      for (let i = 0; i <= steps; i++) {
        const t = i / steps,
          p = path.getPointAt(t)
        const radius =
          width * (0.94 + 0.25 * Math.sin(t * 13)) * Math.max(0.03, Math.sin(Math.PI * (0.1 + t * 0.9)) ** 0.66)
        for (let j = 0; j < seg; j++) {
          const a = (j / seg) * TAU + t * 4.7
          const pt = p
            .clone()
            .addScaledVector(frames.normals[i], radius * Math.cos(a))
            .addScaledVector(frames.binormals[i], radius * 0.51 * Math.sin(a))
          verts.push(...pt.toArray())
          if (i > 0) {
            const v = i * seg + j,
              v2 = i * seg + ((j + 1) % seg)
            idx.push(v - seg, v2 - seg, v, v2 - seg, v2, v)
          }
        }
      }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
      g.setIndex(idx)
      const f = g.toNonIndexed()
      f.computeVertexNormals()
      pool.mesh(f, 0, 0, 0, 0xedfbff, 'mirror')
    }
    curve(
      [
        [-3, 0.34, -0.4],
        [-3.53, 1.51, -0.1],
        [-2.6, 2.99, 1.7],
        [-0.6, 4.33, 1.85],
        [0.92, 5.77, 1.08],
        [1.99, 7.22, -0.14],
        [2, 9.53, -0.36],
      ],
      1.16
    )
    curve(
      [
        [3.96, 0.37, 0],
        [3.48, 2.83, -0.8],
        [1.35, 3.75, -2.16],
        [-1.4, 3.6, -1.66],
        [-2.42, 5.07, 0.88],
        [-2.12, 6.21, 1.2],
        [-0.56, 7.82, 1.43],
      ],
      0.84
    )
    curve(
      [
        [0.06, 0.39, 2.29],
        [-0.07, 2.81, 2.21],
        [1.87, 3.78, 1.91],
        [3.01, 4.48, 0.92],
        [3.18, 5.31, 0.28],
      ],
      0.7
    )
  })
  pool.build(scene)
  space.add(x, z, 9.35, 9.35, 0.71, 0, 'pool')
  space.add(x, z, 9.45, 9.45, 0.71, P / 2, 'pool')
  space.add(x, z, 4.73, 3.83, 5.7, 0, 'art')
  street.glow(x, z, 10, 10, '#9edfff', 0.71)
  street.shade(x, z, 7.6, 7.6, 0.87)
  // A recirculating curtain of water.
  const a = [],
    r = random(347)
  for (let i = 0; i < 1152; i++) a.push(r(0, TAU), r(), r(0.72, 1.32))
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(a, 3))
  const m = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `uniform float clock;
    void main(){
      float t=fract(position.y+clock*.845);
      float r=4.88-1.59*t;
      vec3 p=vec3(cos(position.x)*r,.53+4.0*position.z*(sin(clock+position.x*4.)*.26+.8)*t*(1.-t),sin(position.x)*r);
      vec4 mv=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;gl_PointSize=clamp(25./-mv.z,1.,4.);
    }`,
    fragmentShader: `void main(){gl_FragColor=vec4(.51,.77,.99,.48);}`,
  })
  const jets = new T.Points(g, m)
  jets.position.set(x, 0, z)
  jets.frustumCulled = false
  scene.add(jets)
  return (t) => (m.uniforms.clock.value = t)
}

export function skyline(scene) {
  const footprints = []
  const k = new Kit(),
    rnd = random(911)
  for (let i = 0; i < 81; i++) {
    const a = (i * TAU) / 81,
      r = rnd(200, 364)
    if (Math.abs(Math.cos(a)) < 0.27 && Math.sin(a) > 0.7) continue
    const x = Math.cos(a) * r,
      z = Math.sin(a) * r,
      w = rnd(19, 48),
      d = rnd(20, 41),
      h = rnd(40, 162)
    const color = new T.Color(0x798596).multiplyScalar(rnd(0.54, 1.75))
    const angle = Math.round(rnd(-2, 2)) * 0.28
    const windows = Array.from({ length: 4 }, () => rnd())
    // Keep the entire coast clear, preserving the old seed sequence for
    // the other three sides of the skyline as new blocks open up.
    if (z > 247 || (z > 131 && Math.abs(x) < 202)) continue
    footprints.push({ x, z, w, d })
    k.local(x, 0, z, angle, () => {
      for (let j = 0; j < 4; j++) {
        const len = j % 2 ? d : w,
          dm = (j % 2 ? w : d) * 0.5
        k.local(0, 0, 0, j * P, () => {
          k.plane(0, h * 0.5, dm, len, h, color, i % 4 === 0 ? 'flats' : 'office', 0, 0, [
            windows[j],
            0,
            len / 46,
            h / 43,
          ])
          if (i % 3 !== 0) k.box(0, h - 0.56, dm, len, 0.8, 0.6, i % 2 ? 0xc9ae94 : 0x95c4fa, 'light')
        })
      }
      k.plane(0, h, 0, w, d, 0x535867, 'solid', 0, -P)
      k.box(0, h + 1, 0, w * 0.64, 3, d * 0.72, 0x292f41)
      if (i % 4 === 0) k.box(0, h + 5, 0, 0.58, 12, 0.48, 0x8b94ab)
      k.box(0, h + 2.65, 0, 0.44, 0.69, 0.45, 0xf4373d, 'light')
    })
  }
  k.build(scene)
  distantDistricts(scene, footprints)
}

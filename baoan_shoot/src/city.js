import { T, tex, P, Kit, build, canvas, canvasTexture, glow, makeMaterial, mtext } from './kit.js'
import { random, streets } from './space.js'
import { Atrium } from './atrium.js'
import { Avenue } from './avenue.js'
import { Harbor } from './harbor.js'
import { harborApproach } from './harbor-park.js'
import { mall, plaza, skyline, tower, store, crop } from './mall.js'
import { parked } from './machines.js'
const W = 0xffffff,
  white = 0xffffff,
  alloy = 0x92949a,
  lamp = 0xffe5be,
  black = 0x1a1c21,
  stone = 0x888383
const treeTint = 0x9aa2a5
function transit() {
  const c = canvas(1536, 212)
  c.fillStyle = '#142429'
  c.fillRect(0, 0, 1536, 212)
  c.fillStyle = '#22b591'
  c.fillRect(0, 0, 257, 212)
  c.fillStyle = '#ffffff'
  c.font = 'bold 107px Arial'
  c.fillText('M', 81, 123)
  c.font = 'bold 33px Arial'
  c.fillText('M E T R O', 53, 176)
  c.font = 'bold 95px Microsoft YaHei'
  c.fillText('宝安中心', 310, 112)
  c.font = 'bold 43px Arial'
  c.fillText("Bao'an Center", 315, 173)
  c.fillStyle = '#82bb3e'
  c.fillRect(813, 45, 114, 114)
  c.fillStyle = '#a944a6'
  c.fillRect(952, 45, 114, 114)
  c.fillStyle = 'white'
  c.font = 'bold 82px Arial'
  c.fillText('1', 845, 131)
  c.fillText('5', 986, 131)
  c.fillStyle = '#f7dc78'
  c.font = 'bold 146px Arial'
  c.fillText('F', 1264, 157)
  c.fillStyle = 'white'
  c.font = 'bold 34px Microsoft YaHei'
  c.fillText('出入口', 1385, 103)
  c.font = '28px Arial'
  c.fillText('Exit', 1385, 150)
  return makeMaterial({ map: canvasTexture(c), vertexColors: true })
}
export class City {
  constructor(scene, space) {
    this.scene = scene
    this.space = space
    this.kit = new Kit()
    this.rnd = random(396)
    const street = (this.street = new Avenue())
    this.label = transit()
    // Separate signal colours are shared across each direction's crossings.
    this.signals = Array.from({ length: 2 }, () =>
      [0xff3819, 0xffaf1d, 0x25ff9c].map((value) => {
        const core = makeMaterial({ color: value, vertexColors: true })
        const halo = makeMaterial({
          color: value,
          vertexColors: true,
          map: tex.halo,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        })
        return { core, halo, value }
      })
    )
    mall(scene, space, street)
    this.atrium = new Atrium(scene, space, street)
    this.jets = plaza(scene, space, street)
    skyline(scene)
    this.blocks()
    this.kit.build(scene).name = '宝安中心 • City blocks'
    this.platform()
    this.boulevard()
    this.greens()
    this.vehicles()
    this.borders()
    const furniture = this.kit.build(scene)
    furniture.name = '宝安中心 • Street furniture'
    street.localReflection(furniture, 146, 69)
    this.harbor = new Harbor(this)
    this.flights = []
    this.air()
    street.make(scene)
    space.compile()
  }
  update(t, camera) {
    const phase = Math.floor(t % 24)
    if (phase !== this.lastPhase) {
      this.lastPhase = phase
      this.signals.forEach((row, i) => {
        const timing = (phase + 12 * i) % 24
        const active = timing < 9 ? 2 : timing < 11 ? 1 : 0
        row.forEach(({ core, halo, value }, j) => {
          halo.visible = j === active
          core.color.setHex(value).multiplyScalar(halo.visible ? 1.42 : 0.022)
        })
      })
    }
    this.atrium.update(t, camera)
    this.jets(t)
    this.harbor.update(t, camera)
    for (const f of this.flights) f(t)
  }
  pole(x, z, a = 0, cross = false) {
    const k = this.kit,
      h = cross ? 7.42 : 8.14
    k.local(x, 0, z, a, () => {
      k.cyl(0, h / 2, 0, 0.074, 0.13, h, 0x525b60, 'solid', 7)
      k.cyl(0, 0.49, 0, 0.19, 0.21, 0.98, 0x35373b)
      k.rod([0, h - 0.5, 0], [0, h + 0.32, 2.9], 0.079, 0x545a63, 'solid', 7, 0.102)
      k.box(0, h + 0.25, 3.07, 0.56, 0.16, 1.35, 0x787979)
      k.box(0, h + 0.157, 3.07, 0.52, 0.052, 1.32, 0xfff7df, 'light')
      k.plane(0, h + 0.15, 3.1, 5.6, 4.8, 0x9f855f, 'glow', 0, -P)
      k.plane(0, h + 0.05, 3.2, 4.2, 3.7, 0x968765, 'glow')
      k.plane(0, h + 0.05, 3.2, 4.2, 3.7, 0x968765, 'glow', P)
      if (!cross) {
        for (const side of [-1, 1]) {
          k.box(side * 0.51, 4.56, 0, 0.79, 2.08, 0.074, 0x354967)
          k.plane(side * 0.51, 4.56, 0.055, 0.77, 2.04, 0xdfcebf, 'ads', 0, 0, crop(side === 1 ? 1 : 0))
          k.plane(side * 0.51, 4.56, -0.055, 0.77, 2.04, 0xe7ddd0, 'ads', Math.PI, 0, crop(side === 1 ? 1 : 0))
        }
      } else {
        k.box(0, 6.15, 4.24, 0.182, 0.177, 8.5, 0x484d58)
        for (const p of [3.21, 7.2]) {
          k.box(0, 5.52, p, 0.39, 1.44, 0.55, 0x121d20)
          for (let j = 0; j < 3; j++) {
            const light = this.signals[Math.abs(Math.sin(a)) > 0.5 ? 1 : 0][j]
            k.cyl(0.238, 5.96 - j * 0.44, p, 0.179, 0.18, 0.103, W, light.core, 12, 0, P)
            k.plane(0.362, 5.96 - j * 0.44, p, 2.8, 2.8, W, light.halo, P)
          }
        }
        k.box(0.05, 2.56, 0, 0.37, 0.94, 0.49, black)
        k.box(0.28, 2.68, 0, 0.067, 0.26, 0.26, 0xff5c24, 'light')
      }
    })
    this.street.glow(x + Math.sin(a) * 3.4, z + Math.cos(a) * 3.4, 8.8, 8.8, '#ffe5b6', 0.62)
    this.space.add(x, z, 0.39, 0.39, h, 0, 'post')
  }
  tree(x, z, s = 1) {
    const k = this.kit,
      r = this.rnd,
      b = r(0, Math.PI),
      h = s * r(6.4, 9.3)
    k.cyl(x, h * 0.22, z, h * 0.02, h * 0.027, h * 0.44, 0x53433b, 'solid', 7)
    for (let j = 0; j < 3; j++) {
      const a = b + (j * Math.PI) / 3
      k.plane(x, h * 0.512, z, h * (j === 1 ? 0.82 : 0.94), h, treeTint, 'hedge', a)
    }
    k.box(x, 0.025, z, 1.53, 0.05, 1.53, 0x302e2d)
    this.space.add(x, z, 0.38 * s, 0.4 * s, h * 0.72, 0, 'tree')
    this.street.shade(x, z, h * 0.56, h * 0.54, 0.57)
  }
  planter(x, z, w, d, h = 0.87, tree = false) {
    const k = this.kit,
      r = this.rnd
    k.box(x, h * 0.48, z, w, h * 0.96, d, 0x8d8780)
    k.box(x, h * 0.93, z, w + 0.13, 0.14, d + 0.12, 0xc7bba9)
    k.box(x, 0.15, z, w + 0.04, 0.21, d + 0.04, 0x534843)
    k.box(x, h, z, w - 0.15, 0.125, d - 0.15, 0x3e4a32)
    if (w > d) {
      k.box(x, h - 0.22, z + d * 0.5 + 0.02, w - 0.41, 0.07, 0.046, 0xffd78b, 'light')
      this.street.glow(x, z + d * 0.58, w * 0.72, 1.38, '#ffb04f', 0.61)
    } else {
      k.box(x + w * 0.5 + 0.02, h - 0.22, z, 0.046, 0.07, d - 0.41, 0xffda99, 'light')
      this.street.glow(x + w * 0.55, z, 1.3, d * 0.71, '#ffbd6e', 0.63)
    }
    const n = Math.ceil(Math.max(w, d) / 1.13)
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n - 0.5
      const xx = x + (w > d ? w * u : 0),
        zz = z + (w <= d ? d * u : 0),
        s = r(0.88, 1.47)
      k.plane(xx, h + 0.06, zz, s * 1.43, s, 0x8d8b78, 'hedge', w > d ? 0 : P)
      if (i % 2 === 0) k.plane(xx, h + 0.08, zz, s * 1.34, s, 0xb7ae8d, 'hedge', w > d ? 0.47 : P - 0.39)
      if (i % 3 === 1) k.box(xx, h + 0.17, zz, 0.73, 0.32, 0.66, 0x424e30)
    }
    this.street.shade(x, z, w * 0.78, d * 0.92, 0.64)
    this.space.add(x, z, w, d, h + 0.15, 0, 'planter')
    if (tree) this.tree(x, z, 0.93)
  }
  bench(x, z, a = 0) {
    const k = this.kit
    k.local(x, 0, z, a, () => {
      for (let i = 0; i < 5; i++) k.box(0, 0.48, (i - 2) * 0.121, 2.48, 0.089, 0.106, 0x976748)
      for (let i = 0; i < 3; i++) k.box(0, 0.69 + i * 0.146, -0.312, 2.48, 0.117, 0.085, 0x9d6d4e)
      for (const side of [-1, 1]) {
        k.box(side * 0.93, 0.222, 0, 0.14, 0.44, 0.51, 0x31333a)
        k.box(side * 0.93, 0.712, -0.35, 0.091, 0.72, 0.096, 0x373a40)
        k.box(side * 1.11, 0.682, 0, 0.072, 0.07, 0.591, 0x404348)
        k.box(side * 1.11, 0.608, 0.252, 0.07, 0.21, 0.074, 0x37393f)
      }
    })
    this.street.shade(x, z, 2.2, 1.1, 0.66, a)
    this.space.add(x, z, 2.5, 0.67, 0.96, a, 'seat')
  }
  sign(x, z, a, name, latin) {
    const k = this.kit,
      sign = mtext('↑   ' + name, latin, '#ffffff', '#1761a1', 680, 255, { scale: 0.403 })
    k.local(x, 0, z, a, () => {
      k.cyl(0, 2.16, 0, 0.079, 0.098, 4.33, alloy)
      k.box(0, 4.13, 0, 4.02, 1.51, 0.13, 0xb5bdc2)
      k.plane(0, 4.13, 0.069, 3.91, 1.41, 0xf2ffff, sign)
      k.plane(0, 4.13, -0.069, 3.91, 1.41, 0xf2ffff, sign, Math.PI)
    })
    this.space.add(x, z, 0.25, 0.25, 4.71, 0, 'post')
  }
  shelter(x, z, a = 0, station = false) {
    const k = this.kit,
      w = station ? 13 : 11,
      d = station ? 5.4 : 2.16,
      h = station ? 3.68 : 2.72
    k.local(x, 0, z, a, () => {
      k.box(0, h, 0, w + 0.36, 0.31, d + 0.48, 0x343940)
      k.box(0, h - 0.168, 0, w - 0.16, 0.086, d + 0.028, 0xfff1d1, 'light')
      k.box(0, 0.104, 0, w, 0.21, d, 0x534e52)
      k.box(0, h / 2, -d * 0.47, w, h, 0.17, 0x2c3336, 'glass')
      if (station) {
        k.box(0, h + 0.026, d * 0.5 + 0.18, w + 0.35, 1.25, 0.42, 0x263d44)
        for (const side of [-1, 1]) {
          k.plane(0, h + 0.04, side * (d * 0.5 + 0.411), w + 0.22, 1.23, W, this.label, side < 0 ? Math.PI : 0)
          // Recessed advertising lightboxes and brushed aluminium reveals.
          k.box(5.57 * side, 1.72, 0.037, 1.57, 3.44, d, 0x3c4952, 'metal')
          k.box(5.57 * side, 1.63, 2.744, 1.5, 2.95, 0.125, 0x19252d)
          k.plane(
            5.57 * side,
            1.62,
            2.815,
            1.31,
            2.68,
            white,
            'ads',
            0,
            0,
            side === 1 ? [0.568, 0.017, 0.301, 0.46] : [0.101, 0.51, 0.326, 0.47]
          )
          k.box(5.57 * side, 2.996, 2.843, 1.33, 0.042, 0.027, lamp, 'light')
          for (const edge of [-1, 1])
            k.box(side * 5.57 + edge * 0.777, 1.63, 2.803, 0.038, 3.12, 0.039, 0xd9d7c1, 'metal')
          for (let j = 0; j <= 6; j++)
            k.box(6.594 * side, 1.76, -2.62 + 0.871 * j, 0.063, 3.49, 0.054, 0x72777b, 'metal')
          k.box(6.608 * side, 1.13, 0, 0.061, 0.092, d, 0x27c6a1, 'light')
          k.box(4.6 * side, 1.66, -0.12, 0.234, 3.32, 5.28, 0x757676)
          k.box(4.462 * side, 1.31, 0.42, 0.123, 0.14, 4.68, 0x1d9990, 'light')
          k.cyl(4.26 * side, 0.749, 2.36, 0.052, 0.061, 1.45, 0xbdb5a2, 'metal')
          k.rod([4.26 * side, 1.39, 2.37], [4.26 * side, 0.81, -0.98], 0.058, 0xb5bec2, 'metal')
          k.box(3.53 * side, 1.8, -0.66, 0.74, 3.21, 0.094, 0x1e2b30)
          k.box(3.53 * side, 1.85, -0.599, 0.51, 2.6, 0.05, 0xf4ecdc, 'light')
          for (let i = 0; i < 9; i++)
            k.box(3.53 * side, 2.91 - i * 0.246, -0.561, 0.37, 0.045, 0.021, i % 3 ? 0x131a28 : 0x07634f)
          k.box(3.53 * side, 3.24, -0.69, 0.66, 0.17, 0.27, 0xabd7ce, 'light')
        }
        for (let i = 0; i < 7; i++) k.box(0, 0.24 - i * 0.005, 2.55 - i * 0.33, 8.67, 0.06, 0.318, 0x68717a)
        // The metro is closed in the story. A visible shutter matches its collision volume.
        k.box(0, 1.73, -1.31, 8.98, 3.26, 0.174, 0x182634)
        k.box(0, 1.68, -1.17, 6.26, 3.09, 0.11, 0x414955)
        for (let i = 0; i < 31; i++) {
          k.box(0, 0.264 + 0.092 * i, -1.079, 6.11, 0.076, 0.047, i % 3 ? 0x616976 : 0x535967)
          if (i % 4 === 0) k.box(0, 0.292 + 0.092 * i, -1.04, 6.1, 0.012, 0.047, 0x929897, 'light')
        }
        for (let i = -2; i <= 2; i++) k.box(i * 1.54, 1.63, -1.017, 0.061, 3.05, 0.051, 0x24313a)
        k.box(0, 2.93, -0.83, 6.33, 0.36, 0.38, 0x18333a)
        k.box(0, 2.72, -0.674, 6.31, 0.056, 0.17, 0x96e9e1, 'light')
        k.plane(
          0,
          1.94,
          -0.915,
          2.94,
          0.647,
          white,
          mtext('暂 停 服 务', 'TEMPORARILY CLOSED', '#ffe0a3', '#332b2a', 550, 120)
        )
        for (const q of [-1, 0, 1]) {
          const u = q * 2.77
          k.box(u, 0.571, 1.02, 0.184, 0.732, 3.06, 0x255160, 'metal')
          k.rod([u, 0.86, -0.51], [u, 1.228, 2.54], 0.054, 0x1f262f)
          k.box(u, 0.72, 2.49, 0.196, 0.97, 0.112, 0x595f64, 'metal')
          k.box(u, 0.97, 2.56, 0.058, 0.124, 0.026, 0xff4138, 'light')
        }
        k.box(0, 0.288, 2.625, 8.73, 0.045, 0.141, 0xeeb35c, 'light')
        for (const z of [-0.35, 1.76]) k.box(0, 3.424, z, 8.61, 0.052, 0.176, 0xfff9e9, 'light')
      } else {
        k.plane(
          -1.05,
          h + 0.12,
          d * 0.5 + 0.26,
          7.89,
          0.63,
          W,
          mtext('深 圳 公 交     ·     宝 安 中 心 站     /     BUS  STOP', '', '#ffffff', '#176d69', 1152, 103)
        )
        for (let j = 0; j < 2; j++)
          k.plane(2.62 + j * 1.76, 1.36, -d * 0.39, 1.64, 2.39, W, 'ads', 0, 0, crop(j + 2))
        k.box(-1.66, 0.59, -0.21, 5.6, 0.2, 0.62, 0xad8769)
        for (const v of [-3.8, 0]) k.box(v, 0.3, -0.21, 0.13, 0.57, 0.48, 0x545760)
      }
      for (const dx of [-w / 2 + 0.15, w / 2 - 0.15]) {
        k.box(dx, h / 2, 0, 0.173, h, d, 0x394c59, 'glass')
        for (const dz of [-d / 2, d / 2]) k.box(dx, h / 2, dz, 0.199, h, 0.19, 0x363a43)
      }
    })
    this.space.add(x, z, w, d, h + 0.52, a, station ? 'metro' : 'bus')
    this.street.glow(x, z, w * 0.72, d + 1.45, station ? '#89ffde' : '#fff6cc', 0.81, a)
  }
  platform() {
    for (let side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const dx = side * (19 + i * 17)
        this.planter(dx, -13.36, 8.5, 2.13, 0.91, true)
        this.bench(dx, -11.42)
        if (i === 2) continue
        this.planter(dx, 9.64, 7.41, 2.42, 1.09, i === 1)
        this.bench(dx, 7.6, Math.PI)
      }
      for (const z of [-82, -66, -49, -33, -14, 4]) this.tree(side * 65.2, z, 0.94)
      for (let j = 0; j < 17; j++) {
        const x = side * (1.42 + j * 2.47)
        if ((x > -11 && x < -3) || (x > 35 && x < 44)) continue
        this.kit.cyl(x, 0.422, 14.07, 0.113, 0.14, 0.85, 0x464854, 'metal', 10)
        this.kit.cyl(x, 0.734, 14.07, 0.126, 0.126, 0.1, 0xf8e6ba, 'light', 10)
        this.space.add(x, 14.07, 0.237, 0.24, 0.84, 0, 'bollard')
      }
    }
    this.shelter(-49, 8, 0, true)
    this.shelter(54.5, 12.55)
    this.shelter(-30, 39.21, Math.PI)
    this.planter(-31.8, -2.21, 2.6, 8, 0.84)
    this.planter(39, -1.86, 2.6, 7.6, 0.92)
    for (const x of [-57, -21, 21, 57]) {
      for (const z of [-18.81, 2.22]) {
        this.kit.cyl(x, 2.33, z, 0.085, 0.139, 4.7, 0x635e53)
        this.kit.cyl(x, 4.7, z, 0.23, 0.25, 0.73, 0xffdfaa, 'light', 10)
        this.kit.cyl(x, 5.12, z, 0.25, 0.37, 0.115, 0x473c35)
        this.kit.plane(x, 4.7, z + 0.27, 4.66, 4.66, 0xaa8554, 'glow')
        this.street.glow(x, z, 6, 5, '#ffe29b', 0.76)
        this.space.add(x, z, 0.294, 0.29, 4.9, 0, 'post')
      }
    }
  }
  boulevard() {
    const k = this.kit
    for (const x of streets.x) {
      for (const z of [...streets.z, 162]) {
        const half = z === 26 ? 11.2 : z === 162 ? 8.5 : 9.1
        this.pole(x - 11.21, z + half + 0.79, Math.PI, true)
        this.pole(x + 11.21, z - half - 0.76, 0, true)
        this.pole(x + 11.25, z + half + 0.93, -P, true)
        this.pole(x - 11.24, z - half - 0.96, P, true)
        this.sign(
          x - 12.3,
          z + half + 3.5,
          0,
          x < 0 ? '创业一路' : '兴华一路',
          x < 0 ? 'Chuangye 1st Rd' : 'Xinghua 1st Rd'
        )
        this.sign(
          x + 11.64,
          z - half - 3.9,
          P,
          z === 162 ? '欢乐港湾' : z === 26 ? '新湖路' : z < 0 ? '海秀路' : '中心路',
          z === 162 ? 'OH BAY' : z === 26 ? 'Xinhu Rd' : z < 0 ? 'Haixiu Rd' : 'Zhongxin Rd'
        )
      }
      for (const z of [-138, -80, -53, -24, 1, 53, 86, 137]) {
        this.pole(x - 10.88, z, P)
        this.pole(x + 10.91, z, -P)
      }
    }
    for (const z of [...streets.z, 162]) {
      const half = z === 26 ? 11.2 : z === 162 ? 8.5 : 9.1
      for (const x of z === 162
        ? [-141, -111, -51, -27, 9, 29, 104, 139]
        : [-140, -108, -51, -24, 7, 33, 60, 112, 143]) {
        this.pole(z === 26 && x === 7 ? 13.4 : z === 26 && x === -51 ? -59.26 : x, z - half - 0.65, 0)
        // Leave the waterfront name visible from the approach under the arcade.
        this.pole(z === 162 && x === 9 ? 7.82 : x + 5, z + half + 0.65, Math.PI)
      }
      for (const side of [-1, 1]) {
        // Drop the kerb flush at each new crossing and at the car pull-in.
        const cuts =
          z === 162
            ? [
                [-165, -94.07],
                [-61.83, -41.07],
                [-34.93, -3.07],
                [3.07, 33.93],
                [40.07, side > 0 ? 41.85 : 65.73],
                [98.27, 165],
              ]
            : [
                [-165, -89],
                [-67, 71],
                [93, 165],
              ]
        for (const [a, b] of cuts) {
          const h = half * side
          k.box((a + b) / 2, 0.044, z + h, b - a, 0.096, 0.29, 0x78747b)
        }
      }
    }
    for (const x of streets.x)
      for (const side of [-1, 1])
        for (const [a, b] of [
          [-159, -118],
          [-98, 14],
          [38, 100],
          [120, 153.4],
        ]) {
          k.box(x + 10.38 * side, 0.05, (a + b) / 2, 0.25, 0.11, b - a, 0x74737d)
        }
    for (const x of [-61, -30, 13, 47, 64]) {
      this.tree(x, -96, 0.79)
      this.tree(x, 123.3, 0.87)
    }
    for (const side of [-1, 1]) {
      for (const z of [-87, -72, -54, -34, -19, 1, 54, 70, 87]) {
        this.tree(side < 0 ? -91 : 95.8, z, 1.03)
      }
      for (let j = 0; j < 4; j++) {
        const x = side * (99 + j * 16.9)
        this.tree(x, 40.6, 0.88)
      }
    }
  }

  blocks() {
    const k = this.kit,
      rnd = this.rnd,
      s = this.space
    const block = (x, z, w, d, h, side, id) => {
      const base = id % 3 === 0 ? 13.4 : 10.17
      const color = id % 2 === 0 ? 0x6c6970 : 0x837877
      k.box(x, base * 0.5, z, w, base, d, color)
      s.add(x, z, w, d, base, 0, 'block')
      const xsize = w * 0.76,
        zsize = d * 0.75
      tower(k, x, z, xsize, zsize, base, h, id % 2 ? 1 : 2, id)
      for (let j = 0; j < 4; j++) {
        const ang = j * P,
          dm = j % 2 ? w / 2 : d / 2,
          len = j % 2 ? d : w
        const floor = j === side || j === (side + 1) % 4
        k.local(x, 0, z, ang, () => {
          const count = Math.max(1, Math.round(len / 14))
          for (let i = 0; i < count; i++)
            store(
              k,
              ((i + 0.5) * len) / count - len / 2,
              dm + 0.08,
              len / count - 0.07,
              0,
              (i + id + j) % 3,
              4.53
            )
          k.plane(
            0,
            (base + 4.91) * 0.5,
            dm + 0.1,
            len,
            base - 5,
            floor ? 0xc8d5e8 : 0x827665,
            'office',
            0,
            0,
            [0.05, 0.24, len / 45, 0.18]
          )
          k.box(0, base - 0.15, dm + 0.48, len, 0.53, 1.04, color)
          k.box(0, base - 0.355, dm + 1.03, len, 0.122, 0.082, id % 2 ? 0xf0d597 : 0xb7eaff, 'light')
          if (j === side) {
            k.plane(
              0,
              base * 0.5 + 2.12,
              dm + 0.18,
              Math.min(19, len),
              base - 5.38,
              W,
              'ads',
              0,
              0,
              crop(id % 4)
            )
          }
        })
        if (j === side)
          this.street.glow(
            x + Math.sin(ang) * (dm + 0.66),
            z + Math.cos(ang) * (dm + 0.66),
            len * 0.73,
            5.48,
            '#ffb67f',
            0.84,
            ang
          )
      }
    }
    for (const [i, x] of [-126, 128].entries()) {
      block(x, -70, 57, 48, rnd(50, 87), i === 0 ? 1 : 3, i)
      block(x, -13, 57, 44, rnd(51, 83), i === 0 ? 1 : 3, 3 + i)
      block(x, 70, 55, 47, rnd(51, 113), i === 0 ? 1 : 3, 6 + i)
      for (const dz of [-129, 135])
        block(x, dz, 54, 20, rnd(44, 91), dz < 0 ? 0 : 2, (i ? 10 : 15) + (dz > 0 ? 1 : 0))
    }
    for (const [i, x] of [-50, -16, 18, 52].entries()) block(x, -140, 30, 29, rnd(45, 105), 0, 17 + i)
    for (const side of [-1, 1]) {
      block(side * 49, 137, 31, 26, side > 0 ? 34 : 46, 2, side > 0 ? 25 : 24)
    }
    // Keep the bay-facing promenade open between twin low exhibition halls.
    for (const sgn of [-1, 1]) {
      const dx = sgn * 19
      for (let z = 121; z < 146; z += 6) this.tree(dx, z, 1.26)
    }
  }
  greens() {
    const k = this.kit
    for (let side of [-1, 1]) {
      for (const x0 of [31, 49]) {
        const x = x0 * side
        for (const z of [56, 86]) {
          k.box(x, 0.272, z, 14.69, 0.55, 14.67, 0x7a7371)
          k.box(x, 0.566, z, 14.28, 0.33, 14.29, 0x35472d)
          this.space.add(x, z, 14.67, 14.67, 0.74, 0, 'garden')
          for (const [dx, dz] of [
            [-4, -3],
            [3, 4],
            [0, 0],
          ])
            this.tree(x + dx, z + dz, 1.23)
          this.street.shade(x, z, 11, 11, 0.56)
        }
      }
      for (const z of [52, 71, 91]) {
        this.planter(side * 18.7, z, 3.2, 7.8, 0.99, z === 71)
        this.bench(side * 16.78, z, side * -P)
        this.pole(side * 24.1, z, side * -P)
      }
      this.planter(side * 6, 61, 6.54, 1.67, 0.93)
      this.planter(side * 6, 84, 6.54, 1.67, 0.94)
      for (let z of [49, 68, 89]) this.tree(side * 62.7, z)
      for (const x of [19, 35, 47]) this.bench(side * x, 96.71, Math.PI)
    }
    for (let i = 0; i < 4; i++) {
      k.ring(0, 0.017, 72, 4 + i * 3, 0.046, 0xe3c79f, 'light', P, 0, 64)
    }
    this.street.glow(0, 73, 17, 17, '#f4b465', 0.48)
    harborApproach(k, this.space, this.street)
  }
  borders() {
    const k = this.kit,
      signs = mtext('前 方 封 闭', 'ROAD CLOSED', '#fff5df', '#9e3027', 620, 183)
    const closed = (x, z, a, extent) => {
      k.local(x, 0, z, a, () => {
        k.box(0, 0.48, 0, extent, 1, 0.58, 0x525564)
        k.box(0, 0.22, 0, extent, 0.46, 0.91, 0x777579)
        k.box(0, 0.91, 0.29, extent, 0.22, 0.15, 0x292939)
        for (let u = -extent / 2 + 0.7; u < extent / 2; u += 1.04) {
          k.box(u, 0.72, 0.301, 0.41, 0.56, 0.13, 0xd69a42, 'light', 0, 0, -0.47)
          k.box(u, 0.95, 0.365, 0.23, 0.08, 0.073, 0xffcd68, 'light')
        }
        for (const side of [-1, 1]) {
          k.box(side * 1.14, 1.33, 0, 0.093, 1.34, 0.095, 0x4d5156)
          k.box(side * extent * 0.42, 1.28, 0, 0.102, 1.44, 0.107, 0x56514e)
          k.box(side * extent * 0.42, 1.92, 0, 0.26, 0.41, 0.31, 0xff6926, 'light')
          k.plane(side * extent * 0.42, 1.93, 0.173, 4, 4, 0xff5d18, 'glow')
        }
        k.box(0, 1.85, 0, 3.87, 1.13, 0.14, 0xc3bcbc)
        k.plane(0, 1.85, 0.081, 3.81, 1.07, W, signs)
      })
      this.space.add(x, z, extent, 0.86, 1.18, a, 'barrier')
      this.street.glow(x, z, extent * 0.5, 4, '#ff641b', 0.59, a)
    }
    for (const x of streets.x) closed(x, -140.45, 0, 24)
    for (const side of [-1, 1]) {
      for (const z of [...streets.z, 162])
        closed(side * 155.5, z, side * -P, z === 26 ? 25.5 : z === 162 ? 18.9 : 22.2)
    }
    // The old south barrier is now a through-route to the waterfront.
    {
      const z = -141.72
      for (let j = -11; j <= 11; j++) {
        k.box(j * 5.8, 0.55, z, 0.12, 1.08, 0.12, 0x655d51, 'metal')
        k.box(j * 5.8, 1.09, z, 5.81, 0.087, 0.071, 0x908371, 'metal')
        k.box(j * 5.8, 0.73, z, 5.81, 0.046, 0.057, 0xa99874, 'metal')
        k.box(j * 5.8, 0.44, z, 5.81, 0.046, 0.057, 0x69645c, 'metal')
      }
    }
  }
  vehicles() {
    const rnd = this.rnd
    // Cars have far more triangles than the adjacent street furniture.
    // Keep northern and southern rows in compact batches for culling.
    const parkedRows = [new Kit(), new Kit()]
    const paint = [0xe7e9e0, 0x1a2532, 0x657282, 0xac3322, 0x213b63, 0xc0bdb7]
    const spots = [
      [-35, 17.41, -P],
      [-27, 17.41, -P],
      [24, 17.26, -P],
      [32, 17.26, -P],
      [51, 34.45, P],
      [-48, 34.8, P],
      [-99, 34.9, P],
      [114, 17.27, -P],
      [-70.42, -28, 0],
      [-70.64, -34, 0],
      [-85.76, -80, Math.PI],
      [-85.81, 72, Math.PI],
      [74.6, 66, Math.PI],
      [89.68, -14, 0],
      [89.68, -20, 0],
      [-12, -101.23, P],
      [35, -114.87, -P],
      [54, -101.33, P],
      [-41, 116.38, P],
      [26, 103.2, -P],
      [64, 103.26, -P],
    ]
    for (let [i, [x, z, heading]] of spots.entries()) {
      let color = paint[Math.floor(rnd(0, paint.length))],
        a = -heading
      const style = i % 5 === 0 ? 2 : i % 3 === 0 ? 1 : 0
      const k = parkedRows[z > 54 ? 1 : 0]
      k.local(x, 0, z, a, () => parked(k, color, style))
      this.space.add(x, z, 1.96, 4.66, style === 1 ? 1.73 : 1.43, a, 'auto')
      this.street.shade(x, z, 1.93, 3.64, 0.89, a)
    }
    for (const [i, k] of parkedRows.entries()) {
      const row = k.build(this.scene)
      row.name = i ? '南段路边停车 • South kerb' : '北段路边停车 • North kerb'
      this.street.localReflection(row, 86, 32)
    }
  }
  air() {
    // A passing flight over the district. No ground collision or combat role.
    const jet = build(this.scene, (k) => {
      k.ell(0, 0, 0, 1.45, 1.46, 14, 0xc5c6d0)
      for (const side of [-1, 1]) {
        k.box(side * 7, 0, 1, 15, 0.39, 2.4, 0xaab1c3, 'solid', side * -0.37)
        k.ell(side * 4.81, -1.14, -0.44, 0.81, 0.81, 1.91, 0x979998)
        k.box(side * 2, 0, 10, 6, 0.27, 1.11, 0x808793, 'solid', side * -0.41)
        k.box(side * 13.95, 0.28, 3.12, 0.36, 0.29, 0.36, side > 0 ? 0xff6651 : 0xb9ffe8, 'light')
      }
      k.box(0, 1.61, 10.5, 0.4, 3.9, 2.42, 0x9d6054, 'solid', 0, 0.36)
    })
    jet.rotation.y = -P
    this.flights.push((t) => {
      jet.position.set(((t * 15 + 128) % 600) - 300, 114, -116)
    })
  }
}

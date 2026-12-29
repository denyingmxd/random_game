import { T, P, Kit, group } from './kit.js'
import { TAU } from './space.js'
import { CampusGround } from './campus-ground.js'
import { Garden } from './campus-garden.js'
import { lowerBuildings, upperBuildings, sportsHall } from './campus-buildings.js'
import { universityLibrary } from './campus-library.js'
import { track, sportCourts } from './campus-sport.js'
import { middlePark, ridge } from './campus-park.js'

// Geometric composition based on the public campus guide. Scales, paths
// and courtyards are deliberately compressed, with no geographic coordinates.
export class Campus extends Garden {
  constructor(scene, space) {
    super(scene, space, new CampusGround())
    ridge(this)
    universityLibrary(this)
    this.lawn()
    lowerBuildings(this)
    upperBuildings(this)
    sportsHall(this)
    track(this)
    sportCourts(this)
    middlePark(this)
    this.avenues()
    this.birds()
    this.street.make(scene)
    space.compile()
  }
  lawn() {
    const { k, r, street } = this
    const colors = [0xe6c961, 0xd97268, 0xfec2c2, 0xf99062]
    for (let s of [-1, 1]) {
      for (let x of [14, 30, 42, 51]) {
        this.tree(s * x, 99.4, r(7.37, 10))
        if (x > 36) this.tree(s * x, 61.54, r(8, 11))
      }
      for (let z of [28, 41, 58, 74, 95]) {
        this.tree(s * 51.89, z, r(8, 13))
      }
      for (let u of [15, 26, 36]) {
        this.lamp(u * s, 78.2, 0, 0.818, true)
        this.lamp(u * s, 95, 0, 0.813, true)
      }
      this.bed(s * 13.74, 97, 7.98, 1.76, 0.63, true, true)
      this.bed(s * 20.1, 82.38, 6.7, 1.58, 0.72, true, true)
      this.bed(s * 36.74, 91, 2.61, 9.21, 0.78, true, true)
      this.bench(s * 25.67, 97, Math.PI)
      this.bench(s * 32.77, 79, 0)
      this.bench(s * 35.27, 90, -s * P)
      for (let q = 0; q < 42; q++) {
        const x = r(10.3, 29.1) * s,
          z = r(96.67, 98.27)
        k.plane(x, r(0.12, 0.39), z, 0.41, 0.32, colors[q % 4], 'cuBush', r(-1.9, 1.9))
      }
      // Slim lamps pick out the central pedestrian axis.
      for (let z of [75.73, 88.92, 100]) {
        this.lamp(s * 6.21, z, -s * P, 0.865, true)
      }
      for (let j = 0; j < 6; j++) {
        const z = 73.85 + j * 5.47
        street.slab(s * 5.36, z, 1.06, 4.51, '#897c69')
      }
    }
    this.sign(46.25, 92.81, 0, '行政楼', 'ADMINISTRATION', '→  ')
    this.sign(-45.6, 92.81, 0, '田径场', 'ATHLETICS FIELD', '←  ')
    this.sign(47.41, 18.41, 0, '上园', 'UPPER CAMPUS', '↑  ')
    this.sign(-45.5, 18.3, Math.PI, '大学图书馆', 'LIBRARY', '← ')
    k.box(-17.34, 1.46, 101.45, 15.06, 2.89, 0.74, 0x494349)
    this.solid(-17.34, 101.45, 15, 0.85, 2.89, 0, 'sign')
    this.plate(
      -17.34,
      1.52,
      101.85,
      0,
      14.72,
      2.34,
      '香港中文大学（深圳）',
      'THE CHINESE UNIVERSITY OF HONG KONG, SHENZHEN',
      '#ffe4b8',
      '#423936',
      { face: 'KaiTi, Microsoft YaHei' }
    )
    street.glow(-17.34, 102.05, 9.12, 2.8, '#ffa35a', 0.48)
    for (let x of [-24, -20, -16, -12]) k.box(x, 0.126, 102.24, 0.54, 0.26, 0.28, 0xffe2af, 'light')
    this.flush()
  }
  avenues() {
    const { k, r, space } = this
    for (let seg of space.profile.roads) {
      const { x1, z1, x2, z2, w } = seg
      const l = Math.hypot(x2 - x1, z2 - z1),
        n = Math.floor(l / 23.7)
      const a = z1 === z2 ? 0 : P
      for (let i = 0; i < n; i++) {
        const f = (i + 0.5) / n,
          side = i % 2 ? 1 : -1
        const x = x1 + (x2 - x1) * f - Math.sin(a) * (w * 0.5 + 1.3) * side
        const z = z1 + (z2 - z1) * f - Math.cos(a) * (w * 0.5 + 1.3) * side
        if (space.roadAt(x, z) || space.profile.stops.some((s) => Math.hypot(s.x - x, s.z - z) < 14)) continue
        if (space.walls.some((o) => Math.abs(o.x - x) < o.w * 0.5 + 0.6 && Math.abs(o.z - z) < o.d * 0.5 + 0.6))
          continue
        this.lamp(x, z, a + (side < 0 ? Math.PI : 0), 5.98)
        if (i % 3 === 0) {
          k.local(x, 0, z, a, () => {
            for (let t of [-1, 1]) {
              k.box(0.637 * t, 3.83, 0, 0.967, 2.02, 0.04, i % 2 ? 0x5c1c4e : 0x89421e)
              this.plate(
                0.637 * t,
                3.9,
                t * 0.037,
                t < 0 ? Math.PI : 0,
                0.88,
                1.26,
                '中大',
                'CUHK',
                '#ffe9a5',
                '#622352',
                { scale: 0.24 }
              )
              k.box(0.637 * t, 4.836, 0, 1.1, 0.046, 0.081, 0x515055)
            }
          })
        }
      }
    }
    for (let s of [-1, 1]) {
      for (let j = 0; j < 13; j++) {
        const x = s * (14.6 + j * 13.96)
        this.tree(x, 204.3, r(8.52, 13.44))
        this.tree(x, -239.42, r(8.52, 12.78))
      }
      for (let i = 0; i < 25; i++) {
        const z = -212 + i * 16.3
        if (s < 0 && z > -80 && z < 109) continue
        this.tree(s * r(175, 185), z, r(7.8, 14.6))
      }
      this.rail(0, s < 0 ? -243.2 : 213.4, 379.8)
      this.rail(188.9 * s, -14, 457.8, P)
    }
    this.flush()
  }
  birds() {
    const swarm = group(this.scene)
    const birds = []
    for (let j = 0; j < 13; j++) {
      const k = new Kit()
      k.rod([0, 0, -0.18], [0, 0, 0.26], 0.041, 0x261f32, 'solid', 4, 0.069)
      const node = k.build(swarm, this.r(-17, 17), this.r(-5, 5), this.r(-22, 22))
      const wings = []
      for (let s of [-1, 1]) {
        k.rod([0, 0, 0], [0.42 * s, 0.066, 0.1], 0.027, 0x37313d, 'solid', 4, 0.074)
        k.rod([s * 0.42, 0.066, 0.1], [s * 0.68, 0.059, 0.2], 0.008, 0x39323c, 'solid', 4, 0.029)
        wings.push(k.build(node))
      }
      birds.push(wings)
    }
    this.time.push((t) => {
      const a = t * 0.068 + 0.17
      swarm.position.set(Math.sin(a) * 113, 33.5 + Math.sin(t * 0.213) * 3.72, -39 + Math.cos(a) * 89)
      swarm.rotation.y = a - P
      for (const [i, parts] of birds.entries()) {
        const d = 0.12 + 0.53 * Math.sin(5 * t + 1.44 * i) * Math.max(0.07, Math.sin(t * 0.81 + i))
        parts[0].rotation.z = d
        parts[1].rotation.z = -d
      }
    })
  }
  update(t, cam) {
    for (const f of this.time) f(t, cam)
  }
}

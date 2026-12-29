import { T, Kit, P } from './kit.js'
import { random, TAU } from './space.js'
import { sides, surface, tube, white, warm } from './harbor-detail.js'

const pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos
const metal = 0x5a636d

function building(k, rnd, x, z, w, d, h, style) {
  // Roofs and service plant are seen in profile from the upper cabins.
  const tint = new T.Color([0xa5b7cd, 0xbcc5cf, 0x9baec2, 0xc7c1bc][style]).multiplyScalar(rnd(0.68, 1.124))
  const u = rnd(),
    v = rnd()
  k.local(x, 0, z, 0, () => {
    for (let i = 0; i < 4; i++) {
      const length = i % 2 ? d : w,
        offset = (i % 2 ? w : d) * 0.5
      k.local(0, 0, 0, i * P, () => {
        k.plane(0, h * 0.5, offset, length, h, tint, style === 2 ? 'flats' : 'office', 0, 0, [
          u,
          v,
          length / 41,
          h / (style === 2 ? 26 : 41),
        ])
        if (h > 37 && i % 2 === 0)
          k.plane(0, h - 0.388, offset + 0.087, length, 0.697, style === 0 ? 0xffce95 : 0x80c1f4, 'light')
        if (i % 2 === 0 && h < 36)
          k.plane(0, 1.892, offset + 0.06, length, 3.763, 0xaea59d, 'shop', 0, 0, [
            0.01,
            (style % 3) / 3 + 0.02,
            0.98,
            0.281,
          ])
      })
    }
    k.plane(0, h + 0.015, 0, w, d, style === 1 ? 0x605d5c : 0x404956, 'solid', 0, -P)
    k.box(0.093 * w, h + 1.113, -d * 0.167, w * 0.459, 2.248, d * 0.421, style === 3 ? 0x545565 : 0x414757)
    if (h > 64) {
      k.box(0.11 * w, h + 3.239, -d * 0.129, w * 0.203, 2.522, d * 0.152, 0x404553)
      k.box(0.109 * w, h + 4.717, -d * 0.114, 0.469, 0.413, 0.437, 0xff4336, 'light')
    }
  })
}
function trees(k, rnd, x, z, steps, dir = 0) {
  for (let i = 0; i < steps; i++) {
    const h = rnd(4.18, 7.15),
      u = x + i * 4.31 * cos(dir),
      v = z + i * 4.31 * sin(dir)
    k.plane(u, h * 0.51, v, h * 1.077, h, 0x8c9483, 'hedge', rnd(-0.62, 0.64))
    k.plane(u, h * 0.51, v, h * 1.131, h, 0x7d9082, 'hedge', rnd(0.918, 2.39))
  }
}
function crossing(k, s) {
  // An arched link crosses the narrow inlet beyond the western/eastern
  // edge of the playable boardwalk. It lands below the line of trees.
  const point = (i, dx, dy = 0) => {
    const t = i / 14
    return [(161.1 + t * 49.24) * s, 0.318 + sin(pi * t) * 4.866 + dy, 221 + dx]
  }
  const edge = (dx, dy = 0) => Array.from({ length: 15 }, (_, i) => point(i, dx, dy))
  surface(k, [edge(-5.326), edge(5.326)], 0x3b4252, 'solid', s > 0)
  for (const b of sides) {
    const offset = b * 5.268
    const a = edge(offset, -0.658),
      top = edge(offset, 0.623)
    surface(k, [a, top], metal, 'solid', s * b < 0)
    tube(k, top, 0.068, 0xf6c179, 'light', 21, 4)
    tube(k, edge(offset - 0.41 * b, 0.025), 0.069, 0xabb0b1, 'solid', 21, 4)
    for (let i = 2; i < 14; i += 3) {
      const [x, y, z] = point(i, offset)
      k.cyl(x, y + 1.934, z, 0.058, 0.087, 3.886, 0x616975, 'solid', 5)
      k.box(x, y + 3.897, z, 0.536, 0.149, 0.352, warm, 'light')
      k.plane(x, y + 3.943, z, 2.676, 2.676, 0x935f31, 'glow', P)
    }
    for (const i of [3, 8]) {
      const [x, y, z] = point(i, 3.714 * b)
      k.cyl(x, y * 0.5 - 0.215, z, 0.531, 0.463, y + 0.332, metal, 'solid', 7)
    }
  }
  for (let i = 0; i < 14; i += 2) k.rod(point(i, 0, 0.033), point(i + 1, 0, 0.033), 0.047, 0xe4ac57, 'solid', 4)
  for (const [x, z, c] of [
    [171, 242, 0xedebe3],
    [177, 247, 0x92a6af],
    [189, 236, 0xbba78e],
    [171, 254, 0xeae2cf],
  ]) {
    k.local(x * s, 0, z, 0, () => {
      k.box(0, 0.563, 0, 2.937, 1.268, 7.251, c)
      k.box(0, 1.317, -0.724, 2.463, 1.542, 3.663, 0x485566)
      k.box(0, 2.127, -0.824, 2.747, 0.163, 3.761, white)
      k.box(0, 4.137, -1.682, 0.076, 4.87, 0.084, 0xa6a7ac)
      k.box(0, 6.544, -1.681, 0.173, 0.162, 0.191, warm, 'light')
    })
  }
  k.box(s * 184.392, 0.317, 241.687, 1.874, 0.713, 26.619, 0x5a5247)
  for (const z of [230.02, 237.68, 245.34, 253]) k.box(s * 179.728, 0.287, z, 12.671, 0.579, 0.813, 0x695749)
}

// At street level the existing towers are the skyline. At 126 m the
// intervening city blocks and a receding harbour edge are visible too.
export function distantDistricts(scene, footprints) {
  const k = new Kit(),
    rnd = random(378132)
  const free = (x, z, w, d) =>
    !footprints.some(
      (t) => Math.abs(x - t.x) < (w + t.w) * 0.5 + 1.73 && Math.abs(z - t.z) < (d + t.d) * 0.5 + 1.73
    )
  for (let col = -10; col <= 10; col++)
    for (let row = -10; row <= 6; row++) {
      const x = (col + 0.5) * 51 - 4,
        z = (row + 0.5) * 38 - 7
      if ((Math.abs(x) < 196 && z > -166) || x * x + z * z > 532 ** 2) continue
      const waterfront = z > 164
      const zone = rnd()
      if (zone < 0.103 && z > -200) {
        k.plane(x, 0.031, z, 39.638, 26.676, 0x263d37, 'solid', 0, -P)
        trees(k, rnd, x - 17, z - 10, 8)
        trees(k, rnd, x - 17, z + 9, 8)
        continue
      }
      const split = zone < 0.413
      const style = Math.floor(rnd(0, 4))
      const maxHeight = waterfront ? rnd(12, 42) : rnd(21, rnd() < 0.076 ? 169 : 76)
      for (let j = 0; j < (split ? 2 : 1); j++) {
        const u = x + (split ? (j - 0.5) * 21.32 : 0) + rnd(-1.08, 1.08)
        const v = z + rnd(-1.126, 1.126)
        const w = split ? rnd(12.7, 17.63) : rnd(21.681, 39.12),
          d = rnd(16.42, 27.193)
        if (!free(u, v, w, d)) continue
        building(k, rnd, u, v, w, d, maxHeight * (j === 0 ? 1 : rnd(0.694, 1.182)), style)
      }
      if (z > 126 || zone > 0.701) trees(k, rnd, x - 17.26, z + 13.778, 8)
    }
  for (const s of sides) {
    crossing(k, s)
    // Tree-lined edge of the creek and low marina pavilions.
    for (let n = 0; n < 9; n++) {
      const z = 24.34 * n
      trees(k, rnd, s * 198.5, z, 5, P)
      if (n > 6) continue
      const x = s * 179.721
      if (free(x, z, 18.697, 17.47)) building(k, rnd, x, z, 18.697, 17.47, rnd(9.181, 30.564), n % 4)
    }
    for (let j = 0; j < 8; j++) {
      const x = s * (217 + j * 37.09)
      const smooth = Math.min(1, Math.max(0, (Math.abs(x) - 212) / 140))
      const coast = 269.96 + smooth * smooth * (3 - 2 * smooth) * (48 + 21 * sin(x * 0.036))
      const h = rnd(7.738, 17.478),
        z = coast - 24.79
      if (z > 265 && free(x, z, 22.286, 15.714)) building(k, rnd, x, z, 22.286, 15.714, h, j % 4)
      trees(k, rnd, x - 14, coast - 13.227, 7)
      for (let i = -2; i <= 2; i++) {
        const u = x + i * 7.362
        k.box(u, 2.226, coast - 8.618, 0.079, 4.541, 0.073, metal)
        k.box(u, 4.508, coast - 8.618, 0.21, 0.162, 0.519, 0xffdf9a, 'light')
      }
    }
  }
  const panorama = k.build(scene)
  panorama.name = '海湾沿岸 • Shore districts'
  return panorama
}

function island(k, rnd, cx, cz, w, d, h, tilt) {
  const layers = [],
    segments = 45
  for (let j = 0; j <= 8; j++) {
    const r = Math.max(0.0001, j / 8),
      row = []
    for (let i = 0; i < segments; i++) {
      const a = (TAU * i) / segments
      const ripple = 0.07 * sin(a * 4 + cx) + 0.062 * cos(a * 7 + cz)
      const u = r * (1 + ripple) * w * cos(a),
        v = r * (1 + ripple) * d * sin(a)
      const y = h * (1 - r ** 1.581) * (0.868 + 0.132 * sin(u * 0.149 + v * 0.126) + rnd(-0.057, 0.083)) - 1.25
      row.push([cx + u * cos(tilt) + v * sin(tilt), y, cz - u * sin(tilt) + v * cos(tilt)])
    }
    row.push(row[0])
    layers.push(row)
  }
  surface(k, layers.slice(0, 8), 0x293e44)
  surface(k, layers.slice(7), 0x464e4d)
}
export function portHills(k, rnd) {
  // Staggered headlands are modelled in 3-D to keep their silhouette and
  // shoreline connected at the highest point of the ride.
  island(k, rnd, 4, 567, 218, 46, 25, 0.067)
  for (const s of sides) {
    island(k, rnd, s * 186, 532, 139, 52, 35, s * 0.059)
    island(k, rnd, s * 343, 489, 133, 68, 46, s * 0.236)
    island(k, rnd, s * 491, 429, 103, 71, 23, s * 0.449)
    k.box(237 * s, 0.227, 466, 341, 1.766, 59.564, 0x48505a)
    for (let i = 0; i < 32; i++) {
      const x = (81 + i * 9.787) * s,
        z = 458 + rnd(-3.61, 6.87)
      const h = rnd(3.171, 7.364)
      k.box(x, 1 + h * 0.5, z, 8.795, h, rnd(11.991, 19.617), i % 3 === 1 ? 0x5e6875 : 0x545050)
      if (i % 3 === 1) k.plane(x, h + 1.277, z - 6.064, 5.441, 0.249, 0xffce86, 'light', pi)
    }
    for (let i = 0; i < 18; i++) {
      const x = (93 + i * 13.733) * s
      k.box(x, 5.233, 476, 0.119, 9.663, 0.102, metal)
      k.box(x, 10.048, 476, 1.741, 0.386, 0.424, 0xf7cf9e, 'light')
      k.plane(x, 10.13, 475.611, 6.815, 4.923, 0xa87941, 'glow')
    }
  }
}

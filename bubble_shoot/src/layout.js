// Map data is shared by the renderer, navigation, projectile tests and radar.
import { p } from './art.js'
import { campaigns } from './campaigns.js'
export const BX = 28,
  BZ = 24,
  DECK = BX - 6
export function terrain(x, z) {
  const a = Math.abs(z)
  return Math.abs(x) > DECK && a < 12 ? Math.min(2, (12 - a) / 3) : 0
}
const layouts = [
  {
    index: 0,
    gates: [
      [-19, -16],
      [19, 16],
    ],
    stars: [
      [6, 13],
      [19, 20],
      [-16.45, -12.08],
    ],
    zone: [-17.75, -3.5],
    pads: [
      [-13, -12],
      [13, -12],
      [-13, 12],
      [13, 12],
    ],
    springs: [
      [-7.83, 0],
      [7.83, 0],
    ],
    walls: [
      [-6.35, -7.75, 4.2, 1.68, 1.45, p.teal],
      [6.35, 7.75, 4.2, 1.68, 1.45, p.teal],
      [7.25, -6.5, 2.05, 2.15, 2.48, p.orange],
      [-7.25, 6.5, 2.05, 2.15, 2.48, p.orange],
      [11.1, 0.1, 1.63, 4.56, 1.48, p.blue],
      [-11.1, -0.1, 1.63, 4.56, 1.48, p.blue],
      [-3.85, 1, 1.52, 3.15, 1.23, 0xff625d],
      [3.85, -1, 1.52, 3.15, 1.23, 0xff625d],
      [3.2, -13.15, 3.57, 1.65, 1.37, 0x20b8f7],
      [-3.2, 13.15, 3.57, 1.65, 1.37, 0x20b8f7],
    ],
    stacks: [],
    columns: [],
    first: [
      [0, -0.17],
      [-4.71, -4.7],
      [6, 1.2],
    ],
  },
  {
    // Two cake stands guard an open midway. Offset the outer stalls so
    // each flank has both a long sightline and a sheltered approach.
    index: 1,
    gates: [
      [-19, 14],
      [19, -14],
    ],
    stars: [
      [-4, 14.8],
      [-19.8, 19],
      [14.53, -4.68],
    ],
    zone: [0, -16.9],
    pads: [
      [-12.5, -7.5],
      [12.5, -7.5],
      [-12.5, 7.5],
      [12.5, 7.5],
    ],
    springs: [
      [0, -4.65],
      [0, 4.65],
      [-12.8, 0],
      [12.8, 0],
    ],
    walls: [
      [-5.48, -3.36, 4.76, 1.35, 1.53, 0xec80cc],
      [5.48, 3.36, 4.76, 1.35, 1.53, 0x6ac9ff],
      [-6.72, 2.3, 1.54, 3.83, 1.25, 0x6ac9ff],
      [6.72, -2.3, 1.54, 3.83, 1.25, 0xec80cc],
      [9.24, -9.67, 1.48, 4.26, 1.35, 0xff8744],
      [-9.24, 9.67, 1.48, 4.26, 1.35, 0xff8744],
      [-10.81, -12.76, 5.58, 1.55, 1.36, 0x60d7bd],
      [10.81, 12.76, 5.58, 1.55, 1.36, 0x60d7bd],
    ],
    stacks: [],
    columns: [],
    first: [
      [0, 0.16],
      [-5.3, 5.67],
      [6.3, 6.33],
    ],
  },
  {
    // The reactor is open down the centre. Side launch pads lead over
    // the battery stacks, with a second crossing behind the blast doors.
    index: 2,
    gates: [
      [-18, -7],
      [18, 7],
    ],
    stars: [
      [9.2, 5.5],
      [18, 13.1],
      [-19, -13],
    ],
    zone: [17.75, -1.5],
    pads: [
      [-12.45, -12.6],
      [12.45, -12.6],
      [-12.45, 12.6],
      [12.45, 12.6],
    ],
    springs: [
      [-4.9, 7.62],
      [4.9, -7.62],
      [-11.65, -1],
      [11.65, 1],
    ],
    walls: [
      [-5.84, -7.78, 4.46, 1.54, 1.52, 0x22ccff],
      [5.84, 7.78, 4.46, 1.54, 1.52, 0xff9f32],
      [-8.52, 0, 1.43, 5.26, 2.45, 0xff9940],
      [8.52, 0, 1.43, 5.26, 2.45, 0x36ddff],
      [-12.52, 7.53, 4.08, 1.68, 1.28, 0x22ccff],
      [12.52, -7.53, 4.08, 1.68, 1.28, 0xff9445],
      [-4.72, 13.24, 4.06, 1.38, 1.6, 0xa982ff],
      [4.72, -13.24, 4.06, 1.38, 1.6, 0xa982ff],
    ],
    stacks: [
      [-3.66, 1.54, 1.5, 0x44d8ff],
      [3.66, -1.54, 1.5, 0xffac38],
      [4.22, 3.63, 1.19, 0xffae42],
      [-4.22, -3.63, 1.19, 0x44d8ff],
      [-9.84, -10.22, 2.26, 0xa579ff],
      [9.84, 10.22, 2.26, 0xa579ff],
    ],
    columns: [],
    first: [
      [0, -0.22],
      [-6.04, 3.9],
      [6.02, 4.5],
    ],
  },
  {
    // Red lacquer screens break the bridges into offset courtyards.
    index: 3,
    gates: [
      [-12, -19],
      [12, 19],
    ],
    stars: [
      [-6, 13.3],
      [6, 19.6],
      [-16.29, -16.08],
    ],
    zone: [18.25, 13.5],
    pads: [
      [-14, -11],
      [14, -11],
      [-14, 11],
      [14, 11],
    ],
    springs: [
      [-8.6, -0.7],
      [8.6, 0.7],
      [-18.4, 5.1],
      [18.4, -5.1],
    ],
    walls: [
      [-6.49, -5.78, 5.13, 1.57, 1.46, 0x2fadad],
      [6.49, 5.78, 5.13, 1.57, 1.46, 0x2fadad],
      [5.48, -4.73, 1.78, 3.8, 2.5, 0xf15338],
      [-5.48, 4.73, 1.78, 3.8, 2.5, 0xf15338],
      [-11.94, 0.46, 1.45, 5.7, 1.22, 0xffaf32],
      [11.94, -0.46, 1.45, 5.7, 1.22, 0xffaf32],
      [-7.82, -12.49, 3.68, 1.74, 1.49, 0xe65a40],
      [7.82, 12.49, 3.68, 1.74, 1.49, 0xe65a40],
      [-10.31, 8.71, 1.98, 3.83, 1.43, 0x298eae],
      [10.31, -8.71, 1.98, 3.83, 1.43, 0x298eae],
    ],
    stacks: [
      [-4.12, 0.2, 1.56, 0xee9953],
      [4.12, -0.2, 1.56, 0xee9953],
    ],
    columns: [],
    first: [
      [0, -0.06],
      [-6.5, -2.9],
      [6.9, 2.1],
    ],
  },
  {
    // A pair of offset ice forts facing a broad skating rink.
    index: 4,
    gates: [
      [-19.2, 18.3],
      [19.2, -18.3],
    ],
    stars: [
      [-9, 11.44],
      [-12.21, 20.85],
      [14.56, -16.9],
    ],
    zone: [0, 18.71],
    pads: [
      [-13.87, -11.46],
      [13.87, -11.46],
      [-13.87, 11.46],
      [13.87, 11.46],
    ],
    springs: [
      [-4.35, 7.24],
      [4.35, -7.24],
      [-18.06, -1.32],
      [18.06, 1.32],
    ],
    walls: [
      [-7.74, 1.12, 5.38, 1.69, 1.51, 0x3083fa],
      [7.74, -1.12, 5.38, 1.69, 1.51, 0xfe5857],
      [-8.09, -6.98, 1.91, 5.24, 2.36, 0x3391ea],
      [8.09, 6.98, 1.91, 5.24, 2.36, 0xf75d65],
      [12.36, -5.23, 4.78, 1.54, 1.37, 0x1063d8],
      [-12.36, 5.23, 4.78, 1.54, 1.37, 0xe94055],
      [4.62, -12.64, 3.7, 1.52, 1.65, 0xfc4658],
      [-4.62, 12.64, 3.7, 1.52, 1.65, 0x246ceb],
      [11.87, 16.83, 5.62, 1.48, 1.51, 0x3073f8],
      [-11.87, -16.83, 5.62, 1.48, 1.51, 0xeb3a51],
      [18.81, -7.72, 1.59, 5.48, 1.42, 0x0ac4b9],
      [-18.81, 7.72, 1.59, 5.48, 1.42, 0x0ac4b9],
      [17.98, 9.44, 2.7, 1.6, 1.64, 0x3596fe],
      [-17.98, -9.44, 2.7, 1.6, 1.64, 0xee4b47],
    ],
    stacks: [
      [-4.08, -2.08, 1.37, 0x4188ff],
      [4.08, 2.08, 1.37, 0xf4605c],
      [-13.83, 0.32, 2.29, 0x6340e9],
      [13.83, -0.32, 2.29, 0x6340e9],
      [-9.32, 16.72, 1.39, 0xff675d],
      [9.32, -16.72, 1.39, 0x5695ff],
      [-3.8, -16.3, 1.66, 0x28beb9],
      [3.8, 16.3, 1.66, 0x28beb9],
    ],
    columns: [],
    first: [
      [0, 0.12],
      [-6.44, 4.34],
      [5.14, 6.79],
    ],
  },
]
for (let s of [-1, 1]) {
  // Playable outer routes. Each map has its own approach to high ground.
  layouts[0].walls.push(
    [s * 17.92, -8.22 * s, 1.67, 5.43, 1.47, p.rose],
    [s * 9.84, 17.56 * s, 5.89, 1.64, 1.31, p.blue],
    [-s * 8.76, 18.61 * s, 4.93, 1.65, 1.77, p.teal]
  )
  layouts[0].stacks.push([s * 18.2, 8.3 * s, 2.12, p.orange], [-s * 2.95, 19.64 * s, 1.36, p.yellow])
  layouts[0].springs.push([18.48 * s, -1.59 * s], [2.48 * s, 18.61 * s])
  layouts[1].walls.push(
    [17.6 * s, 8.8 * s, 3.89, 1.64, 1.47, 0xad71ef],
    [8.38 * s, 18.67 * s, 1.7, 4.75, 1.52, 0xff7286],
    [-9.81 * s, 17.5 * s, 4.41, 1.61, 1.28, 0x63d2cd],
    [-18.46 * s, 1.29 * s, 1.69, 4.15, 1.28, 0xf5a550]
  )
  layouts[1].stacks.push([-17.4 * s, 7.18 * s, 2.58, 0x6ad9db], [14.8 * s, 17.9 * s, 1.42, 0xff818d])
  layouts[1].springs.push([18.25 * s, -10 * s])
  layouts[2].walls.push(
    [16.39 * s, 16.82 * s, 4.56, 1.6, 1.49, 0x67e7fe],
    [-9.28 * s, 16.76 * s, 1.7, 5.62, 1.55, 0xa48aff],
    [-17.1 * s, 9.45 * s, 1.78, 5.24, 1.41, 0xff9a33],
    [4.17 * s, 18.83 * s, 5.17, 1.65, 1.29, 0x2bdcfd]
  )
  layouts[2].stacks.push([-18.15 * s, 17.48 * s, 2.12, 0xaa7aff], [18.81 * s, 3.02 * s, 1.59, 0xff9232])
  layouts[2].springs.push([-2.26 * s, 18.89 * s])
  layouts[3].walls.push(
    [18.62 * s, 5.29 * s, 4.28, 1.48, 1.64, 0xd9473b],
    [-18.69 * s, 11.78 * s, 1.48, 4.1, 1.29, 0x309cac],
    [-6.97 * s, 18.33 * s, 5.29, 1.56, 1.58, 0x2f9d9b],
    [1.9 * s, 15.99 * s, 1.58, 4.71, 1.19, 0xe8573a]
  )
  layouts[3].stacks.push([18.91 * s, -1.01 * s, 2.19, 0xf85549], [18.78 * s, 18.14 * s, 1.41, 0x2fb3ac])
  layouts[4].columns.push([26.61 * s, 0, 1.46, 1.28, 3.75, 2])
  layouts[3].columns.push([26.84 * s, 0, 1.36, 1.36, 3.52, 2])

  layouts[0].stacks.push(
    [s * 9.05, -5.95 * s, 1.32, p.yellow],
    [s * 12.6, 7.6 * s, 1.31, p.rose],
    [s * 13.93, 6.56 * s, 1.72, p.teal]
  )
  layouts[0].columns.push([(BX - 1.37) * s, -0.75 * s, 0.47, 0.47, 3.64, 2])
  layouts[2].columns.push([(BX - 1.35) * s, 0, 1.22, 2, 3.2, 2])
  layouts[1].stacks.push(
    [9.72 * s, 0.21 * s, 2.53, 0xa479ff],
    [5.42 * s, 10.81 * s, 2.28, 0x3fe4c4],
    [-5.65 * s, 10.9 * s, 1.25, 0xff9d52]
  )
  for (let j of [-1, 1]) {
    layouts[4].columns.push([26.63 * s, 22.34 * j, 1.68, 1.68, 4.54, 0])
    layouts[3].columns.push([26.82 * s, 22.47 * j, 1.79, 1.79, 4.6, 0])
    layouts[0].columns.push([(BX - 1) * s, (BZ - 2) * j, 1.7, 1.7, 5, 0])
    layouts[2].columns.push([(BX - 1.3) * s, (BZ - 1.51) * j, 1.88, 1.93, 4.53, 0])
    layouts[1].columns.push([(BX - 1.01) * s, (BZ - 2.41) * j, 1.69, 1.69, 4.61, 0])
  }
}
for (const map of layouts) {
  map.name = campaigns[map.index].name
  map.obstructions = []
  function block(x, z, w, d, h, base = 0) {
    map.obstructions.push({
      x,
      z,
      w,
      d,
      h: h + base,
      base,
      l: x - w / 2,
      r: x + w / 2,
      b: z - d / 2,
      f: z + d / 2,
    })
  }
  for (const [x, z, w, d, h] of map.walls) block(x, z, w, d, h)
  for (const [x, z, h] of map.stacks) block(x, z, 1.55, 1.55, h)
  for (const args of map.columns) block(...args)
  // Ground enemies may run up the ramps but cannot scale a platform's side.
  map.navBlocks = map.obstructions.slice()
  for (const s of [-1, 1])
    map.navBlocks.push({
      l: s * DECK - 0.02,
      r: s * DECK + 0.02,
      b: -11.36,
      f: 11.36,
      h: Infinity,
    })
}
export let current = layouts[0],
  obstructions = current.obstructions,
  pads = current.pads,
  springs = current.springs
export const mapNames = layouts.map((m) => m.name)
export function selectLayout(i) {
  current = layouts[i] || layouts[0]
  obstructions = current.obstructions
  pads = current.pads
  springs = current.springs
}

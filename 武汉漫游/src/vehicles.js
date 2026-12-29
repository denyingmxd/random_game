import * as T from 'three'
import {CycleRig}from './cycle-rig.js'
import {launch}from './launch.js'
import { TransitBody } from './citybus.js'
import { Batch, M, tint } from './mesh.js'
import { sin, cos, hypot, min, max, abs, PI, TAU, clamp, mix } from './geo.js'
const tyre = 0x1e2528,
  dark = 0x293235,
  rim = 0xcfd5d6,
  pane = 0x182e3b,
  red = 0xdf2d19,
  orange = 0xffa522,
  navy = 0x193357,
  ivory = 0xf7f5ed,
  cyan = 0x53cfe7,
  yellow = 0xffc42c
const lamp = 0xfaf4e4,
  stop = 0xff2317
function ring(z, w, h, y, n = 12) {
  return Array.from({ length: n }, (_, i) => {
    let a = (i * TAU) / n
    return [w * cos(a), y + h * sin(a), z]
  })
}
function axle(b, x, y, z, h, r, detail) {
  const step = detail ? 18 : 8,
    dir = Math.sign(x)
  const a = [x - dir * h * 0.45, y, z],
    c = [x + dir * h * 0.54, y, z]
  b.beam(a, c, r, tyre, step)
  for (let j = 0; j < step; j++) {
    const u = (j * TAU) / step,
      v = ((j + 1) * TAU) / step,
      cx = c[0]
    b.tri(c, [cx, y + r * cos(u), z + r * sin(u)], [cx, y + r * cos(v), z + r * sin(v)], tyre)
    const m = r * (detail ? 0.68 : 0.55)
    b.tri(
      [cx + dir * 0.004, y, z],
      [cx + dir * 0.004, y + m * cos(u), z + m * sin(u)],
      [cx + dir * 0.004, y + m * cos(v), z + m * sin(v)],
      detail ? 0x4c555e : rim,
      21,
    )
  }
  if (!detail) return
  for (let j = 0; j < 10; j++) {
    let u = (j * TAU) / 10
    b.beam(
      [c[0] + dir * 0.008, y, z],
      [c[0] + dir * 0.008, y + r * cos(u) * 0.691, z + r * sin(u) * 0.691],
      0.021,
      0xd8dee3,
      4,
      21,
    )
  }
  b.torus(c[0] + dir * 0.009, y, z, r * 0.695, 0.017, 0xc0cbd6, 20, 21, 2)
}
export function sedan(sg, col = 0xef6b28, high = true, taxi = false) {
  let b = new Batch()
  // Tapered bumper, sill, shoulder and flowing roof sections, nose toward -Z.
  const base = (w, h, k, a, c) => [
    [-w * 0.81, h, a],
    [-w, h, a + k],
    [-w, h, c - k],
    [-w * 0.86, h, c],
    [w * 0.86, h, c],
    [w, h, c - k],
    [w, h, a + k],
    [w * 0.81, h, a],
  ]
  b.loft(
    [
      base(0.85, 0.19, 0.18, -2.21, 2.17),
      base(0.925, 0.33, 0.23, -2.27, 2.26),
      base(0.946, 0.684, 0.245, -2.29, 2.28),
      base(0.91, 0.845, 0.212, -2.22, 2.23),
      base(0.845, 0.941, 0.15, -1.221, 1.995),
    ],
    (k) => [dark, col, col, col][k],
    21,
  )
  b.loft([base(0.841, 0.926, 0.144, -1.206, 1.812), base(0.715, 1.404, 0.146, -0.467, 1.011)], pane, 19)
  b.loft([base(0.723, 1.393, 0.148, -0.474, 1.021), base(0.667, 1.463, 0.178, -0.366, 0.937)], col, 21)
  b.box(0, 0.378, -2.254, 1.153, 0.19, 0.115, tyre)
  b.box(0, 0.453, 2.26, 1.54, 0.127, 0.062, dark)
  b.box(0, 0.694, 2.249, 1.622, 0.121, 0.076, 0x751810)
  b.box(0, 0.696, 2.298, 1.592, 0.034, 0.025, stop, 27)
  for (let s of [-1, 1]) {
    for (let z of [1.405, -1.418]) axle(b, s * 0.872, 0.336, z, 0.235, 0.333, high)
    b.box(s * 0.638, 0.733, -2.241, 0.405, 0.131, 0.083, lamp, 25, 0.178 * s)
    b.box(s * 0.636, 0.732, 2.245, 0.4, 0.111, 0.076, stop, 27, -0.172 * s)
    b.box(s * 0.915, 0.918, -0.813, 0.218, 0.108, 0.194, col, 21)
    b.beam([s * 0.827, 0.921, -1.147], [s * 0.694, 1.418, -0.407], 0.052, col, 4, 21)
    b.beam([s * 0.848, 0.926, 0.316], [s * 0.704, 1.412, 0.311], 0.055, dark)
    b.beam([s * 0.81, 0.934, 1.72], [s * 0.691, 1.423, 0.913], 0.097, col, 4, 21)
    if (high) {
      b.box(s * 0.954, 0.796, 0.165, 0.034, 0.047, 0.188, rim, 21)
      b.box(s * 0.955, 0.796, 1.068, 0.034, 0.047, 0.188, rim, 21)
      b.box(s * 0.941, 0.438, 0.026, 0.055, 0.039, 2.06, dark)
      b.box(s * 0.947, 0.599, 0.316, 0.012, 0.487, 0.014, 0x712e22)
      b.box(s * 0.914, 0.915, 0.196, 0.025, 0.028, 2.228, rim, 21)
      b.box(s * 0.73, 0.379, 2.239, 0.226, 0.047, 0.049, stop, 20)
      b.box(s * 0.595, 0.234, 2.272, 0.203, 0.11, 0.151, rim, 21)
      b.box(s * 0.595, 0.237, 2.355, 0.153, 0.069, 0.06, tyre)
      b.box(s * 0.637, 0.743, 2.296, 0.316, 0.022, 0.031, 0xffc3aa, 27)
      b.box(s * 0.819, 0.753, 2.227, 0.088, 0.166, 0.06, stop, 27)
      b.box(s * 0.908, 0.75, 1.987, 0.072, 0.094, 0.286, red, 27)
      b.box(s * 0.829, 0.747, -2.154, 0.098, 0.104, 0.114, orange, 27)
      for (let z of [1.405, -1.418]) b.torus(s * 0.944, 0.34, z, 0.37, 0.027, 0x343332, 13, 0, 2, 0, PI)
    }
    if (taxi) b.box(s * 0.948, 0.655, 0, 0.048, 0.196, 1.931, 0xefeae2)
  }
  if (high) {
    const plate = sg.get('鄂A · WH027', '#165aab', '#ffffff')
    for (let s of [-1, 1]) {
      b.box(0, 0.464, s * 2.301, 0.534, 0.167, 0.036, 0xcbd4d0)
      b.wall(0, 0.463, s * 2.324, 0.492, 0.139, 0xffffff, 13, s > 0 ? 0 : PI, plate)
    }
    b.box(0, 0.856, 2.184, 1.72, 0.043, 0.174, col, 21)
    b.box(0, 1.47, 0.283, 1.15, 0.014, 1.012, 0x20333d, 19)
    b.box(0, 1.366, 1.117, 0.51, 0.028, 0.04, red, 27)
    b.ball(0, 0.746, 2.312, 0.084, 0.038, 0.017, rim, 8, 4, 21)
  }
  if (taxi) b.box(0, 1.573, 0.1, 0.58, 0.23, 0.29, 0xffef9a, 27)
  return b
}
export function bus(sg, col = 0x1d956c, destination = '  过 江 专 线  ') {
  const b = new Batch()
  b.box(0, 1.012, 0, 2.41, 1.48, 10.62, ivory)
  b.box(0, 0.724, 0, 2.459, 0.73, 10.67, col)
  b.box(0, 2.169, 0, 2.394, 1.212, 10.738, pane, 19)
  b.box(0, 2.892, 0, 2.407, 0.27, 10.68, ivory)
  b.box(0, 3.16, 0.558, 1.695, 0.292, 4.51, 0xc9d2ce)
  for (let s of [-1, 1]) {
    for (let i = -4; i <= 4; i++) b.box(s * 1.204, 2.16, i * 1.21, 0.048, 1.23, 0.063, dark)
    for (let z of [3.31, -3.49]) axle(b, s * 1.154, 0.442, z, 0.255, 0.459, false)
    b.box(s * 1.22, 1.336, 0, 0.038, 0.094, 10.621, col)
    b.box(s * 0.914, 0.906, -5.356, 0.345, 0.175, 0.077, lamp, 25)
    b.box(s * 0.983, 0.949, 5.36, 0.188, 0.468, 0.085, stop, 27)
    b.wall(
      0,
      2.534,
      5.382 * s,
      1.53,
      0.368,
      0xffffff,
      13,
      s === 1 ? 0 : PI,
      sg.get(destination, '#18271d', '#ffdb65'),
    )
  }
  for (let z of [-4.28, 1.62]) {
    b.box(1.24, 1.543, z, 0.045, 2.275, 1.327, pane, 19)
    b.box(1.28, 1.532, z, 0.04, 2.259, 0.066, dark)
  }
  return b
}
// A continuous ribbon of windows and a tapered power car, viewed from the embankment.
export function metroCar(front=false,paint=0x00609a){
  const b=new Batch()
  const section=z=>[[-1.18,.46,z],[1.18,.46,z],[1.41,1.16,z],[1.41,3.62,z],[1.25,3.98,z],[.77,4.13,z],[-.77,4.13,z],[-1.25,3.98,z],[-1.41,3.62,z],[-1.41,1.16,z]]
  b.loft([section(front?-8.82:-9.22),section(9.22)],0xeff2ee,M.METAL)
  for(let j of [-1,1]){
    b.box(j*1.42,1.36,0,.054,.44,18.11,paint)
    b.box(j*1.42,3.51,0,.048,.131,18.11,paint)
    for(let i=-2;i<=2;i++)b.box(j*1.435,2.58,i*3.96,.054,1.13,2.09,0x273d51,M.PANE)
    for(let z of [-5.94,-1.98,1.98,5.94]){
      b.box(j*1.44,2.28,z,.05,2.23,1.6,0x9aadb8)
      b.box(j*1.47,2.28,z,.033,2.14,1.5,0xcbdae0)
      for(let d of [-1,1])b.box(j*1.491,2.59,z+d*.348,.019,1.08,.557,0x273d51,M.PANE)
      b.box(j*1.486,2.28,z,.024,2.14,.034,0x5c7076)
    }
    b.box(0,4.18,5.23*j,2.16,.29,3.92,0xb1bdc2)
    b.box(0,.477,6.37*j,2.22,.59,2.5,0x242b32)
  }
  b.box(0,2.27,9.31,2.17,2.86,.32,0x384042)
  if(front){
    b.box(0,2.08,-9.01,2.74,3.29,.5,paint)
    b.box(0,2.88,-9.294,2.5,1.68,.135,0x112637,19)
    b.box(0,3.49,-9.383,.96,.123,.048,0xffbf41,25)
    b.box(0,1.24,-9.31,2.7,.42,.23,0xdbe9ec)
    for(let i of [-1,1])b.box(i*1.02,1.69,-9.346,.38,.172,.098,0xffebc5,25)
  }
  return b
}
export function highSpeed(head = false) {
  const b = new Batch(), nose = head ? -4.95 : -12.3, length = 12.31 - nose
  const section = (z,w=1.69,h=3.92,base=.46) => [
    [w,base+.33,z],[w,h-.59,z],[w*.91,h-.19,z],[w*.71,h-.05,z],[0,h,z],
    [-w*.71,h-.05,z],[-w*.91,h-.19,z],[-w,h-.59,z],[-w,base+.33,z],[-w*.83,base,z],[w*.83,base,z]
  ]
  const rows=head ? [section(-12.38,.43,1.5,1.01),section(-11.55,1,1.94,.69),
    section(-9.91,1.37,2.35,.57),section(-8.54,1.53,3.01,.45),section(-6.91,1.62,3.76)] : []
  b.loft([...rows,section(nose),section(12.31)],0xeff2ed,M.METAL)
  if (head) {
    b.face([-1.16,2.35,-9.94],[1.16,2.35,-9.94],[1.11,3.77,-6.94],[-1.11,3.77,-6.94],pane,M.CARGLASS)
    b.beam([0,2.38,-9.963],[0,3.8,-6.942],.037,dark)
    for(let d of [-1,1]) {
      b.face([d*1.168,2.34,-9.94],[d*1.53,2.21,-8.58],[d*1.652,3.13,-6.22],[d*1.112,3.77,-6.94],pane,M.CARGLASS)
      b.beam([d*.89,1.61,-11.68],[d*1.35,1.87,-10.14],.114,0xfffaca,6,M.LAMP)
      b.beam([d*1.45,1.61,-9.86],[d*1.682,1.17,-4.98],.112,0x2f86c6)
    }
  }
  for(let d of [-1,1]){
    b.box(d*1.698,2.55,(nose+12.31)*.5,.042,1.07,length,0x173755)
    b.box(d*1.698,1.19,(nose+12.31)*.5,.046,.222,length,0x26649a)
    for(let j=nose+.75;j<11.96;j+=1.614)
      b.box(d*1.725,2.54,j,.04,.83,1.264,0x546979,M.PANE)
    for(let v of head?[10.6]:[-10.6,10.6]){
      b.box(d*1.742,2.27,v,.045,2.15,1.11,0x8c9699)
      b.box(d*1.777,2.27,v,.042,2.05,1.01,ivory)
      b.box(d*1.802,2.56,v,.034,.82,.68,pane,M.CARGLASS)
    }
  }
  b.box(0,2.03,12.48,2.98,3.14,.46,0x505858)
  b.box(0,.62,0,2.99,.59,head?18:24,0x57616c)
  for (let z of [-7.58,7.58]) b.box(0,.37,z,2.82,.61,3.24,0x222b2f)
  if (!head) b.box(0,3.979,2.5,2.35,.213,3.543,0xa0acaf)
  return b
}
export function train() {
  const b = new Batch()
  b.box(0, 2.157, 0, 3.08, 3.107, 21.82, 0x507a54, 21)
  b.box(0, 3.818, 0, 2.912, 0.321, 21.819, 0xc9c4b8)
  b.box(0, 0.69, 0, 2.5, 0.63, 21.4, 0x343a38)
  for (let s of [-1, 1]) {
    for (let i = -6; i <= 6; i++) b.box(s * 1.55, 2.41, i * 1.565, 0.054, 0.921, 1.201, 0x314754, 19)
    for (let i of [1.65, 3.26]) b.box(s * 1.561, i, 0, 0.049, 0.113, 21.78, 0xffd46b)
    for (let i of [1, -1]) b.box(s * 1.57, 2, i * 10, 0.07, 2.5, 0.96, 0x405b40)
  }
  return b
}
function hull(b, len, w, y, dy, col) {
  const m = (k, z) => w * k * (z < 0 ? 0.92 : 1)
  const row = (a, y, u, k) => [
    [-m(a, -1) * 0.1, y, -len * 0.5 * u],
    [-m(a, -1) * 0.72, y, -len * 0.34 * u],
    [-w * a, y, -len * 0.18],
    [-w * a, y, len * 0.41],
    [-w * a * k, y, len * 0.5],
    [w * a * k, y, len * 0.5],
    [w * a, y, len * 0.41],
    [w * a, y, -len * 0.18],
    [m(a, -1) * 0.72, y, -len * 0.34 * u],
    [m(a, -1) * 0.1, y, -len * 0.5 * u],
  ]
  b.loft([row(0.71, y - dy, 0.867, 0.83), row(1, y, 1, 0.86)], col, 38)
}
export function yacht(sg) {
  const b = new Batch(),
    blue = 0x155889
  hull(b, 8.55, 1.685, 0.33, 1.259, blue)
  hull(b, 8.89, 1.752, 0.947, 0.647, ivory)
  hull(b, 8.96, 1.765, 1.003, 0.067, 0x34404a)
  b.box(0, 1.045, 0.92, 2.87, 0.138, 5.86, 0x996540)
  for (let j = -6; j <= 6; j++) b.box(j * 0.218, 1.121, 0.96, 0.202, 0.026, 5.69, 0xc48856)
  b.box(0, 1.332, 0.459, 2.692, 0.503, 3.69, ivory)
  b.box(0, 1.998, 0.31, 2.58, 0.872, 2.79, pane, 19)
  b.box(0, 2.491, 0.51, 2.957, 0.163, 3.841, ivory)
  b.box(0, 2.576, 0.51, 2.657, 0.086, 3.558, blue)
  b.cyl(0, 2.875, 0.68, 0.16, 0.521, rim)
  b.cyl(0, 3.14, 0.683, 0.47, 0.241, ivory)
  b.cyl(0, 3.73, 0.68, 0.028, 1.11, rim)
  b.box(0, 4.25, 0.679, 0.108, 0.132, 0.123, orange, 25)
  for (let s of [-1, 1]) {
    let pre
    for (let [i, j] of [
      [0.1, -4.18],
      [0.59, -3.01],
      [0.947, -1.69],
      [0.947, 0.41],
      [0.947, 1.97],
      [0.947, 3.49],
      [0.824, 4.196],
    ]) {
      const x = i * s * 1.75,
        u = [x, 1.496, j]
      b.beam([x, 0.97, j], u, 0.027, rim, 6, 21)
      if (pre) b.beam(pre, u, 0.043, rim, 6, 21)
      pre = u
    }
    b.box(s * 0.833, 1.432, 3.415, 0.99, 0.67, 0.377, ivory)
    b.box(s * 0.836, 1.368, 3.02, 0.996, 0.262, 0.671, 0x488eab)
    b.box(s * 1.281, 1.93, 0.639, 0.083, 1.17, 0.134, ivory)
    for (let i of [-1.044, 1.658]) b.box(s * 1.283, 2.013, i, 0.14, 0.923, 0.175, ivory)
    b.torus(s * 0.92, 1.562, 3.632, 0.302, 0.078, 0xff6722, 24, 0, 1)
    b.ball(s * 1.432, 2.408, -1.106, 0.069, 0.067, 0.071, s > 0 ? 0x2bf629 : 0xfc3621, 8, 4, 25)
  }
  b.wall(0, 0.692, 4.481, 1.43, 0.342, 0xffffff, 13, 0, sg.get('江 城 · 0 7', '#0b415b', '#e7fbff'))
  b.box(0, 1.84, 1.77, 1.03, 1.43, 0.14, ivory)
  b.wall(0, 2.02, 1.852, 0.866, 0.89, 0x1b3c4c, 19)
  return b
}
export function cruiser(sg, freight = false) {
  const b = new Batch()
  if (freight) {
    hull(b, 75, 6.85, 2.56, 4.5, 0x374e53)
    b.box(0, 3.09, 26.74, 11.43, 1.55, 13.31, ivory)
    b.box(0, 5.02, 26.74, 10.43, 2.6, 10.31, ivory, 10)
    b.box(0, 6.88, 25.5, 10.14, 1.32, 8.66, pane, 19)
    b.box(0, 7.68, 25.5, 10.91, 0.47, 8.91, ivory)
    for (let i = 0; i < 7; i++)
      for (let j = -1; j <= 1; j++) {
        const h = i === 0 ? 2.6 : (i + j) % 3 === 0 ? 4.97 : 2.6
        b.box(
          j * 3.42,
          2.62 + h * 0.5,
          (i - 4) * 6.4,
          3.35,
          h,
          6.27,
          [0x246680, 0x436451, 0xa15229, 0x904c3c, 0x187895][(i * 4 + j + 1) % 5],
        )
      }
    return b
  }
  hull(b, 38.9, 5.34, 0.79, 3.5, 0x9b3528)
  hull(b, 39.12, 5.39, 2.41, 1.71, ivory)
  for (let j = 0; j < 3; j++) {
    const y = 2.46 + j * 2.711,
      z = j ? 1.4 : 0,
      w = 8.26 - j * 0.521,
      d = 28.4 - j * 4.6
    b.box(0, y + 1.253, z, w, 2.517, d, 0x193a4b, 19)
    b.box(0, y + 2.541, z, w + 1.732, 0.443, d + 1.991, ivory)
    for (let s of [-1, 1]) {
      b.box(s * (w * 0.5 + 0.852), y + 2.48, z, 0.118, 0.126, d + 1.98, 0xffe2a1, 20)
      for (let v = -d / 2; v <= d / 2; v += 2.31)
        b.box(s * (w * 0.51), y + 1.324, v, 0.32, 2.42, 0.234, ivory)
      b.box(s * (w * 0.5 + 0.84), y + 0.66, z, 0.095, 0.095, d + 1.872, 0x94c9f1, 20)
    }
  }
  for (let s of [-1, 1]) {
    b.wall(
      5.424,
      1.67,
      1.8,
      5.735,
      1.269,
      0xffffff,
      13,
      -PI / 2,
      sg.get('两 江 游 览', '#ecefe9', '#0b3972', 'serif'),
    )
    b.cyl(s * 1.9, 11.45, 6.98, 1.021, 2.354, 0x22669b)
    b.cyl(s * 1.9, 12.25, 6.98, 1.03, 0.37, red)
  }
  b.cyl(0, 12.28, -4, 0.104, 4.6, rim)
  b.cyl(0, 14.65, -4, 0.384, 0.461, orange, 6, 25)
  return b
}

export function umbrella(col) {
  const b = new Batch(),
    shade = tint(col, 0.81),
    bar = 0x413a39
  b.beam([0.243, 1.031, -0.593], [0.121, 2.385, -0.166], 0.014, bar, 6, 21)
  b.ball(0.24, 1.091, -0.563, 0.026, 0.075, 0.027, bar, 6, 4)
  const centre = [0.126, 2.331, -0.194],
    n = 10
  const at = (a, r, h) => [centre[0] + r * cos(a), h + 0.046 * r * sin(a), centre[2] + r * sin(a)]
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n,
      d = TAU / n
    const root = at(a, 0.479, 2.206),
      tip = at(a, 0.764, 1.943)
    const mid = at(a + d * 0.5, 0.726, 1.988),
      edge = at(a + d, 0.764, 1.943)
    const next = at(a + d, 0.479, 2.206),
      c = i % 2 === 0 ? col : tint(col, 0.931)
    b.tri(centre, root, next, c)
    b.face(root, tip, mid, next, c)
    b.tri(mid, next, edge, tint(c, 0.941))
    b.beam(tip, mid, 0.012, shade, 4)
    b.beam(mid, edge, 0.012, shade, 4)
    b.beam(root, tip, 0.009, shade, 4)
  }
  b.ball(0.124, 2.357, -0.169, 0.033, 0.055, 0.033, bar, 5, 4)
  return b
}
function openTop(sg) {
  // Fictional double-decker. The upper front seats are open to the sky.
  const b = new Batch(),
    paint = 0xb82d24,
    ruby = 0x8b211b,
    brass = 0xf4c36b,
    cream = 0xffe5bc,
    seat = 0x25455b,
    skin = 0xe2ad87
  b.box(0, 1.017, 0, 2.46, 1.56, 10.552, paint, 21)
  b.box(0, 1.912, 0, 2.413, 1.34, 10.631, pane, 19)
  b.box(0, 2.628, 0, 2.48, 0.309, 10.69, paint, 21)
  b.box(0, 2.801, 0, 2.33, 0.111, 10.56, 0x9d7462, 23)
  b.box(0, 0.33, 0, 2.481, 0.145, 10.583, ruby, 21)
  for (let side of [-1, 1]) {
    for (let z of [3.24, -3.36]) axle(b, side * 1.166, 0.45, z, 0.226, 0.459, false)
    b.box(side * 1.208, 3.064, 0, 0.114, 0.832, 10.67, paint)
    b.box(side * 1.21, 3.585, 0, 0.095, 0.063, 10.69, brass, 21)
    b.box(side * 1.244, 1.171, 0, 0.067, 0.082, 10.622, brass, 21)
    b.box(side * 1.241, 2.517, 0, 0.074, 0.098, 10.667, cream)
    b.wall(
      side * 1.281,
      3.139,
      0,
      6.773,
      0.743,
      0xffffff,
      13,
      side === 1 ? -PI / 2 : PI / 2,
      sg.get('江 城 漫 游   W U H A N', '#ae271d', '#ffda91', 'serif'),
    )
    b.box(0, 0.461, 5.346 * side, 2.469, 0.148, 0.112, cream, 21)
    b.box(side * 1.083, 1.13, 5.334, 0.181, 0.492, 0.091, stop, 27)
    b.box(side * 0.924, 0.879, -5.319, 0.489, 0.216, 0.127, lamp, 25)
    b.box(0, 3.015, side * 5.3, 2.486, 0.719, 0.116, paint)
    for (let x of [-1.19, 0, 1.19]) b.cyl(x, 3.481, side * 5.291, 0.027, 0.598, rim, 6, 21)
    b.box(0, 3.028, side * 5.227, 2.352, 0.641, 0.034, ruby)
    b.box(0, 3.357, side * 5.218, 2.39, 0.048, 0.089, cream)
    for (let x of [-1, 1]) b.box(x * 0.73, 3.188, side * 5.193, 0.73, 0.142, 0.037, 0xd4552f)
    if (side === -1)
      b.wall(0, 3.208, -5.184, 0.672, 0.145, 0xffffff, 13, 0, sg.get('江城观光', '#922525', '#ffeac5'))
    b.box(0, 3.747, side * 5.302, 2.506, 0.051, 0.069, brass, 21)
    b.wall(
      0,
      3.017,
      side * 5.374,
      2.015,
      0.556,
      0xffffff,
      13,
      side === 1 ? 0 : PI,
      sg.get('三镇观光', '#782722', '#ffdca0', 'serif'),
    )
    b.wall(
      0,
      0.76,
      side * 5.313,
      0.58,
      0.148,
      0xffffff,
      13,
      side === 1 ? 0 : PI,
      sg.get('鄂 A · 漫 游', '#ecb851', '#382f1b', 'board'),
    )
    for (let n = -5; n <= 5; n++) {
      b.box(side * 1.211, 1.931, n * 1.037, 0.099, 1.34, 0.083, cream)
      if (n % 2 === 0) b.box(side * 1.138, 3.244, n * 1.175, 0.055, 0.855, 0.057, ivory, 21)
    }
    for (let j = 0; j < 8; j++) {
      const z = -3.07 + j * 1.063,
        x = side * 0.742
      b.box(x, 3.151, z, 0.732, 0.134, 0.577, seat)
      b.box(x, 3.456, z + 0.295, 0.735, 0.726, 0.133, seat)
      b.box(x, 3.768, z + 0.299, 0.763, 0.083, 0.141, 0x48829a)
      b.box(x, 2.994, z, 0.538, 0.328, 0.201, dark)
      if (j > 0 && (j * 7 + side + 1) % 5 > 1) {
        const shirt = [0x315574, 0xe8b64d, 0xdbc8ad, 0x8e2942][j % 4]
        b.cyl(x, 3.472, z, 0.178, 0.559, shirt, 7, 0, 0.222)
        b.ball(x, 3.91, z - 0.016, 0.124, 0.17, 0.136, skin, 9, 6)
        b.ball(x, 3.992, z + 0.027, 0.138, 0.135, 0.143, j % 2 ? 0x242226 : 0x583b28, 9, 6)
        for (let k of [-1, 1]) {
          b.ball(x + k * 0.121, 3.913, z - 0.018, 0.023, 0.036, 0.032, skin, 6, 4)
          b.box(x + k * 0.053, 3.919, z - 0.139, 0.024, 0.015, 0.016, 0x2d2731)
        }
        b.box(x, 3.853, z - 0.14, 0.05, 0.009, 0.011, 0xb06861)
        b.ball(x, 3.889, z - 0.148, 0.016, 0.023, 0.017, skin, 6, 5)
        for (let a of [-1, 1]) {
          b.beam([x + a * 0.157, 3.65, z], [x + a * 0.244, 3.415, z - 0.198], 0.078, shirt, 6)
          b.beam([x + a * 0.244, 3.415, z - 0.198], [x + a * 0.12, 3.373, z - 0.31], 0.057, skin, 6)
          b.beam([x + a * 0.098, 3.308, z], [x + a * 0.098, 3.312, z - 0.42], 0.083, dark, 6)
          b.beam([x + a * 0.098, 3.312, z - 0.42], [x + a * 0.098, 2.917, z - 0.43], 0.073, dark, 6)
        }
      }
    }
  }
  b.wall(
    0,
    2.271,
    -5.357,
    2.03,
    0.321,
    0xffffff,
    13,
    PI,
    sg.get('  双 层 旅 游 巴 士  ', '#172834', '#ffcd79'),
  )
  for (let z of [2.38, -4.134]) b.box(1.241, 1.494, z, 0.046, 2.12, 1.32, pane, 19)
  return b
}
function passengerBoat(sg) {
  const b = cruiser(sg),
    cream = 0xf6f2e2
  // A low railing on the open deck keeps the horizon visible from the bow.
  for (let i = 0; i < 15; i++) b.box((i - 7) * 0.569, 10.748, 1.377, 0.549, 0.049, 20.49, 0xb88459)
  for (let side of [-1, 1]) {
    for (let j = 0; j <= 13; j++) b.cyl(side * 4.197, 11.23, -8.69 + j * 1.534, 0.039, 1.087, cream, 6, 21)
    for (let j = 0; j < 7; j++)
      b.cyl(1.375 * (j - 3), 11.237, side * 9.986 + 1.28, 0.041, 1.103, cream, 6, 21)
    for (let i = 0; i < 3; i++) {
      let y = 10.992 + i * 0.38
      b.box(side * 4.196, y, 1.31, 0.087, 0.074, 20.051, i === 2 ? 0x174e72 : cream, 21)
      b.box(0, y, 1.299 + side * 9.987, 8.41, 0.084, 0.102, i === 2 ? 0x174e72 : cream, 21)
    }
    for (let j = -1; j <= 2; j++) {
      let z = 3.36 * j + 0.921
      b.box(side * 3.32, 11.217, z, 0.76, 0.141, 2.54, 0xcc7441)
      b.box(side * 3.58, 11.505, z, 0.108, 0.566, 2.54, 0xd69553)
      for (let l of [-1, 1]) b.box(side * 3.32, 10.981, z + l * 0.889, 0.481, 0.436, 0.114, rim)
    }
    b.cyl(side * 3.904, 11.47, -8.431, 0.115, 1.516, rim, 8)
    b.ball(side * 3.904, 12.25, -8.431, 0.187, 0.145, 0.187, side === 1 ? 0x07dbac : 0xef3b43, 8, 5, 25)
    for (let i = 0; i < 16; i++) {
      let a = (i * TAU) / 16,
        n = a + TAU / 16
      b.beam(
        [side * 4.254, 11.256 + cos(a) * 0.425, -6.18 + sin(a) * 0.425],
        [side * 4.254, 11.256 + cos(n) * 0.425, -6.18 + sin(n) * 0.425],
        0.109,
        i % 4 === 0 ? ivory : orange,
        7,
      )
    }
  }
  b.wall(
    0,
    3.502,
    14.21,
    7.75,
    1.301,
    0xffffff,
    13,
    0,
    sg.get('武 汉 轮 渡', '#ffffff', '#114577', 'serif'),
  )
  return b
}
function markings(b, sg, x, y, z, len, txt, col) {
  for (let d of [-1, 1])
    b.wall(
      d * x,
      y,
      z,
      len,
      len * 0.211,
      0xffffff,
      13,
      d === 1 ? -PI / 2 : PI / 2,
      sg.get(txt, col, '#ffffff'),
    )
}
function helicopter(sg) {
  const b = new Batch()
  const section = (z, w, h, y) => ring(z, w, h, y, 16)
  b.loft(
    [
      section(-2.811, 0.25, 0.263, 1.545),
      section(-2.429, 0.802, 0.71, 1.481),
      section(-1.337, 1.138, 1.125, 1.526),
      section(0.84, 1.165, 1.105, 1.577),
      section(1.851, 0.93, 0.865, 1.681),
      section(2.83, 0.436, 0.51, 1.999),
      section(7.66, 0.182, 0.233, 2.552),
    ],
    (i, j) => (j > 8 && j < 15 ? 0xf0741b : j === 0 || j === 7 ? 0xd84421 : ivory),
    21,
  )
  b.ball(0, 1.707, -1.504, 1.147, 0.957, 1.434, 0x152c40, 18, 10, 19)
  b.beam([0, 1.74, -2.952], [0, 2.67, -1.708], 0.054, ivory, 5)
  b.box(0, 1.51, 7.528, 0.121, 1.179, 0.55, 0xe54521)
  b.loft(
    [
      [
        [0.128, 2.32, 7.26],
        [0.128, 2.32, 8.08],
        [-0.13, 2.32, 8.08],
        [-0.13, 2.32, 7.26],
      ],
      [
        [0.098, 4.49, 7.76],
        [0.098, 4.49, 8.35],
        [-0.1, 4.49, 8.35],
        [-0.1, 4.49, 7.76],
      ],
    ],
    orange,
    21,
  )
  b.box(0, 2.79, 6.83, 3.72, 0.114, 0.62, 0xda4517, 21)
  b.box(0, 4.49, 8.052, 0.178, 0.166, 0.262, 0xff3d2b, 37)
  b.cyl(0, 3.06, 0, 0.114, 0.83, dark)
  b.cyl(0, 3.419, 0, 0.411, 0.116, rim)
  for (let s of [-1, 1]) {
    b.ball(s * 0.42, 2.62, 0.703, 0.456, 0.324, 1.303, orange, 10, 8)
    b.beam([s * 0.479, 2.596, 1.2], [s * 0.578, 2.582, 2.057], 0.244, 0x56585b, 10, 21)
    b.box(s * 1.093, 1.837, 0.138, 0.146, 0.965, 1.766, pane, 19)
    b.box(s * 1.171, 1.845, -0.202, 0.05, 0.988, 0.085, ivory)
    b.box(s * 1.168, 1.379, 0.657, 0.05, 0.065, 0.218, dark)
    b.beam([s * 1.269, 0.137, -1.731], [s * 1.269, 0.137, 2.126], 0.091, 0x444746, 9)
    b.beam([s * 1.269, 0.143, -1.735], [s * 1.269, 0.36, -2.194], 0.087, 0x444746, 8)
    for (let u of [-0.995, 1.205])
      b.beam([s * 0.516, 0.87, u], [s * 1.276, 0.176, u], 0.068, 0x626466, 7, 21)
    b.ball(s * 1.796, 2.86, 6.83, 0.11, 0.086, 0.099, s === 1 ? 0x24dd69 : stop, 6, 5, 25)
  }
  b.ball(0.005, 0.776, -2.194, 0.188, 0.168, 0.184, lamp, 8, 5, 25)
  markings(b, sg, 1.049, 1.164, 0.171, 1.515, 'WH · 027', '#d45517')
  return b
}
function airplane(sg) {
  const b = new Batch()
  b.loft(
    [
      ring(-5.216, 0.413, 0.424, 1.386),
      ring(-4.138, 0.76, 0.797, 1.382),
      ring(-2.137, 0.928, 1.15, 1.431),
      ring(0.74, 0.929, 1.083, 1.419),
      ring(2.5, 0.784, 0.743, 1.519),
      ring(6.38, 0.178, 0.185, 1.983),
    ],
    (i, j) => (j >= 7 && j <= 10 ? navy : j === 0 || j === 5 ? 0xf39a2c : ivory),
    21,
  )
  b.ball(0, 1.977, -1.17, 0.969, 0.898, 2.051, 0x1f384d, 16, 8, 19)
  b.beam([0, 2.08, -3.204], [0, 2.886, -1.623], 0.084, ivory, 7)
  b.beam([0, 1.389, -4.85], [0, 1.389, -5.73], 0.488, orange, 15, 21, 0.074)
  b.box(0, 1.76, -5.305, 0.166, 0.08, 0.187, navy)
  for (let s of [-1, 1]) {
    let wing = (w, z, y, d, h, t) => [
      [s * w, y, z - d * 0.5],
      [s * w, y + h, z - d * 0.31],
      [s * w, y + h * 0.56, z + d * 0.5],
      [s * w, y - 0.023, z + d * 0.5],
    ]
    b.loft(
      [
        wing(0.36, -0.56, 1.07, 2.706, 0.271),
        wing(6.847, 0.226, 1.53, 1.332, 0.149),
        wing(7.389, 0.374, 1.621, 1.079, 0.111),
        wing(7.5, 0.472, 2.026, 0.694, 0.067),
      ],
      (i) => [ivory, 0xe8862a, navy][i],
      21,
    )
    b.loft([wing(0.05, 5.096, 1.889, 1.611, 0.163), wing(2.879, 5.76, 2.021, 0.808, 0.096)], navy, 21)
    b.beam([s * 1.721, 1.381, 0.622], [s * 6.799, 1.607, 0.845], 0.025, 0x3e4c50)
    b.beam([s * 0.91, 1.946, -1.036], [s * 0.455, 2.766, -0.68], 0.074, ivory)
    b.ball(s * 7.353, 1.812, 0.081, 0.123, 0.12, 0.116, s > 0 ? 0x12ec42 : stop, 6, 6, 25)
    b.ball(s * 0.882, 1.977, 1.109, 0.093, 0.251, 0.491, pane, 8, 6, 19)
  }
  const f = (y, z, d) => [
    [0.125, y, z - d * 0.5],
    [0.125, y, z + d * 0.5],
    [-0.125, y, z + d * 0.5],
    [-0.125, y, z - d * 0.5],
  ]
  b.loft(
    [f(1.946, 4.579, 2.79), f(3.68, 5.962, 1.301), f(4.08, 6.314, 0.87)],
    (i) => (i ? orange : navy),
    21,
  )
  b.ball(0, 4.074, 6.317, 0.135, 0.142, 0.148, red, 7, 4, 37)
  markings(b, sg, 0.153, 3.33, 5.749, 0.916, 'WH 27', '#193357')
  return b
}
function spinning(n, rad, axis = 0) {
  let b = new Batch()
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n,
      d = cos(a),
      v = sin(a)
    const point = (l, k) =>
      axis === 0
        ? [d * l - k * v, 0, l * v + k * d]
        : axis === 1
          ? [0, d * l - k * v, l * v + k * d]
          : [d * l - k * v, l * v + k * d, 0]
    const w = rad * 0.026
    for (let j = 0; j < 2; j++) {
      const k = j === 0 ? 0.027 : 0.888,
        p = j === 0 ? 0.888 : 1
      b.face(
        point(rad * k, -w),
        point(rad * p, -w),
        point(rad * p, w),
        point(rad * k, w),
        j === 0 ? 0x262d34 : yellow,
        21,
      )
    }
  }
  return b
}
// A traveller with a canvas rucksack. Pedestrians use the same proportions
// at lower detail. The limb pivots are shared by both animation systems.
export function human(tone = 0x177a78, pants = 0x234060, sleeve = 1, detail = true, variant = 0) {
  const b = new Batch(),
    skin = variant % 3 === 0 ? 0xe8b58f : variant % 3 === 1 ? 0xcf9578 : 0xe1a889
  const hair = variant % 3 === 1 ? 0x473127 : 0x272523
  let n = detail ? 12 : 7
  b.cyl(0, 1.14, 0.002, 0.189, 0.523, tone, n, 0, 0.228)
  b.cyl(0, 0.883, 0.002, 0.183, 0.092, pants, n)
  b.cyl(0, 1.425, 0, 0.088, 0.154, skin, n)
  b.ball(0, 1.607, -0.013, 0.123, 0.167, 0.132, skin, n, detail ? 9 : 4)
  b.ball(0, 1.685, 0.014, 0.136, 0.119, 0.143, hair, n, detail ? 8 : 4)
  if (variant % 3 === 1) b.ball(0.011, 1.499, 0.094, 0.146, 0.213, 0.12, hair, n, 5)
  if (detail) {
    b.cyl(0, 1.698, 0.013, 0.147, 0.112, 0xf7ac4c, 14, 0, 0.131)
    b.ball(0, 1.752, 0.013, 0.132, 0.061, 0.131, 0xf8bb57, 14, 5)
    b.ball(0, 1.665, -0.14, 0.13, 0.017, 0.111, 0xf19931, 12, 4)
    b.cyl(0, 1.394, 0.002, 0.155, 0.077, 0x255766, 12, 0, 0.154)
    b.box(0, 1.179, 0.209, 0.314, 0.391, 0.146, 0x42352f)
    b.box(0, 1.177, 0.252, 0.283, 0.367, 0.159, 0xc17239)
    b.box(0, 1.292, 0.324, 0.276, 0.087, 0.042, 0xda9852)
    b.box(0, 1.099, 0.341, 0.224, 0.131, 0.046, 0x99542e)
    b.box(0, 1.191, 0.344, 0.052, 0.065, 0.018, 0xedd196)
    b.box(0, 1.375, 0.239, 0.096, 0.052, 0.033, 0x42362c)
    for (let d of [-1, 1]) {
      b.beam([d * 0.13, 1.39, 0.226], [d * 0.129, 1.424, -0.098], 0.026, 0x6d4731)
      b.beam([d * 0.129, 1.424, -0.098], [d * 0.161, 1.002, -0.106], 0.025, 0x6d4731)
      b.box(0.051 * d, 1.614, -0.135, 0.024, 0.011, 0.013, 0x392618)
      b.ball(d * 0.122, 1.581, 0.01, 0.025, 0.047, 0.031, skin, 7, 4)
    }
    b.ball(0.001, 1.583, -0.142, 0.027, 0.035, 0.035, skin, 7, 4)
    b.box(0, 1.529, -0.137, 0.045, 0.005, 0.009, 0x944c40)
  } else {
    // Small details are kept only on the close-up walking models.
    for (let d of [-1, 1]) {
      b.box(0.046 * d, 1.603, -0.131, 0.025, 0.015, 0.014, 0x231c19)
      b.box(0.047 * d, 1.629, -0.131, 0.033, 0.007, 0.013, hair)
      b.ball(0.121 * d, 1.576, 0.004, 0.021, 0.046, 0.032, skin, 6, 3)
    }
    b.ball(0, 1.572, -0.138, 0.021, 0.023, 0.026, skin, 6, 3)
    b.box(0, 1.534, -0.134, 0.044, 0.008, 0.012, 0x8a4c43)
    b.cyl(0, 1.391, 0, 0.132, 0.058, tint(tone, 0.72), n)
    b.cyl(0, 0.902, 0, 0.19, 0.047, variant % 2 ? 0x384151 : 0x543b2e, n)
    if (variant === 0 || variant === 2 || variant === 5) {
      const hat = [0x265677, 0, 0xa94335, 0, 0, 0x547258][variant]
      b.cyl(0, 1.728, 0.012, 0.141, 0.091, hat, 9, 0, 0.124)
      b.ball(0, 1.772, 0.01, 0.127, 0.046, 0.126, hat, 8, 4)
      b.ball(0, 1.679, -0.131, 0.126, 0.015, 0.082, hat, 8, 3)
      b.box(0, 1.729, -0.125, 0.052, 0.042, 0.01, 0xeddfcd)
    }
    if (variant === 1 || variant === 3 || variant === 7) {
      b.beam([-0.119, 1.417, -0.084], [0.184, 0.981, -0.104], 0.023, 0x554035)
      b.box(0.197, 0.937, 0.042, 0.125, 0.267, 0.252, variant === 3 ? 0xdfbc7d : 0x5d4333)
      b.box(0.209, 0.992, 0.042, 0.124, 0.093, 0.254, 0x976042)
    } else if (variant === 2 || variant === 6) {
      b.box(0, 1.159, 0.212, 0.317, 0.376, 0.165, 0x323e4c)
      b.box(0, 1.111, 0.302, 0.238, 0.171, 0.047, 0x27546d)
      for (let s of [-1, 1]) b.beam([s * 0.121, 1.39, 0.204], [s * 0.119, 1.429, -0.145], 0.023, 0x4b423a)
    }
    if (variant === 4) {
      b.ball(0, 1.788, 0.121, 0.089, 0.096, 0.087, hair, 8, 4)
      b.cyl(0, 1.094, 0, 0.207, 0.067, 0xfaf8ec, n)
      b.cyl(0, 1.221, 0, 0.219, 0.074, 0xfaf8ec, n)
    }
  }
  const arm = new Batch(),
    leg = new Batch()
  arm.cyl(0, -0.101, 0, 0.064, 0.31, tone, n, 0, 0.088)
  arm.ball(0, 0.022, 0, 0.086, 0.093, 0.091, tone, n, detail ? 6 : 3)
  arm.beam([0, -0.234, 0], [0, -0.508, -0.097], 0.064, sleeve ? tone : skin, n, 0, 0.041)
  arm.ball(0, -0.559, -0.122, 0.05, 0.088, 0.054, skin, n, detail ? 6 : 3)
  leg.cyl(0, -0.192, -0.004, 0.074, 0.457, pants, n, 0, 0.099)
  leg.beam([0, -0.395, -0.005], [0, -0.771, 0.016], 0.086, pants, n, 0, 0.059)
  leg.box(0, -0.794, -0.044, 0.145, 0.092, 0.258, variant % 2 ? 0x5e5354 : 0xe3dfce)
  leg.box(0, -0.847, -0.046, 0.146, 0.027, 0.268, 0x333b3d)
  if (detail) {
    leg.cyl(0, -0.704, 0.012, 0.076, 0.072, tint(pants, 1.2), n)
    leg.ball(0, -0.779, -0.089, 0.076, 0.053, 0.086, ivory, 10, 4)
    arm.cyl(0, -0.461, -0.083, 0.064, 0.033, 0xf7a631, 8)
  }
  return { body: b, arm, leg }
}
export class Fleet {
  constructor(r) {
    const sg = r.signs,
      person = human()
    this.root = new T.Group()
    r.scene.add(this.root)
    r.noShadow.push(this.root)
    this.bodies = [person.body, sedan(sg), yacht(sg), helicopter(sg), airplane(sg)].map((b) =>
      b.mesh(r.mat, this.root),
    )
    this.coach = openTop(sg).mesh(r.mat, this.root)
    this.ferry = passengerBoat(sg).mesh(r.mat, this.root)
    this.parasol = umbrella(0xf3a329).mesh(r.mat, this.root)
    this.sky = r
    this.wings = []
    for (let side of [-1, 1]) {
      const arm = person.arm.mesh(r.mat, this.root),
        leg = person.leg.mesh(r.mat, this.root)
      arm.position.set(side * 0.216, 1.347, 0)
      leg.position.set(side * 0.098, 0.868, 0.0)
      arm.rotation.z = side * 0.078
      this.wings.push({ arm, leg, side })
    }
    this.main = spinning(4, 5.84).mesh(r.mat, this.root)
    this.main.position.set(0, 3.487, 0)
    this.tail = spinning(4, 1.23, 1).mesh(r.mat, this.root)
    this.tail.position.set(-0.291, 2.906, 7.846)
    this.prop = spinning(3, 1.87, 2).mesh(r.mat, this.root)
    this.prop.position.set(0, 1.39, -5.338)
    this.time = 0
  }
  update(dt, u) {
    const g = this.root,
      m = u.mode
    g.visible = u.visible||!!u.bike&&u.view===1
    this.time += dt
    if (!g.visible) return
    if(u.bike&&!this.bike)this.bike=new CycleRig(this.sky,g)
    if(this.bike)this.bike.update(u,dt)
    this.parasol.visible = m === 0 && !u.bike && this.sky.u.rain.value > 0.01
    this.coach.visible = !!u.coach && !u.bus
    if(u.bus&&!this.publicBus)this.publicBus=new TransitBody(this.sky,g,axle)
    this.publicBus?.update(u.bus,u.speed)
    if(u.liner?.lake&&!this.launch)this.launch=launch(this.sky.signs,hull).mesh(this.sky.mat,g)
    if(this.launch)this.launch.visible=!!u.liner?.lake
    this.ferry.visible=!!u.liner&&!u.liner.lake
    this.bodies.forEach((o, i) => (o.visible = m === i && !u.liner && !u.coach && !u.bike))
    let bob = 0,
      roll = u.bank,
      pitch = u.pitch
    this.main.visible = this.tail.visible = m === 3
    this.prop.visible = m === 4
    if (m === 3) {
      this.main.rotation.y += dt * 36
      this.tail.rotation.x += dt * 51
      bob = 0.079 * sin(this.time * 2.29)
    } else if (m === 4) this.prop.rotation.z += dt * 54
    else if (u.liner) {
      bob = 0.036 * sin(this.time * 1.61)
      pitch = 0.003 * sin(this.time * 1.311)
      roll = 0.004 * sin(this.time * 1.433)
    } else if (m === 2) {
      bob = 0.048 * sin(this.time * 2.11) + 0.019 * sin(this.time * 3.51)
      pitch += 0.014 * sin(this.time * 1.151) + min(0.055, 0.003 * abs(u.speed))
      roll += 0.023 * sin(this.time * 1.776)
    } else if(u.bike){
      roll=-u.bank
      bob=abs(roll)*.039
    } else if (m === 0) {
      bob = 0.044 * abs(sin(u.steps)) * clamp(u.speed * 0.32, 0, 1) + 0.008 * sin(this.time * 2.18)
      pitch -= min(0.109, u.speed * 0.012)
    }
    for (let l of this.wings) {
      l.arm.visible = l.leg.visible = m === 0&&!u.bike
      let stride = sin(u.steps) * min(0.674, u.speed * 0.135) * l.side
      if (u.jump > 0) stride = l.side * 0.39
      l.arm.rotation.x = this.parasol.visible && l.side > 0 ? 1.04 : -stride * 0.91 + 0.029
      l.leg.rotation.x = stride
    }
    g.position.set(u.x, u.y + bob + u.jump, u.z)
    g.rotation.set(pitch, -(m === 0 ? u.face : u.yaw), roll, 'YXZ')
  }
}

import {
  T,
  PI,
  TAU,
  rng,
  group,
  box,
  ball,
  cyl,
  tube,
  rod,
  tor,
  curve,
  star,
  poly,
  fuse,
  canvasTex,
  lights,
} from './art.js'
import { current, BX, BZ, pads, terrain } from './layout.js'
import { addStations } from './island.js'
const icing = 0xfffaea,
  chip = 0x6e3754,
  choc = 0x9a5043,
  ginger = 0xde8b50,
  biscuit = 0xffc484,
  berry = 0xff4570,
  peach = 0xff9289,
  lemon = 0xffdd5a,
  pistachio = 0x3fe4c4,
  lilac = 0xae73fb
const tints = [berry, lemon, pistachio, peach, lilac, 0x5ebfff]
function cookieMap() {
  return canvasTex(BX * 100, BZ * 100, (c, w, h) => {
    const rnd = rng(8246)
    c.fillStyle = '#e1939a'
    c.fillRect(0, 0, w, h)
    c.translate(w / 2, h / 2)
    c.scale(50, 50)
    c.lineCap = 'round'
    for (let i = -BX / 2; i < BX / 2; i++)
      for (let j = -BZ / 2; j < BZ / 2; j++) {
        const x = i * 2 + 0.011,
          y = j * 2 + 0.011
        c.beginPath()
        c.roundRect(x, y, 1.978, 1.978, 0.123)
        c.fillStyle = (i + j) % 2 === 0 ? '#ffc3ac' : '#ffebc2'
        c.fill()
        c.strokeStyle = '#fff8d950'
        c.lineWidth = 0.052
        c.beginPath()
        c.moveTo(x + 0.074, y + 1.81)
        c.lineTo(x + 0.074, y + 0.076)
        c.lineTo(x + 1.716, y + 0.076)
        c.stroke()
      }
    for (let k = 0; k < 1560; k++) {
      let x = (rnd() * w) / 50 - BX,
        y = (rnd() * h) / 50 - BZ
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 0.23 * (rnd() - 0.5), y + 0.23 * (rnd() - 0.5))
      c.lineWidth = 0.047
      c.strokeStyle = ['#ff607c8d', '#fff9ecba', '#ad77f458', '#3dd5c674'][k % 4]
      c.stroke()
    }
    function circle(x, y, r, color, line = 0, start = 0, end = TAU) {
      c.beginPath()
      c.arc(x, y, r, start, end)
      c.fillStyle = c.strokeStyle = color
      if (line) {
        c.lineWidth = line
        c.stroke()
      } else c.fill()
    }
    c.beginPath()
    c.roundRect(-27.64, -23.64, 55.28, 47.28, 1.3)
    c.strokeStyle = '#fff8f1'
    c.lineWidth = 0.53
    c.stroke()
    c.setLineDash([0.53, 0.53])
    c.strokeStyle = '#ff6288'
    c.lineWidth = 0.49
    c.stroke()
    c.setLineDash([])
    for (let j = 0; j < 4; j++) {
      c.rotate(PI / 2)
      for (let i = 0; i < 6; i++) {
        c.lineWidth = 0.149
        c.strokeStyle = '#fff6ed'
        c.beginPath()
        c.moveTo(-0.64, 6.25 + i * 1.8)
        c.lineTo(0, 5.84 + i * 1.8)
        c.lineTo(0.64, 6.25 + i * 1.8)
        c.stroke()
      }
    }
    for (const [r, w, col] of [
      [5.29, 0.68, '#fff7d6'],
      [5.29, 0.38, '#f65072'],
      [5.29, 0.37, '#fff6de'],
    ]) {
      if (col === '#fff6de') c.setLineDash([0.277, 0.387])
      circle(0, 0, r, col, w)
    }
    c.setLineDash([])
    circle(0, 0, 4.25, '#fff5e4', 0.212)
    circle(0, 0, 3.87, '#ac5662')
    circle(0, 0, 3.68, '#e79252')
    circle(0, 0, 3.43, '#ffd48b')
    for (let i = 0; i < 19; i++) {
      const a = (i * TAU) / 19,
        r = 2.92 + 0.19 * rnd()
      circle(r * Math.cos(a), r * Math.sin(a), 0.15 + 0.18 * rnd(), '#9b5453')
    }
    c.lineWidth = 0.205
    c.strokeStyle = '#fff9ec'
    c.beginPath()
    c.moveTo(0, 2.39)
    c.bezierCurveTo(-6.3, -1.18, -0.95, -3.48, 0, -1.24)
    c.bezierCurveTo(1.36, -3.73, 5.92, -1.29, 0, 2.39)
    c.fillStyle = '#ff5878'
    c.fill()
    c.stroke()
    circle(-0.59, 0.008, 0.19, '#73334f')
    circle(0.59, 0.008, 0.19, '#73334f')
    circle(0, 0.234, 0.331, '#73334f', 0.122, 0.1, PI - 0.1)
    for (let [x, z] of pads) circle(x, z, 1.6, '#fffcfc', 0.12)
  })
}
function sky(scene, far, rnd, updates) {
  const dome = new T.Mesh(
    new T.SphereGeometry(190, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 v;void main(){
   vec3 d=normalize(v);
   float h=max(0.,d.y);
   vec3 c=mix(vec3(1.,.985,.761),vec3(.999,.641,.723),smoothstep(0.,.42,h));
   c=mix(c,vec3(.44,.42,.978),smoothstep(.201,.9,h));
   c+=vec3(.075,.102,.038)*pow(max(0.,dot(d,normalize(vec3(-.62,.352,-1.)))),15.);
   gl_FragColor=vec4(c,1.);
  }`,
    })
  )
  dome.renderOrder = -10
  scene.add(dome)
  let fluff = group(scene)
  for (let i = 0; i < 34; i++) {
    let angle = ((i + rnd() * 0.72) * TAU) / 34,
      cl = group(fluff, 75 * Math.sin(angle), 7 + rnd() * 36, 75 * Math.cos(angle))
    cl.rotation.y = angle
    cl.scale.setScalar(0.5 + rnd())
    for (let j = -2; j <= 2; j++)
      ball(cl, i % 3 === 0 ? 0xffdacd : 0xfffbfa, 3 * j, 0, 0, 4, 2.26 + (2 - Math.abs(j)) * 1.87, 3.2, 10)
  }
  fuse(fluff, 'dull', false, false)
  updates.push((t) => (fluff.rotation.y = 0.003 * t))
  for (let i = 0; i < 36; i++) {
    let a = (i * TAU) / 36,
      d = 47 + rnd() * 15,
      r = 5 + 7 * rnd(),
      k = 6 + rnd() * 17
    let peak = group(far, d * Math.cos(a), -3, d * Math.sin(a))
    ball(peak, [0xab83ec, 0xeb87d5, 0x749df9, 0xc373cc][i % 4], 0, 0, 0, r, k, r, 14)
    ball(peak, 0xffebff, 0, k * 0.65, 0, r * 0.774, k * 0.412, r * 0.77, 12)
  }
  cyl(far, 0xdeb2ff, 0, -3, 0, 82, 82, 1, 56)
  for (let j = 0; j < 4; j++) {
    let r = 24 + 3 * j
    tor(far, [0xb38bf5, 0xffb9e3, 0x9dc8ff, 0xfbaad7][j], 0, -2.76, 0, r, 1.08, true, 64, 7)
  }
  // A distant rainbow behind the tiered cake.
  const arch = group(far, -8, 1, -39)
  arch.rotation.y = 0.106
  for (let i = 0; i < 6; i++) {
    tor(
      arch,
      [0xff5f8d, 0xffaa66, 0xffea6b, 0x57e7b2, 0x56c4ff, 0xb586ff][i],
      0,
      0,
      0,
      25 - i * 0.832,
      0.431,
      false,
      52,
      6,
      PI
    )
  }
}
function strawberry(g, x, y, z, r) {
  const a = group(g, x, y, z)
  a.scale.setScalar(r)
  ball(a, 0xff2956, 0, 0.09, 0, 0.83, 1.01, 0.83, 12)
  for (let i = 0; i < 5; i++) {
    let b = (i * TAU) / 5
    const l = ball(a, 0x57c135, 0.32 * Math.cos(b), 0.991, 0.32 * Math.sin(b), 0.53, 0.11, 0.166, 8)
    l.rotation.y = -b
    ball(a, 0xffb650, 0.814 * Math.cos(b), 0.19, 0.814 * Math.sin(b), 0.052, 0.126, 0.052, 7)
  }
}
function swirl(g, x, y, z, r, color = icing) {
  const a = group(g, x, y, z)
  a.scale.setScalar(r)
  for (let j = 0; j < 4; j++) {
    const y = j * 0.324,
      s = 1 - j * 0.202
    ball(a, color, j * 0.06, y, 0, s, 0.43 - j * 0.018, s, 12)
  }
}
function pole(g, x, y, z, h, col = berry, r = 0.24) {
  const a = group(g, x, y, z)
  cyl(a, icing, 0, h / 2, 0, r, r, h, 14)
  const n = Math.floor(h / 0.79)
  for (let i = 0; i < n; i++)
    cyl(a, col, 0, ((i + 0.5) * h) / n, 0, r * 1.032, r * 1.032, 0.38, 14).rotation.z = 0.17
  return a
}
function pop(g, x, z, h, r, color, theta = 0) {
  const a = pole(g, x, -0.89, z, h, icing, r * 0.083)
  a.rotation.z = 0.19 * Math.sin(h)
  a.rotation.y = theta
  const b = group(a, 0, h, 0)
  b.rotation.z = h
  tube(b, color, 0, 0, 0, r, r * 0.492, 32)
  tor(b, icing, 0, 0, 0.04, r * 0.98, r * 0.092, false, 32, 7)
  const pts = []
  for (let k = 0; k <= 42; k++) {
    let angle = (TAU * 2.48 * k) / 42,
      radius = (0.029 + (0.897 * k) / 42) * r
    pts.push([Math.cos(angle) * radius, Math.sin(angle) * radius, 0.256 * r])
  }
  curve(b, icing, pts, 0.099 * r, 48, 6)
  ball(b, icing, 0, 0, 0.241 * r, 0.129 * r, 0.129 * r, 0.088 * r, 10)
}
function cane(g, x, z, h, col, turn = 0) {
  const a = pole(g, x, -0.44, z, h, col, 0.379)
  a.rotation.y = turn
  for (let i = 0; i < 12; i++) {
    const b = group(a, 1.51, h, 0)
    b.rotation.z = (i * PI) / 12
    tor(b, i % 2 === 0 ? col : icing, 0, 0, 0, 1.51, 0.38, false, 3, 12, PI / 12 + 0.003)
  }
  cyl(a, col, 3.02, h - 0.224, 0, 0.379, 0.379, 0.47, 12)
  ball(a, icing, 3.02, h - 0.43, 0, 0.374, 0.39, 0.374, 12)
}
function tier(g, y, h, r, color, trim, detail) {
  cyl(g, color, 0, y + h * 0.5, 0, r, r, h, 40)
  tor(g, trim, 0, y + 0.17, 0, r, 0.22, true, 40, 8)
  tor(g, trim, 0, y + h * 0.35, 0, r, 0.108, true, 40, 8)
  cyl(g, trim, 0, y + h * 0.852, 0, r + 0.172, r + 0.174, h * 0.29, 40)
  tor(g, trim, 0, y + h * 0.92, 0, r, 0.23, true, 40, 7)
  for (let i = 0; i < detail; i++) {
    let a = (i * TAU) / detail,
      u = group(g, r * Math.sin(a), y, r * Math.cos(a))
    u.rotation.y = a
    let size = i % 2 ? 0.26 : 0.42
    ball(u, trim, 0, h * 0.724, 0, 0.296, h * size * 0.61, 0.24, 9)
    ball(u, tints[i % 6], 0, h * 0.515, 0.036, 0.201, 0.23, 0.21, 8)
    if (i % 2 === 0) swirl(u, 0, h + 0.13, -0.334, 0.349)
  }
}
function gate(g, x, y, z, col, r) {
  const a = group(g, x, y, z)
  a.scale.setScalar(r)
  for (let s of [-1, 1]) cyl(a, icing, s, 1, 0, 0.161, 0.161, 2.1, 12)
  tor(a, icing, 0, 2, 0, 1.0, 0.16, false, 24, 7, PI)
  box(a, col, 0, 1, 0, 1.95, 2.09, 0.23, 0.111)
  tube(a, col, 0, 2, 0, 0.947, 0.235, 20)
  line(a)
  function line(g) {
    box(g, chip, 0, 1.15, 0.13, 0.044, 2.27, 0.038)
  }
  for (let s of [-1, 1]) ball(a, lemon, s * 0.171, 1, 0.131, 0.093)
}
function palace(g, scene, x, z, updates) {
  const a = group(g, x, -1.41, z)
  tier(a, 0, 6.43, 7.24, 0xe19247, icing, 32)
  tier(a, 6.4, 4.11, 5.02, 0xff799c, icing, 24)
  tier(a, 10.42, 3.79, 3.314, 0x9d69ee, 0xffedba, 20)
  gate(a, 0, 0.94, 7.29, chip, 1.56)
  for (let i = 0; i < 12; i++) {
    let s = group(a, 0, 0, 0)
    s.rotation.y = (i * TAU) / 12
    if (i % 2) strawberry(s, 0, 7.06, 6.41, 0.833)
    else swirl(s, 0, 6.638, 6.42, 0.89)
    if (i % 2 === 0) strawberry(s, 0, 10.89, 4.44, 0.635)
    else swirl(s, 0, 10.631, 4.44, 0.641)
  }
  for (let i = 0; i < 6; i++) {
    let r = 2.38,
      b = (i * TAU) / 6,
      h = 1.77 + (i % 2) * 0.59
    let candle = pole(a, r * Math.cos(b), 14.21, r * Math.sin(b), h, tints[i], 0.246)
    ball(candle, lemon, 0, h + 0.365, 0, 0.276, 0.527, 0.27, 12)
  }
  swirl(a, 0, 14.371, 0, 2.056)
  const mascot = group(scene, x, 18.52, z)
  star(mascot, lemon, 0, 0, 0, 2.516, 0.596)
  for (let s of [-1, 1]) {
    ball(mascot, chip, s * 0.626, 0.05, 0.436, 0.162, 0.303, 0.079, 12)
    ball(mascot, peach, s * 0.976, -0.265, 0.433, 0.248, 0.117, 0.079, 12)
  }
  curve(
    mascot,
    chip,
    [
      [-0.21, -0.269, 0.436],
      [0, -0.481, 0.436],
      [0.21, -0.269, 0.436],
    ],
    0.086
  )
  fuse(mascot, 'skin', false, false)
  updates.push((t) => {
    mascot.rotation.z = Math.sin(t * 1.92) * 0.173
    mascot.position.y = 18.66 + 0.44 * Math.sin(t * 2.185)
  })
}
function gingerHouse(g, x, z, theta, color) {
  const a = group(g, x, -0.6, z)
  a.rotation.y = theta
  box(a, ginger, 0, 2, 0, 6.02, 4.21, 4, 0.164)
  poly(
    a,
    ginger,
    [
      [-3.01, 4],
      [0, 6.244],
      [3.01, 4],
    ],
    0,
    0,
    -2,
    4,
    0.018
  )
  for (let j of [-1, 1]) {
    const cap = group(a, j * 1.642, 5.103, 0)
    cap.rotation.z = -j * 0.609
    box(cap, color, 0, 0, 0, 4.587, 0.466, 5.314, 0.153)
    box(cap, icing, 0, 0.24, 0, 4.603, 0.315, 5.437, 0.15)
    for (let k = -3; k <= 3; k++)
      ball(cap, icing, k * 0.594, 0.132, 2.576, 0.375, k % 2 === 0 ? 0.297 : 0.467, 0.325, 10)
    box(a, chip, j * 1.99, 2.29, 2, 0.986, 1.655, 0.226, 0.092)
    box(a, lemon, j * 1.99, 2.29, 2.106, 0.788, 1.43, 0.061, 0.029)
    box(a, icing, j * 1.99, 2.29, 2.16, 0.11, 1.42, 0.11)
    box(a, icing, j * 1.99, 2.29, 2.16, 0.814, 0.12, 0.115)
    pole(a, j * 2.841, 0, 2.034, 4.12, color, 0.197)
  }
  gate(a, 0, 0.143, 2.114, color, 0.991)
  tube(a, icing, 0, 4.667, 2.072, 0.663, 0.316)
  tube(a, color, 0, 4.667, 2.24, 0.531, 0.074)
  star(a, lemon, 0, 4.667, 2.316, 0.379)
  box(a, choc, -1.686, 5.86, -0.926, 0.723, 2.27, 0.794, 0.118)
  box(a, icing, -1.686, 7, -0.926, 0.94, 0.267, 1.049, 0.112)
}
function macarons(g, x, z, h, c) {
  const a = group(g, x, 0, z),
    n = h > 2 ? 3 : 2
  const step = h / n
  for (let i = 0; i < n; i++) {
    const b = group(a, 0, step * (i + 0.5), 0),
      col = i % 2 ? lemon : c
    cyl(b, icing, 0, 0, 0, 0.76, 0.76, step * 0.334, 18)
    for (let j of [-1, 1]) {
      cyl(b, col, 0, j * 0.242 * step, 0, 0.812, 0.821, 0.213 * step, 18)
      ball(b, col, 0, j * 0.307 * step, 0, 0.813, 0.209 * step, 0.813, 16)
      tor(b, col, 0, j * 0.182 * step, 0, 0.774, 0.072, true, 18, 6)
    }
  }
}
function wafer(g, x, z, w, d, h, c) {
  const a = group(g, x, 0, z)
  if (d > w) {
    ;[w, d] = [d, w]
    a.rotation.y = PI / 2
  }
  box(a, choc, 0, h * 0.437, 0, w, h * 0.882, d, 0.112)
  for (let i = 0; i < 3; i++)
    box(a, i === 1 ? c : biscuit, 0, 0.261 + i * h * 0.23, 0, w + 0.022, h * 0.162, d + 0.027, 0.086)
  box(a, c, 0, h - 0.146, 0, w + 0.049, 0.303, d + 0.057, 0.148, 2)
  for (let j of [-1, 1]) {
    const b = group(a, 0, 0, d * 0.5 * j)
    b.rotation.y = j === -1 ? PI : 0
    const n = Math.floor(w / 0.34)
    for (let i = 0; i < n; i++) {
      let k = 0.22 + 0.142 * Math.sin(i * 4.9),
        x = ((i - (n - 1) * 0.5) * (w - 0.31)) / n
      ball(b, c, x, h - 0.258, 0, 0.147, k, 0.077, 10)
    }
    tube(b, chip, 0, h * 0.52, 0.06, 0.427, 0.097, 18)
    tube(b, icing, 0, h * 0.52, 0.119, 0.341, 0.072, 18)
    star(b, c, 0, h * 0.52, 0.167, 0.254)
  }
  for (let j = -2; j <= 2; j++)
    box(a, icing, j * w * 0.17, h + 0.015, 0.261 * Math.sin(j * 5), 0.054, 0.041, 0.311, 0.017).rotation.y =
      j * 1.46
}
// A working merry-go-round at the end of the midway. The wafer cones and
// mint horses rotate below the stationary scalloped pavilion.
function carousel(outer, scene, updates) {
  const x = 0.15,
    z = -26.74
  const hall = group(outer, x, 0, z)
  cyl(hall, 0x9e395c, 0, -0.338, 0, 6.47, 6.75, 1.98, 48)
  cyl(hall, lemon, 0, 0.557, 0, 6.44, 6.54, 0.385, 48)
  cyl(hall, 0xff6788, 0, 0.822, 0, 6.36, 6.36, 0.304, 48)
  tor(hall, icing, 0, 0.75, 0, 6.39, 0.105, true, 56)
  cyl(hall, 0xffbf57, 0, 4, 0, 1.48, 1.48, 6, 32)
  for (const h of [1.2, 2.16, 4.98, 5.67]) tor(hall, berry, 0, h, 0, 1.51, 0.147, true)
  for (let j = 0; j < 16; j++) {
    const a = (TAU * j) / 16
    const s = group(hall)
    s.rotation.y = a
    // Alternating fabric gores, top and underside.
    const geo = new T.CylinderGeometry(0.53, 6.72, 4.01, 5, 1, false, a, TAU / 16 + 0.002)
    const cloth = new T.Mesh(geo, new T.MeshPhongMaterial({ color: j % 2 ? icing : berry }))
    cloth.position.y = 8.236
    hall.add(cloth)
    const side = group(s, 0, 6.177, 6.48)
    ball(side, j % 2 ? 0xffb532 : berry, 0, -0.162, 0, 1.384, 0.843, 0.298, 14)
    star(side, j % 2 ? icing : lemon, 0, -0.15, 0.295, 0.353)
    ball(side, icing, 1.228, 0.064, -0.019, 0.162, 0.162, 0.165, 9)
    box(s, j % 2 ? 0xffc83d : icing, 0, 3.478, 1.471, 0.419, 4.813, 0.112, 0.04)
    ball(s, icing, 0, 0.292, 6.593, 0.148, 0.138, 0.127, 8)
  }
  tor(hall, 0xffb931, 0, 6.317, 0, 6.629, 0.148, true, 48)
  tor(hall, icing, 0, 6.526, 0, 6.241, 0.105, true, 48)
  for (let i = 0; i < 3; i++)
    tor(hall, [0xffc434, berry, icing][i], 0, 9.43 + i * 0.425, 0, 1.73 - i * 0.444, 0.297, true, 30)
  cyl(hall, lemon, 0, 11.56, 0, 0.079, 0.11, 2.58)
  star(hall, lemon, 0, 12.768, 0, 0.873)
  poly(
    hall,
    0xff3264,
    [
      [0.017, 0],
      [2.31, -0.254],
      [1.696, -0.754],
      [2.301, -1.21],
      [0.01, -1.035],
    ],
    0,
    12.331,
    0,
    0.132,
    0.036
  )
  const plate = group(scene, x, 0, z)
  const cars = []
  for (let j = 0; j < 9; j++) {
    const a = (TAU * j) / 9
    const base = group(plate, 4.94 * Math.sin(a), 0, 4.94 * Math.cos(a))
    base.rotation.y = a
    const cup = group(base)
    const c = tints[(j + 1) % 6]
    cyl(cup, c, 0, 0, 0, 1.051, 0.721, 1.202, 18)
    tor(cup, icing, 0, 0.58, 0, 1.011, 0.121, true, 20)
    tor(cup, lemon, 0, -0.58, 0, 0.689, 0.111, true, 20)
    tor(cup, c, 1.067, 0.123, 0, 0.416, 0.098)
    star(cup, icing, 0, 0, 0.903, 0.34)
    ball(cup, icing, 0, 0.935, 0, 0.711, 0.731, 0.689, 14)
    for (const s of [-1, 1]) {
      ball(cup, chip, 0.232 * s, 0.953, 0.671, 0.062, 0.128, 0.057, 8)
      ball(cup, peach, 0.381 * s, 0.804, 0.584, 0.114, 0.081, 0.046, 8)
      ball(cup, icing, 0.475 * s, 1.362, 0, 0.255, 0.273, 0.212, 9)
    }
    strawberry(cup, 0, 1.709, 0.05, 0.315)
    fuse(cup, 'gloss', false, false)
    cyl(base, lemon, 0, 3.42, -0.811, 0.075, 0.075, 5.364, 9)
    cars.push(cup)
  }
  updates.push((t) => {
    plate.rotation.y = t * 0.371
    cars.forEach((cup, i) => {
      cup.position.y = 2.574 + 0.583 * Math.sin(1.992 * t + i * 2.38)
      cup.rotation.y = 0.397 * Math.sin(t * 1.354 + i)
    })
  })
}
// A train with independently pitched cars follows a closed, banked skyline.
// Sample distances along the curve so the cars stay coupled on the drops.
function coaster(outer, scene, updates) {
  const path = new T.CatmullRomCurve3(
    [
      [-37, 9, 0],
      [-31, 10, -18],
      [-23.6, 15, -26],
      [-16.2, 17.69, -31],
      [-5, 11, -35],
      [9, 8.7, -35],
      [21, 12.56, -28],
      [31, 17.8, -15],
      [36, 9, 0],
      [34, 11, 14],
      [26, 16, 26],
      [10, 10, 39],
      [-12, 12, 40],
      [-26, 16, 26],
      [-34, 6.7, 17],
    ].map((v) => new T.Vector3(...v)),
    true
  )
  path.arcLengthDivisions = 600
  const up = new T.Vector3(0, 1, 0)
  const rail = [[], []]
  const count = 184
  for (let i = 0; i <= count; i++) {
    const t = i / count,
      point = path.getPointAt(t),
      tangent = path.getTangentAt(t)
    const normal = new T.Vector3().crossVectors(tangent, up).normalize()
    for (const j of [0, 1])
      rail[j].push(
        point
          .clone()
          .addScaledVector(normal, j ? 0.754 : -0.754)
          .toArray()
      )
    if (i === count) break
    rod(outer, icing, rail[0][i], rail[1][i], 0.095, 0.095, 7)
    if (i % 8 === 0) {
      for (const s of [-1, 1]) {
        const foot = point.clone().addScaledVector(normal, s * 1.73)
        rod(outer, pistachio, [foot.x, -2, foot.z], point.toArray(), 0.225, 0.185, 8)
        ball(outer, lemon, point.x, point.y - 0.22, point.z, 0.394, 0.419, 0.379, 9)
      }
    }
  }
  for (const points of rail) curve(outer, berry, points, 0.185, 264, 7)
  const train = []
  for (let i = 0; i < 5; i++) {
    const car = group(scene),
      cart = group(car, 0, 0.67, 0)
    box(cart, tints[i], 0, 0.18, 0, 2.077, 1.224, 2.452, 0.412)
    box(cart, icing, 0, 0.545, 0, 2.128, 0.275, 2.492, 0.117)
    ball(cart, tints[(i + 4) % 6], 0, 1.096, 0.107, 0.686, 0.717, 0.646, 12)
    for (const s of [-1, 1]) {
      ball(cart, chip, 0.243 * s, 1.141, 0.698, 0.089, 0.151, 0.068, 9)
      ball(cart, tints[(i + 4) % 6], s * 0.506, 1.57, 0, 0.227, 0.241, 0.238, 9)
      for (const j of [-1, 1]) ball(cart, chip, 0.758 * s, -0.313, 0.821 * j, 0.251, 0.261, 0.277, 9)
    }
    star(cart, lemon, 0, 0.074, 1.241, 0.362)
    fuse(car, 'gloss', false, false)
    train.push(car)
  }
  const length = path.getLength()
  updates.push((t) => {
    train.forEach((car, i) => {
      const u = (1.173 + (t * 9.4 - i * 2.698) / length) % 1
      car.position.copy(path.getPointAt(u))
      car.lookAt(car.position.clone().add(path.getTangentAt(u)))
    })
  })
}

export function createCandy(scene) {
  const rnd = rng(7071),
    updates = []
  scene.fog = new T.FogExp2(0xffdff8, 0.0143)
  lights(scene, true)
  const land = group(scene),
    scenery = group(scene),
    outer = group(scenery),
    props = group(scene),
    details = group(scene)
  sky(scene, outer, rnd, updates)
  // The distant landmarks and their animations retain their proportions.
  scenery.scale.set(BX / 22, 1.24, BZ / 18)
  const floor = new T.Mesh(
    new T.PlaneGeometry(BX * 2, BZ * 2),
    new T.MeshLambertMaterial({ map: cookieMap() })
  )
  floor.receiveShadow = true
  floor.rotation.x = -PI / 2
  scene.add(floor)
  box(land, choc, 0, -1.14, 0, BX * 2, 2.18, BZ * 2, 0.37)
  box(land, icing, 0, -0.491, 0, BX * 2 + 0.28, 0.618, BZ * 2 + 0.22, 0.244)
  for (let s of [-1, 1]) {
    box(land, 0xb66364, (BX - 3) * s, 0.966, 0, 6, 2, 12, 0.12)
    box(land, 0xf6bd71, (BX - 3) * s, 1.81, 0, 6, 0.345, 12, 0.11)
    for (let k = -5; k <= 5; k++)
      for (let j of [-1, 1]) {
        box(land, 0x914452, (BX - 3) * s + j * 1.44, 1.989, 1.067 * k, 2.74, 0.089, 1.061, 0.04)
        box(land, 0xbb6750, (BX - 3) * s + j * 1.44, 2.038, 1.067 * k, 2.251, 0.063, 0.728, 0.029)
      }
    for (let j of [-1, 1]) {
      const a = group(land, s * (BX - 3), 1, 9 * j)
      a.rotation.x = j * Math.atan(1 / 3)
      box(a, choc, 0, -0.336, 0, 5.986, 0.644, 6.325)
      for (let i = 0; i < 14; i++)
        box(a, i % 2 === 0 ? 0xfa818a : icing, 0, -0.029, (i - 6.5) * 0.452, 5.96, 0.115, 0.455, 0.034)
      for (let k of [-1, 1]) box(a, lemon, k * 2.66, 0.056, 0, 0.273, 0.088, 6.31, 0.03)
      for (let n = 0; n < 3; n++)
        for (let k of [-1, 1])
          box(a, chip, k * 0.486, 0.044, (n - 1) * 1.21, 0.221, 0.048, 1.278, 0.021).rotation.y =
            j * k * 0.976
      const tree = group(props, (BX - 1.01) * s, 0, (BZ - 2.41) * j)
      cyl(tree, biscuit, 0, 1.686, 0, 0.24, 0.31, 3.379, 12)
      for (let i = 0; i < 3; i++)
        ball(
          tree,
          tints[(i + (s > 0 ? 3 : 1)) % 6],
          0,
          2.63 + i * 0.939,
          0,
          1.23 - i * 0.19,
          0.929,
          1.23 - i * 0.19,
          12
        )
      star(tree, lemon, 0, 5.476, 0, 0.442)
      gingerHouse(
        outer,
        j * 11.72,
        s * 23.527,
        s > 0 ? PI + j * 0.32 : -j * 0.29,
        tints[(s > 0 ? 2 : 1) + (j === 1 ? 1 : 0)]
      )
      pop(outer, s * 17.736, j * 20.53, 7.922, 2.13, tints[s === j ? 2 : 1], j > 0 ? PI + 0.14 : -0.19)
      cane(outer, j * 8.682, s * 25.128, 8.786, berry, j === 1 ? 0 : PI)
    }
    gingerHouse(outer, 27 * s, 2, (-s * PI) / 2, s === 1 ? peach : pistachio)
    for (let k = -7; k <= 7; k++) {
      let x = k * 3.986,
        z = s * (BZ - 0.114)
      const stub = group(land, x, 0, z)
      cyl(stub, icing, 0, 0.425, 0, 0.156, 0.168, 0.926, 10)
      ball(stub, tints[(k + 12) % 6], 0, 0.915, 0, 0.233, 0.27, 0.234, 10)
      if (k < 7) rod(land, s > 0 ? berry : pistachio, [x, 0.526, z], [x + 3.986, 0.526, z], 0.076)
    }
    for (let k = -8; k <= 8; k++) {
      let x = (BX - 0.14) * s,
        z = k * 3,
        y = terrain(x, z)
      cyl(land, icing, x, y + 0.436, z, 0.144, 0.172, 0.966, 10)
      ball(land, tints[(k + 12) % 6], x, y + 0.958, z, 0.233, 0.27, 0.234, 10)
      if (k < 8) rod(land, berry, [x, y + 0.55, z], [x, terrain(x, z + 3) + 0.55, z + 3], 0.078)
    }
  }
  for (let i = 0; i < 19; i++) {
    let a = (i * TAU) / 19 + 0.212,
      x = 33 * Math.cos(a),
      z = 31 * Math.sin(a)
    const h = 4 + rnd() * 8
    if (z < -15 && Math.abs(x) < 10) continue
    pop(outer, x, z, h, 1.47 + rnd() * 1.42, tints[(i * 5) % 6], Math.atan2(-x, -z))
    for (let j = 0; j < 4; j++)
      ball(
        outer,
        tints[(i + j) % 6],
        x + j * 2.826,
        -1.797,
        z + rnd() * 2,
        1.44 + rnd() * 1.5,
        1.85 + rnd() * 3,
        1.95,
        10
      )
  }
  carousel(outer, scenery, updates)
  coaster(outer, scenery, updates)
  palace(outer, scenery, 0.12, 30.52, updates)
  for (let i of [-1, 1]) cane(outer, 5.1 * i, 21.348, 8.657, 0x926ffe, i < 0 ? 0 : PI)
  for (let i = 0; i < 8; i++) {
    let x = 23.56 * (i % 2 ? 1 : -1),
      z = (Math.floor(i / 2) - 1.5) * 8.3
    swirl(outer, x, -1.49, z, 2.46, icing)
    strawberry(outer, x, 2.026, z, 1.163)
  }
  for (const args of current.walls) wafer(props, ...args)
  for (const args of current.stacks) macarons(props, ...args)
  addStations(land, details)
  fuse(land, 'dull', true)
  fuse(props, 'skin', true)
  fuse(outer, 'dull', false, false)
  const sprinkles = group(scene)
  for (let i = 0; i < 149; i++) {
    const a = TAU * rnd(),
      d = 18 + rnd() * 14
    let o = box(
      sprinkles,
      tints[i % 6],
      Math.sin(a) * d,
      3.1 + rnd() * 21,
      Math.cos(a) * d,
      0.094,
      0.379,
      0.084
    )
    o.rotation.set(rnd() * PI, rnd() * PI, rnd() * PI)
  }
  fuse(sprinkles, 'flat', false, false)
  updates.push((t) => {
    sprinkles.rotation.y = t * 0.06
    sprinkles.position.y = Math.sin(0.872 * t) * 1.16
  })
  return {
    update(t) {
      for (let f of updates) f(t)
    },
    land,
    props,
    outer,
    details,
  }
}

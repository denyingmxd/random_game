import { T, V, P, Kit, group, loft, canvas, canvasTexture, makeMaterial } from './kit.js'
import { TAU } from './space.js'
import { HarborRide } from './harbor-ride.js'
import { fineDetails, label, localPoint, sides, white, pearl, dark, surface, tube } from './harbor-detail.js'

// Bay Glory sits on the eastern end of the park. The upper gondola roof is
// 128 m above the promenade. All 28 capsules remain upright under gravity.
const hinge = 1.262,
  hub = 66.2 + hinge,
  rideRadius = 59.44,
  count = 28,
  period = 1800
const cx = 76,
  cz = 225.5,
  azimuth = 0.213
const gem = new T.Color(1.85, 1.37, 0.89)
const sin = Math.sin,
  cos = Math.cos
function capsule() {
  const k = new Kit()
  const shell = (rows, color, mat) => k.mesh(loft(rows, 12, 'y', 0.82), 0, 0, 0, color, mat)
  // Deep curved side glazing, narrow mullions and a lit interior waist rail.
  shell(
    [
      [-1.23, 1.94, 3.17],
      [-0.84, 2.28, 3.39],
      [0.52, 2.33, 3.4],
      [1.21, 1.96, 3.02],
    ],
    0x386379,
    'glass'
  )
  shell(
    [
      [-1.99, 0, 0],
      [-1.84, 1.43, 2.39],
      [-1.46, 1.92, 3.05],
      [-1.19, 2.03, 3.23],
    ],
    0x6d4c4b,
    'metal'
  )
  shell(
    [
      [1.14, 2.022, 3.077],
      [1.47, 1.87, 2.92],
      [1.93, 1.32, 2.25],
      [2.19, 0.24, 0.48],
      [2.23, 0, 0],
    ],
    0xeee1cc,
    'metal'
  )
  shell(
    [
      [1.115, 2.075, 3.143],
      [1.265, 2.06, 3.122],
    ],
    gem,
    'light'
  )
  shell(
    [
      [-1.27, 2.011, 3.211],
      [-1.107, 2.131, 3.316],
    ],
    0xf39857,
    'light'
  )
  k.cyl(0, 2.28, 0, 0.23, 0.39, 0.16, 0xff6854, 'light', 8)
  for (let j = 0; j < 12; j++) {
    const a = (TAU * j) / 12
    const x = Math.sign(cos(a)) * Math.abs(cos(a)) ** 0.82,
      z = Math.sign(sin(a)) * Math.abs(sin(a)) ** 0.82
    // Profiled frame strips hug the window; no hidden closed cylinders.
    const strip = (y, w, d) => sides.map((s) => [w * x + s * 0.061 * sin(a), y, d * z - s * 0.061 * cos(a)])
    surface(
      k,
      [
        strip(-1.124, 2.227, 3.281),
        strip(-0.837, 2.313, 3.424),
        strip(0.517, 2.359, 3.43),
        strip(1.198, 2.032, 3.084),
      ],
      pearl,
      'metal'
    )
  }
  for (const s of sides) {
    // Paired bearings coincide with the rotating yoke's axis. The glazed
    // body stays upright as the yoke revolves underneath or overhead.
    k.cyl(0, hinge, s * 3.192, 0.396, 0.396, 0.833, dark, 'metal', 10, P)
    k.cyl(0, hinge, s * 3.65, 0.293, 0.293, 0.206, 0xf7c895, 'light', 8, P)
    k.cyl(0, hinge, s * 3.788, 0.223, 0.223, 0.131, 0x626568, 'metal', 7, P)
    k.box(s * 2.315, -0.184, 0.16, 0.077, 0.115, 3.66, 0xd8b990, 'light')
    k.box(0, 0.847, s * 3.293, 1.94, 0.127, 0.07, 0xffdb94, 'light')
    k.box(0, -1.735, s * 2.338, 1.65, 0.127, 0.072, 0xe7bca5, 'metal')
    k.box(0, -1.931, s * 1.83, 3.047, 0.183, 0.253, 0xbabcc0, 'metal')
  }
  return k.build(null)
}
function spokes() {
  const time = { value: 0 }
  // Paired strips sweep along the irradiated cables. All light segments use
  // the same draw call; the pulse travels independently of the wheel speed.
  const colors = new T.ShaderMaterial({
    uniforms: { time },
    vertexColors: true,
    vertexShader: `
      varying vec3 shade;
      uniform float time;
      void main(){
        float r=length(position.xy);
        float a=atan(position.y,position.x);
        float phase=time*.31;
        float gradient=.5+.5*cos(a*2.-phase-r*.028);
        float second=.5+.5*sin(phase*.59+.72*sin(a*3.));
        float white=smoothstep(.55,.99,.5+.5*sin(a*4.+r*.044-phase*1.17));
        vec3 rose=mix(vec3(1.66,.092,.019),vec3(1.66,.122,.476),gradient);
        vec3 cool=mix(vec3(.259,.34,1.94),vec3(.031,1.23,1.41),gradient);
        vec3 lamps=mix(rose,cool,smoothstep(.13,.88,second));
        lamps=mix(lamps,vec3(1.93,1.39,.988),white*.83);
        vec4 mv=modelViewMatrix*vec4(position,1.);
        shade=mix(lamps*color,vec3(.137,.192,.291),smoothstep(60.,324.,length(mv.xyz))*.69);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `varying vec3 shade;void main(){gl_FragColor=vec4(shade,1.);}`,
  })
  const k = new Kit(),
    trusses = new Kit()
  const p = (a, r, z) => [r * cos(a), r * sin(a), z]
  for (const s of sides) {
    k.ring(0, 0, s * 1.42, 55.78, 0.42, 0xb0aca8, 'solid', 0, 0, 168)
    k.ring(0, 0, s * 1.82, 55.8, 0.215, white, colors, 0, 0, 168)
    k.ring(0, 0, s * 1.23, 53.55, 0.164, 0xf5dcd4, colors, 0, 0, 140)
  }
  for (let i = 0; i < count; i++) {
    const a = (TAU * i) / count
    for (const s of sides) {
      k.rod(p(a - 0.094 * s, 3.7, s * 3.56), p(a, 55.51, s * 1.39), 0.134, 0xffedda, colors, 5)
      trusses.rod(
        p(a + 0.129 * s, 5.2, s * 3.06),
        p(a + (TAU / count) * 0.47, 53.72, s * 1.22),
        0.063,
        0xd7d9dc,
        'solid',
        4
      )
    }
    k.plane(...p(a, 55.66, -1.98), 5.83, 5.83, 0x9a5047, 'glow')
    for (let j = 0; j < 4; j++) {
      const lo = a + (j * TAU) / (count * 4),
        hi = a + ((j + 1) * TAU) / (count * 4),
        s = j % 2 ? 1 : -1
      trusses.rod(p(lo, 55.8, s * 1.41), p(hi, 55.8, -s * 1.41), 0.123, 0xc1b8af, 'solid', 4)
      trusses.rod(p(lo, 55.81, s * 1.4), p(hi, 53.56, s * 1.22), 0.094, 0xb5bac1, 'solid', 4)
      trusses.rod(p(hi, 53.56, s * 1.22), p(hi, 55.81, s * 1.4), 0.074, 0xddd8ce, 'solid', 4)
    }
  }
  return { k, time, trusses }
}
function hanger() {
  // Like its attached exterior shell, the local hanger is replaced by
  // the headliner assembly while looking out from inside a cabin.
  const k = new Kit()
  for (const s of sides) {
    k.rod([55.8, 0, s * 1.4], [56.337, 0, s * 3.687], 0.267, 0xb5aeae, 'metal', 5, 0.413)
    k.rod([56.318, 0, s * 3.687], [rideRadius, 0, s * 3.687], 0.211, 0x938681, 'metal', 5, 0.262)
    k.box(56.83, 0, s * 1.76, 1.48, 0.307, 0.132, gem, 'light')
  }
  k.rod([56.273, 0, -3.67], [56.273, 0, 3.67], 0.364, dark, 'metal', 8)
  return k.build(null)
}
function structure(k) {
  for (const side of sides) {
    for (const s of sides) {
      // Curving, flared fin supports. The broad shoulders merge into a
      // rounded bearing, with an open lower arch between the feet.
      const rows = [
        [0.05, 1.64, 1.59, 21.75, 10.96],
        [2.86, 1.49, 1.43, 20.78, 10.68],
        [12.33, 1.58, 1.26, 17.31, 9.83],
        [31, 2.32, 1.06, 11.18, 8.47],
        [48, 3.03, 1.05, 6.27, 7.48],
        [55.3, 3.78, 1.09, 4.37, 6.95],
        [60.71, 4.17, 1.23, 2.48, 6.44],
        [65.68, 4.05, 1.41, 1.38, 6.31],
        [69.41, 3.17, 1.27, 0.52, 6.44],
        [71.66, 1.82, 0.81, 0.49, 6.46],
        [72.16, 0, 0, 0.16, 6.54],
      ].map(([y, w, d, x, z]) => [y, w, d, x * s, z * side])
      k.mesh(loft(rows, 12, 'y', 0.67), 0, 0, 0, 0xf3e9d9, 'solid')
      const edge = rows.slice(0, -1).map(([y, w, d, x, z]) => [x + w * s * 0.72, y, z + side * d * 0.81])
      tube(k, edge, 0.141, gem, 'light', 34)
      tube(
        k,
        rows.slice(0, 7).map(([y, w, d, x, z]) => [x - w * s * 0.78, y, z + side * d * 0.739]),
        0.079,
        0xffb08d,
        'light',
        22
      )
      k.box(s * 21.58, 0.527, side * 10.96, 4.68, 1.055, 4.28, 0xbcb8b4)
      k.box(s * 21.58, 0.987, side * 10.96, 4.89, 0.165, 4.47, 0xffd195, 'light')
      k.box(s * 21.58, 1.181, side * 10.96, 4.54, 0.31, 4.16, 0x57525a, 'metal')
      for (const u of sides)
        for (const v of sides)
          k.cyl(s * 21.58 + u * 1.79, 1.434, side * 10.96 + v * 1.61, 0.136, 0.17, 0.294, dark, 'metal', 6)
    }
    k.cyl(0, hub, side * 6.18, 5.58, 5.58, 2.86, 0xe2dfdb, 'solid', 40, P)
    k.cyl(0, hub, side * 7.675, 4.24, 4.24, 0.35, 0x283544, 'metal', 40, P)
    k.ring(0, hub, side * 7.88, 3.76, 0.198, gem, 'light', 0, 0, 48)
    k.ring(0, hub, side * 7.92, 2.89, 0.069, 0x89bac1, 'light', 0, 0, 40)
    // A luminous crest, legible from either side.
    for (let j = -1; j <= 1; j++) {
      const path = []
      for (let i = 0; i < 8; i++)
        path.push([-2.31 + 0.659 * i, hub + j * 0.62 + 0.392 * sin(i * 0.88 + j * 0.19), side * 7.98])
      tube(k, path, 0.136, j > 0 ? 0xffd09c : 0xb4eaff, 'light', 15)
    }
    k.plane(0, hub, side * 8.1, 16, 16, 0x996844, 'glow')
  }
  k.cyl(0, hub, 0, 3.94, 3.94, 12.9, 0x979998, 'metal', 32, P)
  k.cyl(0, hub, 0, 5.11, 5.11, 6.03, 0x293c51, 'metal', 32, P)
}
// The glazed concourse has one continuous, backlit mural. Its perspective
// guides, station diagrams and cabin numbers are drawn locally once.
function concourse() {
  const c = canvas(2304, 320)
  const wall = c.createLinearGradient(0, 0, 0, 320)
  wall.addColorStop(0, '#1a2635')
  wall.addColorStop(0.143, '#4e667c')
  wall.addColorStop(0.154, '#abc1cc')
  wall.addColorStop(0.159, '#203143')
  wall.addColorStop(0.716, '#48586a')
  wall.addColorStop(0.734, '#1d3346')
  wall.addColorStop(0.797, '#243748')
  wall.addColorStop(1, '#546c80')
  c.fillStyle = wall
  c.fillRect(0, 0, 2304, 320)
  for (let i = 0; i < 36; i++) {
    const u = i * 64
    c.fillStyle = '#101d29aa'
    c.fillRect(u, 0, 3, 236)
    c.fillStyle = '#a5ccdd58'
    c.fillRect(u + 3, 0, 1, 236)
    c.strokeStyle = '#15293878'
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(u, 232)
    c.lineTo((u - 1152) * 1.117 + 1152, 320)
    c.stroke()
    if (i % 4 === 1) {
      c.fillStyle = '#d7eaff'
      c.fillRect(u, 31, 127, 5)
      c.fillStyle = '#b0cae755'
      c.fillRect(u, 283, 127, 3)
    }
  }
  for (let i = 0; i < 4; i++) {
    const u = 108 + i * 561
    c.fillStyle = '#0d2333'
    c.fillRect(u, 74, 424, 132)
    const glow = c.createLinearGradient(u, 0, u + 400, 0)
    glow.addColorStop(0, '#194754')
    glow.addColorStop(0.387, '#1a6575')
    glow.addColorStop(1, '#13364a')
    c.fillStyle = glow
    c.fillRect(u + 4, 78, 416, 124)
    c.fillStyle = '#e3f1ed'
    c.font = '700 18px "Microsoft YaHei",Arial'
    c.textAlign = 'left'
    c.fillText(['搭乘须知', '漫游港湾', '湾区之光', '观景指南'][i], u + 22, 109)
    c.fillStyle = '#8bced9'
    c.font = '600 11px Arial'
    c.fillText('O H   B A Y     /     S H E N Z H E N', u + 21, 128)
    c.fillStyle = '#e1c8a1'
    c.fillRect(u + 22, 142, 141, 1.5)
    c.font = 'bold 21px Arial'
    c.fillText('B A Y   G L O R Y', u + 21, 174)
    c.strokeStyle = '#9ee8f4'
    c.lineWidth = 1.2
    c.beginPath()
    for (let j = 0; j < 28; j++) {
      const a = (TAU * j) / 28
      const x = u + 320 + cos(a) * 47,
        y = 139 + sin(a) * 47
      c.moveTo(u + 320, 139)
      c.lineTo(x, y)
      c.moveTo(x + 2, y)
      c.arc(x, y, 2, 0, TAU)
    }
    c.moveTo(u + 367, 139)
    c.arc(u + 320, 139, 47, 0, TAU)
    c.stroke()
    c.strokeStyle = '#ffdaa4'
    c.lineWidth = 3
    c.beginPath()
    c.moveTo(u + 303, 191)
    c.lineTo(u + 320, 139)
    c.lineTo(u + 337, 191)
    c.stroke()
    c.fillStyle = '#fbe8ba'
    c.fillRect(u, 213, 424, 3)
  }
  // Waist-high boarding turnstiles and overhead gantries behind the doors.
  for (let i = 0; i < 9; i++) {
    const x = i * 256
    const wash = c.createLinearGradient(x + 41, 0, x + 102, 0)
    wash.addColorStop(0, '#485465')
    wash.addColorStop(0.5, '#98a7ad')
    wash.addColorStop(1, '#566977')
    c.fillStyle = wash
    c.fillRect(x + 41, 187, 61, 88)
    c.fillStyle = '#152738'
    c.fillRect(x + 45, 191, 53, 15)
    c.fillStyle = '#71ffcc'
    c.fillRect(x + 61, 196, 21, 4)
    c.fillStyle = '#628fa978'
    c.fillRect(x + 102, 212, 91, 56)
    c.fillStyle = '#acd4e2'
    c.fillRect(x + 102, 210, 92, 2)
    c.fillStyle = '#4f5c68'
    c.fillRect(x + 200, 50, 7, 194)
    c.fillStyle = '#e7dfc9'
    c.fillRect(x + 208, 51, 2, 193)
    c.fillStyle = '#172635'
    c.fillRect(x + 59, 49, 91, 27)
    c.fillStyle = '#e5e6d5'
    c.font = '700 14px Arial'
    c.fillText('GATE   0' + (i + 1), x + 72, 68)
  }
  return makeMaterial({ map: canvasTexture(c), vertexColors: true })
}
// From the lowest cabin the boarding edge occupies the foreground.
// Keep rails outside the swept radius of the exterior yokes.
function platformDeck(frame, street) {
  const c = canvas(2048, 384),
    k = new Kit()
  c.fillStyle = '#444b52'
  c.fillRect(0, 0, 2048, 384)
  for (let i = 0; i < 32; i++) {
    const u = i * 64
    const sheet = c.createLinearGradient(u, 0, u + 64, 0)
    sheet.addColorStop(0, '#8a8c89')
    sheet.addColorStop(0.07, '#74797c')
    sheet.addColorStop(0.964, '#6e7376')
    sheet.addColorStop(1, '#46494d')
    c.fillStyle = sheet
    c.fillRect(u, 0, 62, 384)
    for (const top of [21, 97, 278, 352]) {
      c.fillStyle = '#3d4145'
      c.fillRect(u + 5, top, 53, 2)
      c.fillStyle = '#bcbdb5'
      c.fillRect(u + 5, top + 2, 53, 1)
    }
    for (const y of [10, 263, 368])
      for (const x of [u + 6, u + 55]) {
        c.fillStyle = '#363a40'
        c.fillRect(x, y, 3, 4)
        c.fillStyle = '#c3c7c5'
        c.fillRect(x, y + 2, 3, 2)
      }
    c.fillStyle = '#242e39'
    c.fillRect(u, 47, 64, 29)
    c.fillStyle = '#ffb645'
    c.beginPath()
    c.moveTo(u, 47)
    c.lineTo(u + 32, 47)
    c.lineTo(u + 61, 76)
    c.lineTo(u + 29, 76)
    c.closePath()
    c.fill()
  }
  c.fillStyle = '#ecac56'
  c.fillRect(0, 102, 2048, 6)
  c.fillStyle = '#d1b588'
  c.fillRect(0, 222, 2048, 26)
  for (let i = 0; i < 184; i++)
    for (const y of [230, 241]) {
      c.fillStyle = '#967654'
      c.beginPath()
      c.arc(6 + 11.17 * i, y, 3.711, 0, TAU)
      c.fill()
      c.fillStyle = '#f7dfa7'
      c.beginPath()
      c.arc(5 + 11.17 * i, y - 1, 2.526, 0, TAU)
      c.fill()
    }
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  // Markings face passengers stepping out of a cabin.
  c.save()
  c.translate(2048, 327)
  c.rotate(Math.PI)
  for (let i = 0; i < 5; i++) {
    const u = 220 + 402 * i
    c.fillStyle = '#292f35'
    c.fillRect(u - 125, 123, 250, 81)
    c.fillStyle = '#f4d397'
    c.font = 'bold 29px "Microsoft YaHei",sans-serif'
    c.fillText('注意站台间隙', u, 148)
    c.font = '600 17px Arial'
    c.fillText('WATCH YOUR STEP', u, 183)
    for (const x of [u - 151, u + 151]) {
      c.strokeStyle = '#d5ebeb'
      c.lineWidth = 7
      c.beginPath()
      c.moveTo(x - 16, 183)
      c.lineTo(x, 138)
      c.lineTo(x + 16, 183)
      c.stroke()
    }
  }
  c.restore()
  const map = canvasTexture(c)
  map.anisotropy = 4
  const deck = makeMaterial({ map, vertexColors: true, shininess: 46, specular: 0x2a3543 }, true)
  k.box(0, 4.116, 0, 26.065, 0.037, 8.359, 0x424653)
  for (const s of sides)
    k.local(0, 0, 0, s < 0 ? Math.PI : 0, () => {
      k.box(0, 4.334, 6.537, 26.06, 0.48, 4.719, 0x505761)
      k.plane(0, 4.581, 6.537, 26.04, 4.675, white, deck, 0, -P)
      k.box(0, 4.561, 4.152, 26.067, 0.082, 0.079, 0xf8c181, 'light')
      k.box(0, 4.496, 4.148, 26.067, 0.048, 0.071, dark)
      k.box(0, 4.349, 2.814, 24.378, 0.179, 0.279, 0x636973, 'metal')
      for (let j = -7; j <= 7; j++) {
        const x = j * 1.766
        k.box(x, 4.286, 2.814, 0.291, 0.329, 0.48, 0x414850)
        if (Math.abs(j) < 4) continue
        k.box(x, 5.046, 8.74, 0.091, 0.952, 0.097, 0x9fa9b4, 'metal')
        k.box(x, 4.667, 8.74, 0.198, 0.185, 0.193, dark)
        k.box(x, 4.776, 8.74, 0.17, 0.036, 0.15, 0x86efd9, 'light')
      }
      for (const b of sides) {
        k.box(b * 9.426, 5.529, 8.74, 5.972, 0.088, 0.096, 0xbdbab7, 'metal')
        k.box(b * 9.426, 5.033, 8.74, 5.972, 0.044, 0.059, 0x9aa2ae, 'metal')
        k.box(b * 6.414, 5.015, 9.328, 0.115, 1.076, 1.247, 0x303c4b)
        k.box(b * 6.414, 5.574, 9.329, 0.127, 0.055, 1.302, 0x96eee8, 'light')
        k.box(b * 10.828, 4.97, 6.477, 0.214, 0.771, 0.965, 0x363c48)
        k.box(b * 10.828, 5.376, 6.477, 0.22, 0.051, 0.968, 0xa2f1de, 'light')
        k.box(b * 10.828, 5.471, 6.798, 0.245, 0.18, 0.329, 0x1c232c)
        k.box(b * 10.828, 5.479, 6.618, 0.157, 0.074, 0.034, 0x74ffc3, 'light')
      }
    })
  return fineDetails(k, frame, street, '湾区之光 • Boarding platforms')
}
function terminal(k, space, street) {
  const backdrop = concourse()
  const box = (x, z, w, d, h, kind = 'block', base = 0, a = 0) => {
    const p = localPoint(cx, cz, azimuth, x, z)
    space.add(...p, w, d, h, azimuth + a, kind, base)
  }
  for (const u of sides)
    for (const v of sides) {
      box(u * 21.58, v * 10.96, 4.67, 4.36, 3.73, 'pier')
      box(u * 19.15, v * 10.33, 4.47, 2.95, 11.22, 'pier', 3.73)
      box(u * 15.76, v * 9.51, 5.58, 2.84, 21.87, 'pier', 11.22)
      const p = localPoint(cx, cz, azimuth, u * 21.58, v * 10.96)
      street.glow(...p, 6.96, 7.03, '#ffb678', 0.87)
    }
  // Boarding platforms are just below the lowest capsule. The gap at
  // either side of the terminal stays open to the seafront.
  box(0, 0, 25.8, 17.6, 4.1)
  k.box(0, 1.91, 0, 25.8, 3.82, 17.6, 0x232e3a)
  k.box(0, 3.93, 0, 26.28, 0.329, 18, 0xe1dad3)
  for (const side of sides) {
    k.local(0, 0, side * 8.82, side < 0 ? Math.PI : 0, () => {
      k.box(0, 3.68, 0.41, 26.33, 0.136, 1.41, 0xffebbf, 'light')
      for (let i = -4; i <= 4; i++) {
        k.plane(i * 2.786, 1.84, 0.037, 2.78, 3.41, white, backdrop, 0, 0, [(i + 4) / 9, 0, 1 / 9, 1])
        k.box(i * 2.786 - 1.373, 1.883, 0.096, 0.095, 3.773, 0.174, 0x84868a, 'metal')
      }
      k.box(0, 3.903, 0.39, 26.7, 0.47, 1.7, 0x777f88, 'metal')
      k.box(0, 5.143, 1.174, 12.93, 2.113, 0.357, 0x1e3445)
      k.box(0, 6.216, 1.189, 12.992, 0.066, 0.419, 0x9de9f8, 'light')
      label(k, 'eye', 0, 5.146, 1.386, 8.403, 1.827)
      label(k, 'bay', 0, 5.146, 0.978, 9.433, 1.829, Math.PI)
      k.box(0, 2.837, 0.233, 5.779, 1.028, 0.182, dark)
      label(k, side < 0 ? 'tickets' : 'exit', 0, 2.837, 0.341, 5.69, 0.949)
      for (let i = -2; i <= 2; i++) {
        k.box(i * 1.435, 1.124, 0.188, 0.038, 2.244, 0.055, 0x9a9b9c, 'metal')
        k.box(i * 1.435, 1.055, 0.218, 0.99, 0.057, 0.048, 0x55c7d7, 'light')
      }
      for (const s of sides) {
        k.box(s * 7.81, 0.558, 0.44, 5.36, 1.19, 0.962, 0xc9c1b3)
        k.box(s * 7.81, 1.159, 0.575, 5.59, 0.071, 1.17, 0x44474d)
        k.box(s * 7.81, 0.974, 0.942, 5.239, 0.065, 0.049, 0xffc891, 'light')
        k.box(s * 7.81, 0.495, 0.945, 5.318, 0.871, 0.083, 0x334553)
        for (let n = -1; n <= 1; n++) {
          const x = s * 7.81 + n * 1.634
          k.box(x, 0.491, 1.008, 1.521, 0.662, 0.059, 0xa2937c)
          k.box(x, 1.397, 0.557, 0.124, 0.385, 0.134, 0xb2b9c2, 'metal')
          k.box(x, 1.583, 0.599, 0.872, 0.493, 0.124, 0x182939, 'solid', 0, -0.154)
          label(k, s < 0 ? 'booking' : 'pickup', x, 1.58, 0.708, 0.744, 0.264)
          k.box(x, 1.229, 0.936, 0.628, 0.067, 0.235, 0x394555, 'metal')
        }
        k.box(s * 8.26, 3.153, 0.222, 3.271, 0.758, 0.134, dark)
        label(k, side < 0 ? 'boarding' : 'info', s * 8.26, 3.153, 0.304, 3.14, 0.685)
      }
    })
    for (const s of sides) box(s * 7.81, side * 9.335, 5.413, 1.07, 1.21, 'counter')
    const p = localPoint(cx, cz, azimuth, 0, side * 10.72)
    street.glow(...p, 18, 6, '#ffc27a', 0.91, azimuth)
    for (let j = -3; j <= 3; j++) {
      k.box(12.94 * side, 1.94, j * 2.365, 0.226, 3.542, 2.31, 0x253343, 'glass')
      k.box(13.08 * side, 1.94, j * 2.365, 0.128, 3.542, 0.093, 0xe0b77a, 'light')
    }
  }
  street.shade(cx, cz, 17.83, 11.45, 0.92, azimuth)
}
export function bayGlory(scene, space, street) {
  const frame = group(scene, cx, 0, cz)
  frame.name = '湾区之光 • Bay Glory'
  frame.rotation.y = azimuth
  const ride = new HarborRide(frame, street, { hub, hinge, rideRadius, count, period })
  const fixed = new Kit()
  structure(fixed)
  terminal(fixed, space, street)
  fixed.build(frame)
  const deck = platformDeck(frame, street)
  const { k, time, trusses } = spokes()
  const wheel = k.build(frame, 0, hub, 0)
  const lattice = fineDetails(trusses, wheel, street, '摩天轮桁架 • Rim truss')
  const repeated = (parts) =>
    parts.children.map(({ geometry, material }) => {
      const mesh = new T.InstancedMesh(geometry, material, count)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.boundingSphere = new T.Sphere(V(0, hub, 0), 65)
      frame.add(mesh)
      return mesh
    })
  const cars = repeated(capsule()),
    hangers = repeated(hanger())
  const instances = [...cars, ...hangers]
  const matrix = new T.Matrix4()
  function update(t, eye) {
    lattice.visible = !!eye && (eye.x - cx) ** 2 + (eye.z - cz) ** 2 < 159 ** 2
    deck.visible = !!eye && (eye.x - cx) ** 2 + (eye.z - cz) ** 2 + (eye.y || 0) ** 2 < 87 ** 2
    const phase = ride.sample(t)
    wheel.rotation.z = phase
    time.value = t
    let visible = 0
    for (let i = 0; i < count; i++) {
      if (ride.active && i === ride.index) continue
      const a = phase + (TAU * i) / count
      const lean = 0.003 * sin(a + t * 0.77)
      matrix
        .makeRotationZ(lean)
        .setPosition(rideRadius * cos(a) + hinge * sin(lean), hub + rideRadius * sin(a) - hinge * cos(lean), 0)
      for (const m of cars) m.setMatrixAt(visible, matrix)
      matrix.makeRotationZ(a).setPosition(0, hub, 0)
      for (const m of hangers) m.setMatrixAt(visible, matrix)
      visible++
    }
    for (const m of instances) {
      m.count = visible
      m.instanceMatrix.needsUpdate = true
    }
  }
  update(0)
  return { update, ride }
}

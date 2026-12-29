// First-person tourer rig. The origin is the driver's eye and -Z is forward.
// Measurements are in metres, including the 35 cm wheel and operator's hands.
import { T, V, P, build, group, mat, canvas, canvasTexture, loft } from './kit.js'
import { clamp, smooth, TAU } from './space.js'
import { roadBase } from './cartography.js'
import { C, M, equipMaterials, lead } from './agent-parts.js'
import { foreArm } from './agent-suit.js'

const sides = [-1, 1]
const dark = 0x101821,
  black = 0x090e15,
  graphite = 0x323e4b,
  padding = 0x202a37
const satin = 0x87939d,
  bright = 0xbac9cf,
  amber = 0xff9148,
  ice = 0x93eaff
const xAxis = V(1, 0, 0)
const sin = Math.sin,
  cos = Math.cos
const wheelY = -0.272,
  wheelZ = -0.493,
  tilt = -0.232

// One small screen texture contains the main binnacle and centre display.
// Static frames and tick marks are painted once, then reused on every update.
function panelTexture() {
  const width = 960,
    h = 192,
    split = 520
  const bg = canvas(width, h),
    c = canvas(width, h)
  const label = (ctx, text, x, y, size, color, weight = 600) => {
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = color
    ctx.font = weight + ' ' + size + 'px "Segoe UI","Microsoft YaHei",sans-serif'
    ctx.fillText(text, x, y)
  }
  const line = (ctx, pts, color, w) => {
    ctx.strokeStyle = color
    ctx.lineWidth = w
    ctx.beginPath()
    for (const [x, y] of pts) ctx.lineTo(x, y)
    ctx.stroke()
  }
  const arc = (ctx, x, y, r, from, to, color, w) => {
    ctx.strokeStyle = color
    ctx.lineWidth = w
    ctx.beginPath()
    ctx.arc(x, y, r, from, to)
    ctx.stroke()
  }
  const gradient = bg.createLinearGradient(0, 0, 0, h)
  gradient.addColorStop(0, '#08111c')
  gradient.addColorStop(0.52, '#10243a')
  gradient.addColorStop(1, '#070f1a')
  bg.fillStyle = gradient
  bg.fillRect(0, 0, width, h)
  for (let j = 0; j < 2; j++) {
    const x = j === 0 ? 103 : 417,
      y = 100
    arc(bg, x, y, 75, 2.45, 6.98, '#26506a', 9)
    arc(bg, x, y, 75, 6.15, 6.98, '#9c4946', 9)
    for (let i = 0; i < 29; i++) {
      const a = 2.45 + (i / 28) * 4.53,
        r = i % 4 ? 61 : 55
      line(
        bg,
        [
          [x + cos(a) * r, y + sin(a) * r],
          [x + cos(a) * 65, y + sin(a) * 65],
        ],
        i > 23 ? '#ff6558' : '#91c7d9',
        i % 4 ? 1.5 : 3
      )
    }
  }
  label(bg, 'km/h', 260, 141, 18, '#85c1df')
  line(
    bg,
    [
      [188, 166],
      [332, 166],
    ],
    '#31577c',
    2
  )
  label(bg, 'BAY  /  07', 260, 24, 16, '#82bce5', 700)
  bg.fillStyle = '#07111b'
  bg.fillRect(split, 0, width - split, h)
  const texture = canvasTexture(c)
  texture.generateMipmaps = false
  texture.minFilter = T.LinearFilter
  const material = new T.MeshBasicMaterial({ map: texture })
  let last = -99,
    oldVelocity = 0,
    power = 0
  function draw(car, t, game) {
    if (t >= last && t - last < 0.073) return
    c.drawImage(bg.canvas, 0, 0)
    const velocity = Math.abs(car.speed || 0),
      speed = Math.round(velocity * 3.6)
    const ratio = clamp(speed / 138, 0, 1)
    const interval = t - last
    const acceleration = interval > 0 && interval < 0.4 ? (velocity - oldVelocity) / interval : 0
    const regen = (car.brake || acceleration < -0.6) && speed > 1
    const target = regen ? -acceleration / 22 : Math.max(0, acceleration) / 13 + ratio * ratio * 0.51
    power = smooth(power, clamp(target, 0, 1), 12 * clamp(interval, 0.07, 0.5))
    oldVelocity = velocity
    last = t
    const gear = car.speed < -0.1 ? 'R' : 'D'
    const accent = regen ? '#78efb0' : '#71e5ff'
    arc(c, 103, 100, 75, 2.45, 2.45 + 4.53 * (0.075 + 0.925 * power), accent, 9)
    arc(c, 417, 100, 75, 2.45, 2.45 + 4.53 * (0.085 + 0.915 * ratio), '#f7ad63', 9)
    label(c, Math.round(power * 100) + '%', 103, 89, 29, regen ? '#78efb0' : '#ccf4ff', 600)
    label(c, regen ? 'REGEN' : 'POWER', 103, 126, 14, regen ? '#78efb0' : '#79aacf')
    label(c, gear === 'R' ? 'REVERSE' : 'DRIVE', 417, 126, 14, '#79aacf')
    label(c, gear, 417, 85, 47, car.brake ? '#ff7e67' : '#ffe1ad', 700)
    label(c, '' + speed, 260, 82, 83, '#f0fcff', 700)
    if (car.brake) label(c, 'BRAKE', 260, 174, 17, '#ff5a48', 700)
    else {
      for (let n = 0; n < 9; n++) {
        c.fillStyle = n <= ratio * 8 ? '#73dff5' : '#31546c'
        c.fillRect(189 + n * 16, 169, 12, 5)
      }
    }
    // The centre display is a local, car-up street plan.
    const pos = { x: car.x || 0, z: car.z || 0 },
      yaw = car.yaw || 0
    const profile = game?.profile
    label(c, profile?.time || '20:47', 911, 19, 18, '#cceaff', 600)
    label(c, game ? profile.short + ' · ' + game.space.district(pos).road : '湾区夜巡', 674, 19, 17, '#d5edff')
    c.save()
    c.beginPath()
    c.rect(split + 8, 36, 424, 148)
    c.clip()
    c.fillStyle = '#13293c'
    c.fillRect(split, 35, 440, 158)
    c.translate(741, 121)
    c.rotate(-yaw)
    const factor = 1.77
    c.scale(factor, factor)
    c.translate(-pos.x, -pos.z)
    if (game) {
      const b = profile.bounds
      c.drawImage(roadBase(game.space), b.minX, b.minZ, b.maxX - b.minX, b.maxZ - b.minZ)
      const r = game.circuit
      if (r.running)
        line(c, [[pos.x, pos.z], ...r.points.slice(r.index).map((s) => [s.x, s.z])], '#ffd384', 1.8)
      else if (game.gps.points.length > 1) {
        line(
          c,
          game.gps.points.map((s) => [s.x, s.z]),
          '#ffd384',
          1.75
        )
        if (game.gps.walk) {
          const park = game.gps.parking
          c.fillStyle = '#ffd384'
          c.beginPath()
          c.arc(park.x, park.z, 2.8, 0, 2 * Math.PI)
          c.fill()
        }
      }
    }
    c.restore()
    for (const { x, z, name } of profile?.labels || []) {
      const u = 741 + factor * ((x - pos.x) * cos(yaw) + (z - pos.z) * sin(yaw))
      const v = 121 + factor * ((z - pos.z) * cos(yaw) - (x - pos.x) * sin(yaw))
      if (u < 573 || u > 910 || v < 50 || v > 154 || Math.hypot(u - 741, v - 121) < 42) continue
      c.fillStyle = '#67cfe2'
      c.beginPath()
      c.arc(u, v, 4, 0, TAU)
      c.fill()
      label(c, name, u, v + 16, 15, '#d0edef')
    }
    c.save()
    c.translate(923, 61)
    c.rotate(-yaw)
    c.fillStyle = '#ff776d'
    c.beginPath()
    c.moveTo(0, -12)
    c.lineTo(5, 3)
    c.lineTo(-5, 3)
    c.fill()
    c.fillStyle = '#acccde'
    c.beginPath()
    c.moveTo(0, 12)
    c.lineTo(5, 3)
    c.lineTo(-5, 3)
    c.fill()
    c.restore()
    c.fillStyle = '#ffb053'
    c.beginPath()
    c.moveTo(741, 102)
    c.lineTo(755, 135)
    c.lineTo(741, 128)
    c.lineTo(727, 135)
    c.fill()
    texture.needsUpdate = true
  }
  draw({}, 0)
  last = -99
  return { material, draw, split: split / width }
}

const mirrorX = 0.333,
  mirrorY = 0.153,
  mirrorZ = -0.459,
  mirrorYaw = -0.162,
  mirrorTilt = 0.048
const sideX = -0.612,
  sideY = -0.145,
  sideZ = -0.677,
  sideYaw = 0.279
function mirrorFeed(cabin) {
  const housing = group(cabin, mirrorX, mirrorY, mirrorZ)
  housing.rotation.set(mirrorTilt, mirrorYaw, 0, 'YXZ')
  const frame = new T.PlaneGeometry(0.188, (0.188 * 3) / 11)
  const uv = frame.attributes.uv
  // A rear camera looks along +Z, reversing screen left and right.
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i))
  const face = new T.Mesh(frame, new T.MeshBasicMaterial({ color: 0xe2ecf7 }))
  face.position.set(0, 0.002, 0.0265)
  face.visible = false
  housing.add(face)
  // Reuse the left part of the same image for the outboard mirror.
  const oval = new T.CircleGeometry(1, 32)
  const leftUV = oval.attributes.uv
  for (let i = 0; i < leftUV.count; i++)
    leftUV.setXY(i, 0.992 - 0.536 * leftUV.getX(i), 0.085 + 0.83 * leftUV.getY(i))
  oval.scale(0.105, 0.043, 1)
  const leftHousing = group(cabin, sideX, sideY, sideZ)
  leftHousing.rotation.y = sideYaw
  const sideFace = new T.Mesh(oval, face.material)
  sideFace.position.z = 0.0125
  sideFace.visible = false
  leftHousing.add(sideFace)
  return [face, sideFace]
}
function mirrors(b, paint) {
  // Slim upper mirror on an adjustable, dark cast bracket.
  b.rod([0.324, 0.294, -0.406], [0.341, 0.155, -0.486], 0.013, black, M.rubber, 8)
  b.local(
    mirrorX,
    mirrorY,
    mirrorZ,
    mirrorYaw,
    () => {
      b.soft(0, 0, 0, 0.207, 0.066, 0.034, 0.012, dark, M.armor)
      b.soft(0, 0, 0.014, 0.202, 0.065, 0.017, 0.008, black, M.rubber)
      b.soft(0, 0.002, 0.023, 0.19, 0.0525, 0.004, 0.002, 0x33495f, M.lens)
      b.box(0.074, -0.0275, 0.024, 0.006, 0.002, 0.002, 0x5bdeaa, M.light)
    },
    mirrorTilt
  )
  // Outboard mirror housing and indicator.
  b.rod([-0.466, -0.328, -0.654], [-0.598, -0.189, -0.668], 0.022, dark, M.armor, 8, 0.035)
  b.local(sideX, sideY, sideZ, sideYaw, () => {
    b.ell(0, 0, -0.061, 0.125, 0.062, 0.058, paint, 'paint')
    b.ell(0, 0, -0.018, 0.124, 0.057, 0.023, black, M.rubber)
    b.ell(0, 0, -0.001, 0.114, 0.049, 0.012, 0x30404f, M.lens)
  })
}
function vent(b, x, y, z, w, yaw) {
  b.local(
    x,
    y,
    z,
    yaw,
    () => {
      b.soft(0, 0, 0, w, 0.061, 0.04, 0.009, graphite, M.armor)
      b.soft(0, 0, 0.008, w - 0.011, 0.052, 0.034, 0.008, black, M.rubber)
      for (let i = -2; i <= 2; i++)
        b.box(0, i * 0.009, 0.025, w - 0.015, 0.0029, 0.01, 0x384552, M.armor, 0, 0.18)
      b.soft(0, 0, 0.03, 0.035, 0.009, 0.013, 0.003, satin, M.gun)
      b.box(0, 0, 0.037, 0.023, 0.003, 0.001, dark, M.rubber)
    },
    -0.19
  )
}
function dash(b, displays) {
  // Deeply padded coaming, glass sill, and a stitched instrument hood.
  b.mesh(
    loft(
      [
        [-1.091, 0.646, 0.015, 0.337, -0.354],
        [-1.013, 0.744, 0.049, 0.339, -0.36],
        [-0.808, 0.811, 0.076, 0.34, -0.338],
        [-0.673, 0.828, 0.084, 0.343, -0.342],
        [-0.591, 0.823, 0.071, 0.343, -0.354],
        [-0.555, 0.809, 0.042, 0.345, -0.358],
        [-0.549, 0.803, 0.015, 0.345, -0.362],
      ],
      18,
      'z',
      0.36
    ),
    0,
    0,
    0,
    padding,
    M.armor
  )
  b.soft(0.34, -0.468, -0.657, 1.601, 0.26, 0.214, 0.045, 0x10171e, M.rubber)
  b.soft(0.34, -0.379, -0.551, 1.563, 0.105, 0.044, 0.012, graphite, M.armor)
  b.box(0.339, -0.324, -0.536, 1.567, 0.006, 0.013, satin, M.gun)
  b.box(0.34, -0.332, -0.528, 1.549, 0.0023, 0.008, 0x6dd6ec, M.light)
  b.box(0.34, -0.353, -0.53, 1.552, 0.03, 0.009, dark, M.rubber)
  for (let j = -1; j <= 1; j++) b.box(0.34, -0.353 + j * 0.01, -0.521, 1.548, 0.002, 0.009, 0x3c4e5b, M.armor)
  const seam = [
    [-0.427, -0.327, -0.557],
    [-0.217, -0.303, -0.599],
    [0.34, -0.309, -0.569],
    [0.789, -0.305, -0.562],
    [1.132, -0.307, -0.605],
  ]
  lead(b, seam, 0.0022, 0x7b8387, M.fabric, 32)
  b.mesh(
    loft(
      [
        [-0.993, 0.14, 0.03, 0, -0.291],
        [-0.862, 0.218, 0.062, 0, -0.246],
        [-0.751, 0.223, 0.091, 0, -0.234],
        [-0.69, 0.205, 0.079, 0, -0.221],
        [-0.665, 0.191, 0.068, 0, -0.219],
      ],
      18,
      'z',
      0.48
    ),
    0,
    0,
    0,
    0x131e29,
    M.rubber
  )
  b.local(
    0,
    -0.222,
    -0.674,
    0,
    () => {
      b.soft(0, 0, 0, 0.392, 0.157, 0.038, 0.015, 0x363d45, M.armor)
      b.soft(0, 0, 0.009, 0.383, 0.151, 0.029, 0.014, 0x0a1421, M.rubber)
      b.plane(0, 0, 0.026, 0.339, 0.126, 0xffffff, displays.material, 0, 0, [
        0.002,
        0.01,
        displays.split - 0.005,
        0.98,
      ])
      b.box(0, -0.068, 0.025, 0.301, 0.0015, 0.003, 0x377695, M.light)
    },
    -0.174
  )
  // Centre stack is angled towards the driver; the game speed HUD stays clear.
  b.local(0.34, -0.282, -0.576, -0.119, () => {
    b.soft(0, 0, 0, 0.213, 0.142, 0.061, 0.011, black, M.rubber)
    b.soft(0, -0.006, 0.031, 0.203, 0.06, 0.008, 0.003, graphite, M.armor)
    b.soft(0, -0.006, 0.036, 0.199, 0.054, 0.006, 0.002, black, M.rubber)
    for (const s of sides) {
      for (let j = -2; j <= 2; j++)
        b.box(s * 0.055, -0.004 + j * 0.008, 0.041, 0.081, 0.003, 0.007, 0x415260, M.armor, 0, 0.22)
      b.box(s * 0.054, -0.004, 0.046, 0.025, 0.006, 0.008, satin, M.gun)
      b.box(s * 0.054, -0.004, 0.051, 0.019, 0.002, 0.002, dark, M.armor)
      b.rod([0, 0.004, 0.046], [s * 0.007, -0.009, 0.046], 0.0013, 0xef614d, M.light, 6)
    }
    b.box(0, -0.009, 0.046, 0.014, 0.0024, 0.0024, 0xef614d, M.light)
  })
  b.local(
    0.34,
    -0.18,
    -0.542,
    -0.178,
    () => {
      b.soft(0, 0, 0, 0.254, 0.123, 0.038, 0.011, graphite, M.armor)
      b.soft(0, 0, 0.01, 0.248, 0.117, 0.025, 0.007, black, M.rubber)
      b.plane(0, 0, 0.024, 0.234, 0.101, 0xffffff, displays.material, 0, 0, [
        displays.split + 0.003,
        0.01,
        0.994 - displays.split,
        0.98,
      ])
      b.box(0, -0.055, 0.024, 0.082, 0.001, 0.002, 0x53859a, M.light)
    },
    -0.18
  )
  vent(b, -0.338, -0.308, -0.601, 0.139, 0.263)
  vent(b, 0.642, -0.277, -0.638, 0.179, -0.203)
  b.local(
    0.353,
    -0.406,
    -0.542,
    -0.197,
    () => {
      b.soft(0, 0, 0, 0.308, 0.114, 0.049, 0.013, dark, M.armor)
      for (const s of sides) {
        b.cyl(0.111 * s, 0, 0.023, 0.031, 0.035, 0.024, graphite, M.gun, 24, P)
        b.cyl(0.111 * s, 0, 0.037, 0.027, 0.027, 0.019, black, M.rubber, 24, P)
        b.ring(0.111 * s, 0, 0.044, 0.024, 0.0017, s === 1 ? 0xd67d64 : 0x64bfe1, M.light, 0, 0, 24)
        b.box(0.111 * s, 0.017, 0.0475, 0.002, 0.008, 0.002, bright, M.gun)
      }
      for (let i = -2; i <= 2; i++) {
        b.soft(i * 0.033, 0, 0.023, 0.029, 0.035, 0.008, 0.002, 0x2d3744, M.armor)
        b.box(i * 0.033, 0.009, 0.028, 0.013, 0.002, 0.002, i === 0 ? 0xe9432a : 0x83d4d7, M.light)
      }
    },
    -0.24
  )
}

function surrounds(b, paint) {
  // Bonnet is only a sliver beyond the windscreen. It changes colour with
  // the chosen car, independently of the dashboard materials.
  b.mesh(
    loft(
      [
        [-2.3, 0.518, 0.018, 0.34, -0.681],
        [-2.22, 0.766, 0.026, 0.34, -0.644],
        [-1.945, 0.924, 0.045, 0.34, -0.59],
        [-1.63, 0.966, 0.057, 0.34, -0.57],
        [-1.389, 0.962, 0.05, 0.34, -0.541],
        [-1.071, 0.894, 0.042, 0.34, -0.49],
      ],
      24,
      'z',
      0.5
    ),
    0,
    0,
    0,
    paint,
    'paint'
  )
  for (const s of sides) {
    const px = 0.34 + s * 0.632
    lead(
      b,
      [
        [px, -0.667, -2.217],
        [px + s * 0.028, -0.563, -1.915],
        [px + s * 0.032, -0.512, -1.612],
        [px, -0.459, -1.074],
      ],
      0.02,
      paint,
      'paint',
      16,
      7
    )
    const x = 0.34 + s * 0.742
    b.mesh(
      loft(
        [
          [-1.039, 0.026, 0.021, 0.34 + 0.78 * s, -0.391],
          [-0.885, 0.039, 0.032, 0.34 + 0.797 * s, -0.311],
          [-0.646, 0.034, 0.031, 0.34 + 0.754 * s, -0.133],
          [-0.447, 0.034, 0.032, 0.34 + 0.715 * s, 0.031],
          [-0.244, 0.038, 0.035, 0.34 + 0.677 * s, 0.161],
          [-0.121, 0.043, 0.039, 0.34 + 0.671 * s, 0.192],
        ],
        10,
        'z',
        0.51
      ),
      0,
      0,
      0,
      padding,
      M.fabric
    )
    const strip = [
      [0.34 + 0.753 * s, -0.324, -0.93],
      [0.34 + 0.729 * s, -0.139, -0.672],
      [0.34 + 0.689 * s, 0.035, -0.464],
      [0.34 + 0.645 * s, 0.156, -0.235],
    ]
    lead(b, strip, 0.011, black, M.rubber, 19, 7)
    lead(
      b,
      strip.map(([x, y, z]) => [x + 0.012 * s, y - 0.009, z + 0.014]),
      0.0041,
      0x515965,
      M.armor,
      19,
      6
    )
    // Window belt and door insert with narrow ice-blue ambient lighting.
    const door = 0.34 + s * 0.801
    b.soft(door, -0.492, -0.302, 0.147, 0.291, 0.863, 0.041, 0x1e2934, M.armor)
    b.soft(door, -0.36, -0.31, 0.143, 0.035, 0.882, 0.014, black, M.rubber)
    b.box(door - s * 0.076, -0.387, -0.299, 0.006, 0.013, 0.851, satin, M.gun)
    b.box(door - s * 0.078, -0.397, -0.299, 0.005, 0.003, 0.837, 0x67c1eb, M.light)
    b.soft(x, -0.486, -0.365, 0.036, 0.06, 0.247, 0.01, black, M.rubber)
    b.soft(x - s * 0.021, -0.475, -0.372, 0.019, 0.022, 0.172, 0.006, satin, M.gun)
    b.cyl(x, -0.359, -0.639, 0.052, 0.057, 0.028, graphite, M.armor, 20)
    b.cyl(x, -0.341, -0.639, 0.041, 0.041, 0.009, black, M.rubber, 20)
  }
  b.soft(0.34, 0.197, -0.16, 1.317, 0.067, 0.204, 0.029, 0x17202a, M.fabric)
  b.soft(0.34, 0.173, -0.222, 1.306, 0.034, 0.081, 0.013, black, M.rubber)
  mirrors(b, paint)
}

function glove(k, s) {
  // At 9 and 3 o'clock the glove closes around the rim. The thumb rests on
  // the spoke while the other four fingers curve away from the driver.
  const rubber = M.rubber
  k.ell(s * 0.022, -0.009, 0.027, 0.035, 0.053, 0.042, C.glove, rubber, 0, -0.14, s * 0.09)
  k.ell(s * 0.029, -0.014, 0.051, 0.036, 0.044, 0.039, C.leather, rubber, 0, -0.129, s * 0.12)
  k.soft(s * 0.028, -0.003, 0.066, 0.045, 0.056, 0.016, 0.007, C.graphite, M.armor, 0, 0.26, s * 0.072)
  for (let i = 0; i < 4; i++) {
    const y = 0.029 - 0.019 * i
    const d = 0.028 - 0.002 * Math.abs(i - 1),
      l = 0.012 - 0.0007 * Math.abs(i - 1)
    lead(
      k,
      [
        [s * 0.032, y, 0.039],
        [s * (d + 0.009), y, 0.012],
        [s * d, y, -0.019],
        [s * 0.004, y, -0.03],
        [-s * 0.012, y - 0.001, -0.021],
      ],
      l,
      C.glove,
      rubber,
      9,
      8
    )
    k.ell(
      s * 0.044,
      y,
      0.022,
      0.01,
      0.01,
      0.016,
      i === 3 ? C.leather : C.graphite,
      M.armor,
      0,
      -0.118,
      s * 0.11
    )
    k.box(s * 0.046, y, 0.038, 0.01, 0.009, 0.005, C.trim, rubber, 0.36 * s)
  }
  lead(
    k,
    [
      [s * 0.033, -0.022, 0.061],
      [s * 0.009, -0.001, 0.052],
      [-s * 0.009, 0.015, 0.042],
      [-s * 0.034, 0.031, 0.028],
      [-s * 0.041, 0.03, 0.014],
    ],
    0.0142,
    C.glove,
    rubber,
    12,
    9
  )
  k.ell(-s * 0.024, 0.026, 0.034, 0.017, 0.015, 0.015, C.graphite, M.armor, 0, 0.11, s * 0.19)
  lead(
    k,
    [
      [s * 0.047, 0.028, 0.047],
      [s * 0.049, 0.002, 0.055],
      [s * 0.053, -0.028, 0.048],
    ],
    0.0017,
    C.tape,
    M.fabric,
    8
  )
  k.box(s * 0.031, -0.006, 0.077, 0.026, 0.005, 0.004, C.strap, M.fabric, 0, 0.13, s * 0.16)
}

function wheel(b) {
  // Flattened lower hoop, double stitching and a centre marker.
  const rim = []
  for (let j = 0; j < 54; j++) {
    const angle = (TAU * j) / 54
    const y = Math.max(-0.144, sin(angle) * 0.174)
    rim.push(V(cos(angle) * 0.176, y, 0))
  }
  const curve = new T.CatmullRomCurve3(rim, true)
  b.mesh(new T.TubeGeometry(curve, 88, 0.019, 12, true), 0, 0, 0, 0x131a21, M.rubber)
  const seam = new T.CatmullRomCurve3(
    rim.map((p) => p.clone().multiplyScalar(0.936).setZ(0.014)),
    true
  )
  b.mesh(new T.TubeGeometry(seam, 77, 0.0017, 5, true), 0, 0, 0, 0x6b463a, M.fabric)
  for (let i = -12; i <= 12; i++) {
    const a = i * 0.084
    b.box(0.168 * sin(a), 0.168 * cos(a), 0.017, 0.006, 0.001, 0.001, 0xbd7250, M.fabric, 0, 0, -a - 0.19)
  }
  b.cyl(0, 0.173, 0, 0.0202, 0.0202, 0.016, amber, M.armor, 16, 0, P)
  b.box(0, 0.173, 0.021, 0.012, 0.025, 0.002, 0xf4aa45, M.light)
  for (const s of sides) {
    // Split spokes, satin edge and two backlit switch clusters.
    b.soft(s * 0.114, -0.005, -0.01, 0.126, 0.057, 0.039, 0.014, 0x61707b, M.gun, 0, -0.09, -s * 0.04)
    b.soft(s * 0.109, -0.001, -0.002, 0.11, 0.052, 0.034, 0.011, black, M.rubber, 0, -0.09, -s * 0.035)
    b.rod([s * 0.094, -0.022, 0.013], [s * 0.148, -0.025, 0.01], 0.002, bright, M.gun, 7)
    b.rod([s * 0.042, -0.043, -0.004], [s * 0.071, -0.141, -0.004], 0.014, graphite, M.armor, 7, 0.021)
    b.rod([s * 0.023, -0.044, 0.01], [s * 0.052, -0.136, 0.002], 0.0032, satin, M.gun, 6)
    b.soft(s * 0.109, 0, 0.015, 0.047, 0.039, 0.009, 0.004, 0x242f3b, M.armor)
    for (let row = -1; row <= 1; row++)
      b.box(s * 0.097, row * 0.01, 0.02, 0.011, 0.0032, 0.002, 0xa8deef, M.light)
    b.cyl(s * 0.119, 0, 0.021, 0.009, 0.009, 0.005, satin, M.gun, 14, P)
    b.cyl(s * 0.119, 0, 0.024, 0.007, 0.007, 0.005, dark, M.rubber, 14, P)
    b.box(s * 0.119, 0, 0.027, 0.007, 0.0018, 0.001, bright, M.light)
    if (s > 0) b.box(s * 0.119, 0, 0.027, 0.0018, 0.007, 0.001, bright, M.light)
    // Metal regenerative braking paddles behind the spokes.
    b.soft(s * 0.125, 0.042, -0.048, 0.03, 0.113, 0.019, 0.007, graphite, M.gun, 0, -0.06, -s * 0.087)
    b.box(s * 0.128, 0.081, -0.038, 0.012, 0.002, 0.001, bright, M.light)
    if (s > 0) b.box(s * 0.128, 0.081, -0.038, 0.002, 0.012, 0.001, bright, M.light)
    b.local(s * 0.17, 0.04, 0, 0, () => glove(b, s), 0, 0.233 * s)
  }
  b.mesh(
    loft(
      [
        [-0.058, 0.062, 0.056, 0, -0.01],
        [-0.011, 0.092, 0.071, 0, -0.014],
        [0.017, 0.081, 0.065, 0, -0.016],
        [0.028, 0.068, 0.051, 0, -0.013],
        [0.035, 0, 0, 0, -0.012],
      ],
      16,
      'z',
      0.706
    ),
    0,
    0,
    0,
    0x222c35,
    M.armor
  )
  for (const s of sides) {
    b.rod([0, -0.008, 0.037], [s * 0.024, 0, 0.037], 0.0027, bright, M.gun, 7)
    b.rod([s * 0.024, 0, 0.037], [s * 0.016, 0.007, 0.037], 0.0031, bright, M.gun, 7)
    b.rod([s * 0.025, 0.001, 0.039], [s * 0.017, 0.008, 0.039], 0.0011, ice, M.light, 6)
  }
  b.box(0, -0.036, 0.034, 0.025, 0.002, 0.002, 0x55606b, M.armor)
}

function column(b) {
  b.cyl(0, -0.326, -0.567, 0.049, 0.067, 0.181, dark, M.rubber, 20, P - 0.28)
  for (const s of sides) {
    b.rod([s * 0.054, -0.296, -0.583], [s * 0.152, -0.243, -0.584], 0.01, black, M.rubber, 9, 0.016)
    b.cyl(s * 0.175, -0.241, -0.583, 0.019, 0.019, 0.067, graphite, M.armor, 12, 0, P)
    b.cyl(s * 0.19, -0.241, -0.583, 0.02, 0.02, 0.004, 0x778b95, M.gun, 12, 0, P)
  }
}

// Each forearm is anchored to a glove. The elbow follows a pole below the
// wheel, so the wrists turn without stretching the sleeves or crossing hands.
function sleeve(parent, s) {
  const arm = build(parent, (k) => foreArm(k, s))
  const wrist = V(),
    Y = V(),
    X = V(),
    Z = V(),
    basis = new T.Matrix4()
  return (spin) => {
    wrist
      .set(s * 0.199, 0.029, 0.079)
      .applyQuaternion(spin.quaternion)
      .applyQuaternion(spin.parent.quaternion)
    wrist.add(spin.parent.position)
    Y.set(s * 0.41 - wrist.x, -0.425 - wrist.y, -0.154 - wrist.z).normalize()
    Z.crossVectors(xAxis, Y).normalize()
    X.crossVectors(Y, Z)
    arm.quaternion.setFromRotationMatrix(basis.makeBasis(X, Y, Z))
    arm.rotateY(s < 0 ? 3.14 : 0.42)
    arm.position.copy(wrist).addScaledVector(Y, 0.296)
  }
}

export class Cockpit {
  constructor(camera) {
    equipMaterials()
    const root = (this.root = group(camera))
    root.visible = false
    root.name = 'Seafront · driver view'
    root.userData.noProbe = true
    this.cabin = group(root)
    this.cabin.rotation.x = 0.048
    this.panel = panelTexture()
    this.paint = mat.paint.clone()
    this.paint.color.setHex(0xf66c28)
    const body = build(this.cabin, (b) => {
      surrounds(b, 0xffffff)
      dash(b, this.panel)
      column(b)
    })
    for (const m of body.children) if (m.material === mat.paint) m.material = this.paint
    this.mirrors = mirrorFeed(this.cabin)
    const pivot = group(this.cabin, 0, wheelY, wheelZ)
    pivot.rotation.x = tilt
    this.spin = group(pivot)
    build(this.spin, wheel)
    this.arms = sides.map((s) => sleeve(this.cabin, s))
    this.steer = 0
    this.update({ x: 0, z: 0, yaw: 0, speed: 0 }, 0, 0)
  }
  setMirror(texture) {
    const m = this.mirrors[0].material
    if (m.map === texture) return
    m.map = texture
    m.needsUpdate = true
    for (const face of this.mirrors) face.visible = !!texture
  }
  update(c, dt = 0, t = 0, color = 0xf66c28, game) {
    this.paint.color.setHex(color)
    const motion = clamp(Math.abs(c.speed || 0) / 24, 0, 1)
    this.steer = smooth(this.steer, clamp(c.steer || 0, -1, 1), dt * 19)
    this.spin.rotation.z = -this.steer * (1.047 - 0.206 * motion)
    this.cabin.rotation.z = this.steer * motion * 0.017
    this.cabin.rotation.x = 0.048 + (c.brake ? 0.006 * motion : 0)
    this.cabin.position.y = motion * 0.00091 * (sin(t * 27) + 0.61 * sin(t * 38))
    for (const arm of this.arms) arm(this.spin)
    this.panel.draw(c, t, game)
  }
}

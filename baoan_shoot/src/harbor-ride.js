import { T, P, V, Kit, canvas, canvasTexture, makeMaterial } from './kit.js'
import { TAU, clamp, random, mix, delta } from './space.js'
import { fineDetails, label, localPoint, sides, surface, tube, white, dark, warm } from './harbor-detail.js'

const sin = Math.sin,
  cos = Math.cos,
  pi = Math.PI
const trim = 0x918e8b,
  sill = 0x29313d,
  walnut = 0x81573f,
  teal = 0x6cdaf3
const curve = (v) => Math.sign(v) * Math.abs(v) ** 0.82
const ringPoint = (a, y, w, d) => [w * curve(cos(a)), y, d * curve(sin(a))]
const ring = (y, w, d) => Array.from({ length: 65 }, (_, i) => ringPoint((i * TAU) / 64, y, w, d))

function glassDrops() {
  const rnd = random(31174),
    c = canvas(2048, 384)
  const wash = c.createLinearGradient(0, 0, 0, 384)
  wash.addColorStop(0, '#b1d4fc1c')
  wash.addColorStop(0.25, '#a8d3ed03')
  wash.addColorStop(0.8, '#b6e4f402')
  wash.addColorStop(1, '#6b93af2e')
  c.fillStyle = wash
  c.fillRect(0, 0, 2048, 384)
  // Condensation tapers away toward the optical centre of each pane.
  for (let i = 0; i < 533; i++) {
    const x = rnd(0, 2048),
      y = rnd(0, 384)
    const r = (0.43 + (0.68 * Math.abs(y - 192)) / 192) * rnd(0.46, 2.25)
    const opacity = rnd(0.069, 0.252)
    c.strokeStyle = 'rgba(32,51,68,' + opacity + ')'
    c.lineWidth = 0.96
    c.beginPath()
    c.arc(x, y, r, 3.58, 5.9)
    c.stroke()
    c.strokeStyle = 'rgba(202,232,255,' + opacity + ')'
    c.beginPath()
    c.arc(x, y, r, 0.368, 2.452)
    c.stroke()
    if (i % 14 === 0) {
      const trail = rnd(9, 64),
        drift = rnd(-4, 4)
      const col = c.createLinearGradient(0, y, 0, y - trail)
      col.addColorStop(0, '#cce8ff21')
      col.addColorStop(1, '#d8eeff00')
      c.strokeStyle = col
      c.lineWidth = rnd(0.42, 1.76)
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(x + drift, y - trail * 0.542, x + drift * 0.3, y - trail)
      c.stroke()
    }
  }
  return makeMaterial({ map: canvasTexture(c), vertexColors: true, transparent: true, depthWrite: false })
}
function passengerDisplay(k) {
  const c = canvas(512, 144),
    texture = canvasTexture(c)
  const material = makeMaterial({ map: texture, vertexColors: true })
  k.box(2.037, 0.661, 0, 0.152, 0.514, 1.774, dark)
  k.plane(1.953, 0.66, 0, 1.662, 0.464, white, material, -P)
  let previous = ''
  return (number, height) => {
    const metres = Math.round(height),
      id = String(number).padStart(2, '0')
    if (previous === id + '-' + metres) return
    previous = id + '-' + metres
    c.fillStyle = '#102535'
    c.fillRect(0, 0, 512, 144)
    c.textBaseline = 'middle'
    c.fillStyle = '#8ad8e7'
    c.font = '700 25px "Microsoft YaHei",sans-serif'
    c.fillText('湾 区 之 光     /     B A Y   G L O R Y', 22, 28)
    c.fillStyle = '#477788'
    c.fillRect(22, 51, 467, 2)
    c.fillStyle = '#ffdfa4'
    c.font = '700 56px Arial'
    c.fillText(id, 22, 99)
    c.fillStyle = '#e6faff'
    c.font = '700 22px "Microsoft YaHei",sans-serif'
    c.fillText('号舱', 98, 111)
    c.fillStyle = '#c3e2e4'
    c.fillText('观景高度', 214, 110)
    c.font = '700 59px Arial'
    c.fillStyle = '#ffdfa4'
    c.fillText(String(metres), 319, 99)
    c.fillStyle = '#f9f9ea'
    c.font = '700 27px Arial'
    c.fillText('m', 456, 107)
    texture.needsUpdate = true
  }
}
function cabinFloor(k) {
  const c = canvas(640, 1024),
    rnd = random(8449)
  // Narrow planks run in the direction of the handrails. A baked contact
  // shadow anchors the seat without an extra lamp following the cabin.
  c.fillStyle = '#352821'
  c.fillRect(0, 0, 640, 1024)
  for (let x = 0; x < 640; x += 32) {
    for (let y = -rnd(0, 332); y < 1024; y += 339) {
      const value = rnd(0, 17)
      c.fillStyle = 'rgb(' + (107 + value) + ',' + (83 + 0.91 * value) + ',' + (69 + 0.85 * value) + ')'
      c.fillRect(x + 1, y, 30.86, 337.83)
      c.fillStyle = '#e1cca733'
      c.fillRect(x + 1, y, 1.18, 337.72)
      for (let j = 0; j < 17; j++) {
        const u = x + rnd(2, 30),
          v = y + rnd(2, 164)
        c.strokeStyle = rnd() < 0.5 ? '#33291f40' : '#dbc7ab33'
        c.lineWidth = rnd(0.43, 1.34)
        c.beginPath()
        c.moveTo(u, v)
        c.quadraticCurveTo(u + rnd(-3, 3), v + 62, u, v + rnd(98, 171))
        c.stroke()
      }
      for (const v of [y + 5, y + 332])
        for (const u of [x + 6, x + 26]) {
          c.fillStyle = '#392c20'
          c.beginPath()
          c.arc(u, v, 1.24, 0, TAU)
          c.fill()
          c.fillStyle = '#b6a68a'
          c.fillRect(u - 0.63, v - 1.1, 1.36, 1.32)
        }
    }
  }
  for (const spread of [81, 36, 16]) {
    c.fillStyle = '#1e1615'
    c.shadowColor = '#1b110fe8'
    c.shadowBlur = spread
    c.fillRect(326, 247, 203, 530)
  }
  c.shadowBlur = 0
  // Brushed threshold with contrasting grip bands at the boarding doors.
  c.fillStyle = '#414850'
  c.fillRect(562, 362, 78, 300)
  for (let i = 0; i < 8; i++) {
    c.fillStyle = '#8e8981'
    c.fillRect(566 + i * 9, 366, 5, 292)
    c.fillStyle = '#b0aba1'
    c.fillRect(566 + i * 9, 366, 1, 292)
  }
  c.strokeStyle = '#f1ae6c66'
  c.lineWidth = 22
  c.shadowColor = '#ffc685'
  c.shadowBlur = 31
  const points = ring(-1.563, 1.766, 2.892).slice(0, 64)
  c.beginPath()
  for (const [x, , z] of points) c.lineTo(320 + (320 * x) / 1.766, 512 + (512 * z) / 2.892)
  c.closePath()
  c.stroke()
  const shape = new T.Shape(points.map(([x, , z]) => new T.Vector2(x, -z)))
  const floor = new T.ShapeGeometry(shape)
  const { position, uv } = floor.attributes
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, 0.5 + position.getX(i) / 3.532, 0.5 + position.getY(i) / 5.784)
  const panel = makeMaterial(
    { map: canvasTexture(c), vertexColors: true, shininess: 16, specular: 0x221c19 },
    true
  )
  k.mesh(floor, 0, -1.563, 0, white, panel, 0, -P)
}
function cabin(parent, street) {
  const k = new Kit()
  const strip = (y, w, d, r, c, m = 'solid') => tube(k, ring(y, w, d).slice(0, 64), r, c, m, 64, 6, true)
  // Interior normals point inwards. The cabin has a true floor and ceiling
  // and a panoramic belt of glazing, not a screen-space frame.
  const lower = [
    ring(-1.563, 1.766, 2.892),
    ring(-1.411, 1.843, 2.972),
    ring(-1.147, 1.965, 3.086),
    ring(-0.957, 2.113, 3.167),
  ]
  cabinFloor(k)
  surface(k, lower, sill)
  strip(-1.513, 1.765, 2.843, 0.027, 0xf4bd7e, 'light')
  strip(-1.228, 1.895, 3.014, 0.062, trim, 'metal')
  strip(-0.982, 2.095, 3.144, 0.047, 0xa8a7a6, 'metal')
  strip(-0.938, 2.116, 3.184, 0.042, dark)
  const upper = [
    ring(1.043, 1.986, 3.056),
    ring(1.131, 1.951, 3.031),
    ring(1.348, 1.826, 2.817),
    ring(1.461, 1.538, 2.482),
    ring(1.647, 1.319, 2.226),
    ring(1.677, 0.002, 0.002),
  ]
  surface(k, upper.slice(0, 3), sill)
  surface(k, upper.slice(2, 4), 0x8e7058)
  surface(k, upper.slice(3), 0x383c48)
  strip(1.06, 1.969, 3.047, 0.043, trim, 'metal')
  strip(1.146, 1.899, 2.962, 0.028, 0xffe0ae, 'light')
  strip(1.38, 1.718, 2.696, 0.041, 0xc39c6b, 'metal')
  strip(1.448, 1.543, 2.486, 0.031, 0xffefc5, 'light')
  // The handrail sits under the main field of view even at the summit.
  strip(-0.729, 2.032, 3.04, 0.041, 0xbaa38c, 'metal')
  strip(-0.709, 2.032, 3.04, 0.018, 0xc39a62)
  for (let j = 0; j < 16; j++) {
    const a = (TAU * j) / 16
    k.rod(ringPoint(a, -1.216, 1.895, 3.014), ringPoint(a, -0.729, 2.032, 3.04), 0.023, 0x847d74, 'metal', 6)
  }
  const mullion = (a, r = 1) => {
    const points = [
      ringPoint(a, -0.983, 2.109, 3.182),
      ringPoint(a, -0.794, 2.23, 3.324),
      ringPoint(a, 0.447, 2.254, 3.314),
      ringPoint(a, 1.069, 1.991, 3.042),
    ]
    tube(k, points, 0.053 * r, dark, 'solid', 14, 8)
    const edge = points.map(([x, y, z]) => [x - 0.037 * r * cos(a), y, z - 0.037 * r * sin(a)])
    tube(k, edge, 0.023 * r, trim, 'metal', 14, 6)
  }
  // Portal frames are concentrated at the bow and stern. The large western
  // pane is uninterrupted for the view of the shopping district.
  for (const s of sides) {
    mullion(s * 0.789, 1.09)
    mullion(pi + s * 0.432, 0.714)
    mullion(s * 0.209, 0.883)
    mullion(s * P, 1.19)
    // The pivots run across the headliner, above the centre of mass.
    k.cyl(0, 1.262, s * 3.082, 0.339, 0.339, 0.663, sill, 'solid', 24, P)
    k.cyl(0, 1.262, s * 2.742, 0.285, 0.285, 0.067, 0x605b5a, 'metal', 24, P)
    k.cyl(0, 1.262, s * 2.697, 0.194, 0.194, 0.055, 0x293746, 'solid', 24, P)
    k.ring(0, 1.262, s * 2.663, 0.143, 0.009, 0x8dbeca, 'light', 0, 0, 24)
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8
      k.cyl(0.242 * cos(a), 1.262 + 0.242 * sin(a), s * 2.692, 0.022, 0.022, 0.034, 0xacaba8, 'metal', 5, P)
    }
    for (const b of sides) {
      const a = s * P + b * 0.215
      k.rod(ringPoint(a, 1.147, 1.912, 2.955), ringPoint(a, 1.33, 1.781, 2.725), 0.019, dark, 'solid', 5)
    }
  }
  // Knurled door pulls and a slim electronics enclosure on the east side.
  for (const s of sides) {
    k.rod([2.097, -0.456, s * 0.446], [2.097, 0.317, s * 0.446], 0.026, trim, 'metal', 7)
    for (const y of [-0.431, 0.305]) k.box(2.162, y, s * 0.446, 0.163, 0.045, 0.052, trim, 'metal')
    k.box(2.187, -0.189, s * 0.094, 0.033, 1.507, 0.029, dark)
    k.box(2.046, 0.326, s * 0.541, 0.121, 0.098, 0.373, 0x253441)
    k.box(1.968, 0.319, s * 0.541, 0.017, 0.022, 0.237, 0x8cf7d1, 'light')
  }
  const display = passengerDisplay(k)
  k.box(2.099, 0.928, 0, 0.201, 0.056, 1.825, trim, 'metal')
  // A freestanding upholstered bench, ceiling vents and warm reading lights.
  k.soft(0.581, -1.171, 0, 1.189, 0.611, 3.212, 0.177, 0x413936)
  k.soft(0.581, -0.954, 0, 1.228, 0.218, 3.304, 0.102, walnut)
  for (let i = -1; i <= 1; i++) {
    k.soft(0.581, -0.813, 1.063 * i, 1.167, 0.203, 1.044, 0.09, 0x3b5061)
    for (const s of sides) {
      k.box(0.581 + s * 0.462, -0.711, 1.063 * i, 0.011, 0.005, 0.815, 0x9b8f75)
      k.box(0.581, -0.711, 1.063 * i + s * 0.407, 0.926, 0.005, 0.011, 0x9b8f75)
      for (const d of sides)
        k.cyl(0.581 + s * 0.237, -0.71, 1.063 * i + d * 0.243, 0.021, 0.025, 0.009, 0x263744, 'solid', 8)
    }
  }
  for (const s of sides) {
    k.box(0.581 + s * 0.578, -1.02, 0, 0.049, 0.026, 2.954, 0xf3cf97, 'light')
    k.box(0.581 + s * 0.497, -1.452, 0, 0.111, 0.228, 2.741, 0x504b48, 'metal')
    for (const z of [-1.328, -0.529, 0.529, 1.328]) {
      k.box(0.581 + s * 0.596, -1.231, z, 0.017, 0.294, 0.064, 0x716557, 'metal')
      for (const y of [-1.341, -1.119]) k.box(0.581 + s * 0.609, y, z, 0.012, 0.022, 0.022, 0x272928)
    }
    k.soft(s * 0.757, 1.625, 0, 0.297, 0.109, 3.441, 0.029, sill)
    k.box(s * 0.756, 1.553, 0, 0.052, 0.025, 3.269, 0xffe6bf, 'light')
    for (const b of sides) {
      k.box(s * 0.511, 1.612, b * 1.383, 0.283, 0.089, 0.982, dark)
      for (let i = 0; i < 9; i++)
        k.box(s * 0.511, 1.557, b * 1.383 + (i - 4) * 0.093, 0.251, 0.021, 0.026, trim, 'metal')
      k.cyl(s * 0.991, 1.509, b * 1.534, 0.101, 0.119, 0.087, bronze, 'metal', 12)
      k.cyl(s * 0.991, 1.456, b * 1.534, 0.074, 0.077, 0.021, warm, 'light', 12)
    }
    k.box(0, 1.617, s * 1.82, 1.249, 0.087, 0.067, 0x262f37)
    k.plane(0, 1.564, s * 1.82, 1.616, 1.183, 0x604c2e, 'glow', 0, P)
  }
  k.box(0, 1.638, 0, 1.186, 0.048, 1.649, 0x172632)
  label(k, 'eye', 0, 1.286, 2.656, 1.453, 0.304, pi)
  k.box(0, 1.287, 2.681, 1.492, 0.353, 0.026, sill)
  const root = fineDetails(k, parent, street, '湾区之光 • Observation cabin')
  const glass = new Kit()
  const windows = [
    ring(-0.969, 2.144, 3.23),
    ring(-0.804, 2.271, 3.369),
    ring(0.512, 2.318, 3.398),
    ring(1.093, 2.046, 3.118),
  ]
  surface(glass, windows, white, glassDrops())
  const wet = glass.build(root)
  root.visible = false
  return { root, display, wet }
}
const bronze = 0xae845a

function boardingMarker(frame, street, point) {
  const k = new Kit()
  k.ring(0, 0.024, -12.797, 1.791, 0.025, teal, 'light', P, 0, 48)
  k.ring(0, 0.025, -12.797, 1.94, 0.019, 0xd5be91, 'light', P, 0, 48)
  for (const s of sides) {
    k.box(s * 1.82, 0.023, -12.797, 0.212, 0.037, 0.487, 0x3c5158)
    k.box(s * 1.82, 0.045, -12.797, 0.138, 0.034, 0.073, 0x9af1ff, 'light')
  }
  k.local(0, 0.028, -12.797, pi, () => label(k, 'boarding', 0, 0, 0, 2.78, 0.704), -P)
  for (const s of sides) {
    k.rod([s * 0.321, 0.028, -12.136], [0, 0.028, -11.816], 0.034, teal, 'light', 5)
    k.rod([s * 0.321, 0.028, -12.382], [0, 0.028, -12.064], 0.034, teal, 'light', 5)
  }
  street.glow(point.x, point.z, 3.837, 3.662, '#73eaff', 0.672)
  return k.build(frame)
}

// A short acceleration / braking ramp keeps the observation cabin upright
// and the skyline steady as it reaches the regular touring speed.
function swept(t, duration) {
  const ramp = 4.4
  const edge = (x) => (0.5 * (x - (ramp * sin((pi * x) / ramp)) / pi)) / (duration - ramp)
  return t < ramp
    ? edge(t)
    : t > duration - ramp
      ? 1 - edge(duration - t)
      : (t - ramp * 0.5) / (duration - ramp)
}
const views = [
  [0, -0.313, 0.095],
  [0.207, -0.649, -0.172],
  [0.477, -0.864, -0.461],
  [0.673, -1.68, -0.398],
  [0.823, -2.637, -0.244],
  [1, -3.253, 0.04],
]
function guided(t) {
  for (let i = 1; i < views.length; i++) {
    const [end, y1, p1] = views[i]
    if (t > end) continue
    const [start, y0, p0] = views[i - 1]
    const u = clamp((t - start) / (end - start), 0, 1),
      k = u * u * (3 - 2 * u)
    return [mix(y0, y1, k), mix(p0, p1, k)]
  }
  return views[views.length - 1].slice(1)
}

export class HarborRide {
  constructor(frame, street, { hub, hinge, rideRadius, count, period }) {
    this.frame = frame
    this.street = street
    this.hub = hub
    this.hinge = hinge
    this.radius = rideRadius
    this.count = count
    this.period = period
    this.spacing = TAU / count
    this.duration = 55
    const [x, z] = localPoint(frame.position.x, frame.position.z, frame.rotation.y, 0, -12.797)
    this.point = { x, y: 0, z, name: '湾区之光' }
    this.marker = boardingMarker(frame, street, this.point)
    this.active = false
    this.done = false
    this.elapsed = 0
    this.progress = 0
    this.height = 0
    this.number = 0
    this.yaw = 0
    this.pitch = 0
    this.lastT = 0
    this.offset = 0
    this.eye = V()
    this.room = null
  }
  near(p) {
    return !!p && (p.y || 0) < 2.72 && (p.x - this.point.x) ** 2 + (p.z - this.point.z) ** 2 < 3.9 ** 2
  }
  freePhase(t) {
    return this.offset + ((t % this.period) * TAU) / this.period
  }
  begin(t = this.lastT) {
    if (this.active) return false
    this.start = t
    this.startPhase = this.freePhase(t)
    // Choose the real lowest capsule; no hidden second wheel or angular snap.
    const pick = Math.round((-P - this.startPhase) / this.spacing)
    this.index = ((pick % this.count) + this.count) % this.count
    this.number = this.index + 1
    this.room ??= cabin(this.frame, this.street)
    this.room.root.visible = this.active = true
    this.marker.visible = false
    this.done = false
    this.yaw = views[0][1]
    this.pitch = views[0][2]
    this.station = -1.874
    this.manual = false
    this.recoverUntil = t
    this.lastCamera = t
    this.sample(t)
    return true
  }
  sample(t) {
    this.lastT = t
    if (!this.active) return this.freePhase(t)
    const elapsed =
      t >= this.start + this.duration - 1e-8 ? this.duration : clamp(t - this.start, 0, this.duration)
    this.elapsed = elapsed
    this.progress = elapsed / this.duration
    this.done = elapsed >= this.duration
    const phase = this.startPhase + TAU * swept(elapsed, this.duration)
    const a = phase + this.spacing * this.index
    const { root, display, wet } = this.room
    const lean = 0.003 * sin(a + t * 0.77)
    root.position.set(
      this.radius * cos(a) + this.hinge * sin(lean),
      this.hub + this.radius * sin(a) - this.hinge * cos(lean),
      0
    )
    root.rotation.z = lean
    // Move naturally along the unobstructed western aisle as the tour
    // crosses the summit, so the rail never covers the city or the bay.
    const heading = this.yaw + this.frame.rotation.y
    root.localToWorld(this.eye.set(-1.271 - 0.249 * sin(heading) ** 2, 0.216, this.station))
    this.height = this.eye.y
    wet.visible = (this.street.uniforms?.uWeather?.value ?? 1) > 0.9
    display(this.number, this.height)
    return phase
  }
  camera(cam, t = this.lastT, yaw, pitch) {
    if (!this.active) return false
    const [ay, ap] = guided(clamp((t - this.start) / this.duration, 0, 1))
    const manual = Number.isFinite(yaw) || Number.isFinite(pitch)
    if (this.manual && !manual) {
      this.recoverUntil = t + 1.266
      this.recoverYaw = this.yaw
      this.recoverPitch = this.pitch
    }
    this.manual = manual
    if (!manual && t < this.recoverUntil) {
      const easing = 0.5 + 0.5 * cos((pi * (this.recoverUntil - t)) / 1.266)
      this.yaw = this.recoverYaw + delta(ay, this.recoverYaw) * easing
      this.pitch = mix(this.recoverPitch, ap, easing)
    } else {
      this.yaw = Number.isFinite(yaw) ? yaw : ay
      this.pitch = Number.isFinite(pitch) ? clamp(pitch, -1.515, 1.515) : ap
    }
    // A fast mouse turn rotates the head immediately; the passenger takes
    // a moment to step along the aisle to the opposite observation pane.
    const station = -1.91 * cos(this.yaw + this.frame.rotation.y)
    const dt = t - this.lastCamera
    this.station = dt < 0 ? station : mix(this.station, station, 1 - Math.exp(-dt * 2.41))
    this.lastCamera = t
    this.sample(t)
    cam.position.copy(this.eye)
    const roll = this.room.root.rotation.z * cos(this.yaw + this.frame.rotation.y)
    cam.rotation.set(this.pitch, -this.yaw, roll, 'YXZ')
    const fov = 68 + clamp((1.4 - cam.aspect) * 8, 0, 8)
    if (Math.abs(fov - cam.fov) > 0.001) {
      cam.fov = fov
      cam.updateProjectionMatrix()
    }
    cam.updateMatrixWorld()
    return true
  }
  end(t = this.lastT) {
    if (!this.active) return false
    // Resuming after an early exit keeps every visible gondola in place.
    const phase = this.sample(t)
    this.offset = (phase - ((t % this.period) * TAU) / this.period) % TAU
    this.active = this.room.root.visible = false
    this.marker.visible = true
    return true
  }
}

import { T, PI, TAU, lights, clamp, rng } from './art.js'
import { toy } from './toys.js'

// Lettering is drawn as chunky, slightly asymmetric candy tubes, with one
// continuous border around neighbouring strokes instead of font strokes.
export function drawLogo(el) {
  const c = el.getContext('2d')
  el.width = 1560
  el.height = 1140
  c.scale(2, 2)
  c.translate(390, 286)
  c.rotate(-0.063)
  c.translate(-390, -286)
  const ink = '#102e56',
    white = '#fff'
  function line(path, w, color, dx = 0, dy = 0) {
    c.save()
    c.translate(dx, dy)
    c.lineCap = c.lineJoin = 'round'
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke(new Path2D(path))
    c.restore()
  }
  function grad(y1, y2, ...colors) {
    let g = c.createLinearGradient(0, y1, 0, y2)
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
    return g
  }
  function fill(path, color) {
    c.fillStyle = color
    c.fill(new Path2D(path))
  }
  function star(x, y, r, rot) {
    c.save()
    c.translate(x, y)
    c.rotate(rot)
    c.beginPath()
    for (let i = 0; i < 10; i++) {
      let a = (i * PI) / 5,
        s = r * (i % 2 ? 0.54 : 1)
      c.lineTo(Math.sin(a) * s, -Math.cos(a) * s)
    }
    c.closePath()
    c.lineJoin = 'round'
    c.lineWidth = r * 0.24
    c.strokeStyle = ink
    c.stroke()
    c.fillStyle = grad(-r, r, '#fff674', '#ffbd18')
    c.fill()
    c.restore()
  }
  function dot(x, y, r) {
    c.save()
    c.translate(x, y)
    c.beginPath()
    c.arc(0, 0, r, 0, TAU)
    c.lineWidth = r * 0.18
    c.strokeStyle = ink
    c.stroke()
    c.fillStyle = grad(-r, r, '#1ac4ff', '#52ebff', '#08a6fb')
    c.fill()
    c.strokeStyle = white
    c.beginPath()
    c.arc(0, 0, r * 0.7, -2.79, -1.83)
    c.stroke()
    c.restore()
  }
  const splash =
    'M 126,296 Q 63,280 66,212 Q 65,190 86,199 Q 109,208 126,241 Q 108,210 106,172 Q 104,140 132,152 Q 170,170 196,227 L 557,255 Q 601,198 653,174 Q 671,166 672,189 Q 662,227 646,243 Q 697,203 716,221 Q 738,244 680,285 L 612,337 L 134,331 Z'
  line(splash, 33, ink, 1, 7)
  line(splash, 20, white)
  fill(splash, grad(160, 299, '#6bfaff', '#00caff', '#0477ff'))
  line(
    'M 121,177 Q 125,166 144,188 M 81,217 Q 81,211 92,226 M 653,192 L 645,207 M 687,241 Q 702,230 705,235',
    9,
    white
  )
  star(174, 94, 35, -0.28)
  dot(562, 70, 34)
  dot(607, 109, 16)
  dot(66, 154, 17)
  star(668, 144, 29, 0.23)
  const pao =
    'M 23 28 L 49 45 M 17 89 L 44 102 M 19 179 Q 40 152 47 132 M 102 14 Q 87 56 69 69 M 99 39 L 186 35 L 180 122 Q 179 139 161 135 M 86 86 L 138 83 L 135 126 L 87 126 M 86 89 L 83 165 Q 83 181 106 181 L 173 181 Q 190 181 192 159'
  const da = 'M 19 73 Q 102 67 184 67 M 104 14 Q 109 133 21 181 M 108 84 Q 126 144 183 179'
  const zuo =
    'M 61 18 Q 46 61 13 97 M 43 75 L 41 182 M 113 15 Q 103 46 75 81 M 99 46 L 190 42 M 123 49 L 120 183 M 123 92 L 178 89 M 122 140 L 186 139'
  const zhan =
    'M 54 17 L 53 99 M 56 55 L 86 52 M 19 103 L 89 101 L 86 175 L 18 177 Z M 100 84 L 188 65 M 125 16 Q 123 130 172 172 Q 194 190 194 147 M 172 105 Q 150 156 108 185 M 164 18 L 179 32'
  function word(glyphs, top) {
    for (let pass = 0; pass < 8; pass++) {
      for (const [path, x, y, size, rotate, bold] of glyphs) {
        c.save()
        c.translate(x, y)
        c.rotate(rotate)
        c.scale(size, size)
        c.transform(1, 0, -0.048, 1, 0, 0)
        const width = bold || 29
        if (pass === 0) line(path, width + 50, ink, 0, 12)
        if (pass === 1) line(path, width + 50, ink)
        if (pass === 2) line(path, width + 38, white)
        if (pass === 3) line(path, width + 23, ink, 0, 7)
        if (pass === 4) line(path, width + 22, ink)
        if (pass === 5) line(path, width + 2, top ? '#156ae9' : '#f4691f', 0, 6)
        if (pass === 6)
          line(
            path,
            width,
            top
              ? grad(7, 196, '#ffffff', '#acfcff', '#2ad8ff')
              : grad(5, 196, '#ffffa9', '#ffed35', '#ffb21a')
          )
        if (pass === 7)
          line(path, Math.max(3, width * 0.17), top ? '#ffffff8a' : '#fffac18a', -3, -width * 0.29)
        c.restore()
      }
    }
  }
  word(
    [
      [pao, 174, 48, 1.09, -0.051, 27],
      [pao, 404, 25, 1.09, 0.067, 27],
    ],
    true
  )
  word(
    [
      [da, 115, 254, 0.936, -0.064, 36],
      [zuo, 310, 239, 0.911, 0.004, 31],
      [zhan, 492, 239, 0.94, 0.083, 28],
    ],
    false
  )
  dot(79, 406, 21)
  star(683, 419, 36, 0.3)
  const tag = 'M 227 457 Q 392 437 574 455 L 563 514 Q 389 500 220 516 Z'
  line(tag, 15, ink)
  fill(tag, ink)
  c.save()
  c.fillStyle = white
  c.font = '45px Lilita, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  let str = 'BUBBLE BLITZ'
  const widths = [...str].map((s) => c.measureText(s).width + 2.3)
  let xx = 395 - widths.reduce((a, b) => a + b, 0) * 0.5
  for (let i = 0; i < str.length; i++) {
    const x = xx + widths[i] / 2
    c.save()
    c.translate(x, 480 + Math.pow((x - 393) / 150, 2) * 7)
    c.rotate((x - 392) * 0.00054)
    c.fillText(str[i], 0, 0)
    c.restore()
    xx += widths[i]
  }
  c.restore()
  star(224, 484, 18, -0.18)
  star(568, 479, 18, 0.21)
}

// A separate portrait camera keeps the mascot composition intact on resize.
export function titleStage(map = 0) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(40, 1, 0.01, 48)
  lights(scene)
  const actors = [0, 1, 2].map((type) => toy(type, true, map))
  for (let a of actors) scene.add(a.object)
  let mx = 0,
    my = 0
  function update(t, aspect, px = 0, py = 0) {
    cam.aspect = aspect
    cam.updateProjectionMatrix()
    mx += (px - mx) * 0.06
    my += (py - my) * 0.06
    const compact = aspect < 1.28
    let scale = clamp(aspect / 1.77, 0.55, 1.085)
    const lineup = [
      [compact ? 0.742 : 0.711, 0.518, 0.163 * scale, -0.438, -0.111, 0.165],
      [compact ? 0.569 : 0.525, 0.285, 0.071 * scale, 0.048, 0.04, -0.19],
      [compact ? 0.871 : 0.875, 0.746, 0.074 * scale, -0.59, -0.17, -0.23],
    ]
    const depth = [5.5, 9.2, 8.3]
    for (let i = 0; i < actors.length; i++) {
      const [x, y, k, yaw, pitch, roll] = lineup[i],
        d = depth[i],
        s = 2 * d * Math.tan(PI / 9),
        a = actors[i]
      a.object.position.set(
        (x - 0.5) * aspect * s + mx * 0.043,
        (0.5 - y + Math.sin(2.3 * t + 2.1 * i) * 0.014) * s + my * 0.04,
        -d
      )
      a.object.rotation.set(
        pitch + Math.sin(t * 1.65) * 0.03 + my * 0.055,
        yaw + Math.sin(t * 1.75 + i * 2.03) * 0.057 + mx * 0.115,
        roll + Math.sin(t * 2.23 + i) * 0.04,
        'YXZ'
      )
      a.object.scale.setScalar(k * s * (i === 0 && map === 1 ? 1.1 : 1))
      a.update(t + 3.1 * i, Math.sin(t * 3))
    }
  }
  return { scene, cam, update }
}
export function titleBubbles(g, w, h, t) {
  const r = rng(33)
  // Delicate transparent bubbles with a painted rim, highlights and a rainbow fringe.
  for (let i = 0; i < 32; i++) {
    let x = r() * w + Math.sin(t * 0.69 + i) * h * 0.019,
      y = (r() * 1.24 + 2.48 - t * (0.012 + r() * 0.021)) % 1.24
    y = (y < 0 ? y + 1.24 : y) * h - h * 0.12
    let radius = (0.007 + 0.045 * r() ** 2) * h
    if (x / w > 0.06 && x / w < 0.45 && y / h > 0.04 && y / h < 0.93) continue
    if (x / w > 0.45 && x / w < 0.955 && y / h > 0.15 && y / h < 0.84) continue
    g.save()
    g.translate(x, y)
    g.scale(radius, radius)
    const a = g.createRadialGradient(0.21, -0.1, 0.1, 0, 0, 1)
    a.addColorStop(0, '#f4ffff08')
    a.addColorStop(0.64, '#caffff21')
    a.addColorStop(0.86, '#3adfff66')
    a.addColorStop(0.95, '#fcfcff77')
    a.addColorStop(1, '#c1ffff55')
    g.beginPath()
    g.arc(0, 0, 1, 0, TAU)
    g.fillStyle = a
    g.fill()
    function arc(s, e, k, l, col) {
      g.lineCap = 'round'
      g.beginPath()
      g.arc(0, 0, k, s, e)
      g.lineWidth = l
      g.strokeStyle = col
      g.stroke()
    }
    arc(0, TAU, 0.98, 0.059, '#ffffffba')
    arc(3.77, 4.62, 0.78, 0.15, '#ffffffef')
    arc(3.39, 3.48, 0.78, 0.15, '#fff')
    arc(0.42, 1.49, 0.874, 0.09, '#ffbdf4af')
    arc(1.82, 2.46, 0.854, 0.045, '#fff')
    g.restore()
  }
}

// Painted foam at the bottom corners echoes the title's lettering.
export function titleSurf(c, w, h, t, map) {
  const u = Math.min(w / 1450, h / 832)
  c.save()
  c.translate(w * 0.695, h * 0.808)
  c.scale(201 * u, 35 * u)
  let shade = c.createRadialGradient(0, 0, 0.05, 0, 0, 1)
  shade.addColorStop(0, '#653a5f46')
  shade.addColorStop(0.54, '#50346427')
  shade.addColorStop(1, '#69336c00')
  c.fillStyle = shade
  c.fillRect(-1, -1, 2, 2)
  c.restore()
  for (let s of [-1, 1]) {
    c.save()
    c.translate(s === -1 ? 0 : w, h)
    c.scale(-s * u, u)
    if (s === 1) c.scale(0.846, 0.636)
    const wave = Math.sin(t * 1.72 + s * 2.11)
    c.translate(0, wave * 4.5)
    const outline =
      'M-60 -279 C11 -277 51 -239 55 -197 Q57 -179 36 -183 C33 -154 67 -126 82 -116 C81 -140 93 -152 114 -141 Q139 -130 163 -72 Q180 -52 205 -53 Q250 -60 269 -40 Q320 -15 383 -29 Q420 -36 451 -21 Q510 -8 607 -8 L660 60 L-60 60Z'
    const foam = new Path2D(outline)
    const fill = c.createLinearGradient(0, -271, 0, 26)
    const pastel = map === 1,
      space = map === 2,
      valley = map === 3
    fill.addColorStop(0, valley ? '#fffebb' : space ? '#c8fffa' : pastel ? '#fff5fc' : '#c3ffff')
    fill.addColorStop(0.49, valley ? '#ffd653' : space ? '#7eacff' : pastel ? '#ffbbed' : '#59edff')
    fill.addColorStop(1, valley ? '#ff742e' : space ? '#7955ed' : pastel ? '#a878fc' : '#0aa9ff')
    c.lineWidth = 11
    c.lineJoin = 'round'
    c.strokeStyle = '#ffffffed'
    c.stroke(foam)
    c.fillStyle = fill
    c.fill(foam)
    c.strokeStyle = valley ? '#af38497a' : map ? '#a667ef78' : '#0683e070'
    c.lineWidth = 3.5
    c.stroke(foam)
    c.fillStyle = valley ? '#e3322242' : map ? '#7a4bff42' : '#138df993'
    c.fill(new Path2D('M-22 -154 Q-2 -65 108 -51 Q134 -15 215 -19 Q292 17 511 -3 L602 40 H-24 Z'))
    c.beginPath()
    c.lineCap = 'round'
    c.lineWidth = 9
    c.strokeStyle = '#ffffffd0'
    c.moveTo(2, -253)
    c.quadraticCurveTo(28, -239, 38, -216)
    c.moveTo(104, -127)
    c.quadraticCurveTo(114, -131, 125, -109)
    c.stroke()
    for (const [x, y, rx, ry, r] of [
      [84, -241, 14, 25, 0.62],
      [22, -328, 10, 14, 0.43],
      [140, -165, 7, 13, 0.8],
      [179, -98, 14, 21, 0.88],
      [310, -65, 10, 9, 0],
      [127, -287, 6, 8, 0.3],
    ]) {
      c.save()
      c.translate(x, y + Math.sin(t * 2.45 + x) * 6)
      c.rotate(r)
      c.fillStyle = fill
      c.beginPath()
      c.ellipse(0, 0, rx, ry, 0, 0, TAU)
      c.lineWidth = 4
      c.stroke()
      c.fill()
      c.beginPath()
      c.ellipse(-rx * 0.24, -ry * 0.407, rx * 0.293, ry * 0.329, 0.1, 0, TAU)
      c.fillStyle = '#fff'
      c.fill()
      c.restore()
    }
    c.restore()
  }
}

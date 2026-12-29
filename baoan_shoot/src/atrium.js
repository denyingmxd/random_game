// A compressed, fictional walk-through atrium. Four waving balcony edges,
// a glazed roof and a suspended installation frame the ground floor arcade.
import { T, P, V, Kit, mat, tex, group, build, canvas, canvasTexture, makeMaterial, mtext } from './kit.js'
import { TAU, random, clamp } from './space.js'
const white = 0xfff7e9,
  warm = 0xffe0ac,
  metal = 0xbda68b,
  coal = 0x272839
const rnd = random(29734)
const zc = -60
function words() {
  const c = canvas(1536, 768)
  c.fillStyle = '#201e25'
  c.fillRect(0, 0, 1536, 768)
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  const brands = [
    'G A L L E R Y',
    'SWEET  /  TEA',
    'MIRA',
    '黎 明  书 店',
    'GREY & CO.',
    'NORTH  18',
    '花 序',
    'BLUE  OAK',
  ]
  const swatches = ['#ffe4bd', '#ffb894', '#ffffff', '#f8ebd6', '#d3e0ff', '#eadfdb', '#ffdfdd', '#ebf5ff']
  for (let i = 0; i < 8; i++) {
    c.fillStyle = swatches[i]
    c.shadowColor = swatches[i]
    c.shadowBlur = 9
    c.font = (i % 3 === 0 ? '600 69px Georgia,' : '800 69px Arial,') + '"Microsoft YaHei"'
    c.fillText(brands[i], 384 + 768 * (i % 2), Math.floor(i / 2) * 192 + 99, 683)
  }
  return makeMaterial({ map: canvasTexture(c), vertexColors: true })
}
function signage(k, x, y, z, w, h, type, m) {
  k.box(x, y, z, w, 0.92, 0.31, 0x393137, 'metal')
  k.plane(x, y, z + 0.165, w, h, white, m, 0, 0, [
    0.5 * (type % 2) + 0.002,
    0.75 - 0.25 * Math.floor(type / 2) + 0.012,
    0.496,
    0.226,
  ])
}
function shop(k, x, y, z, yaw, w, type, m, upper = false) {
  k.local(x, y, z, yaw, () => {
    const h = upper ? 4.1 : 4.35
    k.plane(0, h * 0.5, 0.039, w + 0.04, h, 0xffefd6, 'shop', 0, 0, [0.006, 0.678 - (type % 3) / 3, 0.988, 0.311])
    k.box(0, h - 0.14, 0.075, w, 0.39, 0.28, coal)
    k.box(0, h - 0.36, 0.215, w, 0.052, 0.062, warm, 'light')
    k.box(0, 0.127, 0.029, w, 0.25, 0.12, 0x665847, 'metal')
    for (const u of [-1, 1]) {
      k.box((w * 0.5 - 0.155) * u, h * 0.5, 0.08, 0.31, h, 0.44, 0xae9072)
      k.box((w * 0.5 - 0.31) * u, h * 0.5, 0.32, 0.044, h, 0.027, warm, 'light')
      if (!upper) {
        k.box(u * 1.25, 1.86, 0.079, 0.085, 3.58, 0.067, 0x312d2f)
        k.rod([u * 0.13, 0.81, 0.125], [u * 0.13, 1.95, 0.125], 0.033, metal, 'metal')
      }
    }
    signage(k, 0, h - 0.62, 0.051, Math.min(5.44, w - 0.59), 0.89, type, m)
  })
}
function floorSlab(k, points, y, shade) {
  const outline = new T.Shape()
  outline.moveTo(-20.66, -18.32)
  outline.lineTo(20.66, -18.32)
  outline.lineTo(20.66, 18.32)
  outline.lineTo(-20.66, 18.32)
  outline.closePath()
  const hole = new T.Path()
  points.forEach(([x, z], i) => {
    if (i === 0) hole.moveTo(x, z)
    else hole.lineTo(x, z)
  })
  hole.closePath()
  outline.holes.push(hole)
  const slab = new T.ShapeGeometry(outline)
  k.mesh(slab, 0, y, zc, shade, mat.soffit, 0, P)
  const reverse = slab.index.array.slice()
  for (let i = 0; i < reverse.length; i += 3) {
    let q = reverse[i]
    reverse[i] = reverse[i + 1]
    reverse[i + 1] = q
  }
  const top = slab.clone()
  top.setIndex(new T.BufferAttribute(reverse, 1))
  k.mesh(top, 0, y + 0.42, zc, 0xa59b8f, 'solid', 0, P)
}
function levels(k, sheet, rail) {
  for (let i = 0; i < 5; i++) {
    const y = 4.34 + 4.73 * i,
      n = 64
    const pts = []
    for (let j = 0; j < n; j++) {
      const a = (TAU * j) / n,
        wave = Math.sin(a * 3 + i * 0.91) * 1.07
      pts.push([
        Math.cos(a) * (11.37 + 0.41 * i + wave) + Math.sin(i) * 0.99,
        Math.sin(a) * (13.87 - 0.31 * i + wave),
      ])
    }
    floorSlab(k, pts, y, 0xb9afa7)
    for (let j = 0; j < n; j++) {
      const [x, z] = pts[j],
        [b, d] = pts[(j + 1) % n]
      const w = Math.hypot(b - x, d - z),
        a = Math.atan2(z - d, b - x)
      k.local((x + b) / 2, 0, zc + (z + d) / 2, a, () => {
        k.box(0, y + 0.168, 0, w + 0.06, 0.58, 0.33, 0xb8b1ac, 'light')
        k.box(0, y + 0.083, 0.138, w + 0.04, 0.13, 0.061, 0x74634f, 'metal')
        k.box(0, y + 0.47, 0.1, w + 0.11, 0.072, 0.29, warm, 'light')
        k.box(0, y - 0.08, 0.123, w + 0.04, 0.051, 0.12, 0x8a7058, 'metal')
        if (i === 4) return
        k.box(0, y + 1.55, 0.01, w + 0.03, 0.064, 0.074, 0xdac6a5, 'metal')
        k.plane(0, y + 0.99, 0, w, 1.04, 0xb3e4f3, rail)
        k.box(-w / 2, y + 1, 0, 0.032, 1.07, 0.039, 0xe2d3bf, 'metal')
        const len = -1.16
        if (j % 2 === 0) k.cyl(0, y - 0.016, len, 0.116, 0.113, 0.037, 0xfff1d8, 'light')
        if (j % 4 === 0) k.cyl(0.47, y - 0.016, len, 0.073, 0.071, 0.037, 0xffefa5, 'light')
      })
    }
    if (i < 4) {
      for (const side of [-1, 1]) {
        for (let a = 0; a < 4; a++)
          shop(
            k,
            side * 20.42,
            y + 0.45,
            zc + (a - 1.5) * 9.02,
            -side * P,
            9,
            (i + a + 3 + (side > 0 ? 1 : 0)) % 8,
            sheet,
            true,
          )
        for (let a = 0; a < 4; a++)
          shop(
            k,
            (a - 1.5) * 10.24,
            y + 0.45,
            zc + side * 18.13,
            side > 0 ? Math.PI : 0,
            10.16,
            (i * 2 + a + (side > 0 ? 1 : 4)) % 8,
            sheet,
            true,
          )
      }
    }
  }
  // Illuminated elliptical lightwell. A lattice of chords catches the warm cove light.
  k.box(0, 24.79, zc, 41.28, 0.31, 37, 0x232d44, 'light')
  k.plane(
    0,
    24.61,
    zc,
    40.9,
    37,
    0xacc6ff,
    makeMaterial({ map: tex.clouds, vertexColors: true, side: T.DoubleSide }),
    0,
    P,
    [0.15, 0.05, 0.57, 0.61],
  )
  for (let i = -8; i <= 8; i++) {
    const z = i * 1.61
    const h = 24.48 - 0.48 * Math.pow(i / 8, 2)
    k.rod([-15, h, zc + z], [15, h, zc + z], 0.096, white, 'light', 6)
    k.rod([z, h - 0.1, zc - 15], [z, h - 0.1, zc + 15], 0.087, white, 'light', 6)
    if (i % 3 === 0) k.box(z, 23.84, zc, 0.036, 0.056, 27, warm, 'light')
  }
}
function chandelier(root) {
  const k = new Kit()
  // Spiralling pendants evoke water droplets, with different length cables.
  for (let j = 0; j < 138; j++) {
    const a = (TAU * j) / 31.7,
      r = 2.1 + Math.cos(j * 0.49) * 1.21 + Math.sin(j * 0.086) * 1.34
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r,
      y = 4.75 + j * 0.119 + Math.cos(a * 0.92) * 0.81
    const s = rnd(0.061, 0.18)
    if (j % 3 === 0) k.box(x, (y + 24.25) / 2, z, 0.008, 24.25 - y, 0.008, 0x928a7e)
    k.ell(
      x,
      y,
      z,
      s,
      s * 2.25,
      s,
      j % 5 === 0 ? 0xf0c276 : j % 3 ? 0xffc679 : 0x76ccff,
      j % 3 === 0 ? 'metal' : 'light',
      0,
      0,
      0.21 * Math.sin(a),
    )
    if (j % 4 === 0) k.plane(x, y, z, 1.67, 1.67, 0x966444, 'glow', -a)
  }
  for (let i = 0; i < 6; i++)
    k.ring(0, 6.73 + 2.41 * i, 0, 2.94 + i * 0.39, 0.054, 0xe9ab53, 'metal', P - 0.22, i * 0.73, 54)
  return k.build(root, 0, 0, zc)
}
function seating(k, space, street, x, z, a) {
  k.local(x, 0, z, a, () => {
    k.box(0, 0.21, 0, 3.83, 0.39, 1.12, 0x8e7865, 'metal')
    k.box(0, 0.38, 0, 3.91, 0.17, 1.21, 0xa77b52)
    for (let j = -4; j <= 4; j++) {
      k.box(0, 0.475, j * 0.133, 3.91, 0.056, 0.12, 0xb79266)
    }
    for (const q of [-1, 1]) {
      k.rod([q * 1.75, 0.43, -0.47], [q * 1.75, 0.69, -0.47], 0.032, coal)
      k.rod([q * 1.75, 0.69, -0.47], [q * 1.75, 0.69, 0.47], 0.032, coal)
      k.rod([q * 1.75, 0.69, 0.47], [q * 1.75, 0.43, 0.47], 0.032, coal)
    }
  })
  space.add(x, z, 3.9, 1.22, 0.48, a, 'seat')
  street.shade(x, z, 2.69, 1.13, 0.79, a)
}
function plants(k, space, street, x, z) {
  k.cyl(x, 0.48, z, 0.77, 0.59, 0.96, 0xc7b190, 'metal', 14)
  k.cyl(x, 0.99, z, 0.833, 0.83, 0.115, 0x312d21, 'solid', 14)
  k.cyl(x, 0.88, z, 0.811, 0.81, 0.087, 0xffedcd, 'light', 14)
  for (let j = 0; j < 36; j++) {
    const a = (j * TAU) / 19,
      r = rnd(0.12, 0.72)
    const leaf = rnd(0.31, 0.69)
    k.ell(
      x + Math.sin(a) * r,
      1.24 + 0.66 * (0.72 - r),
      z + Math.cos(a) * r,
      0.115,
      leaf,
      0.053,
      j % 3 ? 0x376845 : 0x708343,
      'solid',
      a,
      0.38 + r,
    )
  }
  space.add(x, z, 1.51, 1.51, 1.09, 0, 'planter')
  street.shade(x, z, 1.35, 1.42, 0.76)
}
export class Atrium {
  constructor(scene, space, street) {
    const k = new Kit(),
      sheet = words(),
      rail = makeMaterial({
        vertexColors: true,
        transparent: true,
        side: T.DoubleSide,
        opacity: 0.24,
        depthWrite: false,
        envMap: tex.env.texture,
        reflectivity: 0.4,
        combine: T.MixOperation,
      })
    const glass = makeMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.19,
      side: T.DoubleSide,
      depthWrite: false,
      envMap: tex.env.texture,
      reflectivity: 0.22,
      combine: T.MixOperation,
    })
    // Recessed panel seams, cove light and edge occlusion under each gallery.
    mat.soffit = makeMaterial({ vertexColors: true })
    mat.soffit.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 pointInHall;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npointInHall=position;')
      shader.fragmentShader =
        'varying vec3 pointInHall;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    vec2 h=pointInHall.xz+vec2(0.,60.);
    float d=length(h*vec2(1.,.89));
    float r=min(min(20.5-abs(h.x),18.3-abs(h.y)),d-10.);
    vec2 s=h*.41;
    vec2 lines=abs(fract(s)-.5)/max(fwidth(s),vec2(.001));
    float tile=min(min(lines.x,lines.y),1.);
    float softLight=.17+.72*exp(-.077*(d-14.5)*(d-14.5));
    float fascia=1.-smoothstep(.025,.14,abs(d-15.1));
    diffuseColor.rgb*=softLight*(.61+.39*smoothstep(.05,2.3,r))*(.83+.17*tile);
    diffuseColor.rgb+=vec3(1.,.73,.44)*fascia*.49;`,
        )
    }
    const root = (this.root = group(scene))
    const entry = new Kit()
    this.doors = []
    for (const south of [false, true]) {
      const stop = south ? -89.02 : -23.91,
        side = south ? -1 : 1
      const back = south ? -78.21 : -41.79
      const len = Math.abs(stop - back),
        cz = (stop + back) / 2
      for (const s of [-1, 1]) {
        if (south) {
          entry.box(13.71 * s, 2.93, cz, 13.78, 5.86, len + 0.11, 0x564651)
          space.add(13.71 * s, cz, 13.78, len, 5.8, 0, 'mall')
          entry.plane(s * 7.84, 2.91, -89.18, 1.9, 5.64, white, 'ads', Math.PI, 0, [
            s === 1 ? 0.005 : 0.501,
            0.006,
            0.493,
            0.49,
          ])
        }
        const n = south ? 2 : 3
        for (let i = 0; i < n; i++)
          shop(
            entry,
            s * 6.783,
            0,
            back + (side * (i + 0.5) * len) / n,
            -s * P,
            len / n,
            (s + 2 + i + (south ? 3 : 0)) % 8,
            sheet,
          )
        shop(
          k,
          s * 13.61,
          0,
          back - side * 0.27,
          south ? 0 : Math.PI,
          13.67,
          s > 0 ? (south ? 7 : 4) : south ? 2 : 6,
          sheet,
        )
      }
      entry.box(0, 4.59, cz, 14.22, 0.29, len + 0.37, 0x8b8179, 'light')
      for (const s of [-1, 1]) {
        entry.box(5.14 * s, 4.42, cz, 0.12, 0.13, len, 0xffdfa6, 'light')
        for (let v = -2; v <= 2; v++) entry.box((1.33 + 0.12 * v) * s, 4.4, cz, 0.081, 0.16, len, 0x453c36, 'metal')
      }
      const way = cz - side * 1.1
      for (const u of [-1, 1]) {
        entry.box(u * 2.11, 4.08, way, 0.037, 0.83, 0.059, 0x524b43, 'metal')
      }
      entry.box(0, 3.44, way, 5.45, 0.827, 0.21, 0x29282a)
      entry.plane(
        0,
        3.44,
        way + 0.117,
        5.34,
        0.785,
        white,
        mtext(
          south ? '↑    海 秀 路      /      EXIT' : '↑    中  庭       /       ATRIUM',
          '',
          '#ffeda6',
          '#252628',
          816,
          118,
        ),
      )
      entry.plane(
        0,
        3.44,
        way - 0.117,
        5.34,
        0.785,
        white,
        mtext(
          south ? '↑    中  庭       /       ATRIUM' : '↑    新 湖 路      /      EXIT',
          '',
          '#ffeda6',
          '#252628',
          816,
          118,
        ),
        Math.PI,
      )
      space.add(0, cz, 13.81, len, 5, 0, 'cover', 4.4)
      for (let m = -2; m <= 2; m++) {
        const x = m * 3.43
        entry.box(x, 2.21, stop, 0.127, 4.42, 0.25, 0xc0a78a, 'metal')
        space.add(x, stop, 0.117, 0.27, 4.49, 0, 'post')
        for (let j = 0; j < (south ? 5 : 8); j++) {
          const z = back + side * (j + 0.5) * 2.23
          entry.cyl(x * 0.81, 4.42, z, 0.159, 0.16, 0.032, 0x746850)
          entry.cyl(x * 0.81, 4.395, z, 0.111, 0.124, 0.031, 0xfff6d5, 'light')
        }
        if (Math.abs(m) < 2) {
          const postZ = stop + side * 3.57
          entry.cyl(x, 0.36, postZ, 0.093, 0.108, 0.72, 0xbeb8ab, 'metal')
          entry.cyl(x, 0.64, postZ, 0.11, 0.11, 0.12, warm, 'light')
          space.add(x, postZ, 0.23, 0.23, 0.75, 0, 'bollard')
        }
      }

      entry.box(0, 3.88, stop, 13.8, 1.03, 0.17, coal)
      entry.box(0, 3.379, stop + side * 0.115, 13.76, 0.058, 0.072, 0xffe8bd, 'light')
      const backSign = mtext(
        south ? '海秀路出口     ↑' : '新湖路出口     ↑',
        south ? 'HAIXIU RD     /     EXIT' : 'XINHU RD     /     EXIT',
        '#fff7e6',
        '#272930',
        762,
        148,
      )
      entry.plane(0, 3.91, stop - side * 0.11, 4.66, 0.886, white, backSign, south ? 0 : Math.PI)
      entry.plane(
        0,
        3.91,
        stop + side * 0.18,
        6.55,
        0.73,
        white,
        mtext('壹 方 城      /      U N I   W A L K', '', '#fff4d6', '#24222b', 956, 100),
        south ? Math.PI : 0,
      )
      // Each of four pairs slides aside as the player approaches from either side.
      for (let j = 0; j < 4; j++) {
        const at = (j - 1.5) * 3.43
        for (const hand of [-1, 1]) {
          const base = at + hand * 0.852
          const pane = build(
            scene,
            (b) => {
              b.plane(0, 1.67, 0, 1.695, 3.34, 0x7f99bd, glass)
              b.box(-hand * 0.842, 1.681, 0, 0.041, 3.31, 0.073, metal, 'metal')
              b.box(0, 0.081, 0, 1.697, 0.154, 0.11, 0x887967, 'metal')
              b.box(0, 1.35, 0.004, 1.711, 0.069, 0.018, 0xcca878, 'light')
              b.box(0, 1.27, 0.004, 1.711, 0.023, 0.018, 0xe3bd89, 'light')
            },
            base,
            0,
            stop + j * 0.044,
          )
          this.doors.push({ pane, hand, base, stop, at })
          const x = at + hand * 0.895,
            z = stop + side * 3.57
          entry.cyl(x, 0.32, z, 0.096, 0.112, 0.63, metal, 'metal')
          entry.cyl(x, 0.53, z, 0.099, 0.099, 0.079, warm, 'light')
          space.add(x, z, 0.2, 0.2, 0.65, 0, 'bollard')
        }
      }
      street.glow(0, cz, 13, 15, '#ffd5a3', 0.64)
    }
    entry.build(scene)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        shop(k, 20.42 * s, 0, zc + (j - 1.5) * 9.05, -s * P, 9.04, (j + 3 + 2 * s) % 8, sheet)
        street.glow(18 * s, zc + (j - 1.5) * 9.05, 6, 8, '#ffdba8', 0.74)
      }
      for (let j = -1; j <= 1; j++) {
        const x = 15.7 * s,
          z = zc + j * 10.8
        k.cyl(x, 2.18, z, 0.499, 0.437, 4.39, 0xdec6a8, 'solid', 18)
        k.cyl(x, 3.98, z, 0.94, 0.49, 0.76, 0xceb99e, 'light', 18)
        k.cyl(x, 0.34, z, 0.486, 0.494, 0.68, metal, 'metal', 18)
        k.cyl(x, 3.76, z, 0.74, 0.73, 0.11, warm, 'light', 18)
        space.add(x, z, 1.05, 1.05, 4.44, 0, 'post')
        street.shade(x, z, 1.39, 1.36, 0.7)
      }
      for (const v of [-1, 1]) {
        const x = s * 9.8,
          z = zc + v * 8.7
        seating(k, space, street, x, z, 0.11 - v * s * 0.82)
        plants(k, space, street, s * 10.5, zc + v * 5.4)
        plants(k, space, street, s * 6.38, zc + v * 16.7)
      }
      const x = s * 8.94
      k.box(x, 1.38, zc, 1.28, 2.76, 0.47, 0x615b56, 'metal', P)
      k.plane(x - 0.254 * s, 1.41, zc, 1.22, 2.32, white, 'ads', -P * s, 0, [
        s > 0 ? 0.575 : 0.088,
        0.527,
        0.322,
        0.46,
      ])
      space.add(x, zc, 0.58, 1.39, 2.78, 0, 'prop')
    }
    street.glow(0, zc, 21, 23, '#ffdfac', 0.69)
    for (let i = 0; i < 4; i++) {
      const radius = 2.48 - i * 0.13
      k.cyl(0, 0.1 + i * 0.103, zc, radius, radius + 0.1, 0.102, i % 2 ? 0xd7bc92 : 0x564c47, 'metal', 64)
    }
    k.ring(0, 0.4, zc, 2.09, 0.031, warm, 'light', P, 0, 58)
    space.add(0, zc, 4.62, 4.62, 0.42, 0, 'pool')
    // Twin interlocked toroidal ribs on the exhibition plinth.
    for (const s of [-1, 1]) {
      k.ring(s * 0.34, 1.98, zc, 1.46, 0.141, s === 1 ? 0xd39c57 : 0xc9dcdd, 'mirror', 0.19 * s, s * 0.63, 74)
      k.ring(s * 0.34, 1.98, zc, 1.31, 0.031, s === 1 ? 0xffdfa1 : 0xc8eaff, 'light', 0.19 * s, s * 0.63, 62)
    }
    k.ell(0, 2, zc, 0.56, 0.56, 0.56, 0xd3a54c, 'metal')
    space.add(0, zc, 3.11, 2.67, 3.59, 0, 'art', 0.42)
    levels(k, sheet, rail)
    k.build(root)
    this.art = chandelier(root)
  }
  update(t, camera) {
    const p = camera || { x: 0, z: 0 }
    this.root.visible = Math.abs(p.x) < 68 && p.z < 18 && p.z > -127
    this.art.rotation.y = t * 0.116
    this.art.position.y = 0.18 * Math.sin(t * 0.7)
    for (const d of this.doors) {
      const s = clamp((8.45 - Math.abs(p.z - d.stop)) * 0.24, 0, 1)
      const h = clamp((4.95 - Math.abs(p.x - d.at)) * 0.52, 0, 1)
      d.pane.position.x = d.base + d.hand * 0.96 * s * h
    }
  }
}

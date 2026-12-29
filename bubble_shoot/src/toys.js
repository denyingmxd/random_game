import {
  T,
  PI,
  TAU,
  p,
  group,
  box,
  ball,
  cyl,
  tube,
  rod,
  tor,
  ring,
  curve,
  star,
  poly,
  solid,
  fuse,
} from './art.js'
import { character, animateCharacter } from './creatures.js'
const ICE = 0x94fff5,
  hot = 0xff225f,
  glass = 0x102444,
  strap = 0x29538a,
  lav = 0xb378ff
const cast = new Map()
function bolt(g, x, y, z, r, c = p.white) {
  tube(g, p.ink, x, y, z, r, 0.05, 12)
  tube(g, c, x, y, z + 0.032, r * 0.73, 0.04, 10)
}
function faceplate(parent, c, w, h, r, z, d, b) {
  const path = new T.Shape(),
    x = w / 2,
    y = h / 2
  path.moveTo(-x + r, -y)
  path.lineTo(x - r, -y)
  path.absarc(x - r, -y + r, r, -PI * 0.5, 0, false)
  path.lineTo(x, y - r)
  path.absarc(x - r, y - r, r, 0, PI * 0.5, false)
  path.lineTo(-x + r, y)
  path.absarc(-x + r, y - r, r, PI * 0.5, PI, false)
  path.lineTo(-x, -y + r)
  path.absarc(-x + r, -y + r, r, PI, PI * 1.5, false)
  const geo = new T.ExtrudeGeometry(path, {
    depth: d,
    curveSegments: 6,
    bevelEnabled: true,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 3,
  })
  return solid(parent, geo, c, 0, 0, z)
}
function visor(body, eyes, type) {
  const duck = type === 1 || type === 3,
    crab = type === 2,
    boss = type === 3
  const y = duck ? 0.185 : 0.11,
    z = 0.539,
    w = crab ? 1.96 : 1.79
  const rim = group(body, 0, y, z)
  faceplate(rim, duck ? 0xff962b : crab ? 0x6840b0 : 0xe62763, w + 0.008, 1.084, 0.339, -0.232, 0.499, 0.066)
  faceplate(rim, duck ? 0xffedba : crab ? 0xc798ff : 0xffa5bc, w + 0.012, 1.086, 0.33, 0.271, 0.044, 0.036)
  faceplate(rim, 0x223258, w - 0.103, 0.978, 0.286, 0.322, 0.063, 0.06)
  faceplate(rim, glass, w - 0.174, 0.884, 0.262, 0.411, 0.024, 0.048)
  // Glossy molded rim and two little screen reflections
  curve(
    rim,
    0x466886,
    [
      [-0.685, 0.271, 0.487],
      [-0.581, 0.362, 0.491],
      [-0.323, 0.389, 0.491],
    ],
    0.021,
    9
  )
  ball(rim, 0x48668c, 0.586, 0.306, 0.484, 0.089, 0.027, 0.014, 10).rotation.z = -0.56
  for (let s of [-1, 1]) {
    const e = group(eyes, 0.357 * s, 0, 0)
    e.rotation.z = s * (duck ? 0.14 : crab ? 0.36 : 0.235)
    if (boss && s === 1) {
      ball(e, 0x284066, 0, 0, 0, 0.234, 0.24, 0.061)
      for (let k of [-1, 1]) box(e, p.red, 0, 0, 0.066, 0.326, 0.084, 0.064, 0.03).rotation.z = k * 0.785
    } else {
      let col = boss ? p.red : duck ? p.yellow : crab ? 0xff7487 : p.mint
      box(e, col, 0, 0, 0, 0.231, 0.409, 0.113, 0.056, 3)
      box(
        e,
        boss ? 0xffbe70 : duck ? 0xffffb5 : crab ? 0xffe0cb : ICE,
        0.008,
        0.036,
        0.037,
        0.207,
        0.311,
        0.086,
        0.042,
        2
      )
      ball(e, p.white, -0.023, 0.106, 0.083, 0.076, 0.069, 0.015, 12)
      if (crab || boss) box(e, 0xff5935, 0, 0.155, 0.012, 0.365, 0.107, 0.109, 0.054).rotation.z = s * 0.21
    }
    if (!duck) {
      for (let i = 0; i < 2; i++)
        ball(
          rim,
          0xff7c8c,
          s * (0.487 + 0.075 * i),
          -0.219,
          0.49 - 0.002 * i,
          0.027,
          0.05,
          0.025,
          9
        ).rotation.z = -0.29
    }
  }
  eyes.position.set(0, y + 0.027, z + 0.512)
  if (duck) {
    ball(body, 0xda4720, 0, -0.176, 1.101, 0.428, 0.142, 0.249, 20)
    ball(body, p.orange, 0, -0.107, 1.132, 0.462, 0.145, 0.304, 22)
    ball(body, 0xffb31f, 0, -0.247, 1.135, 0.364, 0.089, 0.206, 20)
    for (let j of [-1, 1]) ball(body, 0xc04c1d, j * 0.123, -0.015, 1.323, 0.038, 0.025, 0.036, 10)
  } else if (!crab) {
    curve(
      rim,
      ICE,
      [
        [-0.125, -0.117, 0.501],
        [-0.075, -0.163, 0.51],
        [0, -0.126, 0.518],
        [0.075, -0.163, 0.51],
        [0.125, -0.117, 0.501],
      ],
      0.024,
      12
    )
  } else {
    for (let i = -1; i <= 1; i++)
      box(rim, 0xff909a, 0.09 * i, -0.13, 0.504, 0.048, 0.122, 0.032, 0.016).rotation.z = 0.29
  }
}
function ears(body) {
  for (let s of [-1, 1]) {
    const g = group(body, s * 0.409, 0.798, -0.035)
    g.rotation.z = -s * (s === 1 ? 0.31 : 0.21)
    g.rotation.x = s === 1 ? -0.25 : 0.027
    const h = s === 1 ? 1.19 : 1.36
    box(g, 0xe9316d, 0, 0.23, 0, 0.504, 0.49, 0.451, 0.18, 2)
    box(g, 0xff558b, 0, h * 0.55, 0, 0.465, h, 0.389, 0.191, 3)
    box(g, 0xffc9d9, 0, h * 0.576, 0.146, 0.284, h * 0.73, 0.164, 0.082, 3)
    box(g, 0xff749c, 0, h * 0.584, 0.216, 0.182, h * 0.602, 0.043, 0.021, 2)
    box(g, p.ink, 0, 0.202, 0, 0.531, 0.183, 0.489, 0.087, 2)
    box(g, p.yellow, 0, 0.302, 0, 0.487, 0.078, 0.424, 0.033)
    if (s === 1) {
      box(g, p.white, 0, 0.93, 0, 0.49, 0.145, 0.404, 0.07, 2)
      star(g, p.yellow, -0.028, 0.991, 0.245, 0.194)
    }
  }
}
function headset(body, type) {
  for (let s of [-1, 1]) {
    let h = group(body, s * 0.94, 0.059, -0.019)
    h.rotation.y = (s * PI) / 2
    tube(h, 0x294171, 0, 0, 0, 0.468, 0.22)
    tube(h, p.ink, 0, 0, 0.115, 0.404, 0.286)
    tube(h, type === 0 ? p.yellow : p.white, 0, 0, 0.246, 0.372, 0.138)
    tube(h, type === 0 ? p.orange : p.blue, 0, 0, 0.326, 0.276, 0.066)
    star(h, p.white, 0, 0, 0.374, 0.19)
  }
}
function handGun(a) {
  // Water pistol aimed forward. A broad ring leaves the dark nozzle readable.
  box(a, p.ink, 0, 0, -0.154, 0.42, 0.82, 0.38, 0.14).rotation.x = 0.11
  box(a, p.sky, 0, 0.215, 0.214, 0.646, 0.59, 0.89, 0.205, 3)
  tube(a, p.white, 0, 0.225, 0.54, 0.363, 0.42)
  tube(a, 0x1862cc, 0, 0.225, 0.792, 0.258, 0.229)
  tube(a, p.orange, 0, 0.225, 0.963, 0.353, 0.261)
  tor(a, p.yellow, 0, 0.225, 1.092, 0.292, 0.062)
  tube(a, 0xcc4c22, 0, 0.225, 1.101, 0.241, 0.066)
  tube(a, p.ink, 0, 0.225, 1.137, 0.177, 0.023)
  tube(a, 0x29dcff, 0, 0.225, 1.155, 0.091, 0.011)
  box(a, p.blue, 0, 0.552, 0.152, 0.367, 0.19, 0.626, 0.093, 2)
  box(a, p.yellow, 0, 0.68, 0.25, 0.125, 0.117, 0.154, 0.028)
  ball(a, p.mint, 0, 0.2, -0.28, 0.313, 0.32, 0.386)
  for (let i of [-1, 1]) {
    let starG = group(a, i * 0.321, 0.214, 0.153)
    starG.rotation.y = (i * PI) / 2
    star(starG, p.white, 0, 0, 0, 0.17)
  }
}
function boxerArm(a, s, menu) {
  const joint = group(a, s * 1.004, -0.464, -0.025)
  if (menu && s === -1) {
    rod(joint, p.ink, [0, 0, 0], [-0.08, 0.1, 0.8], 0.159, 0.207)
    let glove = group(joint, -0.099, 0.132, 0.84)
    ball(glove, hot, 0, 0, 0, 0.369, 0.35, 0.35)
    ball(glove, 0xff779c, 0.248, 0.09, 0.1, 0.16, 0.2, 0.19)
    const pistol = group(glove, 0, 0.184, 0.09)
    pistol.rotation.y = -0.32
    pistol.rotation.x = -0.025
    handGun(pistol)
  } else {
    const d = menu ? 0.66 : 0.36
    rod(joint, strap, [0, 0, 0], [s * d, menu ? 0.16 : -0.06, 0.213], 0.168, 0.17)
    let glove = group(joint, s * d, menu ? 0.18 : -0.084, 0.34)
    glove.rotation.z = s * (menu ? -0.62 : 0.23)
    cyl(glove, p.ink, 0, -0.184, 0, 0.313, 0.29, 0.183)
    cyl(glove, p.yellow, 0, -0.151, 0, 0.32, 0.325, 0.088)
    ball(glove, 0xff506f, 0, 0.15, 0, 0.365, 0.394, 0.375, 20)
    ball(glove, hot, -0.223 * s, 0.091, 0.182, 0.188, 0.197, 0.215)
    if (menu) for (let k of [-1, 1]) ball(glove, 0xff8399, 0.071 * k, 0.281, 0.313, 0.064, 0.118, 0.042)
  }
}
function crabArm(body, s) {
  const a = group(body, s * 1.08, -0.37, 0.13)
  rod(a, p.ink, [0, 0, 0], [s * 0.416, 0.019, 0.51], 0.235, 0.222)
  let claw = group(a, s * 0.432, 0.182, 0.6)
  claw.rotation.z = -s * 0.28
  ball(claw, 0xc6317a, 0, 0, 0, 0.469, 0.37, 0.42)
  box(claw, p.rose, 0.095 * s, 0.131, 0, 0.798, 0.667, 0.767, 0.23, 2)
  box(claw, 0xff6f98, 0.368 * s, 0.482, 0, 0.333, 0.716, 0.566, 0.14, 2).rotation.z = s * 0.16
  box(claw, 0xff567f, -0.195 * s, 0.451, 0, 0.27, 0.513, 0.554, 0.132, 2).rotation.z = s * -0.28
  bolt(claw, 0.115 * s, 0.116, 0.404, 0.106)
}
function bossHat(g) {
  let a = group(g, 0, 0.926, -0.086)
  a.rotation.z = 0.075
  box(a, 0x3b2556, 0, 0.133, 0, 2.55, 0.279, 1.62, 0.132, 2)
  box(a, p.yellow, 0, 0.241, 0, 2.67, 0.107, 1.69, 0.053, 2)
  box(a, p.ink, 0, 0.57, 0, 1.77, 0.828, 1.23, 0.25, 2)
  box(a, p.red, 0, 0.398, 0, 1.89, 0.19, 1.272, 0.087)
  let cap = poly(
    a,
    p.night,
    [
      [-1.231, 0],
      [-1.331, 0.64],
      [-0.803, 0.51],
      [-0.487, 0.87],
      [0, 1.033],
      [0.46, 0.896],
      [0.851, 0.543],
      [1.352, 0.682],
      [1.24, 0],
    ],
    0,
    0.22,
    0.53,
    0.11,
    0.043
  )
  cap.rotation.x = -0.06
  tor(a, p.yellow, 0, 0.766, 0.719, 0.29, 0.036, false)
  star(a, p.white, 0, 0.766, 0.726, 0.215)
  curve(
    a,
    p.red,
    [
      [0.78, 0.56, 0.1],
      [1.241, 1.04, 0.12],
      [1.446, 1.36, 0.15],
    ],
    0.089
  )
  ball(a, p.red, 1.26, 1.04, 0.13, 0.19, 0.497, 0.092).rotation.z = -0.57
}
function makeToy(type, menu) {
  const model = group(),
    body = group(model),
    eyes = group(model),
    spin = group(model),
    legs = group(model)
  model.name = 'toy'
  body.name = 'body'
  eyes.name = 'eyes'
  spin.name = 'spin'
  legs.name = 'legs'
  const duck = type === 1 || type === 3,
    crab = type === 2,
    boss = type === 3
  let color = [0xff3978, p.yellow, 0x985dff, p.yellow][type]
  // A narrow waist, large face, and flipper feet give all the robots a common silhouette.
  ball(body, strap, 0, -0.645, 0, 0.857, 0.521, 0.774, 20)
  tor(body, p.ink, 0, -0.63, 0, 0.769, 0.152, true, 26)
  tor(body, crab ? p.rose : duck ? p.orange : p.yellow, 0, -0.696, 0, 0.785, 0.125, true, 26)
  box(body, color, 0, 0.095, 0, crab ? 2.27 : 2.06, 1.73, 1.65, 0.661, 4)
  visor(body, eyes, type)
  if (type === 0) {
    ears(body)
    headset(body, type)
    for (let s of [-1, 1]) boxerArm(body, s, menu)
    box(body, p.blue, 0, -0.173, -0.817, 1.18, 1.08, 0.735, 0.24, 2)
    tor(body, p.white, 0, -0.799, 0, 0.714, 0.14, true)
    const bib = group(body, 0, -0.75, 0.862)
    for (let s of [-1, 1])
      box(bib, 0x2e9fee, s * 0.18, -0.03, 0, 0.374, 0.228, 0.107, 0.05).rotation.z = s * 0.28
    star(bib, p.yellow, 0, -0.08, 0.066, 0.183)
  }
  if (duck) {
    headset(body, type)
    if (!boss) {
      cyl(body, p.orange, 0, 0.95, 0, 0.265, 0.358, 0.248)
      cyl(body, strap, 0, 1.195, 0, 0.086, 0.11, 0.381)
      spin.position.set(0, 1.382, 0)
      for (let i = 0; i < 3; i++) {
        const b = group(spin)
        b.rotation.y = (i * TAU) / 3
        ball(b, [p.red, p.blue, p.red][i], 0.615, 0.015, 0, 0.78, 0.071, 0.201, 14).rotation.x = 0.17
      }
      ball(spin, p.orange, 0, 0.047, 0, 0.19)
    } else bossHat(body)
    for (let s of [-1, 1]) {
      const w = group(body, s * 0.96, -0.437, -0.189)
      w.rotation.z = s * 0.18
      box(w, color, s * 0.43, 0.14, 0, 1.18, 0.31, 0.775, 0.139, 2)
      box(w, p.white, s * 0.819, 0.259, -0.077, 0.195, 0.45, 0.704, 0.092, 2)
      const pod = group(w, s * 0.423, -0.142, 0.258)
      let scale = boss ? 1.47 : 1
      pod.scale.setScalar(scale)
      tube(pod, p.ink, 0, 0, 0, 0.315, 0.819)
      tube(pod, boss ? p.red : p.orange, 0, 0, 0.421, 0.36, 0.224)
      tube(pod, p.night, 0, 0, 0.555, 0.272, 0.075)
      tube(pod, p.rose, 0, 0, 0.602, 0.174, 0.025)
      tor(pod, 0xffdc5c, 0, 0, 0.57, 0.279, 0.034)
      if (boss) {
        for (let i = -1; i <= 1; i++) box(pod, p.white, i * 0.111, 0.3, -0.067, 0.054, 0.086, 0.227, 0.029)
        box(body, p.red, s * 0.85, -0.508, -0.598, 0.593, 0.832, 1.075, 0.196)
      }
    }
  }
  if (crab) {
    for (let s of [-1, 1]) {
      crabArm(body, s)
      let horn = group(body, s * 0.736, 0.726, -0.057)
      horn.rotation.z = -s * 0.43
      cyl(horn, p.ink, 0, 0.121, 0, 0.263, 0.265, 0.249)
      cyl(horn, p.cream, 0, 0.46, 0, 0.039, 0.214, 0.47)
      ball(body, lav, s * 0.858, 0.52, -0.018, 0.406, 0.433, 0.57)
      box(body, p.ink, s * 1.1, 0.29, 0.05, 0.226, 0.205, 0.62, 0.092)
    }
    for (let i = -1; i <= 1; i++) box(body, lav, 0.348 * i, 0.945, -0.184, 0.202, 0.284, 0.731, 0.095)
    box(body, 0x623fc4, 0, -0.542, 0.62, 1.635, 0.282, 0.434, 0.124)
    for (let i of [-1, 1])
      box(body, p.yellow, i * 0.123, -0.526, 0.84, 0.36, 0.085, 0.023, 0.012).rotation.z = i * 0.49
  }
  for (let s of [-1, 1]) {
    const boot = group(legs, 0.48 * s, -0.891, menu && s === 1 ? 0.286 : 0.028)
    boot.rotation.z = s * (menu ? 0.36 : 0.184)
    boot.rotation.x = menu ? -0.32 : 0.06
    ball(boot, p.ink, 0, -0.065, 0.025, 0.289, 0.211, 0.334)
    box(boot, duck ? p.orange : crab ? 0x512a9d : 0xe62661, 0, -0.198, 0.094, 0.662, 0.429, 0.93, 0.209, 2)
    box(boot, duck ? 0xffab1b : crab ? lav : 0xff6896, 0, -0.268, 0.128, 0.686, 0.285, 0.965, 0.141, 2)
    box(boot, p.ink, 0, -0.393, 0.11, 0.629, 0.164, 0.849, 0.079)
    box(boot, p.teal, 0, -0.432, 0.128, 0.425, 0.101, 0.642, 0.048)
  }
  const kind = 'gloss'
  fuse(body, kind, false, !menu)
  fuse(eyes, 'flat', false, false)
  fuse(legs, kind, false, !menu)
  fuse(spin, kind, false, false)
  return model
}
export function toy(type, menu = false, map = 0) {
  const key = map + ':' + type + (menu ? ':menu' : ':play')
  if (!cast.has(key)) cast.set(key, map ? character(map, type, menu) : makeToy(type, menu))
  const instance = cast.get(key).clone()
  const [body, eyes, spin, legs] = instance.children
  const mesh = body.children[0]
  const normal = mesh.material
  let flashMat
  function flash(t) {
    if (t <= 0) {
      mesh.material = normal
      return
    }
    if (!flashMat) flashMat = normal.clone()
    mesh.material = flashMat
    flashMat.emissive.setRGB(t, t * 0.49, t * 0.35)
  }
  function update(t, hop = 0) {
    if (map) return animateCharacter(instance, map, type, t, hop)
    spin.rotation.y = t * 15
    eyes.scale.y = 1 - Math.pow(Math.max(0, Math.cos(1.829 * t + type * 3.25)), 180) * 0.91
    legs.rotation.z = hop * 0.15
    legs.position.y = Math.sin(t * 6) * 0.025
  }
  let ghost,
    previous = 1
  function fade(alpha) {
    if (alpha === 1 && previous === 1) return
    if (!ghost) {
      ghost = []
      instance.traverse((m) => {
        if (!m.isMesh) return
        const original = m === mesh ? normal : m.material
        const faded = original.clone()
        faded.transparent = true
        faded.depthWrite = false
        ghost.push({ m, original, faded })
      })
    }
    for (const { m, original, faded } of ghost) {
      if (alpha === 1) {
        if (m !== mesh) m.material = original
      } else {
        faded.opacity = alpha
        m.material = faded
      }
    }
    previous = alpha
  }
  return {
    object: instance,
    update,
    flash,
    fade,
    dispose: () => {
      flashMat?.dispose()
      ghost?.forEach((x) => x.faded.dispose())
    },
  }
}

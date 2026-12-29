// Shenzhen night patrol. All geometry in metres, +Z is behind the operator.
// The same jacket, gloves and weapons are used at full scale by both views.
import { T, V, mat, mtext, loft } from './kit.js'
import { TAU, random } from './space.js'

export const C = {
  shell: 0x42545e,
  fold: 0x35454c,
  shadow: 0x222930,
  seam: 0x596b73,
  vest: 0x313a3c,
  trim: 0x1f282b,
  tape: 0x54625e,
  strap: 0x465451,
  rubber: 0x161b23,
  glove: 0x252d33,
  leather: 0x20282d,
  graphite: 0x383e42,
  carbon: 0x272e34,
  steel: 0x6e777b,
  fastener: 0x919c9c,
  print: 0xb2bfb3,
  amber: 0xfbb257,
  lamp: 0x91dcdf,
}
export const M = {}
const patches = new Map()
export function patch(text, fg = '#c5cfc7', bg = '#192125', w = 384, h = 108) {
  if (typeof document === 'undefined') return M.armor
  const key = [text, fg, bg, w, h].join('.')
  if (!patches.has(key)) {
    const material = mtext(text, '', fg, bg, w, h, {
      scale: 0.64,
      face: 'Arial,"Microsoft Yahei",sans-serif',
      weight: 800,
    })
    patches.set(key, material)
  }
  return patches.get(key)
}
export function equipMaterials() {
  if (M.fabric) return
  // Make the weave follow the cloth as the joints turn. A little irregularity
  // in the specular map catches bright signs even when the jacket is very dark.
  const opt = (specular, shininess, more = {}) =>
    new T.MeshPhongMaterial({
      vertexColors: true,
      specular,
      shininess,
      ...more,
    })
  const rand = random(38756)
  const grain = new Uint8Array(128 * 128 * 4)
  for (let y = 0, i = 0; y < 128; y++)
    for (let x = 0; x < 128; x++) {
      const fibre = ((x + y) % 4 === 0 ? 19 : 0) + (x % 16 === 0 || y % 16 === 0 ? -32 : 0) + rand(-21, 22)
      const tone = Math.round(Math.min(255, fibre + 225))
      grain[i++] = tone
      grain[i++] = tone
      grain[i++] = tone
      grain[i++] = 255
    }
  const weave = new T.DataTexture(grain, 128, 128, T.RGBAFormat)
  weave.wrapS = weave.wrapT = T.RepeatWrapping
  weave.repeat.set(5, 4)
  weave.magFilter = T.LinearFilter
  weave.minFilter = T.LinearMipmapLinearFilter
  weave.anisotropy = 2
  weave.generateMipmaps = true
  weave.needsUpdate = true
  const shell = (reflectivity) =>
    mat.glass?.envMap ? { envMap: mat.glass.envMap, reflectivity, combine: T.MixOperation } : {}
  M.fabric = opt(0x363c43, 18, { map: weave, specularMap: weave, bumpMap: weave, bumpScale: 0.0014 })
  M.armor = opt(0x424850, 32, shell(0.027))
  M.gun = opt(0x6a7079, 39, { specularMap: weave, ...shell(0.047) })
  M.rubber = opt(0x181a1d, 11, { map: weave })
  M.lens = opt(0x93b6d3, 69, shell(0.46))
  M.light = mat.light
}
// Light compression folds on a tailored garment. Vary both section radius and
// height around each ring, keeping the endpoints of adjacent sections joined.
export function sewn(rows, seed = 1, k = 1, sides = 18, power = 0.88) {
  // Each fold has its own axis, falloff and a compressed groove on one side.
  // Loft normals remain continuous through narrow creases at knees and elbows.
  const sections = []
  const start = rows[0][0],
    end = rows[rows.length - 1][0],
    len = end - start
  const randomFold = random(11819 + seed)
  for (let i = 1; i < rows.length; i++) {
    const [h0, x0, z0, a0 = 0, b0 = 0] = rows[i - 1]
    const [h1, x1, z1, a1 = 0, b1 = 0] = rows[i]
    const steps = Math.max(1, Math.ceil((h1 - h0) / 0.0105))
    for (let n = 0; n < steps; n++) {
      const t = n / steps
      sections.push([
        h0 + (h1 - h0) * t,
        x0 + (x1 - x0) * t,
        z0 + (z1 - z0) * t,
        a0 + (a1 - a0) * t,
        b0 + (b1 - b0) * t,
      ])
    }
  }
  sections.push(rows[rows.length - 1])
  const mesh = loft(sections, sides, 'y', power, true)
  const p = mesh.attributes.position
  const folds = Array.from({ length: Math.ceil(len * 50) + 4 }, () => ({
    y: randomFold(start + 0.016, end - 0.016),
    angle: randomFold(0, TAU),
    width: randomFold(0.007, 0.017),
    arc: randomFold(0.44, 1.24),
    slope: randomFold(-0.036, 0.036),
    depth: randomFold(0.002, 0.007),
  }))
  const cos = Math.cos,
    sin = Math.sin
  for (let i = 1; i < sections.length - 1; i++) {
    const [h, rx, rz, x = 0, z = 0] = sections[i]
    const factor = Math.min(1, (h - start) / 0.044, (end - h) / 0.044, rx / 0.051, rz / 0.05) * k * 0.84
    for (let j = 0; j < sides; j++) {
      const n = i * sides + j,
        theta = (TAU * j) / sides
      const base = 0.00145 * sin(3 * theta + seed + h * 24) + 0.00106 * sin(7 * theta - seed + h * 33)
      let crease = 0
      for (const fold of folds) {
        if (Math.abs(h - fold.y) > 0.082) continue
        const d = theta - fold.angle,
          a = 1 - cos(d)
        if (a > fold.arc * fold.arc) continue
        const u = (h - fold.y + sin(d) * fold.slope) / fold.width
        const w = 1 - a / (fold.arc * fold.arc)
        crease += fold.depth * w * w * (Math.exp(-u * u) - 0.78 * Math.exp(-((u - 1.16) ** 2)))
      }
      const radius = factor * (base + crease)
      p.setXYZ(n, x + (p.getX(n) - x) * (1 + radius / rx), h, z + (p.getZ(n) - z) * (1 + radius / rz))
    }
  }
  mesh.computeVertexNormals()
  return mesh
}
// Small lanyards, coiled radio leads, wrist loops and seams.
export function lead(b, points, r, c, m = M.armor, n = 14, sides = 5) {
  const line = new T.CatmullRomCurve3(points.map((q) => V(...q)))
  b.mesh(new T.TubeGeometry(line, n, r, sides, false), 0, 0, 0, c, m)
}
// Webbing lies in the XY plane, with the clasp facing +Z.
export function clasp(b, x, y, z, w = 0.046, h = 0.048) {
  b.box(x, y, z, w, h, 0.012, C.rubber, M.armor)
  b.box(x, y, z + 0.007, w * 0.72, h * 0.64, 0.005, C.graphite, M.armor)
  b.box(x, y + 0.26 * h, z + 0.011, w * 0.54, h * 0.11, 0.004, C.tape, M.armor)
  for (const i of [-1, 1]) b.box(x + i * w * 0.43, y, z + 0.005, w * 0.13, h * 0.71, 0.009, C.trim, M.armor)
}

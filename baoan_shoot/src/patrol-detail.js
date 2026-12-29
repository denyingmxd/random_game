// Distant meshes reuse the high-detail vertex buffers and skinning weights.
// A second index list skips folds, bevels and small fasteners. Keeping joints
// and tips at precisely the same vertices avoids a pop during a stride.
const indices = new WeakMap()
export function sparseCloth(mesh, sides, spacing) {
  const count = mesh.attributes.position.count / sides
  const result = [],
    around = Math.min(9, Math.ceil(sides * 0.55))
  for (let row = 0; row < count - 1; row += spacing) {
    const lo = row * sides,
      hi = Math.min(row + spacing, count - 1) * sides
    for (let i = 0; i < around; i++) {
      const a = Math.round((i * sides) / around),
        b = Math.round(((i + 1) * sides) / around) % sides
      result.push(lo + a, hi + a, lo + b, lo + b, hi + a, hi + b)
    }
  }
  indices.set(mesh, result)
  return mesh
}
export function sparsePanel(mesh, n) {
  const result = [],
    sides = 6 * (n - 2)
  for (let i = 0; i < sides; i++) result.push(i)
  for (let edge = 0; edge < n; edge++) {
    const a = sides + 6 * edge,
      b = a + 12 * n
    result.push(a, a + 1, b + 2, a + 3, b + 4, b + 5)
  }
  indices.set(mesh, result)
  return mesh
}
function cylinder(g) {
  const { radialSegments: n, heightSegments, openEnded, radiusTop, radiusBottom } = g.parameters
  if (openEnded || heightSegments !== 1 || !radiusTop || !radiusBottom || n < 7) return null
  const result = [],
    rows = n + 1,
    cap0 = 2 * rows,
    cap1 = cap0 + 2 * n + 1
  const count = n < 12 ? 5 : n < 16 ? 6 : 8
  for (let j = 0; j < count; j++) {
    const a = Math.round((n * j) / count),
      b = Math.round((n * (j + 1)) / count)
    result.push(a, rows + a, b, rows + a, rows + b, b)
    result.push(cap0 + n + a, cap0 + n + b, cap0, cap1 + n + b, cap1 + n + a, cap1)
  }
  return result
}
function rounded(g) {
  const edges = Math.sqrt(g.attributes.position.count / 36)
  if (!Number.isInteger(edges)) return null
  const out = []
  for (let i = 0; i < 6; i++) {
    const a = i * edges * edges * 6,
      b = a + 6 * (edges - 1) * edges + 1,
      c = a + 6 * (edges * edges - 1) + 4,
      d = a + 6 * (edges - 1) + 2
    out.push(a, b, d, b, c, d)
  }
  return out
}
function sphere(g) {
  const { widthSegments: n, heightSegments: h } = g.parameters
  const out = []
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 6; i++) {
      const top = (n + 1) * Math.round((h * j) / 4),
        bottom = (n + 1) * Math.round((h * (j + 1)) / 4)
      const a = Math.round((n * i) / 6),
        b = Math.round((n * (i + 1)) / 6)
      if (j > 0) out.push(top + b, top + a, bottom + b)
      if (j < 3) out.push(top + a, bottom + a, bottom + b)
    }
  return out
}
export function coarseIndices(g) {
  if (indices.has(g)) return indices.get(g)
  let list = null
  if (g.type === 'CylinderGeometry') list = cylinder(g)
  else if (g.type === 'RoundedBoxGeometry') list = rounded(g)
  else if (g.type === 'SphereGeometry') list = sphere(g)
  else if (g.type === 'TorusGeometry' || g.type === 'TubeGeometry') list = []
  indices.set(g, list)
  return list
}

// Fine powder coating, rubbing at panel edges and occasional scuffs. The
// other tiles in the same atlas contain the unit's insignia and markings.
export function coating(g) {
  let s = 8849
  const random = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
  const pixels = g.createImageData(512, 256),
    data = pixels.data
  for (let j = 0, i = 0; j < 256; j++) {
    for (let k = 0; k < 512; k++) {
      const edge = Math.min(k, 511 - k, 2 * j, 510 - 2 * j)
      const v =
        238 + random() * 20 - 10 + Math.sin(0.041 * k + 0.112 * j) * 3 + Math.sin(0.19 * k - 0.063 * j) * 2
      const ink = v - 18 * Math.exp(-Math.max(0, edge - 9) * 0.094)
      data[i++] = ink
      data[i++] = ink + 2
      data[i++] = ink + 3
      data[i++] = 255
    }
  }
  g.putImageData(pixels, 0, 0)
  for (let i = 0; i < 260; i++) {
    const x = random() * 507,
      y = random() * 255
    const length = random() ** 3 * 64 + 1
    const a = random() < 0.72 ? 0.26 + random() * 0.47 : random() * 6.28
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + Math.cos(a) * length, y + Math.sin(a) * length)
    g.lineWidth = 0.5 + random() * 1.5
    g.strokeStyle = random() < 0.72 ? 'rgba(51,43,27,.21)' : 'rgba(255,255,255,.59)'
    g.stroke()
  }
}
// Bake local contact shade into vertex colours once. Approximating the volumes
// with boxes captures the tight joints and stacked armour without shadow maps.
export function contactShade(boxes, reach, p, n, k) {
  const x = p[k],
    y = p[k + 1],
    z = p[k + 2]
  const nx = n[k],
    ny = n[k + 1],
    nz = n[k + 2]
  let sum = 0
  for (let i = 0; i < boxes.length; i += 6) {
    const a = boxes[i],
      b = boxes[i + 1],
      c = boxes[i + 2]
    const u = boxes[i + 3],
      v = boxes[i + 4],
      w = boxes[i + 5]
    const dx = x < a ? a - x : x > u ? u - x : 0,
      dy = y < b ? b - y : y > v ? v - y : 0,
      dz = z < c ? c - z : z > w ? w - z : 0
    const d2 = dx * dx + dy * dy + dz * dz
    if (d2 >= reach * reach || d2 < 0.000001) continue
    const face = nx * dx + ny * dy + nz * dz
    if (face <= 0) continue
    const d = Math.sqrt(d2)
    sum += (face / d) * (1 - d / reach) ** 2
    if (sum > 3) break
  }
  return 1 - Math.min(0.53, sum * 0.255)
}

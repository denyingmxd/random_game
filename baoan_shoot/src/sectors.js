import { T } from './kit.js'

// Static mesh sectors share vertex buffers. Keep whole components together
// (a pane, bench, sign, rail...) so changing distance can never open half a
// triangle or punch a hole in a building. Cut only the largest batches.
const centre = new T.Vector3()
function partsOf(g, ends) {
  const p = g.attributes.position.array,
    ix = g.index.array
  const list = []
  let start = 0
  for (const end of ends) {
    let x = Infinity,
      y = Infinity,
      z = Infinity,
      X = -Infinity,
      Y = -Infinity,
      Z = -Infinity
    for (let i = start; i < end; i++) {
      const j = ix[i] * 3,
        a = p[j],
        b = p[j + 1],
        c = p[j + 2]
      if (a < x) x = a
      if (a > X) X = a
      if (b < y) y = b
      if (b > Y) Y = b
      if (c < z) z = c
      if (c > Z) Z = c
    }
    // Thin rails stay visible according to length as well as thickness.
    // Preserve all larger panels, columns, roofs and facade silhouettes.
    const w = X - x,
      h = Y - y,
      d = Z - z,
      length = Math.max(w, h, d),
      width = w + h + d - length - Math.min(w, h, d)
    const impact = length * 0.33 + Math.sqrt(length * width) * 0.67
    const rank = length > 1.83 || impact > 1.04 ? 0 : impact > 0.56 ? 1 : impact > 0.269 ? 2 : 3
    list.push({ start, end, x, y, z, X, Y, Z, rank, cx: x + X, cz: z + Z })
    start = end
  }
  return list
}
function divide(list, batches, depth = 0) {
  const min = new T.Vector3(Infinity, Infinity, Infinity)
  const max = new T.Vector3(-Infinity, -Infinity, -Infinity)
  let size = 0
  for (const o of list) {
    min.x = Math.min(min.x, o.x)
    min.y = Math.min(min.y, o.y)
    min.z = Math.min(min.z, o.z)
    max.x = Math.max(max.x, o.X)
    max.y = Math.max(max.y, o.Y)
    max.z = Math.max(max.z, o.Z)
    size += o.end - o.start
  }
  const w = max.x - min.x,
    d = max.z - min.z
  if (size > 35800 && list.length > 18 && Math.max(w, d) > 86 && depth < 3) {
    const field = w > d ? 'cx' : 'cz'
    list.sort((a, b) => a[field] - b[field])
    let index = 1,
      first = list[0].end - list[0].start
    while (index < list.length - 1 && first < size * 0.5) {
      first += list[index].end - list[index].start
      index++
    }
    if (first > size * 0.14 && first < size * 0.86) {
      divide(list.slice(0, index), batches, depth + 1)
      divide(list.slice(index), batches, depth + 1)
      return
    }
  }
  batches.push({ list, size, box: new T.Box3(min, max) })
}
function indexSector(source, mesh, batch) {
  const g = new T.BufferGeometry(),
    ix = source.index.array
  for (const [key, value] of Object.entries(source.attributes)) g.setAttribute(key, value)
  const localIndex = new ix.constructor(batch.size),
    cut = [0, 0, 0, 0]
  let n = 0
  // Draw the long-lived part first, then progressively smaller trim. No
  // per-frame reallocation or per-component draw calls.
  for (let rank = 0; rank < 4; rank++) {
    for (const o of batch.list)
      if (o.rank === rank) {
        localIndex.set(ix.subarray(o.start, o.end), n)
        n += o.end - o.start
      }
    cut[rank] = n
  }
  g.setIndex(new T.BufferAttribute(localIndex, 1))
  g.boundingBox = batch.box
  g.boundingSphere = batch.box.getBoundingSphere(new T.Sphere())
  mesh.geometry = g
  if (cut[0] > 0.957 * n) return
  const bounds = g.boundingSphere
  mesh.onBeforeRender = function (renderer, scene, camera) {
    centre.copy(bounds.center).applyMatrix4(this.matrixWorld)
    const edge = centre.distanceTo(camera.position) - bounds.radius
    const reach = (camera.projectionMatrix.elements[5] || 1.54) * 0.69
    const far = edge / Math.max(0.7, reach)
    // Draw the fine geometry while zoomed and in close-up photography.
    const level = far > 238 ? 0 : far > 132 ? 1 : far > 63 ? 2 : 3
    g.setDrawRange(0, cut[level])
  }
}
export function sectors(root) {
  const list = []
  root.traverse((mesh) => {
    if (mesh.geometry?.userData?.ends) list.push(mesh)
  })
  for (const item of list) {
    const geo = item.geometry,
      ends = geo.userData.ends
    if (!ends || !geo.index) continue
    delete geo.userData.ends
    if (
      item.material.transparent ||
      item.isSkinnedMesh ||
      item.isInstancedMesh ||
      !item.isMesh ||
      item.matrixAutoUpdate ||
      item.onBeforeRender !== T.Object3D.prototype.onBeforeRender
    )
      continue
    const batches = []
    divide(partsOf(geo, ends), batches)
    for (let i = 0; i < batches.length; i++) {
      const obj = i === 0 ? item : new T.Mesh(geo, item.material)
      if (i !== 0) {
        obj.matrixAutoUpdate = false
        obj.renderOrder = item.renderOrder
        item.add(obj)
      }
      indexSector(geo, obj, batches[i])
    }
  }
}

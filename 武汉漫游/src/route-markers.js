import * as T from 'three'
import { Batch, M } from './mesh.js'
import { level, min, max, clamp, angle, hypot } from './geo.js'

// A single instanced draw for the on-street guidance. Markers are fixed in
// metres along the route, not relative to the camera, and follow the local
// height of the deck or tunnel rather than the terrain above or below it.
export class RouteMarkers {
  constructor(r) {
    const b = new Batch()
    for (let d of [-1, 1]) {
      for (const [y, w, z, u, c, k] of [
        [0, 0.9, -0.83, 0.67, 0x123865, M.SOLID],
        [0.014, 0.83, -0.74, 0.54, 0x2692fa, M.LAMP],
        [0.028, 0.72, -0.58, 0.18, 0xd4fcff, M.LAMP],
      ]) {
        b.face([0, y, z], [d * w, y, z + 0.66], [d * w, y, z + 0.66 + u], [0, y, z + u], c, k)
      }
    }
    this.mesh = new T.InstancedMesh(b.geo(), r.mat, 18)
    this.mesh.name = '路线 · 路面方向指示'
    this.mesh.frustumCulled = false
    this.mesh.visible = false
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.tmp = new T.Object3D()
    r.scene.add(this.mesh)
  }
  update(p, a) {
    const mesh = this.mesh
    mesh.visible = false
    if (!p || p.mode > 1 || p.lookout) return
    const travel = p.tour?.guided ? p.tour : null
    const route = travel?.itinerary || (!p.tour && a.waypoint && a.autoRoad)
    if (!route) return
    const walk = route.walk,
      path = travel?.path || route.path
    const loc = travel ? { s: p.progress, d: 0 } : path.nearest(p.x, p.z)
    if (loc.d > (walk ? 48 : 110)) return
    const scale = route.bike?.72:walk ? 0.56 : 1.14,
      step = route.bike?6.11:walk ? 3.65 : 9.6
    const point = (s) => {
      if (travel) return travel.at(s)
      const q = path.at(s)
      let lo = 1,
        hi = path.ds.length - 1
      while (lo < hi) {
        const m = (lo + hi) >> 1
        if (path.ds[m] < q.s) lo = m + 1
        else hi = m
      }
      const r = route.steps[lo].r
      const bridge = r.deck || r.bridge
      if (bridge) q.y = bridge.height(bridge.nearest(q.x, q.z).s) + (r.deck ? 0.18 : 0.04)
      else if (r.profile) q.y = r.roadY(r.path.nearest(q.x, q.z).s, q.x, q.z)
      else q.y = walk ? p.g.surface(q.x,q.z,-1,level(q.x,q.z)+.17,0).y+.076 : level(q.x, q.z)+.3
      return q
    }
    mesh.count = 0
    let s = Math.ceil((loc.s + (walk ? 1.1 : 3.6)) / step) * step
    for (let j = 0; j < 18 && s < path.len; j++, s += step) {
      const u = point(s),
        v = point(s + scale),
        w = point(s - scale)
      const dx = v.x - w.x,
        dz = v.z - w.z
      if (hypot(dx, dz) < 0.18) continue
      const slope = clamp(Math.atan2(v.y - w.y, hypot(dx, dz)), -0.5, 0.5)
      const m = this.tmp
      m.position.set(u.x, u.y + (walk ? 0.205 : 0.18), u.z)
      m.rotation.set(slope, -angle(dx, dz), 0, 'YXZ')
      const size = scale * min(1, (19 - j) * 0.23)
      m.scale.set(size, size, size * (walk ? 1.38 : 1.62))
      m.updateMatrix()
      mesh.setMatrixAt(mesh.count++, m.matrix)
    }
    mesh.visible = mesh.count > 0
    if (mesh.visible) mesh.instanceMatrix.needsUpdate = true
  }
}

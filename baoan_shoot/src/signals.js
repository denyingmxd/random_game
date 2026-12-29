import { T, Kit, group, glow, P, tex, V } from './kit.js'
import { clamp, distance } from './space.js'

function plate(color, opacity = 1) {
  return new T.MeshBasicMaterial({ color, side: T.DoubleSide, transparent: true, opacity, depthWrite: false })
}
function signal(parent) {
  const root = group(parent)
  const k = new Kit()
  k.cyl(0, 0.096, 0, 0.38, 0.54, 0.18, 0x243641, 'metal', 8)
  k.cyl(0, 0.214, 0, 0.35, 0.351, 0.09, 0x59f2fc, 'light', 8)
  k.cyl(0, 0.58, 0, 0.204, 0.295, 0.74, 0x1a2e42, 'metal', 8)
  k.cyl(0, 0.95, 0, 0.31, 0.286, 0.13, 0xffc953, 'light', 8)
  for (let i = 0; i < 4; i++)
    k.local(0, 0, 0, i * P, (a) => {
      a.box(0.37, 0.25, 0, 0.23, 0.42, 0.14, 0x334d55, 'metal', 0, 0, 0.274)
      a.box(0.354, 0.425, 0, 0.173, 0.078, 0.151, 0xffcc71, 'light', 0, 0, 0.274)
    })
  k.build(root)
  const gem = new T.Mesh(new T.OctahedronGeometry(0.31), plate(0x7fffee))
  gem.scale.y = 1.4
  root.add(gem)
  const bulb = glow(root, 0, 1.82, 0, 0x1ecfff, 2.13)
  const ring = new T.Mesh(new T.RingGeometry(3.29, 3.4, 72), plate(0x56f8ec, 0.79))
  ring.position.y = 0.073
  ring.rotation.x = -P
  root.add(ring)
  const veil = new T.Mesh(new T.CylinderGeometry(0.185, 0.29, 3.2, 14, 1, true), plate(0x2fd4f0, 0.149))
  veil.position.y = 2.46
  root.add(veil)
  return { root, gem, bulb, ring }
}
const tints = { health: 0x52ffd2, rapid: 0xffbd62, pulse: 0x6fbbff }
function pod(root, kind) {
  const box = group(root),
    k = new Kit(),
    color = tints[kind]
  k.plane(0, 0.025, 0, 1.9, 1.55, 0x030610, 'decal', 0, -P)
  k.soft(0, 0.282, 0, 0.896, 0.54, 0.61, 0.06, 0x192636, 'metal')
  k.soft(0, 0.506, 0, 0.92, 0.158, 0.65, 0.035, 0x4d5f6e)
  k.box(0, 0.385, 0, 0.93, 0.042, 0.66, color, 'light')
  for (const side of [-1, 1]) {
    k.box(0.362 * side, 0.288, 0, 0.098, 0.57, 0.684, 0x324258)
    k.box(0.362 * side, 0.576, 0, 0.081, 0.027, 0.47, color, 'light')
    k.box(0, 0.268, 0.313 * side, 0.122, 0.24, 0.035, 0x131e29)
    if (kind === 'health') {
      k.box(0, 0.199, 0.337 * side, 0.056, 0.206, 0.019, color, 'light')
      k.box(0, 0.199, 0.337 * side, 0.219, 0.056, 0.023, color, 'light')
    } else
      for (let i = -1; i <= 1; i++)
        k.box(0.117 * i, 0.21, 0.338 * side, 0.048, 0.2, 0.02, color, 'light', 0, 0, -0.35)
  }
  k.ring(0, 0.057, 0, 0.825, 0.025, color, 'light', P, 0, 28)
  k.build(box)
  k.soft(0, 0, 0, 0.505, 0.505, 0.108, 0.039, 0x0e1a2e, 'solid', 0, 0, Math.PI / 4)
  k.box(0, 0, 0, 0.456, 0.456, 0.113, color, 'light', 0, 0, Math.PI / 4)
  if (kind === 'health') {
    k.box(0, 0, 0, 0.095, 0.402, 0.119, 0x123c3c)
    k.box(0, 0, 0, 0.386, 0.095, 0.12, 0x123c3c)
  } else if (kind === 'rapid') {
    for (const i of [-1, 0, 1]) k.box(i * 0.117, 0, 0, 0.064, 0.29, 0.12, 0x452412, 'solid', 0, 0, -0.33)
  } else {
    for (const s of [-1, 1])
      k.box(-0.045 * s, 0.084 * s, 0, 0.079, 0.248, 0.126, 0x0a2547, 'solid', 0, 0, -0.56)
    k.box(0, 0, 0, 0.235, 0.055, 0.128, 0x0a2547)
  }
  const icon = k.build(box, 0, 1.38, 0)
  const flash = glow(box, 0, 0.73, 0, color, 2, 0.7)
  return { box, icon, flash, kind }
}
function arrows(root) {
  const k = new Kit()
  for (const sign of [-1, 1])
    k.plane(0.209 * sign, 0, 0.143, 0.566, 0.128, 0xffdb78, 'light', -0.598 * sign, -P)
  const baked = k.build(null)
  const mesh = new T.InstancedMesh(baked.children[0].geometry, plate(0xffd96f, 0.8), 12)
  mesh.frustumCulled = false
  mesh.renderOrder = 3
  mesh.count = 0
  root.add(mesh)
  return mesh
}
export class Signals {
  constructor(parent) {
    this.root = group(parent)
    this.root.userData.noProbe = true
    this.items = [signal(this.root), signal(this.root)]
    this.arrows = arrows(this.root)
    this.temp = new T.Object3D()
    this.barrier = new T.Mesh(
      new T.CylinderGeometry(1, 1, 0.68, 80, 1, true),
      new T.ShaderMaterial({
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
        uniforms: { q: { value: 0 }, time: { value: 0 }, inside: { value: 0 } },
        vertexShader:
          'varying vec2 coord;void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec2 coord;uniform float q,time,inside;
          void main(){
            float x=coord.x,y=coord.y;
            float tick=smoothstep(.44,.47,abs(fract(x*86.)-.5));
            vec3 tint=mix(vec3(1.,.59,.12),vec3(.07,.94,.82),inside);
            float edge=1.-smoothstep(.03,.10,y);
            float sweep=.52+.48*sin(18.84*y-4.*time);
            float a=pow(1.-y,1.3)*(.09+.38*tick+.19*sweep)+edge*.65;
            gl_FragColor=vec4(mix(tint,vec3(.16,1.,.71),1.-step(q,x)),a);
          }`,
      })
    )
    this.root.add(this.barrier)
    this.pods = []
    this.clear()
  }
  supplies(s, t, eye) {
    for (const a of this.pods) a.box.visible = false
    if (!s.endless) return
    for (const item of s.pickups) {
      let o = this.pods.find((q) => q.kind === item.kind && !q.box.visible)
      if (!o) {
        o = pod(this.root, item.kind)
        this.pods.push(o)
      }
      o.box.visible = true
      o.box.position.copy(item)
      o.icon.position.y = 1.28 + 0.15 * Math.sin(t * 2.43 + item.z)
      o.icon.rotation.y = Math.atan2(eye.x - item.x, eye.z - item.z)
      o.flash.material.opacity = 0.63 + 0.26 * Math.sin(t * 4.2 + item.x)
    }
  }
  clear() {
    for (const a of this.pods) a.box.visible = false
    this.barrier.visible = false
    this.arrows.count = 0
    for (const m of this.items) m.root.visible = false
  }
  guide(g, t) {
    const mesh = this.arrows,
      { sim: s } = g
    mesh.count = 0
    const path = g.route
    if (
      (s.car && !g.gps.next) ||
      !g.hud.visible ||
      path.length < 2 ||
      (s.active && !s.tethered && distance(s.p, path.at(-1)) < 9)
    )
      return
    const spacing = s.car ? 5.58 : 3.16
    let offset = s.car ? 6.3 + ((t * 3.06) % spacing) : 2.4 + ((t * 1.86) % spacing)
    const v = this.temp
    for (let i = 1; i < path.length && mesh.count < 12; i++) {
      const a = path[i - 1],
        b = path[i],
        len = distance(a, b)
      if (len < 0.015) continue
      const dx = (b.x - a.x) / len,
        dz = (b.z - a.z) / len
      v.rotation.y = Math.atan2(-dx, -dz)
      while (offset < len - 0.45 && mesh.count < 12) {
        const x = a.x + dx * offset,
          z = a.z + dz * offset
        if (distance(s.p, { x, z }) < (s.car ? 65 : 39)) {
          let floor = 0
          if (g.space.mapId === 'campus' && Math.abs(x) < 5.2 && z < -9.9 && z > -80.1)
            floor = clamp((Math.min(-z - 10, z + 80) * 4.5) / 17.28, 0, 4.5)
          v.position.set(x, floor + 0.108, z)
          v.scale.setScalar((s.car ? 1.45 : 0.78) + 0.074 * Math.sin(t * 4 - mesh.count * 0.74))
          v.updateMatrix()
          mesh.setMatrixAt(mesh.count++, v.matrix)
        }
        offset += spacing
      }
      offset = Math.max(0.29, offset - len)
    }
    if (mesh.count) mesh.instanceMatrix.needsUpdate = true
  }
  update(g, t) {
    const s = g.sim,
      active = s.active && !s.tethered
    this.guide(g, t)
    this.supplies(s, t, g.r.camera.position)
    for (let i = 0; i < 2; i++) {
      const data = s.markers[i],
        item = this.items[i]
      item.root.visible = active && data?.kind === 'beacon'
      if (!item.root.visible) continue
      item.root.position.set(data.x, 0, data.z)
      item.gem.position.y = 1.843 + 0.121 * Math.sin(t * 3 + i)
      item.gem.rotation.y = t * 2.13 + i
      item.bulb.position.y = item.gem.position.y
      item.ring.material.opacity = 0.6 + 0.34 * Math.sin(t * 4)
    }
    const m = s.endless ? s.target : s.markers[0]
    this.barrier.visible = !!s.endless || (active && m?.kind === 'hold')
    if (this.barrier.visible) {
      this.barrier.position.set(m.x, 0.402, m.z)
      this.barrier.scale.set(m.radius, 1, m.radius)
      const u = this.barrier.material.uniforms
      u.q.value = s.endless ? 0 : s.objective.progress
      u.time.value = t
      u.inside.value = +s.objective.inside
    }
  }
}

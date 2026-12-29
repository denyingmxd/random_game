import { T, V, PI, TAU, p, rand, clamp, group, fuse, shadow, box, ring, tube, canvasTex } from './art.js'
import { Pilot } from './pilot.js'
import { toy } from './toys.js'
import { arsenal } from './weapons.js'
import { ExpeditionFX } from './expeditionFx.js'
import { campaigns } from './campaigns.js'
import { terrain, springs } from './layout.js'
const yAxis = new V(0, 1, 0),
  q = new T.Quaternion(),
  scratch = new T.Object3D(),
  rgb = new T.Color()
function drawBatch(parent, geometry, material, max) {
  const mesh = new T.InstancedMesh(geometry, material, max)
  mesh.count = 0
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(mesh)
  return {
    begin() {
      mesh.count = 0
    },
    add(x, y, z, w, h, d, c, rotation = null) {
      if (mesh.count >= max) return
      scratch.position.set(x, y, z)
      scratch.scale.set(w, h, d)
      if (rotation) scratch.quaternion.copy(rotation)
      else scratch.quaternion.identity()
      scratch.updateMatrix()
      mesh.setMatrixAt(mesh.count, scratch.matrix)
      mesh.setColorAt(mesh.count, rgb.set(c))
      mesh.count++
    },
    finish() {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    },
  }
}
function pill(b, a, end, r, col) {
  let dir = end.clone().sub(a),
    l = dir.length()
  if (l < 0.002) return
  q.setFromUnitVectors(yAxis, dir.normalize())
  b.add((a.x + end.x) * 0.5, (a.y + end.y) * 0.5, (a.z + end.z) * 0.5, r, l * 0.5, r, col, q)
}
function supply() {
  const g = group()
  box(g, p.white, 0, 0, 0, 0.967, 0.829, 0.524, 0.164, 2)
  box(g, p.teal, 0, -0.245, 0, 0.972, 0.343, 0.532, 0.145, 2)
  box(g, p.ink, 0, 0.447, 0, 0.502, 0.258, 0.182, 0.065)
  box(g, p.white, 0, 0.422, 0, 0.325, 0.146, 0.197, 0.04)
  for (let s of [-1, 1]) {
    tube(g, p.white, 0, 0, 0.261 * s, 0.332, 0.068)
    for (let i = 0; i < 2; i++)
      box(g, 0xff395b, 0, 0, 0.302 * s, i ? 0.178 : 0.511, i ? 0.511 : 0.178, 0.063, 0.03)
  }
  fuse(g, 'gloss', false)
  return g
}
function enemyVisual(type, map) {
  let actor = toy(type, false, map),
    root = group()
  root.add(actor.object)
  const dark = shadow(root, 0, 0.025, 0, 1.06, 1.06, 0.6)
  const warning = group(root)
  const lineMesh = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ color: 0xff2152, opacity: 0.325, transparent: true, depthWrite: false })
  )
  lineMesh.rotation.x = -PI / 2
  warning.add(lineMesh)
  const windRing = ring(
    warning,
    new T.MeshBasicMaterial({
      color: 0xff375a,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    0,
    0,
    0,
    1,
    0.091,
    true
  )
  return { root, actor, warning, lineMesh, windRing, dark, pool: map * 4 + type }
}
function bubbleSkin() {
  // Translucent crescent highlights make a fast projectile readable against
  // both the bright sky and the darker sides of cover.
  const tex = canvasTex(128, 128, (c) => {
    const g = c.createRadialGradient(58, 59, 8, 64, 64, 62)
    g.addColorStop(0, '#ffffff00')
    g.addColorStop(0.64, '#ffffff08')
    g.addColorStop(0.85, '#ffffff3d')
    g.addColorStop(0.96, '#ffffffb8')
    g.addColorStop(1, '#ffffff00')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
    c.lineCap = 'round'
    c.strokeStyle = '#ffffffea'
    c.lineWidth = 8
    c.beginPath()
    c.arc(64, 64, 46, 3.81, 4.56)
    c.stroke()
    c.lineWidth = 3
    c.beginPath()
    c.arc(64, 64, 49, 0.58, 1.79)
    c.stroke()
    c.beginPath()
    c.arc(21, 49, 4, 0, TAU)
    c.fillStyle = '#fff'
    c.fill()
  })
  return new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false })
}
function dropShape() {
  const pts = []
  for (let i = 0; i < 14; i++) {
    let a = (TAU * i) / 14,
      r = i % 2 ? 0.78 : 1
    pts.push(new T.Vector2(Math.cos(a) * r, Math.sin(a) * r))
  }
  return new T.ShapeGeometry(new T.Shape(pts))
}
export class Effects {
  constructor(scene) {
    this.root = group(scene)
    this.pilot = new Pilot(this.root)
    this.extras = new ExpeditionFX(this.root)
    this.tail = 0
    this.enemies = new Map()
    this.spares = Array.from({ length: campaigns.length * 4 }, () => [])
    this.med = Array.from({ length: 4 }, () => {
      let m = supply()
      this.root.add(m)
      return m
    })
    this.flecks = []
    this.traces = []
    this.pulses = []
    this.stains = []
    const simple = new T.MeshBasicMaterial({ fog: true }),
      shine = new T.MeshPhongMaterial({ color: 0xffffff, specular: 0x878db6, shininess: 26 })
    const mist = new T.MeshBasicMaterial({ transparent: true, opacity: 0.44, depthWrite: false })
    const flat = new T.MeshBasicMaterial({
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
    const sphere = new T.SphereGeometry(1, 11, 7)
    this.light = drawBatch(this.root, sphere, simple, 600)
    this.solid = drawBatch(this.root, sphere, shine, 480)
    this.glow = drawBatch(this.root, sphere, mist, 160)
    this.cubes = drawBatch(this.root, new T.BoxGeometry(), simple, 280)
    this.zones = drawBatch(
      this.root,
      new T.BoxGeometry(),
      new T.MeshBasicMaterial({ transparent: true, opacity: 0.38, depthWrite: false }),
      10
    )
    this.shards = drawBatch(this.root, new T.ConeGeometry(1, 1, 6), shine, 300)
    this.rings = drawBatch(this.root, new T.RingGeometry(0.933, 1, 72).rotateX(-PI / 2), flat, 120)
    this.bubbles = drawBatch(this.root, new T.PlaneGeometry(2, 2), bubbleSkin(), 180)
    this.splats = drawBatch(
      this.root,
      dropShape().rotateX(-PI / 2),
      new T.MeshBasicMaterial({ transparent: true, opacity: 0.585, depthWrite: false }),
      100
    )
    this.batches = [
      this.zones,
      this.shards,
      this.light,
      this.solid,
      this.glow,
      this.cubes,
      this.rings,
      this.splats,
      this.bubbles,
    ]
  }
  reset() {
    this.pilot.reset()
    this.extras.reset()
    this.tail = 0
    this.flecks = []
    this.traces = []
    this.pulses = []
    this.stains = []
    for (const [id, a] of this.enemies) this.retire(id, a)
    for (const m of this.med) m.visible = false
    this.root.visible = false
  }
  retire(id, a) {
    a.root.visible = false
    a.actor.flash(0)
    this.spares[a.pool].push(a)
    this.enemies.delete(id)
  }
  burst(point, c, n = 9, size = 1, confetti = false) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU),
        v = rand(1.12, 6.49) * size,
        h = rand(0.39, 6.4) * size
      let life = rand(0.24, 0.59) * (confetti ? 1.53 : 1)
      this.flecks.push({
        x: point.x,
        y: point.y,
        z: point.z,
        vx: Math.cos(a) * v,
        vy: h,
        vz: Math.sin(a) * v,
        r: rand(0.045, 0.137) * size,
        c: i % 4 ? c : 0xffffff,
        shape: confetti && i % 3 !== 1,
        life,
        full: life,
        rot: a,
      })
    }
    if (this.flecks.length > 430) this.flecks.splice(0, this.flecks.length - 430)
  }
  pulse(pos, r, c = 0x59eeff) {
    this.pulses.push({ x: pos.x, y: pos.y, z: pos.z, r, c, t: 0 })
  }
  handle(kind, e, game) {
    this.pilot.handle(kind, e)
    this.extras.event(this, kind, e)
    switch (kind) {
      case 'trace': {
        const p = game.player,
          dir = e.to.clone().sub(e.src).normalize()
        const right = new V(Math.cos(p.yaw), 0, -Math.sin(p.yaw))
        const up = right.clone().cross(dir)
        const a = e.src
          .clone()
          .addScaledVector(right, p.zoom ? 0.033 : 0.226)
          .addScaledVector(up, -0.176)
          .addScaledVector(dir, 0.79)
        const v = e.to.clone().sub(a),
          len = v.length()
        this.traces.push({
          a,
          v,
          len,
          id: e.id,
          t: 0,
          to: game.settings.view ? e.to : null,
          rapid: game.rapid || e.charged,
          color: e.charged ? 0xffd621 : arsenal[e.id].colorN,
        })
        if (e.miss && !e.far && len < 38) {
          this.burst(e.to, arsenal[e.id].colorN, e.id === 1 ? 2 : 4, 0.56)
          if (e.to.y < 0.1)
            this.stains.push({ point: e.to, c: arsenal[e.id].colorN, r: rand(0.16, 0.31), t: 0 })
        }
        break
      }
      case 'damage':
        this.burst(e.point, e.crit ? 0xffd922 : p.sky, 6, 0.88)
        break
      case 'explode':
        this.burst(e.point, e.weak ? p.sky : 0xd15bff, 23, 1.74)
        this.pulse(e.point, e.radius * 0.82, e.weak ? p.mint : 0xc697ff)
        break
      case 'defeat': {
        const tint = e.e.tint,
          big = e.e.type === 3
        this.burst(e.point, tint, big ? 83 : 22, big ? 2.76 : 1.24, true)
        this.burst(e.point, p.sky, big ? 43 : 8, 1.32)
        this.pulse(e.point, big ? 5 : 1.56, tint)
        if (terrain(e.point.x, e.point.z) < 0.05)
          this.stains.push({ point: e.point, c: tint, r: rand(0.67, 1.21), t: 0 })
        break
      }
      case 'pop':
        this.burst(e.point, e.color, 7, 0.74)
        break
      case 'spawn':
        this.burst(e.e, 0x37ddff, 10, 0.91)
        break
      case 'laser':
        for (const ray of e.e.beams) {
          this.traces.push({ ray, t: 0 })
          this.burst(ray.end, 0xff9054, 7, 0.87)
        }
        break
      case 'rain':
        for (const drop of e.e.drops) {
          this.pulse(drop, drop.r, 0xff3f8c)
          this.burst(drop, 0xff635b, 15, 1.37, true)
        }
        break
      case 'slam':
        this.burst(e.e, 0xff5135, 19, 1.48, true)
        break
      case 'spring':
        this.pulse(e.point, 2.56, p.yellow)
        this.burst(e.point, 0xffde2a, 18, 1.37, true)
        break
      case 'dash':
        this.pulse(game.player, 2.14, p.sky)
        break
      case 'heal':
        if (e.amount > 10) this.burst(game.player, 0x42ffee, 12, 1.3, true)
        break
      case 'skill': {
        const c = e.id === 'sprint' ? 0x28ffe0 : 0xffae24
        this.pulse(game.player, e.id === 'sprint' ? 2.23 : 1.57, c)
        this.burst(game.player, c, 16, 0.845)
        break
      }
      case 'ultimate':
        this.pulse(game.player, 5, p.yellow)
        break
    }
  }
  sync(game, t, dt, camera, pose, hit) {
    this.pilot.update(game, pose, hit, t, dt)
    this.root.visible = true
    for (const batch of this.batches) batch.begin()
    this.extras.draw(this, game, t, dt, pill)
    const pl = game.player
    if (this.pilot.root.visible && (game.sprinting || pl.dash > 0 || pl.boost > 0)) {
      this.tail -= dt
      const vx = pl.dash > 0 ? pl.dashX * 20 : pl.vx,
        vz = pl.dash > 0 ? pl.dashZ * 20 : pl.vz
      if (this.tail <= 0 && dt > 0) {
        this.tail = 0.041
        const c = pl.boost > 0 ? 0xffec29 : 0x55fcef
        for (let s of [-1, 1]) {
          const x = pl.x + Math.cos(pl.yaw) * 0.25 * s,
            z = pl.z - Math.sin(pl.yaw) * 0.25 * s
          this.flecks.push({
            x,
            y: pl.y + 0.19,
            z,
            vx: -vx * 0.126,
            vy: 1.45,
            vz: -vz * 0.126,
            r: 0.084,
            c,
            life: 0.29,
            full: 0.29,
          })
        }
      }
      if (vx * vx + vz * vz > 2) {
        for (let s of [-1, 1]) {
          const a = new V(pl.x + Math.cos(pl.yaw) * 0.24 * s, pl.y + 0.19, pl.z - Math.sin(pl.yaw) * 0.24 * s)
          const b = a.clone().add(new V(-vx * 0.13, 0.05, -vz * 0.13))
          pill(this.glow, a, b, 0.052, 0x2effe1)
          pill(this.light, a, b, 0.021, 0xafffff)
        }
      }
    }
    const ids = new Set()
    for (let e of game.mobs) {
      if (e.dead) continue
      ids.add(e.id)
      let visual = this.enemies.get(e.id)
      if (!visual) {
        visual = this.spares[e.map * 4 + e.type].pop() || enemyVisual(e.type, e.map)
        if (!visual.root.parent) this.root.add(visual.root)
        visual.root.visible = true
        this.enemies.set(e.id, visual)
      }
      const { actor, warning, dark, lineMesh, windRing } = visual
      if (!(e.ice > 0)) visual.frozenTime = null
      else if (visual.frozenTime == null) visual.frozenTime = t
      let animTime = (visual.frozenTime ?? t) + e.phase,
        w = e.wind / e.windTime || 0
      let size = clamp(1 - e.wait * 2.67, 0, 1)
      let scale = e.scale * size
      actor.object.visible = size > 0.005
      actor.object.position.set(e.x, e.y * size + (1 - size) * terrain(e.x, e.z), e.z)
      actor.object.rotation.set(
        e.charge > 0 ? 0.226 : -0.135 * w,
        e.yaw,
        Math.sin(animTime * 6) * 0.056,
        'YXZ'
      )
      actor.object.scale.set(scale * (1 + 0.105 * w), scale * (1 - 0.166 * w), scale)
      actor.update(animTime, Math.sin(animTime * 7.2))
      actor.flash(Math.max(0, e.flash * 6.5))
      // Passing behind the pilot should not fill the whole view with a
      // single enemy's back. It still appears on the map while translucent.
      let opacity = 1
      if (pose.distance > 1) {
        const delta = new V(e.x, e.y, e.z).sub(pose.position)
        const depth = delta.dot(pose.dir),
          off = delta.addScaledVector(pose.dir, -depth).length()
        const side =
          (e.x - pl.x) * pose.forward.x + (e.y - pl.y - 1.61) * pose.forward.y + (e.z - pl.z) * pose.forward.z
        if (side < -0.05 && depth > -e.r && depth <= pose.distance + 0.4)
          opacity =
            0.15 +
            0.85 * Math.max(clamp((off / e.r - 0.74) / 0.75, 0, 1), clamp(1 + (side + 0.05) / 0.62, 0, 1))
      }
      actor.fade(opacity)
      const floor = terrain(e.x, e.z)
      dark.position.set(e.x, floor + 0.028, e.z)
      const radius = e.r * 1.55
      dark.scale.set(radius, radius, radius)
      dark.material.opacity = e.type === 1 ? 0.31 : 0.55
      warning.visible = e.wind > 0
      warning.position.set(e.x, floor + 0.052, e.z)
      warning.rotation.y = e.yaw
      lineMesh.visible = e.act === 'rush' || e.act === 'jump'
      if (lineMesh.visible) {
        lineMesh.scale.set(e.r * 1.7, e.range, 1)
        lineMesh.position.z = e.range * 0.5
        lineMesh.material.opacity = 0.23 + (1 - w) * 0.31
        if (w > 0) {
          const dirx = e.ax,
            dirz = e.az
          for (let j of [-1, 1]) {
            let v = new V(e.x + j * dirz * e.r * 0.83, 0.047, e.z - j * dirx * e.r * 0.83)
            pill(this.light, v, new V(v.x + dirx * e.range, 0.047, v.z + dirz * e.range), 0.032, 0xff3651)
          }
        }
      }
      const radius2 = e.r * (1.16 + 1.36 * w)
      windRing.scale.setScalar(radius2)
      if (e.wind > 0) {
        let x = e.x + Math.sin(e.yaw) * e.r * 0.98,
          z = e.z + Math.cos(e.yaw) * e.r * 0.98
        const r = e.r * (0.46 - 0.33 * w) * (e.type === 3 ? 0.53 : 1)
        this.glow.add(x, e.y, z, r * 1.55, r * 1.55, r * 1.55, 0xff415c)
        this.light.add(x, e.y, z, r, r, r, 0xff773f)
      }
      if (e.wind > 0 && e.act === 'rain') {
        for (const { x, z, y, r } of e.drops) {
          const a = clamp(w, 0, 1)
          this.rings.add(x, y, z, r, 1, r, 0xff2249)
          const radius = r * (0.08 + 0.92 * a)
          this.rings.add(x, y + 0.014, z, radius, 1, radius, 0xffffbc)
          this.glow.add(x, y - 0.01, z, r, 0.04, r, 0xff3281)
          for (let j = 0; j < 8; j++) {
            const rot = (j * TAU) / 8 + t * 1.564
            this.light.add(
              x + Math.cos(rot) * r,
              y + 0.17,
              z + Math.sin(rot) * r,
              0.058,
              0.179,
              0.058,
              0xff3e7a
            )
          }
          // The candy drops finish their descent precisely at the damage tick.
          const h = y + 0.23 + 8 * a * (2 - a)
          this.solid.add(x, h, z, 0.49, 0.49, 0.49, 0xff2271)
          this.rings.add(x, h, z, 0.529, 1, 0.529, 0xffea6f)
          for (const s of [-1, 1]) {
            q.setFromEuler(new T.Euler(t * 5, -t * 2, PI / 4))
            this.cubes.add(
              x + s * 0.56 * Math.cos(t * 2),
              h,
              z + s * 0.56 * Math.sin(t * 2),
              0.4,
              0.4,
              0.36,
              0xffcf63,
              q
            )
          }
          this.light.add(x, h + 0.718, z, 0.058, 0.46, 0.058, 0xffc732)
        }
      }
      if (e.wind > 0 && e.act === 'laser') {
        for (const ray of e.beams) {
          pill(this.glow, ray.start, ray.end, ray.radius * (1.14 - 0.51 * w), 0xff1540)
          pill(this.light, ray.start, ray.end, 0.022 + 0.012 * Math.cos(33 * t), 0xffdb86)
          const dot = ray.start.clone().lerp(ray.end, ((1 - w) * 2) % 1)
          this.light.add(dot.x, dot.y, dot.z, 0.117, 0.117, 0.117, 0xffefb9)
          const end = ray.end
          this.light.add(end.x, end.y, end.z, 0.141, 0.141, 0.141, 0xff2142)
        }
      }
      if (e.wait > 0) {
        const r = e.r * (1.29 + 0.21 * Math.sin(t * 15))
        this.rings.add(e.x, floor + 0.043, e.z, r, 1, r, 0x49eaff)
        this.rings.add(e.x, floor + 0.13 + e.wait * 0.61, e.z, r * 0.833, 1, r * 0.833, p.white)
        for (let j = 0; j < 5; j++) {
          let a = (TAU * j) / 5 + t * 4
          this.light.add(
            e.x + Math.sin(a) * e.r,
            floor + 0.16 + ((t * 2.68 + j * 0.45) % 1.74),
            e.z + Math.cos(a) * e.r,
            0.042,
            0.134,
            0.042,
            p.mint
          )
        }
      }
    }
    for (const [id, v] of this.enemies) if (!ids.has(id)) this.retire(id, v)
    game.items.forEach((m, i) => {
      const model = this.med[i]
      model.visible = m.cd <= 0
      model.position.set(m.x, 0.95 + 0.137 * Math.sin(t * 2.85 + i), m.z)
      model.rotation.y = t * 1.86
      if (!m.cd) {
        this.rings.add(m.x, 0.32, m.z, 0.858, 1, 0.858, 0x7affcd)
        for (let i = 0; i < 4; i++) {
          let a = t * 2 + i * 1.57
          this.light.add(
            m.x + 0.663 * Math.cos(a),
            0.46 + (a % 1.2),
            m.z + 0.66 * Math.sin(a),
            0.041,
            0.046,
            0.041,
            p.mint
          )
        }
      }
    })
    for (let [x, z] of springs) {
      const k = (t * 1.5) % 1
      this.rings.add(x, 0.205 + k * 0.63, z, 1.23 - k * 0.34, 1, 1.23 - k * 0.34, 0xffdf25)
      if (game.spring.cd > 0) continue
      this.rings.add(x, 0.239 + k * 0.871, z, 1.391 - k * 0.536, 1, 1.391 - k * 0.536, game.spring.spec.color)
      for (let j = 0; j < 4; j++) {
        let a = t * 3 + 1.57 * j
        this.light.add(
          x + Math.cos(a),
          0.38 + 0.73 * k,
          z + Math.sin(a),
          0.062,
          0.137,
          0.062,
          j % 2 ? game.spring.spec.color : 0xffdf25
        )
      }
    }
    for (const b of game.projectiles) {
      const r = b.r,
        white = b.friendly ? 0xddfff9 : 0xfff489
      const k = b.orb && this.pilot.root.visible ? clamp(1 - b.age / 0.077, 0, 1) : 0
      const x = b.x + (this.pilot.muzzle.x - b.x) * k,
        y = b.y + (this.pilot.muzzle.y - b.y) * k,
        z = b.z + (this.pilot.muzzle.z - b.z) * k
      this.glow.add(x, y, z, r * 1.48, r * 1.48, r * 1.48, b.color)
      this.light.add(x, y, z, r * 0.931, r * 0.931, r * 0.931, b.color)
      this.bubbles.add(x, y, z, r * 1.56, r * 1.56, 1, 0xffffff, camera.quaternion)
      this.light.add(x - 0.17 * r, y + 0.46 * r, z + 0.47 * r, 0.49 * r, 0.49 * r, 0.49 * r, white)
      const back = new V(x, y, z).addScaledVector(b.dir, -r * 2.6)
      pill(this.glow, new V(x, y, z), back, r * 0.725, b.color)
      this.rings.add(x, terrain(x, z) + 0.06, z, r * 0.9, 1, r * 0.9, b.color)
    }
    for (const a of game.rings) {
      let r = a.r
      for (let i = 0; i < 3; i++)
        this.rings.add(
          a.x,
          0.1 + i * 0.122,
          a.z,
          r - i * 0.073,
          1,
          r - i * 0.073,
          i === 1 ? 0xffd89e : 0xff2359
        )
      for (let i = 0; i < 52; i++) {
        let q = (TAU * i) / 52 + t * 0.56
        this.light.add(a.x + Math.cos(q) * r, 0.24, a.z + Math.sin(q) * r, 0.089, 0.216, 0.089, 0xff5a30)
      }
    }
    this.flecks = this.flecks.filter((f) => {
      f.life -= dt
      if (f.life < 0) return false
      f.vy -= 13.6 * dt
      f.x += f.vx * dt
      f.y += f.vy * dt
      f.z += f.vz * dt
      if (f.y < 0.02) {
        f.y = 0.02
        f.vy = Math.abs(f.vy) * 0.35
      }
      let r = f.r * Math.sqrt(f.life / f.full)
      if (f.shape) {
        q.setFromEuler(new T.Euler(f.rot + t * 9, f.rot - t * 14, t * 8.2))
        this.cubes.add(f.x, f.y, f.z, r * 2.6, r * 1.2, r * 0.45, f.c, q)
      } else this.solid.add(f.x, f.y, f.z, r, r * 1.24, r, f.c)
      return true
    })
    this.traces = this.traces.filter((a) => {
      if (a.ray) {
        const k = 1 - a.t / 0.23
        if (k <= 0) return false
        const { start, end, radius } = a.ray
        pill(this.glow, start, end, radius * 2.1 * k, 0xff3768)
        pill(this.light, start, end, radius * k, 0xff672f)
        pill(this.light, start, end, radius * 0.56 * k, 0xfffee4)
        a.t += dt
        return true
      }
      if (a.to && a.t === 0 && this.pilot.root.visible) {
        a.a.copy(this.pilot.muzzle)
        a.v.subVectors(a.to, a.a)
        a.len = a.v.length()
      }
      const t = a.t / (0.054 + Math.min(0.09, a.len * 0.002))
      a.t += dt
      if (t > 1) return false
      const f = clamp(0.4 + t * 1.21, 0, 1)
      let start = a.a.clone().addScaledVector(a.v, Math.max(0, f - 0.31 * (1 - t) - 0.046))
      let end = a.a.clone().addScaledVector(a.v, f)
      let r = (a.id === 0 ? 0.038 : 0.025) * Math.sqrt(1 - t)
      if (a.rapid) pill(this.glow, start, end, r * 2.45, 0xffbd2e)
      pill(this.light, start, end, r, a.color)
      pill(this.light, start, end, r * 0.54, p.white)
      this.solid.add(end.x, end.y, end.z, r * 2, r * 2, r * 2, a.color)
      this.bubbles.add(end.x, end.y, end.z, r * 3.12, r * 3.12, 1, 0xffffff, camera.quaternion)
      return true
    })
    this.pulses = this.pulses.filter((a) => {
      a.t += dt
      if (a.t > 0.425) return false
      let k = a.t / 0.425,
        r = a.r * (1 - (1 - k) ** 3)
      if (k < 0.52) {
        this.glow.add(a.x, a.y, a.z, r * 0.614, r * 0.614, r * 0.614, a.c)
        this.bubbles.add(a.x, a.y, a.z, r * 0.653, r * 0.653, 1, 0xffffff, camera.quaternion)
      }
      for (let j = 0; j < 6; j++) {
        const phase = j * 2.392,
          dist = r * (0.49 + j * 0.088),
          scale = 0.164 * (1 - k) * Math.min(1.6, a.r)
        this.bubbles.add(
          a.x + Math.sin(phase) * dist,
          a.y + r * (0.396 + 0.26 * Math.cos(phase)),
          a.z + Math.cos(phase) * dist,
          scale,
          scale,
          1,
          0xffffff,
          camera.quaternion
        )
      }
      this.rings.add(a.x, 0.063, a.z, r, 1, r, a.c)
      return true
    })
    this.stains = this.stains.slice(-65).filter((a) => {
      a.t += dt
      if (a.t > 4.3) return false
      const r = a.r * clamp((4.3 - a.t) * 1.46, 0, 1)
      this.splats.add(a.point.x, 0.016, a.point.z, r, 1, r * 0.827, a.c)
      return true
    })
    for (const b of this.batches) b.finish()
  }
}

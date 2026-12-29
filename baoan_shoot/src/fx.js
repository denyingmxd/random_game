import { T, V, P, group, glow, tex, shadow, canvas, canvasTexture } from './kit.js'
import { TAU, random, clamp, distance } from './space.js'
import { Car, Drone } from './machines.js'
import { Cockpit } from './cockpit.js'
import { Agent } from './agent.js'
import { muzzle } from './sim-ground.js'
import { PatrolCast } from './patrol.js'
import { Signals } from './signals.js'
const rnd = random(987)
const col = (c, intensity = 1) => new T.Color(c).multiplyScalar(intensity)
const tmp = V(),
  edge = V(),
  end = V()
function mist() {
  const c = canvas(128, 128)
  for (let i = 0; i < 155; i++) {
    const a = rnd(0, TAU),
      r = rnd(0, 43),
      x = 64 + r * Math.sin(a),
      y = 64 + r * Math.cos(a)
    const g = c.createRadialGradient(x, y, 0, x, y, rnd(7, 24))
    g.addColorStop(0, 'rgba(255,255,255,' + rnd(0.09, 0.52) + ')')
    g.addColorStop(1, 'rgba(240,241,248,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 128)
  }
  return canvasTexture(c)
}
function surface(o) {
  return new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    ...o,
  })
}
function circle(g, r, thick, color) {
  const m = new T.Mesh(new T.RingGeometry(r - thick, r, 104), surface({ color }))
  m.rotation.x = -P
  m.renderOrder = 4
  g.add(m)
  return m
}
// Dynamic camera-facing ribbons batched into a single geometry. Tiny bolt trails
// retain thickness at a distance without expanding the actual hit volume.
class Ribbons {
  constructor(b) {
    this.index = 0
    const g = (this.geo = new T.BufferGeometry())
    this.p = new Float32Array(6 * 3 * 1300)
    this.c = new Float32Array(this.p.length)
    g.setAttribute('position', new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage))
    g.setAttribute('color', new T.BufferAttribute(this.c, 3).setUsage(T.DynamicDrawUsage))
    const mesh = new T.Mesh(g, surface({ vertexColors: true }))
    mesh.frustumCulled = false
    mesh.renderOrder = 7
    b.add(mesh)
    this.camera = b
  }
  draw(a, b, w, r, g, blue, tail = 0.04) {
    if (this.index >= this.p.length) return
    tmp.subVectors(b, a)
    edge.crossVectors(tmp, end.subVectors(this.camera.position, a)).setLength(w)
    this.vertex(a, -1, r * tail, g * tail, blue * tail)
    this.vertex(a, 1, r * tail, g * tail, blue * tail)
    this.vertex(b, 1, r, g, blue)
    this.vertex(b, 1, r, g, blue)
    this.vertex(b, -1, r, g, blue)
    this.vertex(a, -1, r * tail, g * tail, blue * tail)
  }
  vertex(v, m, r, g, b) {
    const i = this.index
    this.p[i] = v.x + edge.x * m
    this.p[i + 1] = v.y + edge.y * m
    this.p[i + 2] = v.z + edge.z * m
    this.c[i] = r
    this.c[i + 1] = g
    this.c[i + 2] = b
    this.index += 3
  }
  commit() {
    this.geo.setDrawRange(0, this.index / 3)
    for (const b of Object.values(this.geo.attributes)) {
      b.clearUpdateRanges()
      if (this.index) {
        b.addUpdateRange(0, this.index)
        b.needsUpdate = true
      }
    }
    this.index = 0
  }
}
export class Effects {
  constructor(g) {
    this.g = g
    const s = g.r.scene
    this.agent = new Agent(s, g.r.camera)
    this.cockpit = g.r.cockpit = new Cockpit(g.r.camera)
    this.cars = g.sim.cars.map((c, i) => new Car(s, [0xf66c28, 0xcdd8e1, 0x40618a][i]))
    this.drones = [[], [], []]
    this.patrol = new PatrolCast(s)
    this.signals = new Signals(s)
    this.feet = shadow(s, 1.15, 1.24, 0.88)
    this.body = shadow(s, 1.29, 2.84, 0.58)
    this.body.position.y = 0.024
    const root = (this.root = group(s))
    this.light = new T.PointLight(0xff8731, 0, 11, 2)
    s.add(this.light)
    this.tex = mist()
    this.shots = []
    this.puffs = []
    this.sparks = []
    this.bolts = []
    this.rope = new Ribbons(root)
    this.rope.camera = g.r.camera
    this.emp = group(root)
    this.shock = circle(this.emp, 1, 0.034, 0x6adfff)
    this.shock.position.y = 0.09
    this.wave = circle(this.emp, 0.974, 0.009, 0xfefeff)
    this.wave.position.y = 0.28
    this.dome = new T.Mesh(
      new T.SphereGeometry(1, 54, 12, 0, TAU, 0, P),
      new T.ShaderMaterial({
        uniforms: { outp: { value: 1 } },
        side: T.BackSide,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader:
          'varying vec3 o; void main(){o=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec3 o; uniform float outp; void main(){float i=pow(max(0.,1.-o.y),4.); gl_FragColor=vec4(.048,.62,1.,(.08+.34*i+.084*cos(o.y*188.5))*outp);}',
      })
    )
    this.emp.add(this.dome)
    this.emp.visible = false
    this.pad = group(root)
    this.outer = circle(this.pad, 1, 0.021, 0xffba40)
    this.inner = circle(this.pad, 0.92, 0.007, 0xffedbc)
    this.pad.position.y = 0.074
    this.pad.visible = false
    this.prisms = []
    for (let i = 0; i < 12; i++) {
      const geo = new T.PlaneGeometry(0.22, 1.05)
      const o = new T.Mesh(geo, surface({ map: tex.shadow, color: 0xffbd53 }))
      this.prisms.push(o)
      this.pad.add(o)
    }
    this.tracks = []
    this.total = 0
    this.clear()
  }
  clear() {
    this.patrol.clear()
    this.signals.clear()
    this.sparks.length = this.shots.length = 0
    this.total = 0
    for (const f of this.puffs) {
      f.life = 0
      f.o.visible = false
    }
    for (const b of this.bolts) b.visible = false
    this.emp.visible = this.pad.visible = false
    this.light.intensity = 0
    this.strength = 0
    this.damage = 0
  }
  dolls(dt, t, menu = false) {
    const { sim } = this.g
    const p = menu ? this.g.hero : sim.p
    const driver = !menu && !!sim.car && !!this.g.cabin
    this.cockpit.root.visible = driver
    this.g.r.rearCar = driver ? sim.car : null
    for (let i = 0; i < this.cars.length; i++) {
      const auto = this.cars[i],
        inside = driver && sim.cars[i] === sim.car
      auto.update(sim.cars[i], dt, t)
      auto.chassis.visible = !inside
      for (const w of auto.wheels) w.pivot.visible = !inside
      if (inside) this.cockpit.update(sim.car, dt, t, [0xf66c28, 0xcdd8e1, 0x40618a][i], this.g)
    }
    this.patrol.update(sim, dt, t, menu)
    const used = [0, 0, 0]
    if (!menu)
      for (const e of sim.enemies) {
        if (e.dead || e.type >= 3) continue
        const bank = this.drones[e.type],
          n = used[e.type]++
        if (!bank[n]) {
          const u = (bank[n] = new Drone(this.g.r.scene, e.type))
          u.shadow = shadow(this.g.r.scene, e.r * 3.65, e.r * 2.78, 0.47)
        }
        const d = bank[n]
        d.update(e, dt, t)
        d.root.visible = d.shadow.visible = true
        d.shadow.position.set(e.x, 0.037, e.z)
      }
    this.drones.forEach((bank, i) => {
      for (let j = used[i]; j < bank.length; j++) bank[j].shadow.visible = bank[j].root.visible = false
    })
    this.agent.update(p, dt, t)
    this.body.visible = this.feet.visible = !p.driving
    let floor = menu ? 0 : this.g.space.floor(p.x, p.z, 0.29, p.y + 0.01)
    this.feet.position.set(p.x, floor + 0.033, p.z)
    this.feet.material.opacity = Math.max(0.22, 0.84 - (p.y - floor) * 0.52)
    this.feet.rotation.z = -p.yaw
    this.body.position.set(p.x + 0.29, floor + 0.03, p.z + 0.87)
    this.body.rotation.z = 0.34
  }
  puff(position, size, life, color, style = 0, velocity = null) {
    let f = this.puffs.find((f) => f.life <= 0)
    if (!f) {
      if (this.puffs.length > 105) return
      this.puffs.push((f = { o: glow(this.root, 0, 0, 0, 0xffffff, 1), vel: V() }))
    }
    f.o.visible = true
    f.o.position.copy(position)
    f.life = f.duration = life
    f.style = style
    f.size = size
    f.vel.copy(velocity || { x: 0, y: 0, z: 0 })
    const m = f.o.material
    m.color.copy(color)
    m.map = style ? this.tex : tex.halo
    m.rotation = rnd(0, TAU)
    m.blending = style === 1 ? T.NormalBlending : T.AdditiveBlending
    f.o.renderOrder = style === 1 ? 5 : 9
  }
  scatter(at, n = 11, force = 4) {
    for (let j = 0; j < n; j++) {
      let life = rnd(0.11, 0.84) * (force > 7 ? 1.4 : 0.7)
      this.sparks.push({
        pos: V().copy(at),
        v: V(rnd(-force, force), rnd(-force * 0.27, force), rnd(-force, force)),
        life,
        duration: life,
        b: rnd(0.13, 0.75),
        w: rnd(0.005, 0.021),
      })
    }
  }
  fire(e) {
    const { agent } = this,
      at = e.at,
      p = this.g.sim.p
    const shake = (v) => {
      this.g.camera.shake = Math.max(this.g.camera.shake, v)
    }
    switch (e.type) {
      case 'hurt':
        this.damage = Math.min(1, this.damage + 0.65)
        shake(0.58)
        break
      case 'shot': {
        const start = agent.muzzle.clone()
        if (start.distanceTo(e.to) > 0.61) {
          this.shots.push({ a: start, b: e.to, life: 0.059, w: e.gun === 2 ? 0.018 : 0.01 })
          this.puff(start, 0.44, 0.154, col(0xc6c8d2), 1, V(0.32, 0.42, 0))
        }
        if (distance(p, e.to) < 95) {
          this.scatter(e.to, e.hit ? 14 : 5, e.hit ? 6 : 3.4)
          this.puff(e.to, e.hit ? 2.9 : 1, 0.155, col(0xffb865, 2.1))
          this.puff(e.to, 0.8, 0.33, col(0x7c899a), 1, V(0.31, 0.36, 0))
        }
        break
      }
      case 'impact':
      case 'crash':
        if (e.type === 'crash') shake(0.64)
        this.scatter(at, e.type === 'crash' ? 38 : 13, 6.3)
        this.puff(at, 2.3, 0.21, col(0xff7444, 2.3))
        break
      case 'allyShot':
        this.shots.push({ a: e.from, b: e.to, life: 0.084, w: 0.014, ally: true })
        this.puff(e.from, 1.18, 0.129, col(0x6deaff, 2.4))
        this.puff(e.to, 1.02, 0.137, col(0x9fffff, 1.9))
        break
      case 'pickup':
      case 'beacon':
      case 'support':
        this.puff(at, 3.74, 0.45, col(0x31ead9, 1.45))
        for (let n = 0; n < 17; n++) {
          const a = (n * TAU) / 17
          const at2 = V(at.x + Math.sin(a) * 0.86, at.y - 0.42, at.z + Math.cos(a) * 0.86)
          this.puff(
            at2,
            0.69,
            0.45 + rnd(0.12, 0.35),
            col(n % 2 ? 0xffdc74 : 0x52f5ff, 2.7),
            0,
            V(0, rnd(0.68, 2.7), 0)
          )
        }
        break
      case 'enemyShot':
        this.puff(e.from, e.heavy ? 5 : 3, 0.19, col(0xff411e, 4.1))
        break
      case 'blast': {
        const r = e.size
        this.scatter(at, Math.min(105, Math.floor(62 * r)), 8.2)
        this.light.color.set(0xff8826)
        this.light.position.copy(at)
        this.light.intensity = 125 * r * r
        this.puff(at, 12 * r, 0.39, col(0xff9a41, 5))
        this.puff(at, 4 * r, 0.28, col(0xfffb9a, 7))
        for (let i = 0; i < 10; i++) {
          const vel = V(rnd(-2.8, 2.8), rnd(-1.6, 4.2), rnd(-2.8, 2.8))
          const pos = V()
            .copy(at)
            .addScaledVector(vel, 0.19 * r)
          this.puff(pos, r * rnd(1.5, 3.7), rnd(0.31, 0.65), col(i % 3 ? 0xff6612 : 0xffbc3c, 1.8), 2, vel)
          if (i % 2 === 0)
            this.puff(
              pos,
              r * rnd(2, 4.8),
              rnd(1, 1.92),
              col(i % 4 ? 0x2a2b35 : 0x47515e),
              1,
              vel.multiplyScalar(0.63).add(V(0.52, 1.16, 0))
            )
        }
        shake(clamp((5.7 * r) / (distance(p, at) + 1), 0.14, 0.73))
        break
      }
      case 'emp':
        this.emp.visible = true
        this.emp.position.set(at.x, at.y - 1, at.z)
        this.strength = 1
        this.radius = e.radius
        shake(0.43)
        this.light.color.set(0x29cfff)
        this.light.position.copy(at)
        this.light.intensity = 35
        break
    }
  }
  step(dt, t) {
    const { sim, circuit } = this.g
    const rope = this.rope
    this.damage = Math.max(0, this.damage - dt * 1.7)
    this.light.intensity *= Math.exp(-dt * 9.5)
    if (this.emp.visible) {
      this.strength = Math.max(0, this.strength - dt * 1.45)
      this.emp.visible = this.strength > 0
      const r = (1 - Math.pow(this.strength, 2.1)) * this.radius + 0.2
      this.emp.scale.setScalar(r)
      this.shock.material.opacity = this.wave.material.opacity = this.strength
      this.dome.material.uniforms.outp.value = this.strength
    }
    this.signals.update(this.g, t)
    const job = this.g.profile.job
    const local = sim.free && !sim.racing && !this.g.outings?.active && distance(sim.p, job) < 41
    const dest = this.g.destination || (local ? job : null)
    this.pad.visible = !!dest && dest.kind !== 'pursuit' && sim.phase === 'play'
    if (this.pad.visible) {
      const rad = circuit?.running ? circuit.radius : dest.radius || 4.1
      const tint =
        dest.kind === 'job'
          ? 0x58ffcb
          : dest.kind === 'stop'
            ? 0x42efee
            : dest.kind === 'sight'
              ? 0x8ad9ff
              : dest.kind === 'hold' && sim.objective.inside
                ? 0x39ffcf
                : 0xffba40
      this.outer.material.color.setHex(tint)
      for (const pr of this.prisms) pr.material.color.setHex(tint)
      this.pad.position.set(dest.x, 0.068, dest.z)
      this.outer.scale.setScalar(rad)
      this.inner.scale.setScalar(rad * (0.97 + 0.03 * Math.sin(t * 6)))
      for (let i = 0; i < this.prisms.length; i++) {
        let a = (i * TAU) / this.prisms.length,
          pr = this.prisms[i]
        pr.rotation.y = a
        pr.position.set(rad * Math.sin(a), 0.45, rad * Math.cos(a))
        pr.material.opacity = 0.51 + 0.39 * Math.sin(t * 4)
      }
    }
    for (const f of this.puffs)
      if (f.life > 0) {
        const q = f.life / f.duration
        f.o.visible = true
        f.o.position.addScaledVector(f.vel, dt)
        f.o.material.opacity = (f.style === 1 ? 0.48 : 0.97) * q
        f.o.scale.setScalar(f.size * (f.style ? 1.5 - q : 1 - 0.29 * q))
        f.life -= dt
        if (f.life <= 0) f.o.visible = false
      }
    const prev = V()
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i]
      const q = s.life / s.duration
      if ((s.life -= dt) <= 0) {
        this.sparks[i] = this.sparks[this.sparks.length - 1]
        this.sparks.pop()
        continue
      }
      s.v.y -= dt * 13.8
      s.pos.addScaledVector(s.v, dt)
      if (s.pos.y < 0.04) {
        s.pos.y = 0.04
        s.v.y *= -0.49
      }
      prev.copy(s.pos).addScaledVector(s.v, -0.052)
      rope.draw(prev, s.pos, s.w, 3.45 * q, s.b * q, 0.074 * q)
    }
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i],
        q = s.life / 0.059
      if (s.ally) rope.draw(s.a, s.b, s.w, 0.22 * q, 1.63 * q, 2.04 * q, 0.5)
      else rope.draw(s.a, s.b, s.w, 1.36 * q, 0.82 * q, 0.33 * q, 0.28)
      if ((s.life -= dt) <= 0) this.shots.splice(i, 1)
    }
    let used = 0
    for (const b of sim.bullets) {
      const bolt = this.bolts[used] || (this.bolts[used] = glow(this.root, 0, 0, 0, 0xff380e, 1))
      used++
      bolt.visible = true
      bolt.position.copy(b)
      bolt.scale.setScalar(b.r * 21)
      bolt.material.color.setRGB(4.8, 0.25, 0.048)
      prev.copy(b).addScaledVector(b.d, -2.02)
      rope.draw(prev, b, b.r * 0.46, 3.4, 0.15, 0.021)
      rope.draw(prev, b, b.r * 0.18, 4.2, 2.1, 0.5)
    }
    for (let i = used; i < this.bolts.length; i++) this.bolts[i].visible = false
    for (const e of sim.enemies)
      if (e.lock && e.charge > 0.06 && !e.dead && !e.stun) {
        const q = 0.21 + 0.68 * e.charge
        if (e.type === 3) {
          const a = V(e.x, 0.075, e.z),
            b = V(e.lock.x, 0.075, e.lock.z)
          rope.draw(a, b, 0.24 + 0.4 * q, 0.51 * q, 0.031, 0.005, 0.37)
          rope.draw(a, b, 0.034, 2.3 * q, 0.092, 0.008, 0.87)
        } else rope.draw(e.ground ? muzzle(e) : e, e.lock, 0.008 + 0.007 * q, 0.92 * q, 0.018, 0.007, 0.35)
      }
    rope.commit()
  }
}

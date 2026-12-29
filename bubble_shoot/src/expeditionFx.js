import { T, V, p, TAU, PI, group, fuse, ball, box, cyl, tor, star, poly, canvasTex } from './art.js'
import { current, terrain } from './layout.js'
const tiltX = new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), 0.542)
const tiltZ = new T.Quaternion().setFromAxisAngle(new V(0, 1, 0), 0.542 + PI / 2)

// Each visual is made just once and reused across restarts and maps.
function gateModel(parent, texture) {
  const hub = group(parent),
    base = group(hub),
    rim = group(hub, 0, 1.65, 0)
  cyl(base, 0x3e2a76, 0, 0.041, 0, 1.68, 1.81, 0.119, 32)
  cyl(base, 0x9141eb, 0, 0.108, 0, 1.597, 1.63, 0.076, 32)
  tor(base, 0x94edff, 0, 0.147, 0, 1.429, 0.078, true, 32)
  for (const s of [-1, 1]) {
    const bracket = group(base, 1.472 * s, 0.4, 0)
    bracket.rotation.z = -0.244 * s
    box(bracket, 0x482a85, 0, 0, 0, 0.469, 0.852, 0.613, 0.112)
    box(bracket, 0xac5cff, 0, 0.073, 0, 0.511, 0.198, 0.652, 0.042)
    ball(bracket, p.mint, 0, 0.461, 0, 0.114)
  }
  fuse(base, 'gloss', true)
  tor(rim, 0x4f209b, 0, 0, 0, 1.508, 0.132, false, 44, 9)
  tor(rim, 0xddabff, 0, 0, 0, 1.406, 0.082, false, 44, 8)
  tor(rim, 0x9b62ff, 0, 0, 0, 1.559, 0.108, false, 44, 8)
  for (let k = 0; k < 12; k++) {
    const n = group(rim)
    n.rotation.z = (TAU * k) / 12
    box(n, k % 3 ? 0xeac5ff : 0x7cffff, 0, 1.545, 0, 0.311, 0.174, 0.334, 0.052)
  }
  fuse(rim, 'flat', false, false)
  const plane = new T.Mesh(
    new T.PlaneGeometry(2.774, 2.774),
    new T.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    })
  )
  hub.add(plane)
  plane.position.y = 1.648
  return { hub, rim, plane }
}
function portalTexture() {
  return canvasTex(256, 256, (c) => {
    c.translate(128, 128)
    const fill = c.createRadialGradient(0, 0, 1, 0, 0, 128)
    fill.addColorStop(0, '#70deff1e')
    fill.addColorStop(0.59, '#8f67fb77')
    fill.addColorStop(0.84, '#bd40fdb5')
    fill.addColorStop(0.95, '#8250ffd6')
    fill.addColorStop(1, '#e0ccffec')
    c.fillStyle = fill
    c.beginPath()
    c.arc(0, 0, 128, 0, TAU)
    c.fill()
    for (let i = 0; i < 6; i++) {
      c.rotate(TAU / 6)
      c.fillStyle = i % 2 ? '#9dfaffac' : '#f3beffbd'
      c.beginPath()
      c.moveTo(117, 4)
      c.quadraticCurveTo(98, 87, 4, 53)
      c.quadraticCurveTo(87, 66, 117, 4)
      c.fill()
    }
  })
}
function challengeStar(parent) {
  const a = group(parent)
  star(a, 0xcf610f, 0, 0, -0.087, 0.863)
  for (const s of [-1, 1]) {
    const front = group(a)
    if (s < 0) front.rotation.y = PI
    star(front, p.yellow, 0, 0, 0.025, 0.768)
    star(front, 0xffef61, 0, 0, 0.146, 0.567)
    for (const t of [-1, 1]) {
      ball(front, 0x833608, t * 0.126, 0.037, 0.253, 0.045, 0.098, 0.035, 10)
      ball(front, p.white, t * 0.132, 0.083, 0.283, 0.014, 0.017, 0.009, 7)
    }
    ball(front, 0xff9644, 0, -0.116, 0.247, 0.082, 0.043, 0.024)
  }
  fuse(a, 'gloss', false, false)
  return a
}
function crown(parent) {
  const a = group(parent)
  cyl(a, 0xf17c0c, 0, 0.017, 0, 0.483, 0.416, 0.179, 12)
  cyl(a, 0xffe345, 0, 0.065, 0, 0.51, 0.473, 0.068, 12)
  for (let i = 0; i < 7; i++) {
    const b = group(a)
    b.rotation.y = (i * TAU) / 7
    const t = group(b, 0, 0.085, 0.412)
    t.rotation.x = 0.257
    poly(
      t,
      0xffbd13,
      [
        [-0.202, 0],
        [0, 0.343],
        [0.202, 0],
      ],
      0,
      0,
      0,
      0.059,
      0.013
    )
    ball(t, 0xffed72, 0, 0.342, 0.017, 0.064, 0.069, 0.064, 8)
    ball(t, i % 2 ? 0x37f5ed : 0xf31d46, 0, 0.122, 0.076, 0.047, 0.074, 0.03, 8)
  }
  fuse(a, 'gloss', false, false)
  return a
}
function drone(parent) {
  const hull = group(parent),
    boat = group(hull),
    prop = group(hull, 0, 0.414, 0)
  ball(boat, p.teal, 0, 0, 0, 0.43, 0.372, 0.513, 14)
  ball(boat, p.white, 0, -0.118, 0.064, 0.415, 0.285, 0.475, 14)
  box(boat, p.ink, 0, 0.025, -0.384, 0.578, 0.305, 0.235, 0.112, 2)
  for (const s of [-1, 1]) {
    ball(boat, 0x56ffff, s * 0.134, 0.024, -0.502, 0.044, 0.077, 0.022, 9)
    ball(boat, p.orange, 0.399 * s, 0, 0.041, 0.237, 0.091, 0.174, 10).rotation.z = s * 0.361
    ball(boat, 0x149fc7, 0, s * 0.109, 0.491, 0.052, 0.163, 0.175, 9).rotation.x = s * 0.573
  }
  cyl(boat, p.ink, 0, 0.321, 0, 0.06, 0.066, 0.213, 8)
  ball(prop, p.orange, 0, 0, 0, 0.105, 0.068, 0.105, 10)
  box(prop, p.yellow, 0, 0.014, 0, 1.018, 0.034, 0.099, 0.016)
  fuse(prop, 'gloss', false, false)
  fuse(boat, 'gloss', false, false)
  return { hull, prop }
}
function guardField(parent) {
  const field = new T.Mesh(
    new T.SphereGeometry(1, 29, 18),
    new T.ShaderMaterial({
      vertexShader: `varying float edge;
    void main(){
      vec4 v=modelViewMatrix*vec4(position,1.);
      edge=abs(dot(normalize(normalMatrix*normal),normalize(v.xyz)));
      gl_Position=projectionMatrix*v;
    }`,
      fragmentShader: `varying float edge;
    void main(){
      float f=pow(clamp(1.-edge,0.,1.),2.);
      vec3 c=mix(vec3(.49,.18,.94),vec3(.81,.95,1.),f*f);
      gl_FragColor=vec4(c,.055+.91*f);
    }`,
      transparent: true,
      depthWrite: false,
    })
  )
  field.visible = false
  parent.add(field)
  return field
}
export class ExpeditionFX {
  constructor(parent) {
    const texture = portalTexture()
    this.gates = [gateModel(parent, texture), gateModel(parent, texture)]
    this.stars = Array.from({ length: 3 }, () => challengeStar(parent))
    this.crown = crown(parent)
    this.drone = drone(parent)
    this.field = guardField(parent)
    const geo = new T.BufferGeometry()
    this.coords = new T.BufferAttribute(new Float32Array(48 * 9), 3)
    geo.setAttribute('position', this.coords)
    const fan = (this.fan = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        color: 0xff3548,
        opacity: 0.31,
      })
    ))
    fan.frustumCulled = false
    parent.add(fan)
    this.streaks = []
    this.iceBurst = null
  }
  reset() {
    this.streaks = []
    this.iceBurst = null
  }
  event(fx, what, data) {
    if (what === 'arc' || what === 'drone') {
      const { start, end } = data,
        points = [start]
      for (let j = 1; j < 7 && what === 'arc'; j++) {
        const a = start.clone().lerp(end, j / 7)
        a.x += 0.13 * Math.sin(12.1 * j)
        a.z += 0.13 * Math.cos(8 * j)
        a.y += j % 2 ? 0.287 : -0.204
        points.push(a)
      }
      points.push(end)
      this.streaks.push({ points, t: 0, style: what })
    } else if (what === 'breath') {
      const e = data.e
      for (let i = 0; i < e.fan.length; i += 3) {
        const start = e.flameOrigin.clone()
        start.y = e.y - 0.13
        const end = e.fan[i]
        this.streaks.push({ points: [start, end], t: 0, style: 'breath' })
        fx.burst(end, 0xff7f0b, 4, 0.825)
        fx.burst(start.clone().lerp(end, (i * 0.71) % 1), 0xff3e2e, 6, 1.11)
      }
    } else if (what === 'tide' || what === 'pool') {
      const tint = what === 'pool' ? 0xff6ab3 : 0x11bfff
      fx.burst(data.point, tint, 31, 1.67)
      fx.pulse(data.point, what === 'pool' ? 5.37 : 6.7, tint)
    } else if (what === 'guardEnd') {
      fx.pulse(data.point, 3.273, 0xc059ff)
      fx.burst(data.point, 0xb02aff, 18, 1.23, true)
    } else if (what === 'freeze') {
      fx.pulse(data.point, 13, 0x67ffff)
      fx.burst(data.point, 0x32ddff, 32, 1.86, true)
    } else if (what === 'fissure') {
      this.iceBurst = { lanes: data.e.lanes, age: 0 }
    } else if (what === 'reflect') {
      fx.burst(data.point, 0xffc12a, 9, 0.74, true)
    } else if (what === 'gate') {
      for (const point of [data.point, data.from]) {
        fx.burst(point, 0xb057fb, 21, 1.19)
        fx.pulse(point, 2.671, 0xb0ffff)
      }
    } else if (what === 'star' || what === 'bonus') {
      fx.burst(data.point, what === 'star' ? p.yellow : p.mint, 29, 1.17, true)
      fx.pulse(data.point, 3.36, what === 'star' ? p.yellow : p.mint)
    }
  }

  ice(fx, game, t, dt) {
    const boss = game.boss
    if (boss?.act === 'fissure' && boss.wind > 0) {
      const ratio = 1 - boss.wind / boss.windTime
      const color = Math.cos(11 * t + 13 * ratio) > 0 ? 0xff1647 : 0xee0a36
      for (const { x, z, w, d } of boss.lanes) {
        const cross = w < d,
          width = Math.min(w, d),
          length = Math.max(w, d)
        // Both danger stripes and their outer limits use the simulation's locked lanes.
        fx.zones.add(x, 0.064, z, w, 0.049, d, color)
        for (const s of [-1, 1]) {
          const v = (width - 0.107) * 0.5 * s
          fx.cubes.add(
            x + (cross ? v : 0),
            0.1,
            z + (cross ? 0 : v),
            cross ? 0.107 : w,
            0.05,
            cross ? d : 0.107,
            color
          )
        }
        for (let i = -length * 0.5 + 1.23; i < length * 0.5 - 1.1; i += 2.51) {
          const u = width * 0.83
          fx.cubes.add(
            x + (cross ? 0 : i),
            0.105,
            z + (cross ? i : 0),
            u,
            0.023,
            0.159 + ratio * 0.188,
            ratio > 0.73 ? 0xfff875 : 0xff6561,
            cross ? tiltX : tiltZ
          )
        }
      }
    }
    const a = this.iceBurst
    if (a) {
      a.age += dt
      if (a.age > 0.66) this.iceBurst = null
      else {
        const f = Math.min(1, a.age * 11.1, (0.66 - a.age) * 2.1)
        for (const { x, z, w, d } of a.lanes) {
          const cross = w < d,
            length = Math.max(w, d)
          for (let j = -length * 0.5 + 0.84; j < length * 0.5 - 0.81; j += 1.27) {
            const k = 47 * j + x + z,
              v = 0.679 * Math.sin(k * 1.8),
              h = (1.56 + 0.51 * Math.cos(k)) * f
            const xx = x + (cross ? v : j),
              zz = z + (cross ? j : v),
              r = 0.55 + 0.176 * Math.sin(k)
            fx.shards.add(xx, 0.044 + h * 0.5, zz, r, h, r, Math.cos(k) > 0 ? 0x0bbaff : 0x71faff)
            fx.light.add(xx, 0.043 + h, zz, 0.041, h * 0.09, 0.041, 0xecffff)
          }
        }
      }
    }
    for (const e of game.mobs) {
      if (!(e.ice > 0) || e.dead) continue
      const r = e.r * 1.06,
        y = e.y - e.r * 0.7
      fx.rings.add(e.x, y, e.z, r, 1, r, 0x6bfaff)
      fx.glow.add(e.x, e.y, e.z, r * 1.06, r * 1.235, r * 1.06, 0x72eaff)
      for (let i = 0; i < 8; i++) {
        const angle = (TAU * i) / 8 + e.phase,
          h = r * (0.53 + 0.34 * Math.sin(i * 1.9))
        fx.shards.add(
          e.x + r * Math.cos(angle),
          y + h * 0.3,
          e.z + r * Math.sin(angle),
          0.182,
          h,
          0.182,
          i % 2 ? 0xe4ffff : 0x14c8ff
        )
      }
    }
  }
  draw(fx, game, t, dt, pill) {
    if (game.map === 4) this.ice(fx, game, t, dt)
    const p = game.player,
      trial = game.trial
    current.gates.forEach(([x, z], i) => {
      const { hub, rim, plane } = this.gates[i]
      hub.position.set(x, 0, z)
      hub.rotation.y = Math.atan2(-x, -z)
      const active = p.gateCD <= 0
      const close = Math.hypot(p.x - x, p.z - z) < 2.46
      plane.material.opacity = close ? 0.093 : active ? 0.847 : 0.139
      plane.rotation.z = t * (active ? 1.52 : 0.387)
      rim.rotation.z = -t * 0.41
      if (active)
        for (let k = 0; k < 8; k++) {
          const a = (TAU * k) / 8 + t * 1.78,
            y = (t * 1.79 + k * 0.853) % 2.791
          fx.light.add(
            x + Math.cos(a) * 1.239,
            0.167 + y,
            z + Math.sin(a) * 1.239,
            0.047,
            0.136,
            0.047,
            k % 2 ? 0xd6a4ff : 0x8dffff
          )
        }
      const v = active ? 1.264 - 0.426 * ((t * 1.2) % 1) : 1.3
      fx.rings.add(x, 0.187, z, v, 1, v, active ? 0xfdeaff : 0x684184)
    })
    for (let i = 0; i < 3; i++) {
      const obj = this.stars[i],
        star = trial?.stars?.[i]
      obj.visible = !!star && !star.taken && !trial.done
      if (!obj.visible) continue
      const x = star.x,
        z = star.z,
        y = 1.376 + 0.251 * Math.sin(t * 3.91 + i)
      obj.position.set(x, y, z)
      obj.rotation.y = t * 2.76 + i * 2.713
      fx.rings.add(x, 0.085, z, 1.3, 1, 1.3, 0xff9f16)
      fx.rings.add(x, 0.103, z, 1.14, 1, 1.14, 0xffffa8)
      for (let j = 0; j < 10; j++) {
        const a = (TAU * j) / 10 + t * 2.13,
          H = (t * 2.26 + j * 1.566) % 3.72
        fx.light.add(
          x + 0.866 * Math.sin(a),
          H + 0.126,
          z + 0.866 * Math.cos(a),
          0.045,
          0.124,
          0.045,
          j % 2 ? 0xffe22e : 0xffab00
        )
      }
    }
    if (trial?.index === 1 && !trial.done) {
      const { x, z, r, inside, progress } = trial
      const color = inside ? 0x1bf6b0 : 0x166cff
      fx.rings.add(x, 0.071, z, r, 1, r, color)
      fx.rings.add(x, 0.078, z, r - 0.283, 1, r - 0.283, 0xe7feff)
      fx.glow.add(x, 0.039, z, r, 0.016, r, 0x248cff)
      const v = 0.21 + ((t * 0.695) % 1) * 0.55
      fx.rings.add(x, v, z, r, 1, r, color)
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * TAU,
          h = 0.17 + 0.068 * Math.sin(a * 3 + t * 5)
        const xx = x + Math.sin(a) * r,
          zz = z - Math.cos(a) * r
        const earned = i < progress * 8
        fx.light.add(xx, h, zz, 0.083, earned ? 0.376 : h, 0.083, earned ? 0xffed38 : color)
        if (i % 4 === 0)
          fx.light.add(xx, 0.38 + ((t * 1.12 + i * 0.719) % 1.673), zz, 0.035, 0.193, 0.035, 0x79e8ff)
      }
    }
    const e = trial?.target
    this.crown.visible = !!e && !e.dead && e.wait < 0.19
    if (this.crown.visible) {
      this.crown.position.set(e.x, e.y + e.scale * e.top + 0.144 + 0.091 * Math.sin(3.54 * t), e.z)
      this.crown.rotation.y = t * 0.956
      fx.rings.add(e.x, 0.082, e.z, 1.332, 1, 1.332, 0xffbd14)
    }
    const { hull, prop } = this.drone
    hull.visible = !!game.perks.drone
    if (hull.visible) {
      hull.position.copy(game.dronePosition())
      hull.rotation.set(0.154 * Math.sin(3 * t), p.yaw, 0.149 * Math.cos(4 * t), 'YXZ')
      hull.scale.setScalar(game.settings.view ? 0.8 : 0.62)
      if (hull.position.distanceTo(game.origin()) < 0.67) hull.visible = false
      prop.rotation.y = t * 33
    }
    // Show the landing / protection area in the world, not just as a timer.
    const spring = game.spring
    if (spring.spec.id === 'leaf' && spring.active > 0) {
      const r = 2.52
      fx.rings.add(p.x, p.y + 0.173, p.z, r, 1, r, 0xff8f1a)
      for (let j = 0; j < 16; j++) {
        const a = t * 3.195 + (TAU * j) / 16,
          x = p.x + Math.sin(a) * r,
          z = p.z + Math.cos(a) * r
        const y = p.y + 0.96 + 0.766 * Math.sin(3 * a - t * 1.27)
        const tint = j % 2 ? 0xff9e17 : 0xffec45
        fx.light.add(x, y, z, 0.065, 0.149, 0.065, tint)
        fx.glow.add(x, y, z, 0.116, 0.214, 0.116, tint)
      }
    }
    if (spring.onLand && p.y > 0.5) {
      for (let i = 0; i < 2; i++) {
        const radius = 1.11 + i * 0.627
        const y = 0.069 + (i === 0 ? 0.064 : 0)
        fx.rings.add(p.x, y, p.z, radius, 1, radius, spring.spec.color)
      }
    }
    if (spring.field) {
      const { point: a, r } = spring.field,
        y = a.y - 0.16
      fx.glow.add(a.x, y, a.z, r, 0.053, r, 0xff73bb)
      fx.rings.add(a.x, y + 0.019, a.z, r, 1, r, 0xfc47ad)
      fx.rings.add(a.x, y + 0.031, a.z, r * 0.949, 1, r * 0.949, 0xfff3ab)
      for (let j = 0; j < 24; j++) {
        const phase = j * 0.839 + t * 1.715,
          rr = r * (0.174 + 0.78 * ((j * 0.7345) % 1))
        const radius = 0.071 + 0.071 * Math.sin(phase * 2.32)
        const x = a.x + rr * Math.cos(j * 2.391),
          z = a.z + rr * Math.sin(j * 2.391)
        fx.light.add(
          x,
          y + 0.123 + 0.114 * Math.sin(phase),
          z,
          radius,
          radius * 1.126,
          radius,
          j % 3 ? 0xffecff : 0xff50a2
        )
      }
    }
    const boss = game.boss
    this.field.visible = !!(boss && game.guarding)
    if (this.field.visible) {
      const helper = game.guard
      const a = new V(helper.x, helper.y, helper.z),
        b = new V(boss.x, boss.y + 0.51, boss.z)
      const r = boss.r * 1.4 + 0.051 * Math.sin(t * 4.61)
      this.field.position.set(boss.x, boss.y + 0.06, boss.z)
      this.field.scale.set(r, r * 1.163, r)
      pill(fx.light, a, b, 0.047, 0xeac8ff)
      pill(fx.glow, a, b, 0.137, 0x9f26ff)
      for (let i = 0; i < 4; i++) {
        const point = a.clone().lerp(b, (t * 1.72 + i * 0.25) % 1)
        fx.light.add(point.x, point.y, point.z, 0.103, 0.103, 0.103, 0xfbdeff)
      }
      for (const m of [helper, boss]) {
        const y = terrain(m.x, m.z) + 0.072
        const scale = m.r * (1.377 + 0.066 * Math.sin(t * 7))
        fx.rings.add(m.x, y, m.z, scale, 1, scale, 0x8f19ff)
        for (let j = 0; j < 12; j++) {
          const angle = t * 2.423 + (j * TAU) / 12
          const x = m.x + scale * Math.cos(angle),
            z = m.z + scale * Math.sin(angle)
          fx.light.add(
            x,
            m.y - 0.29 + 0.54 * Math.sin(2 * angle + t * 4.12),
            z,
            0.081,
            0.136,
            0.081,
            j % 2 ? 0xcf5aff : 0xe3b4ff
          )
        }
      }
    }
    this.fan.visible = !!boss && boss.act === 'breath' && boss.wind > 0
    if (this.fan.visible) {
      const { x, z, fan } = boss
      const w = boss.wind / boss.windTime
      this.fan.material.opacity = 0.186 + 0.295 * (1 - w) + 0.05 * Math.cos(t * 26)
      const v = this.coords
      let pos = 0
      for (let i = 0; i < fan.length - 1; i++) {
        const a = fan[i],
          b = fan[i + 1]
        v.setXYZ(pos++, x, 0.057, z)
        v.setXYZ(pos++, a.x, 0.057, a.z)
        v.setXYZ(pos++, b.x, 0.057, b.z)
        const xx = x + (a.x - x) * (1 - w),
          zz = z + (a.z - z) * (1 - w)
        fx.light.add(xx, 0.161, zz, 0.144, 0.098, 0.153, 0xffdf4e)
        if (i % 3 === 0) fx.light.add(a.x, 0.127, a.z, 0.118, 0.232, 0.119, 0xff712e)
      }
      v.needsUpdate = true
      for (const v of [fan[0], fan.at(-1)]) {
        pill(fx.light, new V(x, 0.117, z), new V(v.x, 0.117, v.z), 0.067, 0xff2536)
      }
    }
    for (const enemy of game.mobs) {
      if (enemy.frost > 0 && !enemy.dead) {
        const r = enemy.r * 1.156
        fx.rings.add(enemy.x, enemy.y - 0.299, enemy.z, r, 1, r, 0x28e4fc)
        for (let i = 0; i < 6; i++) {
          const a = (i * TAU) / 6 + t * 4
          fx.cubes.add(
            enemy.x + r * Math.sin(a),
            enemy.y + Math.sin(t * 4 + a) * r * 0.426,
            enemy.z + r * Math.cos(a),
            0.106,
            0.167,
            0.095,
            i % 2 ? 0x88ffff : 0x17b3ff
          )
        }
      }
    }
    this.streaks = this.streaks.filter((s) => {
      s.t += dt
      const fire = s.style === 'breath',
        arc = s.style === 'arc'
      const k = 1 - s.t / (fire ? 0.39 : 0.18)
      if (k < 0) return false
      const r = (fire ? 0.196 : arc ? 0.036 : 0.049) * k
      for (let i = 1; i < s.points.length; i++) {
        const a = s.points[i - 1],
          b = s.points[i]
        pill(fx.light, a, b, r, fire ? 0xffd335 : arc ? 0xfffb83 : 0x9efff9)
        pill(fx.glow, a, b, r * (fire ? 2.4 : 3.41), fire ? 0xff4722 : arc ? 0xff8c00 : 0x167fff)
      }
      return true
    })
  }
}

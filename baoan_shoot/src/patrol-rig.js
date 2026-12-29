import { T, Kit, V, group, canvas, canvasTexture, mat, shadow, glow } from './kit.js'
import { drawFaces } from './patrol-faces.js'
import { coarseIndices, contactShade, coating } from './patrol-detail.js'
import { clamp, smooth, mix, TAU } from './space.js'

// Each body is a single shared geometry. Rigid weights preserve hard edges and
// let the industrial panels, cabling and fabric share a draw with the lights.
const finish = (gloss, signal = 0, slot = 0) => ({ gloss, signal, slot })
export const M = {
  armor: finish(0.52),
  paint: finish(0.68),
  metal: finish(0.88),
  rubber: finish(0.13),
  steel: finish(0.96),
  fabric: finish(0.16),
  glass: finish(1.12),
  lamp: finish(0.18, 1),
  core: finish(0.24, 2),
  heat: finish(0.21, 3),
  shield: finish(0.2, 4),
  foil: finish(0.45, 5),
  blue: finish(0.24, 6),
  vent: finish(0.28, 7),
  beacon: finish(0.33, 8),
}
export const C = {
  black: 0x12171c,
  carbon: 0x20272d,
  rubber: 0x15191b,
  graphite: 0x313c45,
  grey: 0x566470,
  steel: 0x85939d,
  silver: 0xb7c5cc,
  ivory: 0xd0cdc0,
  warning: 0xffb128,
  hot: 0xff3b14,
  red: 0xb62e22,
  cyan: 0x56dfff,
  aqua: 0x93ffdf,
  white: 0xf4faf8,
}
export const both = [-1, 1]
export const badges = {
  hazard: finish(0.54, 0, 1),
  hound: finish(0.48, 0, 2),
  sentry: finish(0.48, 0, 3),
  boss: finish(0.48, 0, 4),
  patrol: finish(0.38, 5, 5),
  helmet: finish(0.35, 5, 6),
  unit: finish(0.36, 5, 7),
  warning: finish(0.5, 0, 8),
  tape: finish(0.36, 5, 9),
  chest: finish(0.32, 5, 10),
  spec: finish(0.47, 0, 11),
  hot: finish(0.37, 0, 12),
  numbers: finish(0.44, 0, 13),
  face: finish(0.12, 0, 14),
  cloth: finish(0.18, 0, 15),
}
let marks
function atlas() {
  if (marks) return marks
  if (typeof document === 'undefined') {
    marks = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
    marks.needsUpdate = true
    return marks
  }
  const g = canvas(2048, 1024)
  g.fillStyle = '#fff'
  g.fillRect(0, 0, 2048, 1024)
  const tile = (i, bg, draw) => {
    g.save()
    g.translate((i % 4) * 512, Math.floor(i / 4) * 256)
    g.beginPath()
    g.rect(0, 0, 512, 256)
    g.clip()
    g.fillStyle = bg
    g.fillRect(0, 0, 512, 256)
    draw()
    g.restore()
  }
  const block = (x, y, w, h, c) => {
    g.fillStyle = c
    g.fillRect(x, y, w, h)
  }
  const label = (s, x, y, size, col = '#e5e6d9', max = 460) => {
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillStyle = col
    g.font = '900 ' + size + 'px "Microsoft YaHei",Arial,sans-serif'
    g.fillText(s, x, y, max)
  }
  tile(0, '#f5f5f5', () => coating(g))
  const coal = '#171d23',
    paper = '#e6eadf',
    yellow = '#ffc042',
    navy = '#11213b'
  const stripe = (x, y, w, h, ink) => {
    g.fillStyle = ink
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + w, y)
    g.lineTo(x + w - h * 0.46, y + h)
    g.lineTo(x - h * 0.46, y + h)
    g.closePath()
    g.fill()
  }
  tile(1, yellow, () => {
    for (let x = -100; x < 800; x += 142) stripe(x, 0, 71, 256, coal)
  })
  for (const [id, code, tag, ink] of [
    [2, 'H–03', 'TRACKER', yellow],
    [3, 'S–04', 'SENTINEL', paper],
    [4, 'M–05', 'HEAVY SYSTEM', '#ff6942'],
  ]) {
    tile(id, coal, () => {
      label(code, 256, 97, 167, ink)
      block(42, 172, 428, 5, ink)
      label(tag, 256, 208, 44, paper, 390)
      for (let i = 0; i < 3; i++) stripe(62 + 24 * i, 190, 14, 34, ink)
    })
  }
  tile(5, navy, () => {
    label('巡 警', 256, 101, 161, '#efffec')
    label('BAY  PATROL', 256, 207, 50, '#9ce2f8')
    block(27, 26, 9, 202, '#5ed5ed')
    block(476, 26, 9, 202, '#5ed5ed')
  })
  tile(6, navy, () => {
    label('巡 警', 256, 124, 192, '#eefff4')
  })
  tile(7, navy, () => {
    g.beginPath()
    g.moveTo(196, 32)
    g.lineTo(316, 32)
    g.lineTo(354, 129)
    g.lineTo(256, 226)
    g.lineTo(157, 129)
    g.closePath()
    g.fillStyle = '#489cc2'
    g.fill()
    g.lineWidth = 13
    g.strokeStyle = '#d1eeeb'
    g.stroke()
    label('07', 256, 110, 98, navy, 135)
    block(213, 152, 87, 8, paper)
    for (const s of both) for (let i = 0; i < 3; i++) stripe(244 + s * 154 + i * 19, 94, 12, 71, paper)
  })
  for (const [id, bg, fg, word] of [
    [8, yellow, coal, '警 戒'],
    [12, '#9b291f', paper, '高 温'],
  ]) {
    tile(id, bg, () => {
      label('⚠', 102, 110, 139, fg, 139)
      label(word, 324, 110, 103, fg, 263)
      block(38, 180, 436, 7, fg)
      label('KEEP   CLEAR', 256, 211, 35, fg)
    })
  }
  tile(9, '#e9faec', () => {
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 2; j++) if ((i + j) % 2) block(i * 44 - 5, 35 + j * 93, 45, 93, '#186aaa')
  })
  tile(10, navy, () => {
    label('巡警', 256, 127, 175, '#f0fff3')
  })
  tile(11, coal, () => {
    label('SERVICE  PORT', 212, 61, 44, paper, 344)
    for (let i = 0; i < 6; i++) block(45, 100 + i * 21, 80 + ((i * 71) % 240), 9, '#9da8ac')
    for (let i = 0; i < 8; i++) block(354 + i * 15, 93, 5 + (i % 3) * 2, 111, paper)
  })
  tile(13, '#d1d8cb', () => {
    label('BA  0709', 256, 77, 91, coal)
    for (let i = 0; i < 35; i++) block(42 + i * 12, 139, 3 + (i % 5), 69, coal)
  })
  tile(14, '#f4dcc6', () => drawFaces(g))
  tile(15, '#e6e7e6', () => {
    for (let i = -129; i < 260; i++) {
      g.beginPath()
      g.moveTo(i * 2, 0)
      g.lineTo(i * 2 + 256, 256)
      g.strokeStyle = i % 3 ? '#eff0ee' : '#dedfdf'
      g.lineWidth = 1
      g.stroke()
    }
    block(6, 218, 52, 34, '#fff')
  })
  marks = canvasTexture(g)
  return marks
}
function paint(state) {
  const m = new T.MeshPhongMaterial({
    vertexColors: true,
    specular: 0x718096,
    shininess: 46,
    map: atlas(),
    envMap: mat.glass?.envMap || null,
    combine: T.MixOperation,
    reflectivity: 0.23,
  })
  m.onBeforeCompile = (program) => {
    program.uniforms.patrolState = { value: state }
    program.vertexShader =
      'attribute vec2 finish; varying vec2 vFinish;\n' +
      program.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish = finish;')
    program.fragmentShader =
      'varying vec2 vFinish; uniform vec4 patrolState;\n' +
      program.fragmentShader
        .replace(
          '#include <lights_phong_fragment>',
          `
     #include <lights_phong_fragment>
     float gloss = vFinish.x;
     float mode = vFinish.y;
     float charge = patrolState.x, surge = patrolState.y, hit = patrolState.z;
     float gain = 0.0;
     if(mode>0.5){
       if(mode<1.5) gain=1.06;
       else if(mode<2.5) gain=2.45+charge*5.5;
       else if(mode<3.5) gain=.19+charge*2.95;
       else if(mode<4.5) gain=.04+patrolState.w*1.52;
       else if(mode<5.5) gain=.40;
       else if(mode<6.5) gain=2.13;
       else if(mode<7.5) gain=.055+charge*.55+patrolState.w*patrolState.w*3.9;
       else gain=.68+patrolState.w*1.18;
       vec3 glowColor=diffuseColor.rgb*gain;
       if(mode>7.5) glowColor=mix(glowColor,vec3(.012,1.37,.52),patrolState.w);
       if(mode<4.5 || (mode>6.5&&mode<7.5)) glowColor=mix(glowColor,vec3(.025,.48,1.3)*(.7+gain*.75),surge);
       if(patrolState.w<-.5) glowColor=vec3(.021,1.28,.75)*(.72+.38*gain);
       totalEmissiveRadiance+=glowColor;
     }
     float wet=gloss*gloss;
     material.specularShininess=10.+wet*53.;
     material.specularStrength=.12+wet;
     material.diffuseColor*=1.-.32*surge;
     if(patrolState.w<-.5){
       if(material.diffuseColor.r>1.36*material.diffuseColor.b)material.diffuseColor.rgb=vec3(.036,.59,.47);
       totalEmissiveRadiance+=vec3(.007,.141,.096)*pow(1.-abs(dot(normal,normalize(vViewPosition))),1.5);
     }
     totalEmissiveRadiance+=hit*vec3(.49,.29,.19);
     totalEmissiveRadiance+=surge*vec3(.015,.18,.37)*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
   `
        )
        .replace(
          '#include <envmap_fragment>',
          `
     specularStrength=gloss*gloss*(mode>.5?.12:1.);
     #include <envmap_fragment>
   `
        )
  }
  return m
}

// Build high and distant index buffers in a single pass. Tiny fasteners go
// away at street scale, but every panel and luminous warning keeps its pose.
const localBounds = new T.Box3()
class Parts extends Kit {
  constructor(limit) {
    super()
    this.limit = limit
    this.tiny = false
    this.solids = []
  }
  detail(callback) {
    const prev = this.tiny
    this.tiny = true
    callback()
    this.tiny = prev
  }
  add(geometry, matrix, color, surface, uv) {
    const m = typeof surface === 'object' ? surface : M.armor
    const at = this.groups.get(m)?.ix.length || 0,
      base = (this.groups.get(m)?.p.length || 0) / 3
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    const e = matrix.elements,
      b = geometry.boundingBox,
      l = b.min,
      h = b.max
    const a = (h.x - l.x) * Math.hypot(e[0], e[1], e[2])
    const d = (h.y - l.y) * Math.hypot(e[4], e[5], e[6])
    const f = (h.z - l.z) * Math.hypot(e[8], e[9], e[10])
    super.add(geometry, matrix, color, m, uv)
    const batch = this.groups.get(m)
    if (!batch.far) batch.far = []
    const area = a * d + a * f + d * f
    if (
      area > this.limit * 0.39 &&
      !this.tiny &&
      !m.signal &&
      Math.min(a, d, f) > 0.002 &&
      geometry.type !== 'TubeGeometry'
    ) {
      const box = localBounds.copy(geometry.boundingBox).applyMatrix4(matrix)
      this.solids.push(box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z)
    }
    const rim = geometry.userData.rim
    if (rim) {
      for (let i = 0, k = base * 3; i < rim.length; i++, k += 3) {
        batch.c[k] *= rim[i]
        batch.c[k + 1] *= rim[i]
        batch.c[k + 2] *= rim[i]
      }
    }
    if (
      !this.tiny &&
      (m.signal > 0 || area >= this.limit * 1.48 || Math.max(a, d, f) > Math.sqrt(this.limit) * 0.92)
    ) {
      const coarse = coarseIndices(geometry)
      if (coarse) for (const index of coarse) batch.far.push(index + base)
      else for (let i = at; i < batch.ix.length; i++) batch.far.push(batch.ix[i])
    }
  }
}
export class Rig {
  constructor(type, limit, radius, center) {
    this.type = type
    this.limit = limit
    this.radius = radius
    this.center = center
    this.parts = []
    this.lights = []
    this.positions = []
    this.normals = []
    this.colors = []
    this.uv = []
    this.finishes = []
    this.weights = []
    this.indices = []
    this.high = []
    this.low = []
  }
  part(name, parent, x, y, z, draw) {
    const b = new Parts(this.limit)
    const index = this.parts.length
    this.parts.push({ name, parent, x, y, z })
    draw?.(b)
    for (const [m, batch] of b.groups) {
      const offset = this.positions.length / 3
      const slot = m.slot,
        reach = Math.sqrt(this.limit) * 0.74
      for (let n = 0; n < batch.p.length / 3; n++) {
        const p = n * 3
        this.positions.push(batch.p[p], batch.p[p + 1], batch.p[p + 2])
        this.normals.push(batch.n[p], batch.n[p + 1], batch.n[p + 2])
        const shade = m.signal ? 1 : contactShade(b.solids, reach, batch.p, batch.n, p)
        this.colors.push(batch.c[p] * shade, batch.c[p + 1] * shade, batch.c[p + 2] * shade)
        this.finishes.push(m.gloss, m.signal)
        const u = m.plain ? 0.045 : batch.uv[n * 2],
          v = m.plain ? 0.066 : batch.uv[n * 2 + 1]
        this.uv.push(
          ((slot % 4) + 0.019 + u * 0.962) * 0.25,
          1 - (Math.floor(slot / 4) + 0.981 - v * 0.962) * 0.25
        )
        this.indices.push(index, 0, 0, 0)
        this.weights.push(1, 0, 0, 0)
      }
      for (const j of batch.ix) this.high.push(j + offset)
      for (const j of batch.far) this.low.push(j + offset)
    }
  }
  light(parent, x, y, z, radius, kind = 0, side = 0) {
    this.lights.push({ parent, x, y, z, radius, kind, side })
  }
  build(shadowSize, range) {
    const near = new T.BufferGeometry(),
      far = new T.BufferGeometry()
    const buffer = (name, array) => {
      near.setAttribute(name, array)
      far.setAttribute(name, array)
    }
    buffer('position', new T.Float32BufferAttribute(this.positions, 3))
    buffer('normal', new T.Float32BufferAttribute(this.normals, 3))
    buffer('color', new T.Float32BufferAttribute(this.colors, 3))
    buffer('uv', new T.Float32BufferAttribute(this.uv, 2))
    buffer('finish', new T.Float32BufferAttribute(this.finishes, 2))
    buffer('skinIndex', new T.Uint16BufferAttribute(this.indices, 4))
    buffer('skinWeight', new T.Float32BufferAttribute(this.weights, 4))
    near.setIndex(this.high)
    far.setIndex(this.low)
    const bounds = new T.Sphere(V(0, this.center, 0), this.radius)
    near.boundingSphere = far.boundingSphere = bounds
    return {
      type: this.type,
      center: this.center,
      parts: this.parts,
      lights: this.lights,
      bounds,
      near,
      far,
      shadowSize,
      range,
    }
  }
}

export class Unit {
  constructor(parent, shape) {
    this.template = shape
    const root = (this.root = group(parent))
    root.name = ['Hound', 'Warden', 'Heavy', 'Patrol', 'Pedestrian'][shape.type - 3]
    root.visible = false
    const status = (this.status = new T.Vector4())
    const mesh = (this.mesh = new T.SkinnedMesh(shape.near, paint(status)))
    const joints = (this.j = Object.create(null)),
      bones = []
    for (const part of shape.parts) {
      const { name, parent, x, y, z } = part
      const bone = (joints[name] = new T.Bone())
      bone.name = name
      bone.position.set(x, y, z)
      ;(parent ? joints[parent] : mesh).add(bone)
      bones.push(bone)
    }
    // Each vertex is authored in the local coordinates of its owning bone.
    // Identity bind transforms let the skeleton move those vertices directly.
    const palette = new T.Skeleton(
      bones,
      bones.map(() => new T.Matrix4())
    )
    mesh.bind(palette, new T.Matrix4())
    mesh.boundingSphere = shape.bounds
    root.add(mesh)
    this.lights = shape.lights.map(({ parent, x, y, z, radius, kind, side }) => {
      const node = glow(joints[parent], x, y, z, kind === 2 ? C.cyan : C.hot, radius, 0.7)
      return { node, kind, side, radius }
    })
    this.shadow = shadow(root, ...shape.shadowSize, 0.85)
    this.shadow.position.y = 0.031
  }
  reset(e) {
    const n = Number.isFinite(e.id) ? e.id : e.x * 5.11 + e.z * 0.17
    this.seed = Math.abs(Math.sin(n * 7.157)) * TAU
    this.spin = this.leftSpin = this.rightSpin = this.seed
    this.brace = 0
    this.stage = clamp((e.phase || 1) - 1, 0, 2)
    this.step = (this.seed / TAU) % 1
    this.charge = this.impact = this.emp = this.kick = this.shot = this.lastKick = this.alert = this.dash = 0
    this.shield = e.shield ?? 1
    this.fold = e.shield > 0 ? 0 : 1
    this.head = e.pitch || 0
    this.footYaw = 0
    this.gait = 0
    this.dx = 0
    this.dz = -1
    this.reverse = false
    this.tick = -1
    this.root.visible = true
    for (const { name, x, y, z } of this.template.parts) {
      const b = this.j[name]
      b.position.set(x, y, z)
      b.rotation.set(0, 0, 0, 'YXZ')
      b.scale.setScalar(1)
    }
  }
  advance(e, dt, t, distanceSq) {
    const a = this.template
    const far = distanceSq > a.range * a.range
    this.mesh.geometry = far ? a.far : a.near
    this.root.position.set(e.x, e.feet ?? (e.y ?? a.center) - a.center, e.z)
    const yaw = e.yaw || 0
    this.root.rotation.y = -yaw
    this.wave = t + this.seed
    const kick = e.kick || 0
    const stunned = e.stun > 0
    const fired = kick > this.lastKick + 0.14 && !stunned
    if (fired) this.shot = 0.067
    else this.shot = Math.max(0, this.shot - dt)
    this.lastKick = kick
    // The projectile leaves before the slide reaches its recoil stop.
    const punch = step(0.067, 0.023, this.shot)
    this.kick = fired ? 0 : Math.max(kick * punch, smooth(this.kick, 0, dt * 18))
    this.impact = Math.max(e.flash || 0, smooth(this.impact, 0, dt * 14))
    this.emp = smooth(this.emp, stunned ? 1 : 0, dt * 15)
    this.charge = stunned ? 0 : clamp(e.charge || 0, 0, 1)
    this.brace = Math.max(this.charge, smooth(this.brace, 0, dt * 9))
    this.stage = smooth(this.stage, clamp((e.phase || 1) - 1, 0, 2), dt * 4)
    const pitch = clamp(e.pitch || 0, -1.05, 1.2)
    this.head = fired ? pitch : smooth(this.head, pitch, dt * 22)
    this.alert = fired
      ? 1
      : smooth(this.alert, this.charge > 0.01 || this.kick > 0.02 || e.lock || e.mark ? 1 : 0, dt * 10)
    this.dash = e.dash > 0 ? Math.max(0.73, smooth(this.dash, 1, dt * 27)) : smooth(this.dash, 0, dt * 27)
    this.shield = smooth(this.shield, e.shield ?? 0, dt * 12)
    this.fold = smooth(this.fold, e.shield > 0 ? 0 : 1, dt * 11)
    this.speed = Math.max(0, e.speed || 0)
    this.gait = smooth(this.gait, stunned ? 0 : clamp(this.speed / 1.16, 0, 1), dt * 14)
    const dx = e.moveX || 0,
      dz = e.moveZ || 0
    if (Math.abs(dx) + Math.abs(dz) > 0.01) {
      this.dx = smooth(this.dx, dx * Math.cos(yaw) + dz * Math.sin(yaw), dt * 18)
      this.dz = smooth(this.dz, -dx * Math.sin(yaw) + dz * Math.cos(yaw), dt * 18)
      if (Math.abs(this.dz) > 0.23) this.reverse = this.dz > 0
    }
    const footAngle = Math.atan2(this.reverse ? -this.dx : this.dx, Math.abs(this.dz))
    this.footYaw = smooth(this.footYaw, footAngle * 0.74 * this.gait, dt * 12)
    const pulse = 0.84 + 0.13 * Math.sin(this.wave * 8) + 0.07 * Math.sin(this.wave * 23)
    // The last channel varies with model-specific emitters in the shared shader.
    const indicator = e.friendly
      ? -1
      : a.type === 5
        ? this.stage * 0.5
        : a.type === 6
          ? Number(!!e.support)
          : this.shield
    this.status.set(
      this.charge * (0.88 + 0.21 * pulse),
      this.emp * (0.87 + 0.12 * Math.sin(t * 42)),
      this.impact,
      indicator
    )
    for (const { node, kind, side, radius } of this.lights) {
      const active = !side || side === (e.side || 1)
      const firing = active && this.shot > 0 && !stunned
      node.visible = kind === 1 ? firing || (active && this.charge > 0.15) : kind === 2 ? !far : true
      if (!node.visible) continue
      const m = node.material
      if (kind === 1) {
        const heat = firing ? 1 : this.charge
        const power = (firing ? 1.0 : 0.48) * heat
        if (e.type === 6 || e.friendly)
          m.color.setRGB(firing ? 1.25 : 0.11, firing ? 2.38 : 1.58, firing ? 3.64 : 2.39)
        else m.color.setRGB(firing ? 5.3 : 3.1, firing ? 2.28 : 0.22, firing ? 0.84 : 0.038)
        node.scale.setScalar(radius * (0.22 + power))
        m.opacity = power
      } else if (kind === 2) {
        m.color.set(e.support ? C.aqua : C.cyan)
        m.opacity = e.support ? 0.78 + 0.2 * Math.cos(t * 14) : 0.41 + 0.13 * Math.cos(t * 4.25 + this.seed)
      } else {
        const gain = 0.935 + this.charge * 0.64 + this.impact * 0.36
        if (e.friendly) m.color.setRGB(0.06, 1.83, 0.84)
        else m.color.setRGB(mix(2.4, 0.09, this.emp), mix(0.12, 0.85, this.emp), mix(0.03, 2.35, this.emp))
        m.opacity = (0.49 + 0.13 * pulse) * gain
        node.scale.setScalar(radius * gain)
      }
    }
  }
}

// Reusable analytic limbs. Every long bone points down local -Y. The pole
// selects the side of a hinge so an elbow cannot flip at full extension.
const xAxis = V(),
  yAxis = V(),
  zAxis = V(),
  mx = new T.Matrix4()
const d = V(),
  bend = V(),
  joint = V(),
  base = V(),
  tip = V(),
  pin = V()
function align(bone, start, end, len, angle, roll = 0) {
  yAxis.subVectors(start, end)
  const size = Math.max(0.001, yAxis.length())
  yAxis.divideScalar(size)
  xAxis.set(Math.cos(angle), 0, Math.sin(angle))
  if (Math.abs(xAxis.dot(yAxis)) > 0.992) xAxis.set(0, 0, 1)
  zAxis.crossVectors(xAxis, yAxis).normalize()
  xAxis.crossVectors(yAxis, zAxis)
  bone.position.copy(start)
  bone.quaternion.setFromRotationMatrix(mx.makeBasis(xAxis, yAxis, zAxis))
  if (roll) bone.rotateY(roll)
  bone.scale.y = size / len
}
export function hinge(top, lower, from, to, pole, L, R, angle = 0, roll = 0, kneePlane = 0) {
  d.subVectors(to, from)
  const size = Math.max(0.0001, d.length())
  d.divideScalar(size)
  const length = clamp(size, Math.abs(L - R) + 0.0002, L + R - 0.001)
  const a = (L * L - R * R + length * length) / (2 * length)
  const b = Math.sqrt(Math.max(0, L * L - a * a))
  bend.copy(pole).addScaledVector(d, -d.dot(pole)).normalize()
  joint.copy(from).addScaledVector(d, (a * size) / length)
  if (kneePlane && (joint.z + bend.z * b - kneePlane) * kneePlane < 0 && b > 0.0001) {
    // The diagonal trot folds the front and rear elbows towards one another.
    // Rotate around the leg axis to keep clearance without stretching either link.
    const q = Math.max(1e-8, d.x * d.x + d.y * d.y)
    const z = clamp((kneePlane - joint.z) / b, -Math.sqrt(q), Math.sqrt(q))
    const k = Math.sign(pole.x) * Math.sqrt(Math.max(0, q - z * z))
    bend.set((-d.x * d.z * z - d.y * k) / q, (-d.y * d.z * z + d.x * k) / q, z)
  }
  joint.addScaledVector(bend, b)
  align(top, from, joint, L, angle)
  align(lower, joint, to, R, angle, roll)
}
export function link(bone, from, to, len, angle = 0) {
  align(bone, from, to, len, angle)
}
export function step(a, b, q) {
  const t = clamp((q - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
export function pace(u, dt, halfStride, stance = 0.47) {
  u.step = (u.step + Math.min(3.35, (u.speed * stance) / (2 * halfStride)) * dt) % 1
  u.stride = halfStride
  u.stance = stance
  u.bob = -Math.cos(u.step * TAU * 2) * u.gait
  u.sway = Math.cos(u.step * TAU) * u.gait
}
export function walk(u, params) {
  const { hip, width, L, R, ankle, lift, knee = 1, stagger = 0.095 } = params,
    j = u.j
  const angle = u.footYaw,
    c = Math.cos(angle),
    s = Math.sin(angle)
  const frame = j.base
  frame.updateMatrix()
  const along = u.dx * s - u.dz * c,
    across = u.dx * c + u.dz * s
  for (const side of both) {
    const tick = (u.step + (side > 0 ? 0.5 : 0)) % 1
    const swing = clamp((tick - u.stance) / (1 - u.stance), 0, 1)
    const reach = tick < u.stance ? 1 - (2 * tick) / u.stance : -Math.cos(swing * Math.PI)
    const stride = u.stride * reach * u.gait
    const rise = lift * Math.sin(swing * Math.PI) * u.gait
    const spread = (width + (1 - u.gait) * width * 0.14) * side
    const foot = j['foot' + side]
    tip.set(
      spread * c + stride * (along * s + across * 0.17 * c),
      ankle + rise,
      spread * s + side * stagger * (1 - u.gait) + stride * (-along * c + across * 0.17 * s)
    )
    base.set(hip * side, 0, 0).applyMatrix4(frame.matrix)
    pin.set(knee * s + side * 0.28 * c, -0.04, -knee * c + side * 0.28 * s)
    hinge(j['thigh' + side], j['shin' + side], base, tip, pin, L, R, angle)
    foot.position.copy(tip)
    foot.rotation.set(-Math.sin(swing * TAU) * u.gait * lift * 1.36, -angle - 0.093 * side, 0, 'YXZ')
  }
}

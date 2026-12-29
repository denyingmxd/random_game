import { T, P, V, group, build, glow } from './kit.js'
import { clamp, mix, smooth, TAU } from './space.js'
import { equipMaterials, M, C } from './agent-parts.js'
import { hips, torso, helmet, thigh, calf, boot, upperArm, foreArm } from './agent-suit.js'
import { makeGun, weapons } from './agent-guns.js'

const X = V(1, 0, 0),
  Z = V(0, 0, 1)
const v0 = V(),
  v1 = V(),
  v2 = V(),
  v3 = V(),
  v4 = V(),
  v5 = V(),
  mx = new T.Matrix4()
const sin = Math.sin,
  cos = Math.cos
function step(a, b, v) {
  const f = clamp((v - a) / (b - a), 0, 1)
  return f * f * (3 - 2 * f)
}
// Segments are articulated in root-local coordinates, the long axis is -Y.
function align(obj, base, tip, length, twist = 0, axis = X) {
  const y = v2.subVectors(base, tip),
    len = Math.max(y.length(), 0.00001)
  y.multiplyScalar(1 / len)
  const z = v3.crossVectors(Math.abs(y.dot(axis)) > 0.992 ? Z : axis, y).normalize()
  const x = v4.crossVectors(y, z)
  obj.position.copy(base)
  obj.quaternion.setFromRotationMatrix(mx.makeBasis(x, y, z))
  if (twist) obj.rotateY(twist)
  obj.scale.y = len / length
}
// Analytic two-link inverse kinematics. The pole vector keeps the elbow
// outside the torso and the knee bending forward even in a strafe or crouch.
function solve(limb, a, b, start, end, pole, roll = 0, axis = X) {
  const d = v0.subVectors(end, start),
    dist = Math.max(d.length(), 0.001)
  d.multiplyScalar(1 / dist)
  const reach = clamp(dist, Math.abs(a - b) + 0.001, a + b - 0.001)
  const along = (a * a - b * b + reach * reach) / (2 * reach)
  const h = Math.sqrt(Math.max(0, a * a - along * along))
  const bend = v1.copy(pole).addScaledVector(d, -pole.dot(d)).normalize()
  const mid = limb.middle
    .copy(start)
    .addScaledVector(d, (along * dist) / reach)
    .addScaledVector(bend, h)
  // Wide crouching steps can push a kneepad through the ground.
  if (limb.foot) mid.y = Math.max(0.119, mid.y)
  align(limb.top, start, mid, a, 0, axis)
  align(limb.lower, mid, end, b, roll, axis)
}
function limb(parent, side, arm) {
  const apply = (kind) => build(parent, (b) => kind(b, side))
  return {
    side,
    middle: V(),
    start: V(),
    end: V(),
    pole: V(),
    top: apply(arm ? upperArm : thigh),
    lower: apply(arm ? foreArm : calf),
    foot: arm ? null : apply(boot),
  }
}
// Keep the rig in camera space without letting a wall intersect the barrel.
// Reserving the near part of the depth range preserves world coordinates for
// lighting and tracers, as well as all occlusion between the sight and gloves.
function viewDepth(rig) {
  const depth = { value: 0 },
    materials = new Map()
  rig.traverse((object) => {
    const source = object.material
    if (!source) return
    if (!materials.has(source)) {
      const material = source.clone()
      material.onBeforeCompile = (shader) => {
        shader.uniforms.viewModelBias = depth
        shader.vertexShader =
          'uniform float viewModelBias;\n' +
          shader.vertexShader.replace(
            '#include <logdepthbuf_vertex>',
            'gl_Position.z -= viewModelBias * (gl_Position.z + gl_Position.w);\n#include <logdepthbuf_vertex>'
          )
      }
      materials.set(source, material)
    }
    object.material = materials.get(source)
  })
  return depth
}
// The short retention strap is fixed to the harness and the moving stock.
// A soft arc absorbs the change in length when the rifle is raised.
function sling(parent) {
  const segments = 14,
    geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array((segments + 1) * 6), 3)
  const indices = [],
    uv = []
  for (let i = 0; i <= segments; i++) {
    const n = i * 2
    uv.push(0, i / segments, 1, i / segments)
    if (i) indices.push(n - 2, n - 1, n, n - 1, n + 1, n)
  }
  geometry.setAttribute('position', positions.setUsage(T.DynamicDrawUsage))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  const m = M.fabric.clone()
  m.color.set(C.strap)
  m.vertexColors = false
  m.side = T.DoubleSide
  const strip = new T.Mesh(geometry, m)
  strip.frustumCulled = false
  parent.add(strip)
  const from = V(),
    to = V()
  return (torso, gun, sway) => {
    from.set(0.129, 0.52, -0.128).applyMatrix4(torso.matrix)
    to.set(0.028, -0.016, 0.177).applyMatrix4(gun.matrix)
    const slack = clamp(0.171 - 0.3 * from.distanceTo(to), 0.043, 0.11)
    for (let i = 0; i <= segments; i++) {
      const t = i / segments,
        curve = 4 * t * (1 - t)
      const x = mix(from.x, to.x, t) + (0.057 + 0.014 * sway) * curve
      const y = mix(from.y, to.y, t) - slack * curve
      const z = mix(from.z, to.z, t) - 0.065 * curve
      positions.setXYZ(i * 2, x - 0.01, y - 0.002, z - 0.003)
      positions.setXYZ(i * 2 + 1, x + 0.01, y + 0.002, z + 0.003)
    }
    positions.needsUpdate = true
    geometry.computeVertexNormals()
  }
}
function muzzleFlash(parent) {
  const spec = build(parent, (b) => {
    b.cyl(0, 0, -0.038, 0.0008, 0.019, 0.094, 0xffebad, 'light', 7, -P)
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TAU,
        r = i % 2 === 0 ? 0.046 : 0.028
      b.rod(
        [0, 0, -0.009],
        [r * cos(a), r * sin(a), -0.026 - (i % 3) * 0.016],
        0.0008,
        0xffaa43,
        'light',
        4,
        0.01
      )
    }
  })
  const halo = glow(spec, 0, 0, -0.007, 0xff9033, 0.56, 0.87, 0.9)
  spec.visible = false
  return { spec, halo }
}

export class Agent {
  constructor(scene, camera) {
    equipMaterials()
    this.camera = camera
    this.first = group(camera)
    this.first.name = 'Operator · first person'
    this.third = group(scene)
    this.third.name = 'Operator · exterior'
    this.first.userData.noProbe = this.third.userData.noProbe = true
    this.rig = group(this.third)
    this.rig.name = 'Operator · weapon rig'
    this.legs = [-1, 1].map((s) => limb(this.third, s, false))
    this.arms = [-1, 1].map((s) => limb(this.rig, s, true))
    this.body = build(this.third, torso)
    this.sling = sling(this.third)
    this.belt = build(this.third, hips)
    this.head = build(this.third, helmet)
    this.weapons = weapons.map((_, id) => {
      const w = makeGun(id)
      this.rig.add(w.root)
      w.root.visible = false
      return w
    })
    this.muzzle = V()
    this.flash = muzzleFlash(this.rig)
    this.viewDepth = viewDepth(this.rig)
    this.light = new T.PointLight(0xffb66b, 0, 3.2, 2)
    scene.add(this.light)
    this.third.visible = this.first.visible = false
    this.phase = 0
    this.crouch = 0
    this.sprint = 0
    this.moving = 0
    this.air = 0
    this.stride = 0.2
    this.kick = 0
    this.lastKick = 0
    this.lastAmmo = 0
    this.flashTime = 0
    this.weaponIndex = -1
    this.switchTime = 0
    this.firstPerson = false
    this.swayX = 0
    this.swayY = 0
    this.prevYaw = 0
    this.prevPitch = 0
    this.swayReady = false
    this.dirX = 0
    this.dirZ = -1
    this.lean = 0
    this.landing = 0
    this.heading = 0
    this.backward = false
    this.walkAxis = V(1, 0, 0)
    this.eye = V()
    this.hip = V()
    this.pivot = V()
  }
  update(p, dt, time) {
    if (p.hidden || p.driving) {
      this.first.visible = this.third.visible = false
      this.light.intensity = 0
      this.flashTime = 0
      this.lastKick = 0
      this.lastAmmo = 0
      this.swayReady = false
      return
    }
    dt = clamp(dt, 0, 0.1)
    const yaw = p.yaw || 0,
      pitch = p.pitch || 0
    const first = !!p.first,
      aim = clamp(+p.aim || 0, 0, 1)
    const speed = Math.min(12, Math.abs(p.speed || 0))
    const reload = clamp(+p.reload || 0, 0, 1)
    const kick = clamp(+p.kick || 0, 0, 1)
    if (this.firstPerson !== first) {
      this.firstPerson = first
      this.viewDepth.value = first ? 0.29 : 0
      ;(first ? this.first : this.third).add(this.rig)
      this.swayReady = false
    }
    this.third.visible = !first
    this.first.visible = first && !p.atDesk
    this.third.position.set(p.x, p.y || 0, p.z)
    this.third.rotation.y = -yaw
    const index = clamp((p.gun || 0) | 0, 0, 2)
    if (index !== this.weaponIndex) {
      if (this.weaponIndex >= 0) {
        this.weapons[this.weaponIndex].root.visible = false
        this.switchTime = 1
      }
      this.weaponIndex = index
      this.weapons[index].root.visible = true
      this.lastAmmo = 0
      this.flashTime = 0
    }
    const side = (p.moveX || 0) * cos(yaw) + (p.moveZ || 0) * sin(yaw)
    const front = -(p.moveX || 0) * sin(yaw) + (p.moveZ || 0) * cos(yaw)
    const mag = Math.hypot(side, front)
    if (mag > 0.001) {
      this.dirX = smooth(this.dirX, side / mag, dt * 15)
      this.dirZ = smooth(this.dirZ, front / mag, dt * 15)
    }
    this.lean = smooth(this.lean, this.dirX * Math.min(1, speed / 3), dt * 10)
    this.crouch = smooth(this.crouch, p.crouch ? 1 : 0, dt * 14)
    this.sprint = smooth(this.sprint, p.sprint && speed > 1.2 && !reload ? 1 - aim : 0, dt * 10)
    this.moving = smooth(this.moving, clamp(speed / 0.95, 0, 1), dt * 13)
    const airborne = p.grounded === false
    if (!airborne && this.air > 0.48) this.landing = 0.07
    this.landing = smooth(this.landing, 0, dt * 14)
    this.air = smooth(this.air, airborne ? 1 : 0, dt * (airborne ? 9 : 17))
    // Flights lengthen as the character runs. Deriving cadence from the
    // contact fraction keeps planted boots from skating at sprint speed.
    this.running = step(2.7, 6.4, speed)
    this.stanceTime = 0.5 - 0.151 * this.running - 0.082 * this.sprint
    this.stride = clamp(0.123 + speed * 0.054, 0.136, 0.426)
    const freq = clamp((speed * this.stanceTime) / (2 * this.stride), 0, 2.8)
    this.phase = (this.phase + freq * dt * (1 - this.air)) % 1
    const phase = this.phase * TAU
    const gait = this.moving * (1 - this.air),
      dash = this.sprint
    const sway = cos(phase) * gait,
      bob = -cos(phase * 2 - 1.58 * this.running) * gait
    // Hysteresis avoids a half-turn when strafing across the forward axis.
    if (Math.abs(this.dirZ) > 0.24) this.backward = this.dirZ > 0
    const heading = Math.atan2(this.backward ? -this.dirX : this.dirX, Math.abs(this.dirZ))
    this.heading = smooth(this.heading, heading * (0.84 - 0.24 * this.crouch) * gait, dt * 11)
    if (this.swayReady) {
      const change = Math.atan2(sin(yaw - this.prevYaw), cos(yaw - this.prevYaw))
      this.swayX = smooth(this.swayX, clamp(change, -0.08, 0.08), dt * 15)
      this.swayY = smooth(this.swayY, clamp(pitch - this.prevPitch, -0.08, 0.08), dt * 15)
    } else {
      this.swayX = 0
      this.swayY = 0
      this.swayReady = true
    }
    this.prevYaw = yaw
    this.prevPitch = pitch
    this.switchTime = Math.max(0, this.switchTime - dt * 3.9)
    this.kick = Math.max(kick, smooth(this.kick, 0, dt * 22))
    const breathe = sin(time * 2.53) * 0.0029 + sin(time * 1.75) * 0.0014
    const hip = this.hip.set(
      -sin(phase) * 0.021 * gait,
      0.927 -
        this.crouch * (0.528 - 0.055 * gait) -
        (0.014 + 0.025 * dash) * gait +
        bob * (0.017 + 0.018 * dash) -
        this.landing,
      0.023 + 0.155 * this.crouch * (1 - 0.57 * gait)
    )
    if (!first) {
      this.belt.position.copy(hip)
      this.belt.rotation.set(
        -0.013 - 0.027 * dash,
        -0.087 + sway * 0.106 - 0.78 * this.heading,
        -0.022 * sway,
        'YXZ'
      )
      this.body.position.copy(hip)
      this.body.rotation.set(
        -0.118 - 0.21 * this.crouch - 0.167 * dash + pitch * 0.175 - 0.005 * sway + 0.022 * this.kick,
        -0.322 - 0.055 * aim + 0.042 * sway + 0.057 * dash,
        -0.046 * this.lean - 0.023 * sway + 0.04 * aim,
        'YXZ'
      )
      this.body.position.y += breathe
      this.body.updateMatrix()
      this.head.position
        .set(0.019 + 0.036 * aim, 0.672 - 0.02 * aim, -0.024 - 0.012 * aim)
        .applyMatrix4(this.body.matrix)
      this.head.rotation.set(
        -0.086 + 0.78 * pitch - 0.083 * aim - 0.108 * dash - 0.028 * bob,
        0.015 * sway,
        -0.121 * aim - this.lean * 0.023,
        'YXZ'
      )
      this.eye.copy(this.head.position).add(v5.set(0, 0.023, -0.075).applyQuaternion(this.head.quaternion))
      this.feet(gait, phase)
    }
    const w = this.weapons[index]
    this.carry = smooth(this.carry || 0, p.atDesk ? 1 : 0, dt * 11)
    this.hold(w, weapons[index], first, pitch, aim, reload, bob, sway, breathe)
    this.articulate(w, first)
    if (!first) this.sling(this.body, w.root, sway)
    // Muzzle coordinates follow the visible barrel after recoil and camera bob.
    this.flash.spec.position.copy(w.muzzle.position).applyMatrix4(w.root.matrix)
    w.muzzle.getWorldPosition(this.muzzle)
    this.flashTime = Math.max(0, this.flashTime - dt)
    const fired = p.ammo < this.lastAmmo || (kick > 0.44 && kick > this.lastKick + 0.071)
    if (fired && !reload) {
      this.flashTime = 0.042
      this.flash.spec.rotation.z = time * 47
    }
    this.lastKick = kick
    this.lastAmmo = p.ammo || 0
    const intensity = this.flashTime / 0.042
    this.flash.spec.visible = intensity > 0
    if (this.flash.spec.visible) {
      this.flash.spec.rotation.x = w.root.rotation.x
      this.flash.spec.rotation.y = w.root.rotation.y
      const spread = (first ? 0.61 : 1) * (0.58 + 0.54 * intensity)
      this.flash.spec.scale.set(spread, spread, spread)
      this.flash.halo.material.opacity = (0.77 - 0.29 * aim) * intensity
      this.light.position.copy(this.muzzle)
    }
    this.light.intensity = 3.2 * intensity
  }
  feet(gait, phase) {
    const crouch = this.crouch,
      run = this.running,
      stand = this.stanceTime
    const sx = sin(this.heading),
      cz = cos(this.heading)
    this.walkAxis.set(cz, 0, sx)
    for (const l of this.legs) {
      const side = l.side
      const t = (this.phase + (side > 0 ? 0.5 : 0)) % 1
      const swing = t < stand ? 0 : (t - stand) / (1 - stand)
      const stride = t < stand ? 1 - (2 * t) / stand : -cos(swing * Math.PI)
      const lift = sin(swing * Math.PI) * gait
      // Keep lateral strides in the pelvis frame so the shins cannot cross.
      const along = this.dirX * sx - this.dirZ * cz
      const drift = this.dirX * cz + this.dirZ * sx
      const advance = this.stride * stride * gait
      const toe =
        -sin(swing * TAU) * (0.24 + 0.42 * run) * lift -
        (side > 0 ? 0.87 : 0) * crouch * (1 - gait) -
        0.32 * this.air
      const footHeight =
        0.106 +
        lift * (0.102 + 0.155 * run) * (1 + 0.3 * run * cos(swing * Math.PI)) +
        this.air * (side < 0 ? 0.092 : 0.198)
      const width = side * (0.125 + 0.053 * crouch + 0.03 * (1 - gait))
      const stanceX = width * cz
      const stanceZ = width * sx + side * (0.106 + (side > 0 ? 0.257 : 0.087) * crouch) * (1 - gait)
      const minY = 0.106 * cos(toe) - Math.min(0.188 * sin(toe), -0.078 * sin(toe))
      l.end.set(
        stanceX + advance * (sx * along + 0.145 * drift * cz),
        Math.max(footHeight, minY),
        stanceZ + advance * (-cz * along + 0.145 * drift * sx) + 0.14 * this.air
      )
      l.start.copy(this.hip)
      l.start.x += 0.094 * side * cos(this.heading * 0.78)
      l.start.z += side * (0.094 * sin(this.heading * 0.78) - 0.034 * cos(phase) * gait)
      const bend = side * (0.22 + 0.122 * crouch + 0.16 * Math.abs(sx) * (1 - crouch))
      l.pole.set(sx + bend * cz, -0.06, bend * sx - cz)
      solve(l, 0.436, 0.428, l.start, l.end, l.pole, 0, this.walkAxis)
      l.foot.position.copy(l.end)
      l.foot.rotation.set(toe, -0.105 * side - this.heading, 0, 'YXZ')
    }
  }
  hold(w, spec, first, pitch, aim, reload, bob, sway, breathe) {
    const root = w.root,
      down = this.switchTime,
      r = this.kick * (first ? 1 - aim * 0.6 : 1)
    const cyc = step(0, 0.25, reload) * (1 - step(0.72, 1, reload))
    const draw = step(0.09, 0.31, reload) * (1 - step(0.66, 0.93, reload))
    const pull = step(0.28, 0.45, reload) * (1 - step(0.52, 0.7, reload))
    const dash = this.sprint * (1 - aim) * (1 - cyc)
    // The zoomed view looks through both lenses, not down an empty tube.
    // As eye relief closes, compress the optical path toward the ocular lens.
    const glass = first ? step(0.45, 0.98, aim) * (1 - cyc) : 0
    const magnify = w.scope ? glass : 0
    if (w.lens) {
      w.lens.visible = first
      w.lens.material.opacity = 0.11 + 0.89 * glass
    }
    if (w.scope) {
      w.scope.scale.z = 1 - 0.88 * magnify
      w.scope.position.z = 0.045 * (1 - w.scope.scale.z)
      w.guard.scale.z = 1 - 0.86 * magnify
      w.guard.position.z = -0.15 * (1 - w.guard.scale.z)
      w.guard.position.y = -0.018 * magnify
    }
    if (first) {
      const bobScale = 1 - aim
      const x =
        0.138 * (1 - aim) +
        0.015 * cyc +
        0.015 * down +
        bobScale * (sway * (0.01 + 0.012 * dash) - 0.175 * this.swayX)
      const y =
        mix(-0.156, -spec.scope, aim) -
        0.067 * down -
        0.05 * dash +
        bobScale * (bob * (0.008 + 0.006 * dash) + breathe - 0.13 * this.swayY) +
        cyc * 0.127 +
        r * 0.006 -
        this.landing * 0.34 * bobScale
      const z = -0.367 + 0.045 * aim + 0.045 * r + 0.028 * cyc + 0.038 * dash + 0.061 * down
      root.position.set(x, y, z)
      root.rotation.set(
        0.063 * (1 - aim) +
          r * 0.059 -
          0.193 * dash +
          0.156 * cyc +
          this.swayY * 0.28 * bobScale -
          0.355 * down,
        0.112 * (1 - aim) + 0.224 * dash + 0.071 * cyc + this.swayX * 0.38 * bobScale,
        0.017 * (1 - aim) + dash * 0.33 - cyc * 0.81 + sway * 0.012 * bobScale - 0.027 * r,
        'YXZ'
      )
    } else {
      const q =
        mix(-0.079, -0.007, aim) +
        pitch * (1 - 0.56 * dash - 0.27 * down) +
        r * 0.072 -
        0.32 * dash -
        0.46 * down +
        0.132 * cyc -
        this.carry * 0.89
      root.rotation.set(
        q,
        0.016 * (1 - aim) + 0.36 * dash + 0.117 * cyc,
        0.043 * (1 - aim) + dash * 0.33 - cyc * 0.61 + sway * 0.024,
        'YXZ'
      )
      const shoulder = this.pivot
        .set(0.161 - 0.06 * aim, 0.508 + 0.046 * aim, 0.008)
        .applyMatrix4(this.body.matrix)
      root.position.copy(shoulder)
      root.position.add(
        v5.set(-0.026, -0.013, -spec.handle - 0.03 + r * 0.035).applyQuaternion(root.quaternion)
      )
      root.position.y += bob * 0.014 + breathe - 0.045 * dash - 0.078 * down
      root.position.x += sway * (0.011 + 0.022 * dash)
      // Bring the sight to the right eye, projecting out the distance along
      // the bore so that looking up does not push the weapon through the face.
      const alignSight = aim * (1 - cyc) * (1 - down) * (1 - r)
      if (alignSight > 0) {
        const axis = v1.set(0, 0, -1).applyQuaternion(root.quaternion)
        const delta = v0.set(0, spec.scope, 0).applyQuaternion(root.quaternion).add(root.position).sub(this.eye)
        delta.addScaledVector(axis, -delta.dot(axis))
        delta.x -= 0.051
        root.position.addScaledVector(delta.clampLength(0, 0.075), -alignSight)
      }
    }
    // The support glove leaves the forend, extracts the mag and returns to its grip.
    const exchange = step(0.4, 0.54, reload)
    const travel = first ? 0.385 : 0.204
    const pullX = -0.026 * pull - 0.047 * pull * exchange
    const pullZ = 0.043 * pull + 0.046 * pull * exchange
    w.mag.position.set(pullX, -travel * pull, pullZ)
    w.mag.rotation.set(0.084 * pull, 0.128 * pull, 0.067 * pull, 'YXZ')
    w.support.position.set(
      -0.008 * draw + pullX - 0.05 * sin(Math.PI * draw),
      -0.111 * draw - travel * pull - 0.077 * sin(Math.PI * draw) - 0.025 * magnify,
      mix(-spec.grip, -0.103, draw) + pullZ
    )
    w.support.rotation.set(
      -0.18 * draw + 0.084 * pull,
      -0.16 * draw + 0.128 * pull,
      -0.13 * draw + 0.067 * pull,
      'YXZ'
    )
    root.updateMatrix()
    w.support.updateMatrix()
  }
  articulate(w, first) {
    for (const arm of this.arms) {
      const side = arm.side
      if (side === 1) arm.end.set(0.03, -0.09, 0.069)
      else arm.end.set(-0.057, -0.053, 0.077).applyMatrix4(w.support.matrix)
      arm.end.applyMatrix4(w.root.matrix)
      if (first) {
        // The sleeves enter from below with a short near-camera projection.
        // Keeping the wrists attached to the gun avoids any sliding in ADS.
        arm.start.set(side * 0.218, -0.188, -0.003)
        arm.middle
          .set(side * 0.68, -0.45, 0.7)
          .normalize()
          .multiplyScalar(0.296)
          .add(arm.end)
        align(arm.top, arm.start, arm.middle, 0.324)
        align(arm.lower, arm.middle, arm.end, 0.296, side === 1 ? -0.64 : 3.28)
      } else {
        arm.start.set(side * 0.205, 0.489, 0.001).applyMatrix4(this.body.matrix)
        arm.pole.set(side * (side > 0 ? 0.72 : 0.38), -0.93, 0.205)
        solve(arm, 0.324, 0.296, arm.start, arm.end, arm.pole, side === 1 ? -0.64 : 2.11)
      }
    }
  }
}

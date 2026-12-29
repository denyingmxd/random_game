import {
  T,
  PI,
  TAU,
  clamp,
  damp,
  group,
  p,
  ball,
  box,
  tor,
  tube,
  cyl,
  poly,
  star,
  fuse,
  lights,
} from './art.js'
import { charm } from './paint.js'
export const arsenal = [
  {
    name: '浪花连发枪',
    short: '浪花',
    style: '全自动',
    text: '按住开火，持续喷出高速水弹。瞄准面罩能打出暴击。',
    color: '#21bfff',
    colorN: 0x28deff,
    mag: 32,
    damage: 16,
    period: 0.105,
    reload: 1.37,
    count: 1,
    spread: 0.011,
    kick: 0.033,
    speed: 112,
    stats: [0.47, 0.95, 0.78],
  },
  {
    name: '鲨鱼散弹枪',
    short: '小鲨',
    style: '近战散射',
    text: '一枪打出 9 颗水珠。贴近敌人，尽量让水珠全部命中。',
    color: '#ff8239',
    colorN: 0xffb62d,
    mag: 7,
    damage: 15,
    period: 0.66,
    reload: 1.64,
    count: 9,
    spread: 0.154,
    kick: 0.119,
    speed: 85,
    stats: [0.88, 0.43, 0.39],
  },
  {
    name: '星爆泡泡炮',
    short: '星爆',
    style: '范围爆炸',
    text: '发射会爆开的巨型泡泡。往敌人脚下打，一次能炸飞好几只。',
    color: '#ae6bff',
    colorN: 0xbf72ff,
    mag: 5,
    damage: 105,
    period: 0.9,
    reload: 1.99,
    count: 1,
    spread: 0,
    kick: 0.141,
    speed: 35,
    stats: [0.99, 0.25, 0.69],
  },
]
const navy = 0x153059,
  teal = 0x11d9ca,
  cream = 0xfffbe9,
  indigo = 0x4934a3
function hand(g, x, y, z, angle, forward) {
  let a = group(g, x, y, z)
  a.rotation.z = angle
  let forearm = group(a, 0, -0.099, 0.027)
  forearm.rotation.x = forward ? -0.98 : -0.41
  cyl(forearm, navy, 0, -0.225, 0, 0.085, 0.112, 0.382, 18)
  cyl(forearm, p.orange, 0, -0.191, 0, 0.098, 0.111, 0.186, 18)
  cyl(forearm, p.yellow, 0, -0.128, 0, 0.107, 0.107, 0.059, 18)
  tor(forearm, cream, 0, -0.063, 0, 0.085, 0.014, true, 18, 8)
  box(a, 0x194674, 0, 0, 0, 0.189, 0.194, 0.213, 0.077, 2)
  for (let j = 0; j < 4; j++) {
    box(a, 0x296098, forward ? -0.032 : 0.009, 0.014, -0.079 + j * 0.051, 0.159, 0.129, 0.049, 0.022, 2)
  }
  ball(a, navy, forward ? 0.058 : -0.066, 0.036, 0.062, 0.053, 0.057, 0.103, 14).rotation.x = -0.39
}
function muzzle(g, c, x, y, z, r) {
  tube(g, navy, x, y, z + 0.073, r * 0.88, 0.213)
  tube(g, c, x, y, z, r, 0.129, 26)
  tor(g, p.yellow, x, y, z - 0.067, r * 0.886, r * 0.126, false, 28)
  tube(g, navy, x, y, z - 0.069, r * 0.69, 0.026)
  tor(g, teal, x, y, z - 0.085, r * 0.393, r * 0.048, false, 20)
}
function nozzleSide(g, x, y, z, c) {
  let a = group(g, x, y, z)
  a.rotation.y = (Math.sign(x) * PI) / 2
  tube(a, navy, 0, 0, 0, 0.061, 0.024, 20)
  tube(a, c, 0, 0, 0.013, 0.053, 0.016, 20)
  star(a, cream, 0, 0, 0.024, 0.035)
}
function rifle(g, rotor) {
  // The transparent-looking blue pressure tank has a molded highlight, bubbles
  // and a protected gauge that remains visible in first person.
  box(g, navy, 0, -0.052, 0.128, 0.239, 0.225, 0.533, 0.064, 2)
  box(g, cream, 0, 0.018, 0.083, 0.275, 0.25, 0.563, 0.075, 3)
  box(g, 0x19b8fb, 0, 0.021, -0.121, 0.282, 0.256, 0.265, 0.069, 2)
  box(g, p.blue, 0, 0.041, 0.242, 0.287, 0.211, 0.244, 0.069, 2)
  box(g, navy, 0, -0.051, -0.291, 0.185, 0.122, 0.37, 0.048, 2)
  tube(g, 0x0b88df, 0, 0.02, -0.326, 0.097, 0.265, 24)
  muzzle(g, p.orange, 0, 0.026, -0.512, 0.137)
  tor(g, navy, 0, 0.026, -0.412, 0.102, 0.025)
  tor(g, p.mint, 0, 0.026, -0.351, 0.096, 0.015)
  box(g, p.yellow, 0, 0.154, -0.471, 0.044, 0.07, 0.064, 0.015)
  box(g, navy, 0, 0.142, -0.182, 0.091, 0.05, 0.211, 0.014)
  for (let j = 0; j < 4; j++) box(g, 0x6c88b5, 0, 0.17, -0.242 + j * 0.043, 0.098, 0.024, 0.024, 0.006)
  for (const s of [-1, 1]) {
    nozzleSide(g, s * 0.14, 0.018, 0.091, p.orange)
    for (let j = 0; j < 3; j++)
      box(g, navy, s * 0.141, 0.012, -0.183 + j * 0.045, 0.014, 0.071, 0.024, 0.006).rotation.x = -0.23
    box(g, p.yellow, s * 0.119, 0.069, 0.304, 0.043, 0.127, 0.182, 0.018)
  }
  // A long cyan water cartridge on top with white securing rings.
  tube(g, navy, 0, 0.16, 0.146, 0.103, 0.38, 24)
  tube(g, 0x0ed4ff, 0, 0.186, 0.151, 0.101, 0.328, 28)
  tube(g, teal, 0, 0.184, 0.31, 0.103, 0.051, 28)
  for (let j = 0; j < 2; j++) {
    tube(g, j ? cream : p.orange, 0, 0.18, -0.018 + j * 0.29, 0.118, 0.057, 28)
    tor(g, navy, 0, 0.18, -0.056 + j * 0.29, 0.104, 0.014)
  }
  for (let j = 0; j < 4; j++)
    box(g, p.white, -0.101, 0.177, 0.041 + j * 0.041, 0.008, j === 0 ? 0.046 : 0.028, 0.009, 0.003)
  box(g, 0x95fcff, -0.063, 0.266, 0.119, 0.023, 0.006, 0.194, 0.003).rotation.z = 0.6
  // back dial
  tube(g, navy, 0, 0.184, 0.357, 0.107, 0.049, 24)
  tube(g, 0x1e5086, 0, 0.184, 0.386, 0.089, 0.026, 24)
  tor(g, teal, 0, 0.184, 0.404, 0.074, 0.008, false, 32)
  tube(g, 0x162b59, 0, 0.184, 0.399, 0.064, 0.01)
  for (let j = -4; j <= 4; j++) {
    let a = j * 0.5
    ball(
      g,
      j > 2 ? p.orange : p.mint,
      0.052 * Math.sin(a),
      0.184 + 0.052 * Math.cos(a),
      0.408,
      0.005,
      0.005,
      0.005,
      8
    )
  }
  rotor.position.set(0, 0.184, 0.412)
  box(rotor, p.yellow, 0, 0.023, 0.001, 0.012, 0.064, 0.008, 0.004)
  tube(rotor, p.white, 0, 0, 0.006, 0.015, 0.009)
  box(g, p.orange, 0, -0.013, 0.394, 0.22, 0.121, 0.085, 0.036)
  box(g, navy, 0, 0.002, 0.438, 0.135, 0.056, 0.025, 0.01)
  for (let i = -1; i <= 1; i++) box(g, p.mint, i * 0.033, 0.003, 0.453, 0.019, 0.026, 0.01, 0.004)
}
function shotgun(g, pump) {
  box(g, navy, 0, -0.058, 0, 0.284, 0.183, 0.682, 0.042, 2)
  box(g, p.orange, 0, 0.033, 0.123, 0.338, 0.223, 0.575, 0.066, 2)
  box(g, 0xff5229, 0, 0.069, -0.102, 0.353, 0.232, 0.178, 0.057, 2)
  for (let s of [-1, 1]) {
    tube(g, p.ink, s * 0.091, 0.038, -0.334, 0.092, 0.381)
    tube(g, 0x53647a, s * 0.091, 0.036, -0.341, 0.101, 0.207)
    muzzle(g, p.orange, s * 0.095, 0.035, -0.515, 0.111)
    tor(g, p.yellow, s * 0.095, 0.035, -0.405, 0.097, 0.016)
    box(g, cream, s * 0.131, 0.016, 0.111, 0.092, 0.149, 0.284, 0.042)
    let cheek = group(g, s * 0.17, 0.03, 0.04)
    cheek.rotation.y = (s * PI) / 2
    const dir = -s
    box(cheek, navy, 0, -0.026, 0.012, 0.212, 0.077, 0.032, 0.015)
    for (let j = -2; j <= 2; j++) {
      poly(
        cheek,
        cream,
        [
          [-0.017, 0.021],
          [0.017, 0.021],
          [0, -0.011],
        ],
        j * 0.043,
        -0.012,
        0.028,
        0.003,
        0.001
      )
    }
    ball(cheek, p.white, -0.081 * dir, 0.046, 0.008, 0.044, 0.039, 0.016).rotation.z = 0.2
    ball(cheek, navy, -0.071 * dir, 0.043, 0.024, 0.018)
    for (let j = -1; j <= 1; j++)
      box(g, navy, s * 0.17, 0.039, 0.27 + j * 0.034, 0.009, 0.081, 0.017, 0.003).rotation.x = -0.26
  }
  box(pump, p.yellow, 0, -0.089, -0.257, 0.379, 0.137, 0.308, 0.055, 2)
  for (let j = -2; j <= 2; j++) box(pump, 0xff8b13, 0, -0.085, -0.255 + j * 0.053, 0.39, 0.142, 0.024, 0.011)
  box(g, navy, 0, 0.16, 0.172, 0.167, 0.032, 0.364, 0.014)
  box(g, cream, 0, 0.179, 0.139, 0.101, 0.026, 0.314, 0.012)
  let fin = poly(
    g,
    p.orange,
    [
      [-0.08, 0],
      [-0.049, 0.076],
      [0.036, 0.128],
      [0.068, 0.12],
      [0.042, 0.061],
      [0.088, 0],
    ],
    0,
    0.186,
    0.104,
    0.053,
    0.007
  )
  fin.rotation.y = PI / 2
  fin.position.x = -0.026
  box(g, p.yellow, 0, 0.176, -0.457, 0.03, 0.123, 0.045, 0.013)
  box(g, navy, 0, 0.048, 0.399, 0.242, 0.17, 0.124, 0.051)
  box(g, p.red, 0, 0.05, 0.464, 0.181, 0.12, 0.031, 0.015)
  for (let j of [-1, 1]) {
    tube(g, p.yellow, j * 0.058, 0.05, 0.487, 0.046, 0.033)
    tube(g, p.orange, j * 0.058, 0.05, 0.505, 0.029, 0.014)
  }
}
function cannon(g, drum) {
  box(g, navy, 0, -0.069, 0.095, 0.26, 0.181, 0.54, 0.047, 2)
  tube(g, indigo, 0, 0.063, 0.035, 0.209, 0.672, 28)
  tube(g, 0x9964ff, 0, 0.063, 0.266, 0.232, 0.24, 28)
  tube(g, navy, 0, 0.063, 0.411, 0.21, 0.083, 28)
  tube(g, p.white, 0, 0.063, 0.457, 0.178, 0.057, 28)
  tube(g, 0x4b329f, 0, 0.063, 0.49, 0.151, 0.032, 28)
  tube(g, navy, 0, 0.063, 0.512, 0.123, 0.032, 28)
  ball(g, 0xeb49fc, 0, 0.065, 0.509, 0.099, 0.099, 0.077, 22)
  star(g, p.yellow, 0, 0.069, 0.586, 0.061)
  drum.position.set(0, 0.063, -0.14)
  tube(drum, navy, 0, 0, 0, 0.239, 0.353, 30)
  for (let i = 0; i < 8; i++) {
    const unit = group(drum)
    unit.rotation.z = (i * PI) / 4
    box(unit, i % 2 ? p.white : 0xbb86ff, 0, 0.214, 0, 0.164, 0.113, 0.346, 0.051, 2)
    box(unit, i % 2 ? teal : p.rose, 0, 0.272, 0.008, 0.072, 0.017, 0.21, 0.008)
  }
  tor(g, p.yellow, 0, 0.063, 0.059, 0.233, 0.023)
  tor(g, 0xed5afe, 0, 0.063, 0.103, 0.222, 0.016)
  muzzle(g, lavender, 0, 0.063, -0.481, 0.226)
  tube(g, p.ink, 0, 0.063, -0.368, 0.248, 0.065)
  for (let s of [-1, 1]) nozzleSide(g, s * 0.222, 0.072, 0.252, p.rose)
}
const lavender = 0x8349fe
export function createGun(i, inHands = true) {
  const model = group(),
    base = group(model),
    moving = group(model)
  box(base, navy, 0, -0.213, 0.208, 0.138, 0.313, 0.154, 0.051, 2).rotation.x = -0.198
  box(base, 0xff7841, 0, -0.172, 0.037, 0.047, 0.091, 0.029, 0.012).rotation.x = -0.34
  if (inHands) {
    hand(base, 0, -0.191, 0.213, -0.35, false)
    hand(i === 1 ? moving : base, -0.065, -0.16, -0.24, -0.62, true)
  }
  ;[rifle, shotgun, cannon][i](base, moving)
  fuse(base, 'gloss', false, false)
  fuse(moving, 'gloss', false, false)
  const jewel = charm(model, i, inHands)
  return { model, moving, jewel }
}
export function displayGun(index) {
  return createGun(index, false).model
}
export function viewModel() {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(59, 1, 0.01, 8)
  lights(scene)
  const pivot = group(scene),
    guns = arsenal.map((_, i) => createGun(i))
  const spray = group(pivot, 0, 0.035, -0.596)
  const glow = new T.MeshBasicMaterial({
    color: 0x8bffff,
    transparent: true,
    opacity: 0.67,
    depthWrite: false,
  })
  const core = new T.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.91,
    depthWrite: false,
  })
  ball(spray, glow, 0, 0, -0.055, 0.146, 0.137, 0.226, 15)
  ball(spray, core, 0, 0, -0.047, 0.099, 0.094, 0.192, 14)
  for (let i = 0; i < 7; i++) {
    let a = (TAU * i) / 7
    ball(
      spray,
      i % 2 ? core : glow,
      Math.cos(a) * 0.137,
      Math.sin(a) * 0.137,
      -0.16 - i * 0.027,
      0.022,
      0.023,
      0.105,
      8
    ).rotation.set(0.41 * Math.sin(a), -0.41 * Math.cos(a), 0)
  }
  let flash = 0
  for (let g of guns) pivot.add(g.model)
  let recoil = 0,
    speed = 0,
    roll = 0,
    phase = 0,
    swayX = 0,
    swayY = 0,
    fly = 0
  let ads = 0,
    kick = 0,
    spinner = 0
  function shoot(amount) {
    flash = 0.076
    speed += amount * 22
    roll += (Math.random() - 0.5) * amount * 1.84
    kick = 1
  }
  function aim(x, y) {
    swayX = clamp(swayX - x * 0.11, -0.038, 0.038)
    swayY = clamp(swayY - y * 0.11, -0.036, 0.036)
  }
  function update(game, t, dt, aspect, visibility = 1) {
    cam.aspect = aspect
    cam.updateProjectionMatrix()
    const p = game.player,
      i = p.gun,
      gun = guns[i],
      w = arsenal[i]
    guns.forEach((g, j) => (g.model.visible = j === i))
    // Integrate the recoil spring in small steps so every refresh rate gets the same kick.
    for (let remaining = dt; remaining > 0; remaining -= 1 / 180) {
      let step = Math.min(1 / 180, remaining)
      speed += (-935 * recoil - 42 * speed) * step
      recoil = clamp(recoil + speed * step, -0.025, 0.135)
    }
    spray.visible = flash > 0 && p.switch === 0
    if (spray.visible) {
      const power = flash / 0.076
      glow.color.setHex(w.colorN)
      spray.position.set(0, i === 2 ? 0.063 : 0.038, -0.591)
      spray.scale.setScalar((i === 0 ? 0.78 : i === 1 ? 1.33 : 1.54) * Math.sqrt(power))
      spray.rotation.z = t * 47
      glow.opacity = 0.67 * power
      core.opacity = 0.88 * power
    }
    flash = Math.max(0, flash - dt)
    roll = damp(roll, 0, 14, dt)
    kick = damp(kick, 0, 8, dt)
    swayX = damp(swayX, 0, 12, dt)
    swayY = damp(swayY, 0, 12, dt)
    ads = damp(ads, p.zoom && p.reload <= 0 && p.dash <= 0 ? 1 : 0, 15, dt)
    let run = Math.min(1, Math.hypot(p.vx, p.vz) / 6.4)
    phase += run * dt * 10.2
    fly = damp(fly, clamp(-p.vy * 0.006, -0.049, 0.04), 10, dt)
    const load = p.reload > 0 ? Math.sin(PI * (1 - p.reload / p.reloadTime)) : 0
    const change = p.switch > 0 ? Math.sin((PI * p.switch) / 0.32) : 0
    const x = (0.387 + i * 0.011) * clamp(aspect / 1.72, 0.66, 1.15) * (1 - 0.99 * ads)
    const bob = Math.sin(phase) * 0.018 * run
    const anim = Math.max(load, change, p.dash > 0 ? 0.65 : 0)
    const offset = i === 2 ? 0.057 : i === 1 ? 0.023 : 0
    pivot.position.set(
      x + swayX + bob - load * 0.071,
      -0.375 -
        offset +
        0.016 * ads +
        fly +
        Math.abs(bob) * 0.64 +
        Math.sin(t * 2.66) * 0.0042 +
        swayY -
        anim * 0.31 +
        recoil * 0.37,
      -1.047 - offset * 1.9 + 0.052 * ads + recoil + load * 0.078
    )
    pivot.position.y -= 0.97 * (1 - visibility)
    pivot.rotation.set(
      0.156 + recoil * 1.29 - anim * 0.45 + load * 0.67 + fly * 0.31 - ads * 0.059,
      0.295 + roll + swayX * 1.2 + load * 0.48 - 0.287 * ads,
      -0.083 + roll + load * 0.82 + change * 0.54 - bob * 1.28 + 0.083 * ads,
      'YXZ'
    )
    gun.jewel.rotation.set(
      0.059 * Math.sin(phase) - 0.165 * load,
      0,
      0.165 * Math.sin(t * 3.8) + roll * 2.38 + run * 0.19 * Math.cos(phase) + kick * 0.261 - load * 0.636
    )
    if (i === 0) gun.moving.rotation.z = 1.93 - 3.86 * (1 - p.ammo[0] / game.capacity[0]) + kick * 0.128
    if (i === 1)
      gun.moving.position.z =
        (p.fire > 0 ? Math.sin(PI * clamp(p.fire / w.period, 0, 1)) * 0.146 : 0) + load * 0.09
    if (i === 2) {
      spinner -= dt * (0.53 + kick * 9 + load * 6)
      gun.moving.rotation.z = spinner
    }
  }
  function reset() {
    flash = recoil = speed = roll = swayX = swayY = fly = ads = kick = 0
  }
  return { scene, cam, update, shoot, aim, reset }
}

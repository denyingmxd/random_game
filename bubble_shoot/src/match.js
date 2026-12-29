import { V, PI, TAU, clamp, damp, rand, pick } from './art.js'
import { arsenal } from './weapons.js'
import { front, cameraPose, scenery } from './camera.js'
export { front, scenery } from './camera.js'
import {
  obstructions as blocks,
  BX,
  BZ,
  DECK,
  pads,
  terrain,
  current,
  springs,
  selectLayout,
} from './layout.js'
import { startTrial, markElite, updateTrial, travel } from './expedition.js'
import { springState, launch, landTrick, returnShot, tickTrick } from './springPower.js'
import { campaigns, stageCount } from './campaigns.js'

export const phases = [0.69, 0.34]
export const levels = [
  {
    name: '轻松',
    health: 0.81,
    speed: 0.81,
    power: 0.61,
    score: 0.75,
    wind: 1.39,
    pace: 1.22,
    revives: 2,
    spawnLimit: 5,
    heal: 35,
    lead: 0,
    lines: ['敌人较少，出招较慢', '适合熟悉走位和射击'],
  },
  {
    name: '标准',
    health: 1,
    speed: 1,
    power: 1,
    score: 1,
    wind: 1,
    pace: 1,
    revives: 1,
    spawnLimit: 8,
    heal: 22,
    lead: 0.13,
    lines: ['敌人会追击、齐射', '首领有一轮护卫'],
  },
  {
    name: '挑战',
    health: 1.15,
    speed: 1.134,
    power: 1.155,
    score: 1.5,
    wind: 0.871,
    pace: 0.892,
    revives: 0,
    spawnLimit: 10,
    heal: 18,
    lead: 0.354,
    lines: ['敌人预判走位、密集齐射', '首领有两轮护卫'],
  },
]
// Each skill has one timer, starting at activation. The first "duration"
// seconds are active, the remainder is recovery. Pausing freezes both.
export const quickLoad = { from: 0.455, to: 0.679, multiplier: 1.3, rounds: [6, 2, 1] }
export function loadWindow(p) {
  const progress = clamp(1 - p.reload / p.reloadTime, 0, 1)
  const available = p.reload > 0 && !p.loadTapped && progress <= quickLoad.to + EPS
  return { progress, available, ready: available && progress >= quickLoad.from - EPS }
}
export const skills = {
  sprint: { key: 'E', short: '加速', duration: 5, cooldown: 13, percent: 50, color: '#47ffdb' },
  rapid: { key: 'C', short: '连射', duration: 4, cooldown: 16, percent: 60, color: '#ffb238' },
}
export function skillState(p, id) {
  const spec = skills[id],
    left = p.cooldowns[id]
  const active = Math.max(0, left - (spec.cooldown - spec.duration))
  return {
    active,
    left,
    ready: left <= 0,
    progress: active > 0 ? active / spec.duration : 1 - left / (spec.cooldown - spec.duration),
  }
}
export const upgrades = [
  { id: 'power', icon: 'bolt', name: '高压喷嘴', desc: '所有水枪伤害提升 25%', limit: 5 },
  { id: 'fast', icon: 'gun', name: '极速扳机', desc: '所有水枪射速提升 23%', limit: 4 },
  { id: 'heart', icon: 'heart', name: '超大救生圈', desc: '生命上限增加 35，立刻回满生命', limit: 4 },
  { id: 'drop', icon: 'drop', name: '加大水箱', desc: '弹匣容量提升 40%，装填加快 20%', limit: 3 },
  { id: 'heal', icon: 'shield', name: '能量回收', desc: '每击败一个敌人，恢复 5 点生命', limit: 2 },
  { id: 'quake', icon: 'star', name: '连环泡泡', desc: '敌人被击败时爆开，对周围造成 55 点伤害', limit: 3 },
  { id: 'dash', icon: 'dash', name: '喷气滑板', desc: '冲刺冷却缩短 30%，移动速度提升 12%', limit: 3 },
  { id: 'blast', icon: 'cross', name: '闪光核心', desc: '大招充能加快 50%，持续时间增加 1 秒', limit: 3 },
  { id: 'jump', icon: 'up', name: '弹簧靴', desc: '解锁空中二段跳，落地时震伤周围敌人', limit: 1 },
]
// The third stop always offers a visible change in how weapons play.
export const cores = [
  {
    id: 'arc',
    icon: 'bolt',
    name: '连锁电弧',
    desc: '命中时电击附近最多 2 个敌人，每跳 38 点伤害',
    limit: 1,
  },
  {
    id: 'frost',
    icon: 'ice',
    name: '冰沙弹头',
    desc: '命中后减速 1.8 秒，再打中冰冻目标时伤害提升 20%',
    limit: 1,
  },
  {
    id: 'drone',
    icon: 'drone',
    name: '飞鱼僚机',
    desc: '每 0.8 秒自动射击视野内的近敌，造成 29 点伤害',
    limit: 1,
  },
]
// Describe the resulting rank, not just the base effect of a card.
export function upgradeText(u, rank) {
  if (rank <= 1) return u.desc
  switch (u.id) {
    case 'power':
      return '所有水枪的伤害累计提升 ' + 25 * rank + '%'
    case 'fast':
      return '所有水枪的射速累计提升 ' + 23 * rank + '%'
    case 'heart':
      return '生命上限升至 ' + (100 + 35 * rank) + '，立刻回满生命'
    case 'drop':
      return '弹匣容量累计提升 ' + 40 * rank + '%，装填加快 ' + 20 * rank + '%'
    case 'heal':
      return '每击败一个敌人，恢复 ' + 5 * rank + ' 点生命'
    case 'quake':
      return '敌人被击败时爆开，最高造成 ' + 55 * rank + ' 点伤害'
    case 'dash':
      return '冲刺冷却降至 ' + (2.12 * 0.7 ** rank).toFixed(2) + ' 秒，移速累计提升 ' + 12 * rank + '%'
    case 'blast':
      return '大招充能加快 ' + 50 * rank + '%，持续 ' + (4.2 + rank).toFixed(1) + ' 秒'
    default:
      return u.desc
  }
}
const spawnSpots = [
  [0, -12],
  [9.8, -10.5],
  [-10.5, -5.6],
  [12.2, 4.7],
  [-10, 10.8],
  [3, 11.5],
  [-14.3, 2.9],
  [1, -8.8],
  [-1, -15],
  [14, -14],
  [-14, -14],
  [14, 14],
  [-14, 14],
  [0, 15],
  [14, -3.3],
  [-14, 3.1],
  [7.7, 13.8],
  [-6.7, -14],
  [-5.1, -20.9],
  [5.1, 20.9],
  [7.2, -20.5],
  [-7.2, 20.5],
  [-18.6, 3.8],
  [18.6, -3.8],
  [-18.8, -13.1],
  [18.8, 13.1],
  [-23.61, 15.2],
  [23.61, -15.2],
  [-22.5, -18.5],
  [22.5, 18.5],
  [24.5, -4.78],
  [-24.5, 4.78],
  [-24.4, -4.22],
  [24.4, 4.22],
]
const orbitAxis = new V(0, 1, 0)
const EPS = 0.0001
const hypot = Math.hypot
const at = (e, dy = 0) => new V(e.x, e.y + dy, e.z)
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
function boxDist(x, z, o) {
  return hypot(x - clamp(x, o.l, o.r), z - clamp(z, o.b, o.f))
}
function nearBox(x, z, r, o) {
  return x > o.l - r && x < o.r + r && z > o.b - r && z < o.f + r
}
function sphereRay(origin, dir, x, y, z, r) {
  const a = x - origin.x,
    b = y - origin.y,
    c = z - origin.z
  const along = a * dir.x + b * dir.y + c * dir.z
  const disc = r * r - a * a - b * b - c * c + along * along
  if (disc < 0 || along + Math.sqrt(disc) < 0) return Infinity
  return Math.max(0.015, along - Math.sqrt(disc))
}
function visible(o, b) {
  const dir = b.clone().sub(o),
    d = dir.length()
  return d < 0.05 || scenery(o, dir.normalize(), d) >= d - 0.065
}
function bestHit(src, dir, list, rad = 0, far = 65, ignore = null) {
  let best = scenery(src, dir, far),
    victim = null,
    critical = false
  for (const e of list) {
    if (e.dead || e.wait > 0 || e === ignore) continue
    const s = e.scale
    // Visual centre is the visor. Ears, propellers and gloves are deliberately
    // ignored for critical hits, so aiming at the moving body is predictable.
    const b = sphereRay(src, dir, e.x, e.y, e.z, e.r * 1.097 + rad)
    const a = sphereRay(src, dir, e.x, e.y + s * 0.29, e.z, e.r * 0.727 + rad * 0.45)
    const top = sphereRay(src, dir, e.x, e.y + s * 0.826, e.z, e.r * 0.78 + rad)
    const feet = sphereRay(src, dir, e.x, e.y - s * 0.786, e.z, e.r * 0.774 + rad)
    let d = Math.min(b, top, feet)
    if (d < best) {
      best = d
      victim = e
      critical = a < Infinity && a <= d + e.r * 1.41
    }
  }
  return { d: best, victim, critical, point: src.clone().addScaledVector(dir, best) }
}
// Visibility graphs expanded by an enemy's radius. Search only when a straight
// pursuit would clip cover, and cache the detour until it needs updating.
const graphs = new Map()
function canWalk(a, b, r) {
  let dx = b.x - a.x || 1e-9,
    dz = b.z - a.z || 1e-9
  for (const o of current.navBlocks) {
    let l = (o.l - r - a.x) / dx,
      h = (o.r + r - a.x) / dx,
      m = (o.b - r - a.z) / dz,
      n = (o.f + r - a.z) / dz
    if (Math.max(0, Math.min(l, h), Math.min(m, n)) + 0.0001 < Math.min(1, Math.max(l, h), Math.max(m, n)))
      return false
  }
  return true
}
function graphFor(r) {
  if (graphs.has(r)) return graphs.get(r)
  const nodes = []
  for (const o of current.navBlocks)
    for (const x of [o.l - r - 0.09, o.r + r + 0.09])
      for (const z of [o.b - r - 0.09, o.f + r + 0.09]) {
        if (
          Math.abs(x) > BX - 0.09 - r ||
          Math.abs(z) > BZ - 0.09 - r ||
          current.navBlocks.some((b) => nearBox(x, z, r + 0.02, b))
        )
          continue
        nodes.push({ x, z, edges: [] })
      }
  for (let i = 0; i < nodes.length; i++)
    for (let j = 0; j < i; j++)
      if (canWalk(nodes[i], nodes[j], r)) {
        const d = distance(nodes[i], nodes[j])
        nodes[i].edges.push([j, d])
        nodes[j].edges.push([i, d])
      }
  graphs.set(r, nodes)
  return nodes
}
function route(src, dest, r) {
  let goal = { x: clamp(dest.x, -BX + 0.1 + r, BX - 0.1 - r), z: clamp(dest.z, -BZ + 0.1 + r, BZ - 0.1 - r) }
  for (const o of current.navBlocks) separate(goal, o, r + 0.051)
  if (canWalk(src, goal, r - 0.012)) return null
  const graph = graphFor(r),
    n = graph.length,
    dist = new Float32Array(n).fill(Infinity),
    used = new Uint8Array(n)
  let first = new Int16Array(n),
    best = Infinity,
    result = null
  for (let i = 0; i < n; i++)
    if (canWalk(src, graph[i], r - 0.015)) {
      dist[i] = distance(src, graph[i])
      first[i] = i
    }
  for (let k = 0; k < n; k++) {
    let i = -1,
      d = best
    for (let j = 0; j < n; j++)
      if (!used[j] && dist[j] < d) {
        d = dist[j]
        i = j
      }
    if (i === -1) break
    used[i] = 1
    const a = graph[i],
      len = d + distance(a, goal)
    if (len < best && canWalk(a, goal, r)) {
      best = len
      result = graph[first[i]]
    }
    for (const [j, edge] of a.edges)
      if (d + edge < dist[j]) {
        dist[j] = d + edge
        first[j] = first[i]
      }
  }
  // A large unit may not fit a small recess. Approach the last accessible corner.
  if (!result) {
    let gap = distance(src, goal) - 0.45
    for (let i = 0; i < n; i++)
      if (used[i]) {
        const d = distance(graph[i], goal)
        if (d < gap) {
          gap = d
          result = graph[first[i]]
        }
      }
  }
  return result
}
function separate(e, o, r) {
  if (!nearBox(e.x, e.z, r, o)) return
  const a = e.x - o.l + r,
    b = o.r - e.x + r,
    c = e.z - o.b + r,
    d = o.f - e.z + r
  const m = Math.min(a, b, c, d)
  if (m === a) e.x = o.l - r
  else if (m === b) e.x = o.r + r
  else if (m === c) e.z = o.b - r
  else e.z = o.f + r
}
function walk(e, dx, dz, r, foot, isBot) {
  const oldX = e.x,
    oldZ = e.z
  e.x = clamp(e.x + dx, -BX + r, BX - r)
  e.z = clamp(e.z + dz, -BZ + r, BZ - r)
  if (!isBot && terrain(e.x, e.z) > foot + 0.252) {
    if (Math.abs(oldX) <= DECK) e.x = oldX
    else e.z = oldZ
  }
  for (let i = 0; i < 2; i++)
    for (const o of isBot ? current.navBlocks : blocks) if (foot < o.h - 0.035) separate(e, o, r)
  e.x = clamp(e.x, -BX + r, BX - r)
  e.z = clamp(e.z, -BZ + r, BZ - r)
  return hypot(e.x - oldX, e.z - oldZ)
}
function ground(x, z, r, feet) {
  let h = terrain(x, z)
  for (const o of blocks) if (o.h <= feet + 0.18 && nearBox(x, z, r * 0.89, o)) h = Math.max(h, o.h)
  return h
}
// Aircraft start rising before a high wall or ramp reaches the hull.
// A minimum clearance also handles knockback across a platform edge.
function flightHeight(e, oscillation, dt) {
  const deck = terrain(e.x, e.z)
  let ideal = e.height + oscillation + deck,
    minimum = deck + 1.04
  function lift(edge, height) {
    const gap = edge - e.r
    const altitude = height + 1.187
    if (gap <= 0) minimum = Math.max(minimum, altitude)
    const follow = clamp(1 - gap / 2.62, 0, 1)
    ideal = Math.max(ideal, e.height + oscillation + (altitude + 0.286 - e.height - oscillation) * follow)
  }
  if (Math.abs(e.x) > DECK - 3.7) {
    const h = terrain(DECK + 1, e.z)
    if (h > 0) lift(DECK - Math.abs(e.x), h)
  }
  for (const o of blocks) {
    if (o.h < 1.33 || !nearBox(e.x, e.z, 3.7, o)) continue
    lift(Math.max(o.l - e.x, e.x - o.r, o.b - e.z, e.z - o.f), o.h)
  }
  if (current.index === 0 && Math.abs(e.x) > BX - 7.5)
    lift(Math.max(BX - 3.76 - Math.abs(e.x), Math.abs(e.z + 0.75 * Math.sign(e.x)) - 2.43), 6.13)
  return dt === 0 ? Math.max(minimum, ideal) : Math.max(minimum, damp(e.y, ideal, 7.69, dt))
}

// Keep one pursuer on the direct route. In crowded fights the other
// ground units intercept from an open side and regroup for the last leap.
function flankingGoal(game, e, d) {
  const p = game.player
  if (e.type !== 0 || game.wave < 2 || !game.settings.level || d < 5.87 || d > 23.8) return null
  const crowded = game.mobs.some(
    (other) =>
      other.type === 0 && !other.dead && other.wait <= 0 && other.id < e.id && distance(other, e) < 7.4
  )
  if (!crowded) return null
  const lead = game.settings.level === 2 ? 0.571 : 0.253
  const px = p.x + clamp(lead * p.vx, -3, 3),
    pz = p.z + clamp(lead * p.vz, -3, 3)
  const gap = (game.settings.level === 2 ? 4.36 : 3.41) * clamp((d - 4) / 6, 0, 1)
  for (const side of [e.left, -e.left]) {
    const aim = {
      x: clamp(px + ((p.z - e.z) * side * gap) / d, -BX + 1.2, BX - 1.2),
      z: clamp(pz - ((p.x - e.x) * side * gap) / d, -BZ + 1.2, BZ - 1.2),
    }
    if (distance(e, aim) < 2.2 || !canWalk(aim, p, Math.min(e.r, 0.473))) continue
    if (!current.navBlocks.some((o) => nearBox(aim.x, aim.z, e.r + 0.084, o))) return aim
  }
  return null
}
export class Match {
  constructor(settings, emit) {
    graphs.clear()
    this.map = Number.isInteger(settings.map) && campaigns[settings.map] ? settings.map : current.index
    if (current.index !== this.map) selectLayout(this.map)
    this.campaign = campaigns[this.map]
    this.settings = settings
    this.emit = emit
    this.diff = levels[settings.level]
    this.time = 0
    this.id = 0
    this.score = 0
    this.medals = 0
    this.kills = 0
    this.combo = 0
    this.maxCombo = 0
    this.comboLeft = 0
    this.shots = 0
    this.hits = 0
    this.passed = 0
    this.healthLost = 0
    this.reach = 1
    this.aimZoom = 0
    this.capacity = arsenal.map((w) => w.mag)
    this.revives = this.diff.revives
    this.usedRevives = 0
    this.loadout = []
    this.perks = Object.fromEntries([...upgrades, ...cores].map((u) => [u.id, 0]))
    this.player = {
      x: 0,
      y: 0,
      z: 11.35,
      yaw: 0,
      pitch: -0.065,
      vx: 0,
      vz: 0,
      vy: 0,
      hp: 100,
      maxHp: 100,
      shield: 0,
      gateCD: 0,
      onGate: false,
      gun: 0,
      ammo: [...this.capacity],
      fire: 0,
      reload: 0,
      reloadTime: 1,
      switch: 0,
      next: 0,
      grounded: true,
      air: false,
      jumpBuffer: 0,
      coyote: 0.1,
      dash: 0,
      dashX: 0,
      dashZ: 0,
      charges: 2,
      dashCD: 0,
      iframe: 0,
      injury: 0,
      zoom: false,
      energy: 0,
      cooldowns: { sprint: 0, rapid: 0 },
      boost: 0,
      burst: 0,
      step: 0,
      bob: 0,
    }
    this.mobs = []
    this.projectiles = []
    this.rings = []
    this.items = pads.map(([x, z]) => ({ x, z, y: 0.92, cd: 0, id: this.id++ }))
    this.startWave(0)
  }
  get boss() {
    return this.mobs.find((m) => m.type === 3 && !m.dead)
  }
  get power() {
    return 1 + 0.25 * this.perks.power
  }
  get sprinting() {
    return this.player.cooldowns.sprint > skills.sprint.cooldown - skills.sprint.duration
  }
  get rapid() {
    return this.player.cooldowns.rapid > skills.rapid.cooldown - skills.rapid.duration
  }
  get dashTime() {
    return 2.12 * Math.pow(0.7, this.perks.dash)
  }
  get wave() {
    return this.waveIndex + 1
  }
  get nextStage() {
    return this.finalWave ? undefined : this.wave + 1
  }
  get finalWave() {
    return this.wave === stageCount
  }
  origin() {
    let p = this.player
    return at(p, 1.61 + p.bob)
  }
  setPerspective(view) {
    if (view === this.settings.view) return
    const before = this.target()
    this.settings.view = view
    this.reach = 1
    if (!before.victim || this.target().victim === before.victim) return
    // Retain the point the player was already sighting at close range.
    // No target search or tracking when turning or during normal play.
    const p = this.player,
      { yaw, pitch } = p
    const distance = Math.max(1, before.d)
    for (let i = 0; i < 5; i++) {
      const { position, dir, distance: arm } = this.camera()
      const delta = before.point.clone().sub(position).normalize()
      const turn = Math.atan2(-delta.x, -delta.z) - Math.atan2(-dir.x, -dir.z)
      const rise = Math.asin(clamp(delta.y, -1, 1)) - Math.asin(clamp(dir.y, -1, 1))
      const factor = Math.min(2.92, 1 + arm / distance)
      p.yaw = clamp(p.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)) * factor, yaw - 0.435, yaw + 0.435)
      p.pitch = clamp(p.pitch + rise * factor, Math.max(-1.32, pitch - 0.34), Math.min(1.29, pitch + 0.34))
      if (this.target().victim === before.victim) return
    }
    p.yaw = yaw
    p.pitch = pitch
  }
  camera() {
    return cameraPose(this.origin(), this.player, this.settings.view, this.aimZoom, this.reach)
  }
  // Aim through the screen centre, then test line of fire from the player.
  // A clear view over a wall never lets the gun shoot through it.
  aimSolution(pose = this.camera()) {
    const src = this.origin()
    if (!this.settings.view || pose.distance < 0.01) return { src, dir: pose.forward, look: null }
    const ahead = this.mobs.filter(
      (e) =>
        (e.x - src.x) * pose.forward.x + (e.y - src.y) * pose.forward.y + (e.z - src.z) * pose.forward.z > 0
    )
    const look = bestHit(pose.position, pose.dir, ahead, 0, 70 + pose.distance)
    const offset = look.point.clone().sub(src)
    if (offset.dot(pose.forward) < 0.12) return { src, dir: pose.forward, look: null }
    return { src, dir: offset.normalize(), look }
  }
  facing() {
    return this.aimSolution().dir
  }
  target(pose) {
    const { src, dir, look } = this.aimSolution(pose)
    const hit = bestHit(src, dir, this.mobs, 0, 70)
    hit.blocked = !!(look && !hit.victim && hit.d + 0.2 < src.distanceTo(look.point))
    return hit
  }
  startWave(index) {
    const stage = this.campaign.waves[index]
    if (!stage) return
    this.waveIndex = index
    this.trial = startTrial(this)
    this.spring = springState(this.map)
    this.phase = 'battle'
    this.queue = [...stage[this.settings.level]].map(Number)
    this.total = this.queue.length
    this.down = 0
    this.spawnCD = 0.15
    this.lull = -1
    this.waveTime = 0
    this.comboLeft = 0
    this.combo = 0
    this.bossStage = 0
    this.guard = null
    this.player.ammo = [...this.capacity]
    this.player.goldAmmo = arsenal.map(() => 0)
    this.player.loadTapped = false
    this.player.reload = this.player.fire = this.player.switch = 0
    this.player.jumpBuffer = this.player.dash = 0
    this.player.zoom = false
    this.aimZoom = 0
    this.reach = 1
    this.player.charges = 2
    this.player.dashCD = 0
    this.player.iframe = 1.2
    this.player.gateCD = 0
    this.player.droneCD = 0.6
    this.arcCD = 0
    this.player.boost = 0
    this.player.cooldowns.sprint = this.player.cooldowns.rapid = 0
    this.checkpoint = {
      score: this.score,
      kills: this.kills,
      maxCombo: this.maxCombo,
      shots: this.shots,
      hits: this.hits,
      passed: this.passed,
      energy: this.player.energy,
      medals: this.medals,
      shield: this.player.shield,
    }

    this.emit('wave', { n: this.wave, boss: this.finalWave, campaign: this.campaign })
  }
  retryWave() {
    if (this.phase !== 'lost' || this.revives < 1) return
    this.revives--
    this.usedRevives++
    const { energy, shield, ...stats } = this.checkpoint
    Object.assign(this, stats)
    this.mobs = []
    this.rings = []
    this.projectiles = []
    for (const i of this.items) i.cd = 0
    const p = this.player
    Object.assign(p, {
      x: 0,
      y: 0,
      z: 11.35,
      yaw: 0,
      pitch: -0.065,
      vx: 0,
      vy: 0,
      vz: 0,
      grounded: true,
      hp: p.maxHp,
      dash: 0,
      bob: 0,
      air: false,
      jumpBuffer: 0,
      injury: 0,
      energy,
      shield,
      onGate: false,
      spring: false,
      zoom: false,
      boost: 0,
    })
    this.startWave(this.waveIndex)
  }
  choices() {
    if (this.wave === 3) return cores.slice()
    const candidates = upgrades.filter((u) => this.perks[u.id] < u.limit),
      deck = []
    // Every stop offers a way to boost damage and a way to stay alive.
    // The wildcard can be a new ability or another rank of an existing one.
    const draw = (ids) => {
      const pool = ids ? candidates.filter((x) => ids.includes(x.id)) : candidates
      if (!pool.length) return
      const u = pick(pool)
      candidates.splice(candidates.indexOf(u), 1)
      deck.push(u)
    }
    draw(['fast', 'power', 'quake', 'blast'])
    draw(['dash', 'jump', 'heal', 'heart'])
    while (deck.length < 3 && candidates.length) draw()
    return deck.length
      ? deck
      : [{ id: 'repair', name: '全套维修', desc: '恢复所有生命并充满大招', icon: 'heart' }]
  }
  upgrade(u) {
    if (this.phase !== 'upgrade' || this.finalWave) return
    let p = this.player
    if (u.id === 'repair') {
      p.hp = p.maxHp
      p.energy = 100
    } else {
      this.perks[u.id]++
      if (u.id === 'heart') {
        p.maxHp += 35
        p.hp = p.maxHp
      }
      if (u.id === 'drop') this.capacity = arsenal.map((w) => Math.round(w.mag * (1 + 0.4 * this.perks.drop)))
    }
    this.loadout.push(u)
    this.emit('perk', { name: u.name })
    this.startWave(this.waveIndex + 1)
  }
  spawn(type, spot = null) {
    const def = this.campaign.enemies[type],
      p = this.player
    if (!spot) {
      let options = spawnSpots.filter(
        ([x, z]) =>
          hypot(x - p.x, z - p.z) > 8.9 &&
          !this.mobs.some((m) => hypot(x - m.x, z - m.z) < 3) &&
          !current.navBlocks.some((o) => nearBox(x, z, def.r + 0.03, o))
      )
      if (!options.length)
        options = spawnSpots.filter(
          ([x, z]) =>
            hypot(x - p.x, z - p.z) > 7 && !current.navBlocks.some((o) => nearBox(x, z, def.r + 0.03, o))
        )
      // Keep reinforcements in the fight even when the player is in a far corner.
      const close = options.filter(
        ([x, z]) => hypot(x - p.x, z - p.z) < (this.wave === 4 && this.trial && !this.trial.target ? 18 : 24)
      )
      if (close.length) options = close
      let ahead = options.filter(([x, z]) => -(x - p.x) * Math.sin(p.yaw) - (z - p.z) * Math.cos(p.yaw) > 3)
      spot = pick(
        (this.down === 0 || Math.random() < 0.45) && ahead.length
          ? ahead
          : options.length
            ? options
            : spawnSpots
      )
    }
    let [x, z] = spot
    const hp = Math.round(def.hp * this.diff.health)
    let e = {
      ...def,
      map: this.map,
      type,
      id: this.id++,
      maxHp: hp,
      hp,
      x,
      z,
      y: def.height + terrain(x, z),
      sx: x,
      sz: z,
      phase: rand(0, TAU),
      age: 0,
      wait: type === 3 ? 1.54 : 0.86,
      vx: 0,
      vz: 0,
      flash: 0,
      stun: 0,
      wind: 0,
      charge: 0,
      act: '',
      pattern: 0,
      yaw: 0,
      cd: rand(0.72, 1.62),
      pathCD: 0,
      waypoint: null,
      left: Math.random() < 0.5 ? -1 : 1,
      hitCD: 0,
      sign: 1,
      dead: false,
      visible: 0,
    }
    if (type === 3) {
      e.cd = 0.418
      e.pattern = 0
    }
    if (type !== 1) for (let o of current.navBlocks) separate(e, o, e.r + 0.01)
    if (type === 1) e.y = flightHeight(e, 0, 0)
    markElite(this, e)
    this.mobs.push(e)
    return e
  }
  get guarding() {
    return !!(this.guard && this.guard.wait <= 0 && !this.guard.dead)
  }
  get protection() {
    return this.guarding ? (this.settings.level === 2 ? 0.68 : 0.5) : 0
  }
  summonGuard(boss) {
    const p = this.player,
      angle = Math.atan2(p.x - boss.x, p.z - boss.z)
    // Spawn on a visible flank. Near the boundary pick the roomier side.
    let spot,
      sign = 1,
      best = -Infinity
    for (const side of [-1, 1]) {
      const a = angle + side * 1.229
      const x = clamp(boss.x + 5.91 * Math.sin(a), -BX + 2.1, BX - 2.1)
      const z = clamp(boss.z + 5.91 * Math.cos(a), -BZ + 2.13, BZ - 2.13)
      const candidate = new V(x, 3.594 + terrain(x, z), z)
      const room =
        Math.min(distance(candidate, boss), distance(candidate, p)) +
        (visible(this.origin(), candidate) ? 4 : 0)
      if (room > best) {
        spot = [x, z]
        sign = side
        best = room
      }
    }
    const helper = (this.guard = this.spawn(1, spot))
    helper.guard = true
    helper.guardSide = sign
    helper.guardLeft = this.settings.level === 2 ? 11 : 8
    helper.maxHp = helper.hp = Math.round(helper.maxHp * (this.settings.level === 2 ? 2.54 : 1.95))
    helper.height += 0.51
    helper.y = flightHeight(helper, 0, 0)
    helper.reward += 180
    helper.visible = Infinity
    helper.wait = 0.528
    helper.cd = 1.659
    helper.speed *= 1.27
    return helper
  }
  endGuard(hit, silent = false) {
    const guard = this.guard
    if (!guard) return
    this.guard = null
    guard.guard = false
    if (!guard.dead) {
      guard.height -= 0.51
      guard.visible = 2
    }
    if (!silent) this.emit('guardEnd', { hit, point: at(guard) })
  }
  director(dt) {
    this.waveTime += dt
    this.spawnCD -= dt
    let live = this.mobs.filter((m) => !m.dead).length
    if (this.finalWave && this.boss) {
      let e = this.boss
      const frac = e.hp / e.maxHp
      if (this.guarding) {
        this.guard.guardLeft -= dt
        if (this.guard.guardLeft <= 0) this.endGuard(false)
      }
      if (this.bossStage < phases.length && frac < phases[this.bossStage]) {
        this.bossStage++
        let team = [...this.campaign.supports[this.bossStage - 1]]
        if (this.settings.level === 0) team = [0, 1]
        if (this.settings.level === 2) team.push(2, 1)
        this.total += team.length
        const guardIndex = team.indexOf(1)
        const link = this.bossStage <= this.settings.level && guardIndex !== -1 && live < this.diff.spawnLimit
        if (link) {
          this.endGuard(false, true)
          team.splice(guardIndex, 1)
          this.summonGuard(e)
          live++
        }
        this.queue.push(...team)
        this.emit('rage', { stage: this.bossStage, link })
      }
    }
    if (
      this.queue.length &&
      this.spawnCD <= 0 &&
      live < Math.min(this.diff.spawnLimit, 4 + this.wave + this.settings.level)
    ) {
      const first = this.total === this.queue.length
      const count = Math.min(
        this.diff.spawnLimit - live,
        this.queue.length,
        first && !this.finalWave ? 3 : Math.random() < 0.48 ? 2 : 1
      )
      for (let i = 0; i < count; i++) {
        let type = this.queue.shift()
        let point =
          type === 3
            ? [0, this.player.z > 0 ? -6.1 : 6.1]
            : first && this.wave === 1
              ? current.first[i]
              : null
        const m = this.spawn(type, point)
        m.wait += i * 0.19
        if (this.wave === 1 && i === 0 && first) m.wait = 0.34
      }
      this.spawnCD = (first ? 3.2 : Math.max(0.83, rand(1.65, 2.65) - 0.13 * this.wave)) * this.diff.pace
      return
    }
    if (!this.queue.length && live === 0) {
      if (this.lull < 0) {
        this.lull = 1.32
        this.passed++
        this.projectiles.length = this.rings.length = 0
        this.emit('clear', { wave: this.wave })
        this.score += Math.round(this.diff.score * (250 + this.wave * 50))
        const p = this.player
        p.iframe = 1.9
        p.boost = 0
      } else {
        this.lull -= dt
        if (this.lull <= 0) {
          let p = this.player
          p.hp = Math.min(p.hp + this.diff.heal, p.maxHp)
          this.phase = this.finalWave ? 'won' : 'upgrade'
          this.emit('result', { state: this.phase })
        }
      }
    }
  }
  hurt(damage, x, z) {
    let p = this.player
    if (p.iframe > 0 || p.dash > 0 || p.boost > 0 || p.hp <= 0 || this.phase !== 'battle' || this.lull >= 0)
      return false
    const hit = Math.ceil(damage * this.diff.power)
    const absorbed = Math.min(p.shield, hit)
    p.shield -= absorbed
    p.hp = Math.max(0, p.hp - (hit - absorbed))
    this.healthLost += hit - absorbed
    p.injury = 0.5
    p.iframe = 0.53
    this.emit('hurt', { x, z, amount: hit - absorbed, absorbed })
    if (p.hp <= 0) {
      this.phase = 'lost'
      this.emit('result', { state: 'lost' })
    }
    return true
  }
  heal(value) {
    const p = this.player,
      plus = Math.min(p.maxHp - p.hp, value)
    if (plus <= 0) return
    p.hp += plus
    this.emit('heal', { amount: plus })
  }
  damage(e, value, crit, dir, impact, kick = 1, bonus = true) {
    if (e.dead || e.wait > 0) return false
    const p = this.player,
      reduction = e.type === 3 ? this.protection : 0,
      hit = Math.round(value * (crit ? 1.55 : 1) * this.power * (e.frost > 0 ? 1.2 : 1) * (1 - reduction))
    if (p.boost <= 0)
      p.energy = Math.min(
        100,
        p.energy + Math.min(e.hp, hit) * (e.type === 3 ? 0.039 : 0.103) * (1 + this.perks.blast * 0.5)
      )
    e.hp -= hit
    if (this.perks.frost) e.frost = 1.8
    e.flash = 0.105
    e.visible = e.guard || e.elite ? Infinity : 2.42
    let force = e.type === 3 ? 0.19 : e.type === 2 ? 0.54 : 1
    if (dir) {
      e.vx += dir.x * kick * force
      e.vz += dir.z * kick * force
    }
    this.emit('damage', { e, hit, crit, point: impact || at(e), kill: e.hp <= 0 })
    const killed = e.hp <= 0
    if (!killed) return true
    e.dead = true
    if (e.guard) this.endGuard(true)
    this.kills++
    this.down++
    this.combo = this.comboLeft > 0 ? this.combo + 1 : 1
    this.comboLeft = 3.07
    this.maxCombo = Math.max(this.maxCombo, this.combo)
    const gain = Math.round(
      e.reward * (1 + Math.min(10, this.combo - 1) * 0.14) * this.diff.score * (crit ? 1.2 : 1)
    )
    this.score += gain
    if (this.perks.heal) this.heal(this.perks.heal * 5)
    this.emit('defeat', { e, gain, point: at(e) })
    if (e.type === 3) {
      this.guard = null
      this.queue.length = 0
      this.projectiles.length = 0
      this.rings.length = 0
      for (const a of this.mobs)
        if (!a.dead) {
          a.dead = true
          this.emit('defeat', { e: a, gain: 0, point: at(a) })
        }
    } else if (this.perks.quake && bonus) {
      this.explode(at(e), 55 * this.perks.quake, 4.4, null, false)
    }
    return true
  }
  explode(pos, power, radius, main = null, bonus = true) {
    this.emit('explode', { point: pos, radius, weak: !bonus })
    for (const e of this.mobs) {
      if (e.dead || e.wait > 0) continue
      const dir = at(e).sub(pos),
        len = dir.length(),
        d = Math.max(0, len - e.r)
      if (e !== main && (d > radius || !visible(pos, at(e)))) continue
      const value = e === main ? power * 1.26 : power * (1 - 0.68 * clamp(d / radius, 0, 1))
      this.damage(e, value, false, dir.normalize(), at(e), 6, bonus)
    }
  }
  // Electric discharges come from direct weapon impacts only, never
  // from other arcs, defeat explosions or automatic ultimate projectiles.
  zap(source) {
    if (!this.perks.arc || this.arcCD > 0 || !source) return
    const touched = new Set([source])
    for (let i = 0; i < 2; i++) {
      const start = at(source)
      let target = null,
        range = 10.8
      for (const e of this.mobs) {
        if (touched.has(e) || e.dead || e.wait > 0) continue
        const d = start.distanceTo(at(e))
        if (d < range && visible(start, at(e))) {
          target = e
          range = d
        }
      }
      if (!target) break
      this.arcCD = 0.29
      touched.add(target)
      this.emit('arc', { start, end: at(target) })
      this.damage(target, 38, false, null, at(target), 0, false)
      source = target
    }
  }
  dronePosition() {
    const p = this.player,
      off = 0.91 + Math.sin(this.time * 2.61) * 0.089
    const from = this.origin()
    const delta = new V(
      -Math.cos(p.yaw) * off,
      0.774 + 0.131 * Math.cos(this.time * 4.54),
      Math.sin(p.yaw) * off
    )
    const length = delta.length()
    delta.normalize()
    return from.addScaledVector(delta, Math.max(0, scenery(from, delta, length + 0.21) - 0.21))
  }
  updateCore(dt) {
    this.arcCD = Math.max(0, this.arcCD - dt)
    const p = this.player
    if (!this.perks.drone || this.lull >= 0) return
    p.droneCD -= dt
    if (p.droneCD > 0) return
    p.droneCD = 0.083
    const src = this.dronePosition()
    let target = null,
      length = 23
    for (const e of this.mobs) {
      if (e.dead || e.wait > 0) continue
      const d = src.distanceTo(at(e))
      if (d < length && visible(src, at(e))) {
        target = e
        length = d
      }
    }
    if (target) {
      p.droneCD = 0.8
      this.emit('drone', { start: src, end: at(target) })
      this.damage(target, 29, false, null, at(target), 0)
    }
  }
  // Only explicit reload input can claim the gold sector. Empty magazines
  // and held fire start normal reloads but cannot automatically claim one.
  tapReload() {
    const p = this.player
    if (this.phase !== 'battle' || this.lull >= 0 || p.hp <= 0) return false
    if (p.reload <= 0) {
      this.reload()
      return false
    }
    const { ready } = loadWindow(p)
    p.loadTapped = true
    if (!ready) return false
    const id = p.gun
    p.goldAmmo[id] = quickLoad.rounds[id]
    p.ammo[id] = this.capacity[id]
    p.reload = 0
    this.emit('precision', { id, count: p.goldAmmo[id] })
    return true
  }
  reload() {
    const p = this.player
    if (p.reload > 0 || p.switch > 0 || p.ammo[p.gun] >= this.capacity[p.gun] || p.boost > 0) return
    p.loadTapped = false
    p.reload = p.reloadTime = arsenal[p.gun].reload / (1 + 0.2 * this.perks.drop)
    this.emit('reload', { duration: p.reload })
  }
  swap(index) {
    const p = this.player
    if (index < 0 || index > 2 || p.switch > 0 || p.gun === index) return
    p.next = index
    p.switch = 0.32
    p.reload = 0
    this.emit('swap', {})
  }
  dash(input) {
    let p = this.player
    if (p.charges <= 0 || p.dash > 0) return
    let f = input.forward,
      s = input.side,
      len = hypot(f, s)
    if (len < 0.2) {
      f = 1
      s = 0
      len = 1
    }
    p.dashX = (-Math.sin(p.yaw) * f + Math.cos(p.yaw) * s) / len
    p.dashZ = (-Math.cos(p.yaw) * f - Math.sin(p.yaw) * s) / len
    p.dash = 0.184
    p.iframe = Math.max(p.iframe, 0.32)
    if (p.charges === 2) p.dashCD = this.dashTime
    p.charges--
    this.emit('dash', {})
  }
  useSkill(id) {
    const p = this.player,
      spec = skills[id]
    if (!spec || this.phase !== 'battle' || this.lull >= 0 || p.hp <= 0 || p.cooldowns[id] !== 0) return false
    p.cooldowns[id] = spec.cooldown
    if (id === 'rapid') {
      // A tactical refill can also rescue an already empty gun mid-reload.
      p.reload = 0
      p.ammo[p.gun] = this.capacity[p.gun]
      p.fire /= 1 + spec.percent / 100
    }
    this.emit('skill', { id })
    return true
  }
  ultimate() {
    const p = this.player
    if (p.energy < 99.99 || p.boost > 0 || this.lull >= 0) return
    p.boost = 4.2 + this.perks.blast
    p.energy = 0
    p.reload = 0
    p.burst = 0
    p.ammo = [...this.capacity]
    this.emit('ultimate', {})
  }
  fire(carry = 0) {
    const p = this.player,
      id = p.gun,
      w = arsenal[id]
    if (this.phase !== 'battle' || this.lull >= 0 || p.fire > 0 || p.switch > 0 || p.reload > 0) return
    if (p.ammo[id] === 0) {
      this.reload()
      return
    }
    const { src, dir: straight } = this.aimSolution()
    const yaw = this.settings.view ? Math.atan2(-straight.x, -straight.z) : p.yaw
    const pitch = this.settings.view ? Math.asin(clamp(straight.y, -1, 1)) : p.pitch
    if (p.boost <= 0) p.ammo[id]--
    const charged = p.goldAmmo[id] > 0
    const strength = w.damage * (charged ? quickLoad.multiplier : 1)
    if (charged) p.goldAmmo[id]--
    p.fire =
      w.period /
        (1 + 0.23 * this.perks.fast + (p.boost > 0 ? 0.27 : 0)) /
        (this.rapid ? 1 + skills.rapid.percent / 100 : 1) -
      carry
    this.emit('shoot', { id, charged, amount: w.kick })
    this.shots += w.count
    const shots = new Map()
    for (let j = 0; j < w.count; j++) {
      const a = (j / w.count) * TAU + rand(-0.33, 0.33)
      const r =
        w.spread *
        (p.zoom ? 0.48 : 1) *
        (w.count > 1
          ? j === 0
            ? 0
            : rand(0.52, 1)
          : Math.random() * (0.24 + 0.48 * Math.min(1, hypot(p.vx, p.vz) / 7)))
      const dir = r ? front(yaw + Math.cos(a) * r, pitch + Math.sin(a) * r) : straight
      if (id === 2) {
        this.projectiles.push({
          x: src.x,
          y: src.y,
          z: src.z,
          dir: dir.clone(),
          speed: w.speed,
          life: 1.98,
          r: 0.285,
          friendly: true,
          orb: true,
          damage: strength,
          color: charged ? 0xffd424 : w.colorN,
          id: this.id++,
          age: 0,
        })
        continue
      }
      let hit = bestHit(src, dir, this.mobs, 0.037)
      this.emit('trace', { src, to: hit.point, id, charged, miss: !hit.victim, far: hit.d > 55 })
      if (hit.victim) {
        this.hits++
        let info = shots.get(hit.victim) || { count: 0, crit: 0, point: hit.point, dir }
        info.count++
        info.crit += hit.critical ? 1 : 0
        shots.set(hit.victim, info)
      }
    }
    for (const [e, h] of shots) {
      const scale = id === 1 ? clamp(1 - (distance(e, p) - 7) * 0.045, 0.43, 1) : 1
      this.damage(
        e,
        strength * h.count * scale,
        h.crit >= h.count * 0.52,
        h.dir,
        h.point,
        id === 1 ? Math.min(8, h.count * 1.38) : 1.77
      )
    }
    if (shots.size) this.zap(shots.keys().next().value)
    if (!p.ammo[id]) this.reload()
  }

  movePlayer(dt, input) {
    const p = this.player
    // Preserve sub-tick time on held fire, so rapid fire and weapon
    // upgrades are accurate even when the shot period isn't a whole tick.
    const carry = p.fire > 0 && input.fire ? Math.max(0, dt - p.fire) : 0
    for (const k of ['fire', 'iframe', 'injury', 'jumpBuffer', 'coyote']) p[k] = Math.max(0, p[k] - dt)
    for (const id of ['sprint', 'rapid']) {
      const left = p.cooldowns[id]
      if (left <= 0) continue
      const next = left - dt
      const boundary = skills[id].cooldown - skills[id].duration
      p.cooldowns[id] = next < EPS ? 0 : Math.abs(next - boundary) < EPS ? boundary : next
      if (!p.cooldowns[id] && this.lull < 0) this.emit('skillReady', { id })
    }
    if (p.reload > 0) {
      p.reload = Math.max(0, p.reload - dt)
      if (p.reload === 0) {
        p.ammo[p.gun] = this.capacity[p.gun]
        this.emit('loaded', {})
      }
    }
    if (p.switch > 0) {
      p.switch = Math.max(0, p.switch - dt)
      if (p.switch < 0.16) p.gun = p.next
    }
    if (p.boost > 0) {
      p.boost = Math.max(0, p.boost - dt)
      p.burst -= dt
      if (p.burst <= 0) {
        let targets = this.mobs
          .filter((e) => !e.dead && e.wait <= 0)
          .sort((a, b) => distance(a, p) - distance(b, p))
        if (targets.length) {
          let e = pick(targets.slice(0, 3)),
            s = this.origin()
          const dir = at(e).sub(s).normalize()
          this.projectiles.push({
            x: s.x,
            y: s.y - 0.16,
            z: s.z,
            dir,
            speed: 31,
            life: 1.74,
            r: 0.186,
            friendly: true,
            target: e,
            damage: 32,
            color: 0x36ffe4,
            id: this.id++,
            age: 0,
            orb: false,
          })
          p.burst = 0.202
        }
      }
      if (p.boost === 0) p.iframe = Math.max(p.iframe, 0.7)
    }
    if (p.charges < 2) {
      p.dashCD -= dt
      if (p.dashCD <= 0) {
        p.charges++
        p.dashCD = p.charges === 2 ? 0 : this.dashTime
      }
    }
    const yaw = p.yaw
    const f = input.forward,
      s = input.side,
      len = Math.max(1, hypot(f, s))
    const stride = this.sprinting ? 1 + skills.sprint.percent / 100 : 1
    let walkSpeed = (6.9 * stride * (1 + 0.12 * this.perks.dash) * (input.zoom ? 0.71 : 1)) / len,
      accel = p.grounded ? 17 : 8
    p.vx = damp(p.vx, (Math.cos(yaw) * s - Math.sin(yaw) * f) * walkSpeed, accel, dt)
    p.vz = damp(p.vz, (-Math.sin(yaw) * s - Math.cos(yaw) * f) * walkSpeed, accel, dt)
    p.dash = Math.max(0, p.dash - dt)
    let moved = walk(
      p,
      (p.dash > 0 ? p.dashX * 25 : p.vx) * dt,
      (p.dash > 0 ? p.dashZ * 25 : p.vz) * dt,
      0.386,
      p.y,
      false
    )
    let base = ground(p.x, p.z, 0.386, p.y)
    if (p.grounded && base < p.y - 0.22) {
      p.grounded = false
      p.coyote = 0.116
    }
    if (p.jumpBuffer > 0 && (p.grounded || p.coyote > 0 || (this.perks.jump && !p.air))) {
      p.air = !(p.grounded || p.coyote > 0)
      p.vy = p.air ? 8.21 : 8.47
      p.jumpBuffer = p.coyote = 0
      p.grounded = false
      this.emit('jump', {})
    }
    if (!p.grounded) {
      p.vy -= 19.1 * dt
      p.y += p.vy * dt
      if (p.y <= base + 0.001 && p.vy <= 0) {
        if (p.vy < -4.5) this.emit('land', {})
        if (p.air && this.perks.jump) this.explode(at(p, 0.34), 58, 3.8, null, false)
        p.air = false
        p.grounded = true
        p.y = base
        p.vy = 0
        landTrick(this)
      }
    } else p.y = base
    const onSpring = springs.some(([x, z]) => hypot(p.x - x, p.z - z) < 1.197)
    if (p.grounded && onSpring && !p.spring && p.y < 0.24) {
      p.vy = 14.81
      p.air = false
      p.coyote = 0
      p.grounded = false
      p.spring = true
      this.emit('spring', { point: at(p) })
      launch(this)
    }
    if (!onSpring) p.spring = false
    travel(this, dt)
    p.step += moved * 1.54
    p.bob = damp(
      p.bob,
      p.grounded ? Math.sin(p.step * 2) * Math.min(1, (moved / dt) * 0.15) * 0.029 : 0,
      15,
      dt
    )
    p.zoom = input.zoom
    this.aimZoom = damp(this.aimZoom, p.zoom && p.reload <= 0 ? 1 : 0, 15, dt)
    if (this.settings.view) {
      const limit = this.camera().limit
      // Retract immediately, then extend smoothly once an obstruction clears.
      this.reach = limit < this.reach ? limit : damp(this.reach, limit, 9.5, dt)
    } else this.reach = 1
    if (input.fire && this.lull <= 0) this.fire(carry)
    for (const item of this.items) {
      item.cd = Math.max(0, item.cd - dt)
      if (item.cd <= 0 && p.hp < p.maxHp && distance(item, p) < 1.4 && p.y < 1.75) {
        item.cd = 19
        this.heal(32)
      }
    }
  }
  startWind(e, action, time, range = 0) {
    const p = this.player
    e.act = action
    e.wind = e.windTime = time * this.diff.wind
    e.range = range
    e.aim = at(p, 0.98)
    if (action === 'fissure') {
      // The coloured rectangular lanes are frozen at the beginning of the tell.
      // Decks are beyond the rink and provide a safe way around the ice.
      e.lanes = []
      e.crossIce = !e.crossIce
      const cross = e.crossIce,
        width = 2.96 + this.bossStage * 0.23
      const along = cross ? DECK : BZ
      for (let i = -2; i <= 2; i++) {
        const center = (cross ? p.x : p.z) + i * 7.77
        if (Math.abs(center) > along - width * 0.51) continue
        e.lanes.push(
          cross ? { x: center, z: 0, w: width, d: BZ * 2 } : { x: 0, z: center, w: DECK * 2, d: width }
        )
      }
    }
    if (action === 'breath') {
      e.yaw = Math.atan2(p.x - e.x, p.z - e.z)
      e.reach = 22 + this.bossStage * 2
      e.arc = 0.33 + 0.042 * (this.settings.level + this.bossStage)
      e.flameOrigin = new V(e.x, 0.9, e.z)
      // Clip the fan against every wall. These rays are reused by both
      // world and radar warnings. Collision checks the pilot's exact angle.
      e.fan = []
      for (let i = 0; i <= 48; i++) {
        const a = e.yaw - e.arc + (i * e.arc) / 24
        const d = new V(Math.sin(a), 0, Math.cos(a))
        const length = scenery(e.flameOrigin, d, e.reach)
        e.fan.push(e.flameOrigin.clone().addScaledVector(d, length))
      }
    }
    if (action === 'shoot' || action === 'rush') {
      const prediction = Math.min(distance(e, p) * 0.073 + e.wind, 0.98) * this.diff.lead
      e.aim.x += p.vx * prediction
      e.aim.z += p.vz * prediction
      e.yaw = Math.atan2(e.aim.x - e.x, e.aim.z - e.z)
    }
    e.ax = Math.sin(e.yaw)
    e.az = Math.cos(e.yaw)
    if (action === 'rush' || action === 'jump') {
      const max = scenery(at(e, -0.36), new V(e.ax, 0, e.az), range)
      e.range = Math.max(0.57, max - e.r * 0.6)
    }
    // Both the warning and the impact use these frozen coordinates.
    // A player can sidestep the line or retreat behind cover during the wind-up.
    if (action === 'laser') {
      e.beams = []
      const fan = e.type === 3 ? (this.bossStage === 2 && this.settings.level > 0 ? 2 : 1) : 0
      const start = at(e, 0.06)
      const spread = clamp(3.4 / Math.max(1, distance(e, p)), 0.12, 0.48)
      for (let i = -fan; i <= fan; i++) {
        const dir = e.aim
          .clone()
          .sub(start)
          .normalize()
          .applyAxisAngle(new V(0, 1, 0), i * spread)
        const length = scenery(start, dir, 50)
        const end = start.clone().addScaledVector(dir, length)
        e.beams.push({ start, dir, end, length, radius: e.type === 3 ? 0.24 : 0.166 })
      }
    } else if (action === 'rain') {
      e.drops = []
      const n = 2 + this.bossStage + this.settings.level
      for (let i = -1; i < n; i++) {
        const angle = e.phase + e.pattern * 2.4 + (i * TAU) / n
        const x = clamp(p.x + (i < 0 ? 0 : 4.7 * Math.sin(angle)), -BX + 0.5, BX - 0.5)
        const z = clamp(p.z + (i < 0 ? 0 : 4.7 * Math.cos(angle)), -BZ + 0.5, BZ - 0.5)
        if (e.drops.some((a) => hypot(a.x - x, a.z - z) < 2.65)) continue
        e.drops.push({ x, z, y: ground(x, z, 0.02, Infinity) + 0.07, r: i < 0 ? 2.16 : 1.69 })
      }
    }
    if (action !== 'jump' || distance(p, e) < 3.9) this.emit('wind', { e })
  }
  hostile(e, target, speed, damage, r = 0.219, delta = 0) {
    let pos = at(e, 0.034)
    let dir = target.clone().sub(pos).normalize()
    if (delta) dir.applyAxisAngle(new V(0, 1, 0), delta)
    pos.addScaledVector(dir, 0.59 * e.r)
    this.projectiles.push({
      x: pos.x,
      y: pos.y,
      z: pos.z,
      dir,
      speed: speed * this.diff.speed,
      damage,
      life: 5.3,
      r,
      friendly: false,
      color: [0xff3368, 0xff386c, 0xff512e, 0xff5526, 0xff3169][this.map],
      id: this.id++,
      age: 0,
    })
  }
  // Use identical geometry for the HUD and the actual impact so a dodged
  // beam changes colour at precisely the same place that damage stops.
  inDanger(e) {
    const p = this.player
    if (e.act === 'fissure')
      return (
        p.y < 1.09 &&
        e.lanes.some(({ x, z, w, d }) => Math.abs(p.x - x) < w * 0.5 && Math.abs(p.z - z) < d * 0.5)
      )
    if (e.act === 'breath') {
      const dist = Math.max(0.0001, distance(e, p))
      if (dist > e.reach || p.y > 1.32 || (p.x - e.x) * e.ax + (p.z - e.z) * e.az < dist * Math.cos(e.arc))
        return false
      return scenery(e.flameOrigin, new V((p.x - e.x) / dist, 0, (p.z - e.z) / dist), dist) >= dist - 0.015
    }
    if (e.act === 'rain')
      return e.drops.some((drop) => distance(drop, p) < drop.r && p.y + 1.7 > drop.y - 0.1)
    if (e.act === 'laser')
      return e.beams.some(({ start, dir, length, radius }) => {
        const d = clamp(
          ((p.x - start.x) * dir.x + (p.z - start.z) * dir.z) / Math.max(0.00001, dir.x ** 2 + dir.z ** 2),
          0,
          length
        )
        const y = start.y + d * dir.y
        return sphereRay(start, dir, p.x, clamp(y, p.y + 0.32, p.y + 1.47), p.z, 0.369 + radius) < length
      })
    return false
  }
  attack(e) {
    let p = this.player
    switch (e.act) {
      case 'jump':
        e.charge = e.chargeTime = e.style === 'jelly' ? 0.49 : 0.32
        e.cd = e.style === 'jelly' ? 1.91 : 1.28
        break
      case 'rush':
        e.charge = e.chargeTime =
          e.style === 'penguin' ? 0.556 : e.style === 'yak' ? 0.688 : e.style === 'fox' ? 0.327 : 0.54
        e.cd = e.style === 'penguin' ? 1.93 : e.style === 'fox' ? 1.84 : 2.45
        break
      case 'laser': {
        const heavy = e.type === 3
        if (this.inDanger(e)) this.hurt(heavy ? 18 : 13, e.x, e.z)
        this.emit('laser', { e })
        e.cd = heavy ? 1.25 : 2.66 * this.diff.pace
        break
      }
      case 'rain':
        if (this.inDanger(e)) this.hurt(15, e.x, e.z)
        this.emit('rain', { e })
        e.cd = 1.17
        break
      case 'fissure':
        if (this.inDanger(e)) this.hurt(18, e.x, e.z)
        this.emit('fissure', { e })
        e.cd = 1.39
        break
      case 'flake': {
        for (let j = 0; j < 6; j++) {
          const a = (TAU * j) / 6
          const n = 1 + this.bossStage
          for (let k = -n; k <= n; k++) {
            this.hostile(e, e.aim, 10.5 - Math.abs(k) * 1.31, 12, 0.243, a + k * 0.091)
            this.projectiles.at(-1).turn = k * 0.071
          }
        }
        e.cd = 1.37
        this.emit('pew', { e })
        break
      }
      case 'breath':
        if (this.inDanger(e)) this.hurt(20, e.x, e.z)
        this.emit('breath', { e })
        e.cd = 1.26
        break
      case 'petals': {
        // A knot of embers unfolds like a pinwheel. Run through its gaps.
        const n = 3 + this.settings.level + this.bossStage
        for (let i = -n; i <= n; i++) {
          const side = i === 0 ? 0 : Math.sign(i)
          this.hostile(e, e.aim, i === 0 ? 13.5 : 8.3 + Math.abs(i) * 0.76, 12, 0.29, i * 0.213)
          this.projectiles.at(-1).turn = -side * (0.24 + 0.047 * Math.abs(i))
        }
        this.emit('pew', { e })
        e.cd = 1.08
        break
      }
      case 'salvo': {
        const n = 2 + this.settings.level
        for (let i = -n; i <= n; i++) this.hostile(e, e.aim, 9.65, 11, 0.238, i * 0.181)
        this.emit('pew', { e })
        e.cd = 1.34
        break
      }
      case 'sugar': {
        const n = 2 + this.settings.level + this.bossStage
        for (let i = -n; i <= n; i++)
          this.hostile(e, e.aim, i % 2 === 0 ? 11.8 : 6.9, 13, i % 2 === 0 ? 0.251 : 0.363, i * 0.147)
        this.emit('pew', { e })
        e.cd = 0.97
        break
      }
      case 'orbit': {
        const n = 6 + this.settings.level * 2 + this.bossStage * 2
        for (let i = 0; i < n; i++)
          for (const spin of [-1, 1]) {
            this.hostile(e, e.aim, spin === 1 ? 8.78 : 6.32, 12, 0.241, (i * TAU) / n + spin * 0.136)
            this.projectiles[this.projectiles.length - 1].turn = spin * 0.46
          }
        this.emit('pew', { e })
        e.cd = 1.25
        break
      }
      case 'shoot':
        if (e.style === 'lantern' || e.style === 'tanuki') {
          const lamp = e.style === 'lantern'
          for (let i = -1; i <= 1; i++) {
            if (i === 0 && (!lamp || this.settings.level === 0)) continue
            this.hostile(
              e,
              e.aim,
              lamp ? 9 : 12,
              lamp ? 11 : 9,
              lamp ? 0.26 : 0.206,
              i * (lamp ? 0.314 : 0.158)
            )
            this.projectiles.at(-1).turn = -i * (lamp ? 0.435 : 0.32)
          }
          e.cd = (lamp ? 2.66 : 2.32) * this.diff.pace
          this.emit('pew', { e })
          break
        }
        if (e.style === 'owl') {
          this.hostile(e, e.aim, 10.26, 11, 0.27)
          const n = 1 + Number(this.settings.level === 2)
          for (let j = 1; j <= n; j++) this.hostile(e, e.aim, 11.78, 10, 0.218, e.left * (j * 0.147 + 0.066))
          this.emit('pew', { e })
          e.cd = 2.39 * this.diff.pace
          break
        }
        if (e.style === 'bee') {
          // Honey beads approach in pairs with a safe gap further out.
          for (const side of [-1, 1]) this.hostile(e, e.aim, side > 0 ? 9.4 : 11.5, 10, 0.233, side * 0.068)
          e.cd = rand(2.18, 2.78) * this.diff.pace
          this.emit('pew', { e })
          break
        }
        if (e.style === 'ufo') {
          this.hostile(e, e.aim, 14.2, 11, 0.19)
          this.hostile(e, e.aim, 7.47, 9, 0.31)
          e.cd = rand(2.32, 2.99) * this.diff.pace
          this.emit('pew', { e })
          break
        }
        this.hostile(e, e.aim, 10.35, 11, 0.236)
        if ((this.finalWave && this.settings.level === 1) || (this.wave > 1 && this.settings.level === 2))
          for (let s of [-1, 1]) this.hostile(e, e.aim, 9.38, 10, 0.204, 0.189 * s)
        this.emit('pew', { e })
        e.cd = rand(1.95, 2.65) * this.diff.pace
        break
      case 'slam':
        this.rings.push({
          x: e.x,
          z: e.z,
          y: 0.13,
          r: 1.6,
          speed: (7.5 + this.bossStage) * this.diff.speed,
          max: e.style === 'yak' ? 8.98 : e.style === 'drummer' ? 11.8 : e.style === 'cookie' ? 8.4 : 25,
          id: this.id++,
          hit: false,
        })
        if (e.style === 'drummer' && this.settings.level > 0) {
          this.rings.push({ ...this.rings.at(-1), r: 0.23, speed: 4.1 * this.diff.speed, id: this.id++ })
        }
        this.emit('slam', { e })
        e.cd =
          e.style === 'yak'
            ? 2.93 * this.diff.pace
            : e.style === 'drummer'
              ? 3.8 * this.diff.pace
              : e.style === 'cookie'
                ? 2.93 * this.diff.pace
                : 1.073
        break
      case 'fan': {
        let count = 2 + this.settings.level + this.bossStage
        let goal = at(p, 0.95)
        for (let i = -count; i <= count; i++) this.hostile(e, goal, 9.85, 14, 0.31, i * 0.17)
        this.emit('pew', { e })
        e.cd = 1.02
        break
      }
      case 'wheel': {
        let count = 10 + this.settings.level * 6 + this.bossStage * 4
        for (let i = 0; i < count; i++)
          this.hostile(
            e,
            new V(e.x + Math.cos((i * TAU) / count) * 13, 1.06, e.z + Math.sin((i * TAU) / count) * 13),
            8.01,
            13,
            0.297
          )
        this.emit('pew', { e })
        e.cd = 1.21 - 0.14 * this.bossStage
        break
      }
    }
  }
  updateMob(e, dt) {
    if (e.dead) return
    const p = this.player
    const dx = p.x - e.x,
      dz = p.z - e.z,
      d = Math.max(0.001, hypot(dx, dz))
    if (e.wait > 0) {
      e.yaw = Math.atan2(dx, dz)
      e.wait = Math.max(0, e.wait - dt)
      if (e.wait <= 0) this.emit('spawn', { e })
      return
    }
    const boss = e.type === 3,
      fly = e.type === 1
    if (e.ice > 0) {
      e.ice = Math.max(0, e.ice - dt)
      e.flash = Math.max(0, e.flash - dt)
      e.pathCD = 0
      return
    }
    if (e.frost > 0 || e.sticky > 0) {
      const sticky = e.sticky > 0
      e.frost = Math.max(0, (e.frost || 0) - dt)
      e.sticky = Math.max(0, (e.sticky || 0) - dt)
      dt *= boss ? 0.86 : sticky ? 0.49 : 0.64
    }
    e.age += dt
    e.visible = Math.max(0, e.visible - dt)
    e.flash = Math.max(0, e.flash - dt)
    e.cd -= dt / (boss ? this.diff.pace : 1)
    e.pathCD -= dt
    if (e.elite) e.salvo -= dt
    let speed = e.speed * this.diff.speed * Math.min(1.42, 1 + 0.035 * (this.wave - 1)),
      t = e.age + e.phase
    if (!fly && !boss && d > 16) speed *= 1 + clamp((d - 16) / 42, 0, 0.218)
    let mx = 0,
      mz = 0
    if (e.wind > 0) {
      e.wind = Math.max(0, e.wind - dt)
      if (e.wind === 0) this.attack(e)
    } else if (e.charge > 0) {
      const rate = e.range / e.chargeTime
      let moved = walk(e, e.ax * rate * dt, e.az * rate * dt, e.r, 0, true)
      e.charge = Math.max(0, e.charge - dt)
      e.yaw = Math.atan2(e.ax, e.az)
      if (distance(e, p) < e.r + 0.73 && p.y < e.y + 0.24 && p.y + 2.19 > e.y) {
        if (this.hurt(e.type === 2 ? 21 : 13, e.x, e.z)) {
          e.charge = 0
          e.vx = -e.ax * 5
          e.vz = -e.az * 5
        }
      }
      if (moved < rate * dt * 0.31) e.charge = 0
    } else {
      e.yaw = Math.atan2(dx, dz)
      const clear = (fly || d < (e.style === 'tank' ? 19 : 10.1) || boss) && visible(at(e), at(p, 1.09))
      if (fly) {
        let approach = clear ? (d > 12 ? 1 : d < 7 ? -0.68 : 0.08) : 0.92
        mx = (dx / d) * approach - (dz / d) * 0.8 * e.left
        mz = (dz / d) * approach + (dx / d) * 0.8 * e.left
        if (e.style === 'ufo' && clear) {
          const strafe = Math.sin(t * 2.31) * 1.48
          mx = (dx * approach - dz * strafe) / d
          mz = (dz * approach + dx * strafe) / d
        }
        if (e.guard && this.boss) {
          const b = this.boss
          const angle =
            Math.atan2(p.x - b.x, p.z - b.z) + e.guardSide * (1.323 + 0.473 * Math.sin(e.age * 1.536))
          const gx = b.x + Math.sin(angle) * 5.464 - e.x,
            gz = b.z + Math.cos(angle) * 5.464 - e.z
          const follow = Math.max(1.674, Math.hypot(gx, gz))
          mx = gx / follow
          mz = gz / follow
        }
        if (e.cd <= 0 && d < 23 && clear) {
          this.startWind(e, 'shoot', 0.716)
          e.left *= -1
        }
      } else {
        if (e.pathCD < 0 || (e.waypoint && distance(e, e.waypoint) < 0.26)) {
          e.pathCD = 0.379 + rand(0, 0.18)
          e.flank = flankingGoal(this, e, d)
          e.waypoint = route(e, e.flank || p, e.r)
        }
        if (d < 5.1) e.flank = null
        const goal = e.waypoint || e.flank || p
        const gx = goal.x - e.x,
          gz = goal.z - e.z,
          len = Math.max(0.1, hypot(gx, gz))
        mx = gx / len
        mz = gz / len
        if (!e.waypoint && d < e.r + (boss ? 3 : 0.91)) {
          mx = mz = 0
        }
        if (e.style === 'tank' && d < 10 && clear) mx = mz = 0
        if (e.style === 'fox' && e.age > 0.76 && !e.waypoint && d > 4.6) {
          const zig = Math.sin(t * 4.36) * 0.81
          mx -= (gz / len) * zig
          mz += (gx / len) * zig
        }
        if (boss && e.cd <= 0) {
          const pattern = this.campaign.patterns
          let action = pattern[e.pattern++ % pattern.length]
          if (action === 'fissure' && Math.abs(p.x) > DECK - 1.8) action = 'flake'
          if (action === 'breath' && (d > 25 || terrain(e.x, e.z) > 0.12)) action = 'petals'
          this.startWind(
            e,
            action,
            action === 'slam'
              ? 1.24
              : action === 'rain'
                ? 1.38
                : action === 'laser'
                  ? 1.08
                  : action === 'breath'
                    ? 1.6
                    : action === 'fissure'
                      ? 1.436
                      : 0.847
          )
        } else if (!boss && e.cd <= 0) {
          // If the player is on a deck or in its outer apron, pitch a water
          // balloon across the ledge instead of running into the deck wall.
          if (e.elite && e.salvo <= 0 && d < 18 && visible(at(e), at(p, 1))) {
            this.startWind(e, 'salvo', 1.09)
            e.salvo = 5.4 * this.diff.pace
          } else if (e.style === 'tank' && d < 18.8 && clear) this.startWind(e, 'laser', 1.18)
          else if ((p.y >= 1.19 || (Math.abs(p.x) > DECK - 0.28 && d > 3.52)) && d < 9.6 && clear)
            this.startWind(e, 'shoot', 0.83)
          else if (e.style === 'drummer' && d < 9.18 && clear) this.startWind(e, 'slam', 1.12)
          else if (e.style === 'tanuki' && d > 4.65 && d < 9.6 && clear) this.startWind(e, 'shoot', 0.79)
          else if (e.style === 'cookie' && d < 6.8 && clear) this.startWind(e, 'slam', 1.07)
          else if (e.style === 'jelly' && d < 5.87 && clear)
            this.startWind(e, 'jump', 0.515, Math.min(6, d + 0.68))
          else if (e.style === 'penguin' && d < 8.21 && clear)
            this.startWind(e, 'rush', 0.702, Math.min(9.45, d + 2.74))
          else if (e.style === 'yak' && d < 5.5 && clear) this.startWind(e, 'slam', 0.931)
          else if (e.style === 'yak' && d < 10 && clear)
            this.startWind(e, 'rush', 0.949, Math.min(d + 2.2, 11.36))
          else if (e.style === 'fox' && d < 6.65 && clear)
            this.startWind(e, 'rush', 0.59, Math.min(7.6, d + 1.5))
          else if (e.style === 'crab' && d < 9.84 && clear)
            this.startWind(e, 'rush', 0.83, Math.min(11, d + 2.65))
          else if (e.type === 0 && d < 3.85 && clear)
            this.startWind(e, 'jump', 0.398, Math.min(4.5, d + 0.73))
          else if (e.stalled > 1.31 && d < 9.69 && clear) this.startWind(e, 'shoot', 0.99)
        }
      }
      mx *= speed
      mz *= speed
      for (let b of this.mobs) {
        if (b.dead || b.wait > 0 || e === b || Math.abs(e.y - b.y) > e.r + b.r) continue
        let gap = distance(e, b),
          rad = e.r + b.r + 0.13
        if (gap < rad && gap > 0.001) {
          let k = ((rad - gap) * (boss ? 1 : 5.4)) / gap
          mx += (e.x - b.x) * k
          mz += (e.z - b.z) * k
        }
      }
      if (d < e.r + 0.66 && !fly) {
        mx -= (dx / d) * 4.1
        mz -= (dz / d) * 4.1
        if (boss && d < e.r + 0.52) this.hurt(15, e.x, e.z)
      }
    }
    if (fly) {
      let nx = e.x + (mx + e.vx) * dt,
        nz = e.z + (mz + e.vz) * dt
      e.x = clamp(nx, -BX + 1.92, BX - 1.92)
      e.z = clamp(nz, -BZ + 2, BZ - 2)
      e.y = flightHeight(e, (e.style === 'ufo' ? 0.47 : 0.27) * Math.sin(2.54 * t), dt)
    } else {
      const moved = walk(e, (mx + e.vx) * dt, (mz + e.vz) * dt, e.r, 0, true)
      e.stalled = moved < dt * 0.127 && e.charge <= 0 && e.wind <= 0 ? (e.stalled || 0) + dt : 0
      let y = e.height + terrain(e.x, e.z)
      if (e.charge > 0)
        y +=
          (e.style === 'jelly' ? 1.21 : e.act === 'jump' ? 0.93 : 0.15) *
          Math.sin((PI * e.charge) / e.chargeTime)
      else if (e.wind > 0) y -= 0.123 * Math.sin((PI * e.wind) / e.windTime)
      else y += Math.abs(Math.sin(t * (boss ? 2.77 : 5.4))) * (boss ? 0.192 : 0.136)
      e.y = y
    }
    e.vx = damp(e.vx, 0, 8.4, dt)
    e.vz = damp(e.vz, 0, 8.4, dt)
  }
  updateProjectiles(dt) {
    const p = this.player
    for (const b of this.projectiles) {
      b.life -= dt
      b.age += dt
      returnShot(this, b)
      const src = at(b)
      if (b.turn) b.dir.applyAxisAngle(orbitAxis, b.turn * dt)
      if (b.target) {
        if (b.target.dead) b.target = this.mobs.find((e) => !e.dead && e.wait <= 0) || null
        if (b.target) b.dir.copy(at(b.target).sub(src)).normalize()
        else {
          b.life = 0
          continue
        }
      }
      let d = b.speed * dt
      if (b.friendly) {
        let hit
        if (b.target) {
          hit = { d: src.distanceTo(at(b.target)), victim: b.target }
          if (hit.d <= b.target.r + d) {
            this.damage(b.target, b.damage, false, b.dir, at(b.target), 1.12)
            b.life = 0
            continue
          }
        } else {
          hit = bestHit(src, b.dir, this.mobs, b.r, d + 0.01)
          if (hit.d <= d || b.life <= 0) {
            let point = hit.point.clone().addScaledVector(b.dir, -0.034)
            if (
              hit.victim ||
              this.mobs.some((e) => !e.dead && e.wait === 0 && at(e).distanceTo(point) < 4.77)
            )
              this.hits++
            this.explode(point, b.damage, 4.53, hit.victim)
            this.zap(hit.victim)
            b.life = 0
            continue
          }
        }
      } else {
        const block = scenery(src, b.dir, d + 0.01)
        const pd = sphereRay(src, b.dir, p.x, clamp(src.y, p.y + 0.37, p.y + 1.44), p.z, 0.369 + b.r)
        if (block <= d || pd <= d) {
          if (pd <= d && pd < block) this.hurt(b.damage, src.x, src.z)
          if (this.phase === 'lost') return
          b.life = 0
          this.emit('pop', { point: src, color: b.color })
          continue
        }
      }
      b.x += b.dir.x * d
      b.y += b.dir.y * d
      b.z += b.dir.z * d
      if (Math.abs(b.x) > BX + 4 || Math.abs(b.z) > BZ + 4 || b.y > 39) b.life = 0
    }
    this.projectiles = this.projectiles.filter((b) => b.life > 0)
    for (let ring of this.rings) {
      ring.r += dt * ring.speed
      if (!ring.hit && Math.abs(distance(ring, p) - ring.r) < 0.49 && p.y < 0.67) {
        this.hurt(ring.max < 13 ? 11 : 17, ring.x, ring.z)
        ring.hit = true
      }
    }
    this.rings = this.rings.filter((r) => r.r < r.max)
  }
  step(dt, input) {
    if (this.phase !== 'battle') return
    this.time += dt
    this.comboLeft = Math.max(0, this.comboLeft - dt)
    if (this.comboLeft === 0) this.combo = 0
    this.movePlayer(dt, input)
    this.updateCore(dt)
    tickTrick(this, dt)
    for (const e of this.mobs) {
      this.updateMob(e, dt)
      if (this.phase === 'lost') return
    }
    this.updateProjectiles(dt)
    updateTrial(this, dt)
    this.mobs = this.mobs.filter((e) => !e.dead)
    if (this.phase === 'battle') this.director(dt)
  }
}

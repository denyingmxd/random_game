// Run with npm test. Exercises the same physics and AI code as the offline game.
// There is no window, input hook, server or graphics context in this test.
const assert = require('node:assert/strict')
const path = require('node:path')
const { buildSync } = require('esbuild')
const vm = require('node:vm')
const modules = path.dirname(path.dirname(path.dirname(require.resolve('three'))))
const source = buildSync({
  stdin: {
    contents:
      "export * from './layout.js'; export * from './match.js'; export * from './expedition.js'; export * from './springPower.js'; export { V as Vec } from './art.js';export * from './campaigns.js';export {arsenal} from './weapons.js'",
    resolveDir: __dirname,
  },
  nodePaths: [modules],
  write: false,
  bundle: true,
  platform: 'node',
  format: 'iife',
  globalName: 'Island',
}).outputFiles[0].text
let seed = 1207
const math = Object.create(Math)
math.random = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
const sim = vm.runInNewContext(source + '\nIsland', { console, Math: math, AbortController })
const { Match, selectLayout, levels, arsenal, upgrades, mapNames } = sim
const idle = { forward: 0, side: 0, fire: false, zoom: false }
const advance = (g, seconds, input = idle) => {
  for (let t = 0; t < Math.round(120 * seconds); t++) g.step(1 / 120, input)
}
function mechanics(level) {
  const fresh = () => new Match({ level }, () => {})
  const g = fresh(),
    p = g.player
  advance(g, 0.71)
  assert.equal(g.mobs.length, 3)
  assert(g.target().victim, 'Starting position must face a target')
  advance(g, 0.43, { ...idle, fire: true })
  assert(g.kills >= 1)
  for (let i = 0; i < 3; i++) {
    if (i > 0) {
      g.swap(i)
      advance(g, 0.4)
    }
    assert.equal(p.gun, i)
    g.fire()
    assert(p.ammo[i] < arsenal[i].mag)
    g.reload()
    advance(g, 2.16)
    assert.equal(p.ammo[i], g.capacity[i])
  }
  p.energy = 100
  g.ultimate()
  p.iframe = 0
  assert(p.boost > 0 && p.energy === 0 && !g.hurt(500, 1, 1))
  p.boost = 0
  for (let r = levels[level].revives; r >= 0; r--) {
    p.iframe = 0
    assert(g.hurt(500, 0, 0))
    assert.equal(g.phase, 'lost')
    g.retryWave()
    assert.equal(g.phase, r ? 'battle' : 'lost')
    if (r) {
      assert.equal(g.revives, r - 1)
      assert.equal(g.wave, 1)
      assert.equal(p.hp, p.maxHp)
      assert.equal(g.score, 0)
    }
  }
  const u = fresh(),
    a = u.player
  advance(u, 0.34, { ...idle, forward: 1 })
  assert(a.z < 10.5)
  a.jumpBuffer = 0.15
  advance(u, 0.3)
  assert(a.y > 1 && !a.grounded)
  u.dash({ ...idle, side: 1 })
  advance(u, 0.22)
  assert(a.x > 3 && a.charges === 1)
  advance(u, u.dashTime + 0.1)
  assert.equal(a.charges, 2)
  const med = u.items[0]
  Object.assign(a, { hp: 55, x: med.x, y: 0, z: med.z, grounded: true, vx: 0, vz: 0, vy: 0 })
  advance(u, 0.04)
  assert.equal(a.hp, 87)
  assert(med.cd > 10)
  Object.assign(a, { x: sim.springs[0][0], z: sim.springs[0][1], spring: false })
  advance(u, 0.3)
  assert(a.y > 3 && !a.grounded)
  for (const option of upgrades) {
    const perks = fresh()
    perks.phase = 'upgrade'
    perks.upgrade(option)
    assert.equal(perks.wave, 2)
    assert.equal(perks.perks[option.id], 1)
    if (option.id === 'heart') assert.equal(perks.player.maxHp, 135)
    if (option.id === 'drop') assert(perks.capacity[0] > 32)
  }
  const cover = fresh(),
    obstacle = sim.obstructions.find((b) => b.h > 2.1 && Math.abs(b.x) < 10 && b.base === 0)
  cover.spawnCD = 99
  Object.assign(cover.player, { x: obstacle.x, z: obstacle.f + 2.05, pitch: 0 })
  const rabbit = cover.spawn(0, [obstacle.x, obstacle.b - 2])
  rabbit.wait = 0
  assert(!cover.target().victim)
  advance(cover, 0.32, { ...idle, fire: true, forward: 1 })
  assert.equal(rabbit.hp, rabbit.maxHp, 'Cover should block a shot')
  advance(cover, 0.47, { ...idle, forward: 1 })
  assert(cover.player.z > obstacle.f + 0.31, 'Cover should block walking')
}
function training(level = 1, view = 1) {
  const g = new Match({ level, view }, () => {})
  g.spawnCD = 1e6
  return g
}
function newMechanics() {
  const { skills, skillState } = sim
  const flash = training(),
    p = flash.player
  flash.fire()
  flash.reload()
  assert(p.reload > 0 && p.ammo[0] === 31)
  assert.equal(flash.useSkill('rapid'), true)
  assert.equal(p.reload, 0)
  assert.equal(p.ammo[0], 32)
  assert.equal(flash.useSkill('sprint'), true)
  assert.equal(flash.useSkill('rapid'), false)
  assert(flash.sprinting && flash.rapid)
  assert.equal(skillState(p, 'rapid').active, 4)
  assert.equal(skillState(p, 'sprint').active, 5)
  const walk = training(),
    strafe = { ...idle, side: 1 }
  advance(flash, 0.45, strafe)
  advance(walk, 0.45, strafe)
  assert(Math.abs(p.x / walk.player.x - 1.5) < 0.001)
  p.energy = 100
  flash.ultimate()
  assert(flash.sprinting && flash.rapid && p.boost > 0)
  advance(flash, 3.55)
  assert(!flash.rapid && flash.sprinting)
  assert(!skillState(p, 'rapid').ready && p.boost > 0)
  advance(flash, 1)
  assert(!flash.sprinting)
  assert(!flash.useSkill('sprint'))
  advance(flash, 8)
  assert(skillState(p, 'sprint').ready && !skillState(p, 'rapid').ready)
  assert(flash.useSkill('sprint'))
  advance(flash, 3)
  assert(flash.useSkill('rapid'))
  flash.phase = 'upgrade'
  assert(!flash.useSkill('sprint'))
  flash.upgrade(sim.upgrades[0])
  assert(skillState(p, 'sprint').ready && skillState(p, 'rapid').ready)
  flash.useSkill('sprint')
  flash.useSkill('rapid')
  p.iframe = 0
  flash.hurt(233, 0, 0)
  assert.equal(flash.phase, 'lost')
  flash.retryWave()
  assert.equal(flash.wave, 2)
  assert.equal(flash.nextStage, 3)
  assert(skillState(p, 'sprint').ready && skillState(p, 'rapid').ready)
  for (const id of [0, 1, 2]) {
    const normal = training(),
      fast = training()
    for (let g of [normal, fast]) {
      g.player.gun = id
      g.perks.fast = 1
      if (g === fast) g.useSkill('rapid')
      g.fire()
    }
    assert(Math.abs(normal.player.fire / fast.player.fire - (1 + skills.rapid.percent / 100)) < 1e-6)
    assert.equal(normal.player.ammo[id], fast.player.ammo[id])
  }
}
function align(g, target) {
  const p = g.player
  for (let j = 0; j < 9; j++) {
    const { position: a, dir } = g.camera()
    const yaw = Math.atan2(a.x - target.x, a.z - target.z) - Math.atan2(-dir.x, -dir.z)
    p.yaw += Math.atan2(Math.sin(yaw), Math.cos(yaw))
    p.pitch += Math.atan2(target.y - a.y, Math.hypot(a.x - target.x, a.z - target.z)) - Math.asin(dir.y)
  }
}
function shoulder() {
  const g = training(),
    p = g.player
  const b = sim.obstructions.find((o) => o.h > 2.1 && Math.abs(o.x) < 10)
  Object.assign(p, { x: b.x, z: b.b - 0.46, yaw: 0, pitch: 0 })
  advance(g, 0.05)
  const contracted = g.camera().distance
  assert(contracted < 0.58)
  Object.assign(p, { x: 0, z: 0 })
  const reach = g.reach
  advance(g, 1 / 120)
  assert(g.reach > reach && g.reach < 1)
  advance(g, 2 / 120)
  assert(g.camera().distance > contracted && g.camera().distance < 1.6)
  advance(g, 0.72)
  assert(g.camera().distance > 4.63)
  advance(g, 0.42, { ...idle, zoom: true })
  assert(g.camera().distance < 3.4 && g.camera().distance > 2)
  g.settings.view = 0
  assert(g.camera().position.distanceTo(g.origin()) < 1e-8)
  const switcher = training(0, 0)
  const near = switcher.spawn(0, [0, 8])
  near.wait = 0
  align(switcher, near)
  assert.equal(switcher.target().victim, near)
  for (let i = 0; i < 6; i++) {
    switcher.setPerspective(i % 2 ? 0 : 1)
    assert.equal(switcher.target().victim, near, 'Keep a close target in the sights when swapping views')
  }
  const cover = training(),
    o = sim.obstructions.find((o) => o.h >= 1.42 && o.h < 1.59 && o.w > 3.46 && o.x < 0)
  Object.assign(cover.player, { x: o.x, z: o.f + 2.08 })
  const enemy = cover.spawn(0, [o.x, o.b - 2.69])
  enemy.wait = 0
  align(cover, { x: enemy.x, y: enemy.y + 0.214, z: enemy.z })
  assert.equal(cover.aimSolution().look?.victim, enemy, 'Camera should see a target over the low wall')
  assert.equal(cover.target().blocked, true, 'The player is still behind cover')
  cover.fire()
  assert.equal(enemy.maxHp, enemy.hp)
  for (const [x, y, z] of [
    [0, 1, 7],
    [1.78, 1.4, 4],
    [-3.18, 2.72, -1.66],
    [0, 2.5, -9.62],
  ]) {
    const scene = training()
    const e = scene.spawn(0, [x, z])
    Object.assign(e, { x, y, z, wait: 0 })
    align(scene, e)
    assert.equal(scene.target().victim, e)
    const proj = scene.camera(),
      hit = scene.target()
    const screen = hit.point.clone().sub(proj.position).normalize()
    // The visible contact point can differ slightly on curved surfaces.
    assert(screen.dot(proj.dir) > 0.995)
    scene.fire()
    assert(e.hp < e.maxHp, 'Sighted shot must connect')
  }
}
function campaignCheckpoints() {
  const g = new Match({ level: 0 }, () => {})
  for (const [index, number] of [1, 2, 3, 4, 5].entries()) {
    assert.equal(g.wave, number)
    assert.equal(g.waveIndex, index)
    assert.equal(g.passed, index)
    assert.equal(g.nextStage, [2, 3, 4, 5, undefined][index])
    if (index === 1 || index === 4) {
      const currentQueue = g.queue.join(''),
        score = g.score
      advance(g, 1.38)
      g.player.iframe = 0
      g.hurt(500, 0, 0)
      assert.equal(g.phase, 'lost')
      g.retryWave()
      assert.equal(g.phase, 'battle')
      assert.equal(g.wave, number)
      assert.equal(g.passed, index)
      assert.equal(g.queue.join(''), currentQueue)
      assert.equal(g.score, score)
      assert.equal(g.perks.power, index)
      assert.equal(g.loadout.length, index)
      assert.equal(g.revives, index === 1 ? 1 : 0)
    }
    // Empty the arena to test the transition and checkpoint independently
    // of combat. playRound below then plays the complete encounters.
    g.queue.length = 0
    advance(g, 1.6)
    assert.equal(g.passed, index + 1)
    assert.equal(g.phase, index < 4 ? 'upgrade' : 'won')
    g.upgrade(upgrades[0])
  }
  assert.equal(g.phase, 'won')
  assert.equal(g.wave, 5)
}
function playRound(level, view = 0) {
  const stages = [],
    clears = [],
    results = []
  const g = new Match({ level, view }, (kind, e) => {
      if (kind === 'wave') stages.push(e.n)
      if (kind === 'clear') clears.push(e.wave)
      if (kind === 'result') results.push(e.state)
    }),
    p = g.player
  const input = { ...idle }
  for (let frame = 0; frame < 60 * 240 && g.phase !== 'won' && g.phase !== 'lost'; frame++) {
    if (g.phase === 'upgrade') {
      const choices = g.choices()
      assert.equal(g.loadout.length, g.waveIndex)
      assert.equal(new Set(choices.map((u) => u.id)).size, 3)
      if (g.wave === 3) {
        assert.equal(choices.map((u) => u.id).join(','), 'arc,frost,drone')
        g.upgrade(choices[(level + view + g.map) % 3])
        continue
      }
      assert(choices.some((v) => ['power', 'fast', 'quake', 'blast'].includes(v.id)))
      assert(choices.some((v) => ['dash', 'jump', 'heal', 'heart'].includes(v.id)))
      g.upgrade(choices.find((u) => ['power', 'fast', 'heal', 'quake'].includes(u.id)) || choices[0])
      continue
    }
    if (frame % 157 === 0) input.side = math.random() > 0.5 ? 1 : -1
    const dist = (e) => Math.hypot(e.x - p.x, e.z - p.z)
    const targets = g.mobs.filter((e) => e.wait <= 0 && !e.dead).sort((a, b) => dist(a) - dist(b))
    input.fire = false
    for (const t of targets) {
      let d = dist(t)
      p.yaw = Math.atan2(p.x - t.x, p.z - t.z)
      p.pitch = Math.atan2(t.y - p.y - 1.61, d)
      if (view) align(g, t)
      if (g.target().victim) {
        input.fire = true
        input.forward = d < 4.8 ? -0.7 : d > 15 ? 0.86 : 0
        break
      }
      input.forward = 1
    }
    if (view && g.waveTime > 1) {
      g.useSkill('sprint')
      g.useSkill('rapid')
    }
    if (p.energy >= 100) g.ultimate()
    if (frame % 119 === 0) p.jumpBuffer = 0.139
    if (frame % 159 === 0) g.dash(input)
    g.step(1 / 60, input)
    assert(Number.isFinite(p.x + p.y + p.z + p.hp + p.energy))
    assert(Math.abs(p.x) < sim.BX && Math.abs(p.z) < sim.BZ)
  }
  assert.equal(
    g.phase,
    'won',
    JSON.stringify({
      map: g.map,
      level,
      view,
      wave: g.wave,
      time: g.time,
      hp: p.hp,
      mobs: g.mobs.map((e) => [e.style, e.x, e.z, e.hp]),
      pos: [p.x, p.z],
    })
  )
  assert.equal(g.passed, 5)
  assert.equal(g.loadout.length, 4)
  assert.equal(
    Object.values(g.perks).reduce((a, b) => a + b, 0),
    4
  )
  assert.deepEqual(stages, [1, 2, 3, 4, 5])
  assert.deepEqual(clears, [1, 2, 3, 4, 5])
  assert.deepEqual(results, ['upgrade', 'upgrade', 'upgrade', 'upgrade', 'won'])
  assert.equal(g.wave, 5)
  assert.equal(g.nextStage, undefined)
  assert(g.score > 0 && g.kills > 15 && g.shots >= g.hits)
  const result = [g.kills, g.score, Math.round(g.time)]
  g.upgrade(upgrades[0])
  advance(g, 2)
  assert.equal(g.phase, 'won')
  assert.equal(g.wave, 5)
  assert.equal(g.queue.length, 0)
  return result
}
function independentWorlds() {
  assert.equal(mapNames.length, 5)
  assert(
    sim
      .upgradeText(
        upgrades.find((u) => u.id === 'heal'),
        2
      )
      .includes('10')
  )
  assert(
    sim
      .upgradeText(
        upgrades.find((u) => u.id === 'fast'),
        4
      )
      .includes('92%')
  )
  const { campaigns, blankRecords, readRecords, updateRecord } = sim
  assert.equal(new Set(campaigns.flatMap((c) => c.enemies.map((e) => e.name))).size, 20)
  assert.equal(new Set(campaigns.flatMap((c) => c.enemies.map((e) => e.style))).size, 20)
  const results = blankRecords()
  for (const map of [2, 0, 1, 3, 4]) {
    const g = new Match({ level: 1, map }, () => {})
    assert.equal(g.map, map)
    assert.equal(sim.current.name, mapNames[map])
    assert.equal(g.wave, 1)
    assert.equal(g.score, 0)
    assert.equal(g.player.hp, 100)
    assert(Object.values(g.perks).every((v) => v === 0))
    assert.equal(g.campaign.waves.length, 5)
    for (const point of [
      ...sim.current.pads,
      ...sim.current.springs,
      ...sim.current.first,
      [0, 11.35],
      [0, -6.1],
      [0, 6.1],
    ]) {
      const [x, z] = point
      assert(!sim.obstructions.some((o) => x > o.l && x < o.r && z > o.b && z < o.f), 'Blocked drop point')
    }
    assert(
      g.campaign.waves.every(
        (sets, i) =>
          sets.length === 3 && sets.every((grp) => (i === 4 ? grp === '3' : /^[012]{3,}$/.test(grp)))
      )
    )
    for (let type = 0; type < 4; type++) {
      const e = g.spawn(type)
      assert.equal(e.map, map)
      assert.equal(e.name, campaigns[map].enemies[type].name)
    }
    g.score = 100 * (map + 1)
    g.passed = 4
    g.phase = 'lost'
    assert(updateRecord(results, g))
    assert.equal(results[map].cleared, 0)
    g.phase = 'won'
    assert(updateRecord(results, g))
    assert(!updateRecord(results, g))
    assert.equal(results[map].cleared, 2)
    if (map === 2) assert(results[0].best === 0 && results[1].cleared === 0)
  }
  const roundTrip = readRecords(JSON.parse(JSON.stringify(results)))
  for (let i = 0; i < mapNames.length; i++) {
    assert.equal(roundTrip[i].best, 100 * (i + 1))
    assert.equal(roundTrip[i].passed, 5)
    assert.equal(roundTrip[i].cleared, 2)
  }
  assert(readRecords(null).every((r) => r.best === 0 && r.cleared === 0))
  console.log('PASS 5 independent runs, 20 cast members, 5 stages, saves and best scores')
}
function specialAttacks() {
  for (const map of [1, 2])
    for (const dodge of [true, false]) {
      selectLayout(map)
      const g = training(1, 0),
        p = g.player,
        b = g.spawn(3, [0, -6])
      p.iframe = b.wait = 0
      g.startWind(b, map === 1 ? 'rain' : 'laser', 1)
      if (dodge) p.x = map === 1 ? 2.4 : 1.65
      assert(p.hp === 100)
      g.attack(b)
      assert.equal(p.hp === 100, dodge, 'Off the marked impact point should be safe')
      if (map === 2) {
        g.attack({ ...b, act: 'orbit' })
        assert(g.projectiles.some((b) => b.turn > 0) && g.projectiles.some((b) => b.turn < 0))
      }
    }
  selectLayout(2)
  const g = training(1, 0),
    p = g.player,
    tank = g.spawn(2, [-10.5, 0])
  Object.assign(p, { x: -5, z: 0, iframe: 0 })
  g.startWind(tank, 'laser', 1)
  g.attack(tank)
  assert.equal(p.hp, 100, 'Solid wall blocks a rail shot')
  assert(tank.beams[0].end.x < -8)
  console.log('PASS boss rain and laser telegraphs, dodges, cover and orbit fire')
}
independentWorlds()
specialAttacks()
require('./expedition.test.cjs')(sim)
for (const [index, name] of mapNames.entries()) {
  selectLayout(index)
  newMechanics()
  campaignCheckpoints()
  shoulder()
  console.log('PASS', name, 'ability timings, resets, camera collision, shoulder aim and line of fire')
  for (const [level, diff] of levels.entries()) {
    seed = 8147 + 72 * level + 184 * index
    mechanics(level)
    const [kills, score, seconds] = playRound(level)
    console.log('PASS', name, diff.name, '1P', { kills, score, seconds })
    const third = playRound(level, 1)
    console.log('PASS', name, diff.name, '3P', third)
  }
}

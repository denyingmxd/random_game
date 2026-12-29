// Exercised with the same bundled layout and collision code as the browser.
// These checks guard against scenery changes hiding a collectible or an exit.
const assert = require('node:assert/strict')
module.exports = function runExpeditionTests(sim) {
  const { Match, stageCount, BX, BZ, DECK, campaigns, cores, springDelay, bonusShield, bonusScore } = sim
  assert.equal(BX * BZ * 4, 2688)
  const flags = { fire: false, zoom: false, side: 0, forward: 0 }
  const dt = 1 / 60
  const run = (g, n = 1, keys = flags) => {
    for (let j = 0; j < n; j++) g.step(dt, keys)
  }
  function mock(i, wave = 1, level = 1, events = []) {
    const g = new Match({ map: i, level, view: 0 }, (kind, data) => events.push([kind, data]))
    if (wave > 1) g.startWave(wave - 1)
    g.spawnCD = 9999
    return g
  }
  function place(o, [x, z]) {
    Object.assign(o, { x, z, y: sim.terrain(x, z), grounded: true, vy: 0, vx: 0, vz: 0 })
  }
  function geometry(i) {
    const g = mock(i),
      m = sim.current
    const hints = []
    for (const [name, points, r] of [
      ['pad', m.pads, 1.33],
      ['spring', m.springs, 1.42],
      ['gate', m.gates, 1.81],
      ['star', m.stars, 1.31],
      ['circle', [m.zone], 3.35],
    ])
      for (const [x, z] of points) {
        const tag = m.name + ' ' + name + ' ' + x + ',' + z
        assert(Math.abs(x) + r < BX && Math.abs(z) + r < BZ, tag + ' outside')
        assert(sim.terrain(x, z) === 0, tag + ' on platform')
        for (const o of m.navBlocks) {
          const d = Math.hypot(x - Math.min(o.r, Math.max(o.l, x)), z - Math.min(o.f, Math.max(o.b, z)))
          assert(d > r + 0.04, tag + ' in cover')
        }
        for (const [a, b, size, kind] of hints) {
          if (name === 'circle' && kind === 'star') continue // only one objective per stage
          assert(Math.hypot(x - a, z - b) > size + r, tag + ' overlaps ' + kind)
        }
        hints.push([x, z, r, name])
      }
    for (const s of [-1, 1]) {
      const x = s * (DECK + 2.39)
      place(g.player, [x, 13.75])
      g.player.yaw = 0
      run(g, 83, { ...flags, forward: 1 })
      assert(g.player.z < 6 && g.player.y === 2, m.name + ' player failed to ascend ramp')
      assert.equal(sim.scenery(new sim.Vec(x, 4, 3.1), new sim.Vec(0, -1, 0), 9), 2, 'Shot stops at deck')
      assert(
        Math.abs(sim.scenery(new sim.Vec(x, 4, 9), new sim.Vec(0, -1, 0), 9) - 3) < 1e-5,
        'Shot stops at ramp'
      )
    }
    for (const type of [0, 2]) {
      for (const [x, z] of [
        [-24, 0],
        [24, 6],
        [-23, 21],
        [26, -19],
        ...m.pads,
        ...m.gates,
        m.zone,
        ...m.stars,
      ]) {
        const p = g.player
        place(p, [x, z])
        g.mobs = []
        const enemy = g.spawn(type, [0, 0])
        enemy.wait = 0
        let pass = false
        for (let j = 0; j < 36 * 24; j++) {
          const d = Math.hypot(x - enemy.x, z - enemy.z)
          if (d < enemy.r + 1.2 || enemy.wind > 0) {
            pass = true
            break
          }
          g.updateMob(enemy, 1 / 24)
        }
        assert(pass, m.name + ' ' + enemy.style + ' could not reach ' + [x, z])
      }
    }
  }
  function travel(i) {
    const events = [],
      g = mock(i, 1, 1, events),
      p = g.player,
      [a, b] = sim.current.gates
    place(p, a)
    p.yaw = 0.256
    run(g)
    assert.equal(p.x, b[0])
    assert.equal(p.z, b[1])
    assert.equal(p.yaw, 0.256)
    assert(p.gateCD > 0 && p.iframe > 0)
    run(g, 185)
    assert.equal(p.x, b[0], 'standing on an exit should never bounce the pilot back')
    place(p, [0, 1])
    run(g)
    place(p, b)
    run(g)
    assert.equal(p.x, a[0])
    assert.equal(events.filter((e) => e[0] === 'gate').length, 2)
  }
  function rewards(i) {
    const events = [],
      g = mock(i, 2, 0, events),
      p = g.player
    for (const pt of sim.current.stars) {
      place(p, pt)
      run(g, 3)
    }
    assert.equal(g.medals, 1)
    assert.equal(g.score, bonusScore)
    assert.equal(p.shield, bonusShield)
    assert.equal(events.filter((e) => e[0] === 'star').length, 3)
    assert.equal(events.filter((e) => e[0] === 'bonus').length, 1)
    g.startWave(2)
    g.spawnCD = 1000
    assert.equal(g.trial.index, 1)
    assert.equal(p.shield, bonusShield)
    place(p, sim.current.zone)
    run(g, 180)
    place(p, [0, 0])
    run(g, 45)
    assert(Math.abs(g.trial.progress - 3) < 0.01 && !g.trial.done)
    place(p, sim.current.zone)
    run(g, 183)
    assert.equal(g.medals, 3)
    assert.equal(p.shield, bonusShield * 2)
    p.iframe = 0
    g.hurt(15, 0, 0)
    assert.equal(p.hp, p.maxHp)
    assert.equal(p.shield, bonusShield * 2 - Math.ceil(15 * g.diff.power))
    p.iframe = 0
    g.hurt(900, 0, 0)
    assert.equal(g.phase, 'lost')
    g.retryWave()
    assert.equal(g.medals, 1)
    assert.equal(p.shield, bonusShield)
    assert.equal(g.trial.progress, 0)
    assert.equal(g.score, bonusScore)
    assert.equal(g.trial.done, false)
    g.startWave(3)
    run(g, 84)
    const e = g.trial.target
    assert(e && e.elite && e.wait === 0 && e.hp > g.campaign.enemies[2].hp)
    g.damage(e, 999, false, null, null)
    run(g, 2)
    assert.equal(g.medals, 5)
    assert.equal(g.trial.done, true)
    assert.equal(p.shield, bonusShield * 2)
    const late = mock(i, 4)
    const second = late.spawn(2, [0, -5])
    second.wait = 0
    late.trial.remaining = 0.011
    run(late, 2)
    assert.equal(late.trial.failed, true)
    late.damage(second, 999, false, null, null)
    run(late, 2)
    assert.equal(late.player.shield, 0)
    assert.equal(late.medals, 0)
    for (const wave of [2, 3, 4]) {
      const skip = mock(i, wave)
      skip.queue.length = 0
      run(skip, 95)
      assert.equal(skip.phase, 'upgrade', 'bonus objectives do not block the next stage')
    }
    g.startWave(stageCount - 1)
    assert.equal(g.trial, null)
    const saved = sim.blankRecords()
    sim.updateRecord(saved, g)
    assert.equal(saved[i].medals, 5)
    const restored = sim.readRecords(JSON.parse(JSON.stringify(saved)))
    assert.equal(restored[i].medals, 5)
    assert(restored.every((r, j) => i === j || !r.medals))
  }

  function spring(i) {
    const events = [],
      g = mock(i, 1, 1, events),
      p = g.player
    const start = sim.current.springs[0]
    place(p, start)
    const target = g.spawn(2, [p.x + 2, p.z])
    Object.assign(target, { x: p.x + 2, z: p.z, y: 1.16, wait: 0, cd: 85, wind: 0, speed: 0 })
    run(g)
    assert(!p.grounded && g.spring.cd > springDelay - 0.05)
    if (i === 4) {
      assert(target.ice > 2.5)
      const oldAge = target.age
      run(g, 25)
      assert.equal(target.age, oldAge)
      assert(events.some(([k]) => k === 'freeze'))
    }
    if (i === 2) {
      run(g, 45)
      assert.equal(g.spring.shots, 0)
      assert(target.hp < target.maxHp)
    }
    if (i === 3) {
      g.hostile(target, g.origin(), 9, 17)
      run(g)
      assert(g.projectiles.some((b) => b.target === target && b.friendly) || target.hp < target.maxHp)
      assert(events.some(([k]) => k === 'reflect'))
    }
    run(g, 115)
    assert(p.grounded)
    if (i === 0) assert(target.hp < target.maxHp && events.some(([k]) => k === 'tide'))
    if (i === 1) assert(g.spring.field && target.sticky > 0 && target.hp < target.maxHp)
    place(p, [0, 0])
    run(g)
    place(p, start)
    run(g)
    assert(!p.grounded)
    assert.equal(events.filter(([k]) => k === 'trick').length, 1, 'cooldown does not stop a second launch')
    run(g, springDelay * 60)
    assert.equal(g.spring.cd, 0)
    assert(!g.spring.field)
    place(p, [0, 0])
    run(g)
    place(p, start)
    run(g)
    assert.equal(events.filter(([k]) => k === 'trick').length, 2)
    g.startWave(1)
    assert.equal(g.spring.cd, 0)
    assert(!g.spring.onLand && !g.spring.active)
  }
  function times() {
    const records = sim.blankRecords(),
      g = mock(4, 5, 2)
    g.phase = 'lost'
    g.time = 172.65
    sim.updateRecord(records, g)
    assert.equal(records[4].times[2], 0)
    g.phase = 'won'
    g.passed = 5
    assert(sim.updateRecord(records, g))
    assert.equal(sim.raceTime(records[4].times[2]), '02:52.7')
    g.time = 175
    assert(!sim.updateRecord(records, g))
    g.time = 133.22
    assert(sim.updateRecord(records, g))
    assert.equal(records[4].times[2], 1332)
    g.settings.level = 0
    g.time = 93
    sim.updateRecord(records, g)
    assert.equal(String(sim.readRecords(records)[4].times), '930,0,1332')
    assert.equal(String(sim.readRecords([{ cleared: 3, times: [-4, '100', 4] }])[0].times), '0,0,0')
    assert.equal(sim.betterTime(1220, 0), 1220)
    assert.equal(sim.betterTime(1492, 1438), 1438)
    assert.equal(sim.betterTime(0, 1612), 1612)
    console.log('PASS per-map and per-difficulty clear time records, rounding and fallback')
  }
  times()
  function reloadChallenges() {
    const { quickLoad, loadWindow, arsenal } = sim
    for (let i = 0; i < 3; i++)
      for (const bonus of [0, 1, 3]) {
        const events = [],
          g = mock(0, 2, 1, events),
          p = g.player
        p.gun = p.next = i
        p.ammo[i] = 0
        g.perks.drop = bonus
        g.tapReload()
        const n = Math.round((p.reloadTime * 0.57) / dt)
        assert.equal(loadWindow(p).ready, false)
        run(g, n)
        assert.equal(loadWindow(p).ready, true)
        assert(g.tapReload())
        assert.equal(p.reload, 0)
        assert.equal(p.ammo[i], g.capacity[i])
        assert.equal(p.goldAmmo[i], quickLoad.rounds[i])
        const e = g.spawn(2, [0, 7])
        Object.assign(e, { wait: 0, x: 0, y: 1.61, z: 7, r: 1.72, hp: 900, maxHp: 900 })
        p.pitch = 0
        g.fire()
        assert.equal(p.goldAmmo[i], quickLoad.rounds[i] - 1)
        if (i === 2) assert.equal(g.projectiles[0].damage, arsenal[i].damage * quickLoad.multiplier)
        else {
          assert(events.some(([k, e]) => k === 'trace' && e.charged))
          const dmg = events.find(([k]) => k === 'damage')[1]
          assert(dmg.crit, 'Aiming at the large visor must register a critical hit')
          assert.equal(
            900 - e.hp,
            Math.round(arsenal[i].damage * quickLoad.multiplier * arsenal[i].count * 1.55)
          )
        }
        assert.equal(events.filter(([k]) => k === 'precision').length, 1)
        g.startWave(2)
        assert(p.goldAmmo.every((x) => x === 0))
      }
    const g = mock(0),
      p = g.player
    // A missed window never delays a normal reload, and mashing R can't retry.
    p.ammo[0] = 0
    g.fire()
    const t = p.reload
    assert(!g.tapReload() && p.reload === t)
    run(g, 47)
    assert(!g.tapReload())
    assert(p.reload > 0)
    run(g, 57)
    assert.equal(p.ammo[0], g.capacity[0])
    assert.equal(p.goldAmmo[0], 0)
    p.ammo[0] = 2
    g.tapReload()
    run(g, 65)
    assert(!g.tapReload())
    g.swap(1)
    run(g, 20)
    assert.equal(p.gun, 1)
    assert.equal(p.ammo[0], 2)
    assert(!g.tapReload())
    console.log('PASS all weapon reload windows, boosted damage, missed timing, swap and stage reset')
  }
  reloadChallenges()
  function powerups() {
    for (const [index, core] of cores.entries()) {
      const events = [],
        g = mock(0, 3, 0, events)
      g.phase = 'upgrade'
      g.upgrade(core)
      g.spawnCD = 1000
      assert.equal(g.perks[core.id], 1)
      const e = g.spawn(2, [0, 3])
      e.wait = 0
      if (index === 0) {
        const a = g.spawn(2, [0, -2]),
          b = g.spawn(2, [0, -6])
        a.wait = b.wait = 0
        g.fire()
        assert.equal(a.hp, a.maxHp - 38)
        assert.equal(b.hp, b.maxHp - 38)
        assert.equal(events.filter(([k]) => k === 'arc').length, 2)
        g.zap(e)
        assert.equal(a.hp, a.maxHp - 38)
      }
      if (index === 1) {
        g.damage(e, 20, false)
        g.damage(e, 20, false)
        assert.equal(e.hp, e.maxHp - 44)
        assert.equal(e.frost, 1.8)
        run(g, 111)
        assert.equal(e.frost, 0)
      }
      if (index === 2) {
        run(g, 42)
        assert.equal(e.hp, e.maxHp - 29)
        assert.equal(g.shots, 0)
        assert.equal(events.filter(([k]) => k === 'drone').length, 1)
      }
    }
    const g = mock(3, 5)
    const boss = g.spawn(3, [0, -6])
    boss.wait = 0
    g.player.iframe = 0
    g.startWind(boss, 'breath', 1.3)
    assert(g.inDanger(boss))
    assert.equal(boss.fan.length, 49)
    const before = g.player.hp
    place(g.player, [10, 0])
    assert(!g.inDanger(boss))
    g.attack(boss)
    assert.equal(before, g.player.hp)
    place(g.player, [0, 9])
    g.player.y = 1.69
    assert(!g.inDanger(boss), 'Jump over the fan')
    g.player.y = 0
    g.attack(boss)
    assert(g.player.hp < before)
    place(g.player, [9.5, -5.1])
    g.startWind(boss, 'breath', 1)
    assert(!g.inDanger(boss), 'Solid screen shields from fire')
    g.attack({ ...boss, act: 'petals' })
    assert(g.projectiles.some((p) => p.turn < 0) && g.projectiles.some((p) => p.turn > 0))
  }
  function shieldTest(i) {
    for (let level = 0; level <= 2; level++) {
      const events = [],
        g = mock(i, 5, level, events)
      g.queue.length = 0
      const boss = g.spawn(3, [0, -6])
      boss.wait = 0
      for (let n = 1; n <= 2; n++) {
        boss.hp = boss.maxHp * (n === 1 ? 0.68 : 0.33)
        g.director(dt)
        assert.equal(g.bossStage, n)
        if (n > level) {
          assert(!g.guarding)
          assert(!g.guard)
          continue
        }
        const guard = g.guard
        assert.equal(guard.type, 1)
        assert(guard.guard && !g.guarding)
        guard.wait = 0
        assert(g.guarding)
        const hp = boss.hp
        g.damage(boss, 100, false)
        assert.equal(Math.round(hp - boss.hp), level === 2 ? 32 : 50)
        if (n === 1) g.damage(guard, 1e4, false)
        else {
          guard.guardLeft = 0.001
          g.director(dt)
          assert(!guard.guard && !guard.dead)
        }
        assert(!g.guarding && !g.guard)
        const after = boss.hp
        g.damage(boss, 100, false)
        assert.equal(Math.round(after - boss.hp), 100)
      }
      assert.equal(events.filter(([k]) => k === 'guardEnd').length, level)
      assert.equal(events.filter(([k, e]) => k === 'rage' && e.link).length, level)
    }
    const g = mock(i, 5, 2)
    const boss = g.spawn(3, [0, -6])
    g.queue.length = boss.wait = 0
    boss.hp = boss.maxHp * 0.48
    g.director(dt)
    const h = g.guard
    h.wait = 0
    boss.hp = boss.maxHp * 0.21
    g.director(dt)
    assert(h !== g.guard && !h.guard && g.guard.guard)
    g.guard.wait = 0
    g.damage(boss, 1e5, false)
    assert(!g.guarding && !g.boss)
    assert(g.mobs.every((e) => e.dead) && !g.queue.length)
    g.startWave(0)
    assert.equal(g.guard, null)
  }
  function iceLanes() {
    const game = mock(4, 5),
      bear = game.spawn(3, [0, -6]),
      p = game.player
    bear.wait = p.iframe = 0
    place(p, [0, 5])
    game.startWind(bear, 'fissure', 1)
    assert(game.inDanger(bear))
    const first = bear.lanes.find((l) => Math.abs(l.x) < 0.001)
    assert(first.w < first.d)
    const tell = bear.wind
    bear.ice = 0.1
    game.updateMob(bear, 0.016)
    assert.equal(bear.wind, tell)
    bear.ice = 0
    game.updateMob(bear, 0.016)
    assert(bear.wind < tell)
    p.x = first.w * 0.5 - 0.01
    assert(game.inDanger(bear))
    p.x += 0.02
    assert(!game.inDanger(bear))
    const before = p.hp
    game.attack(bear)
    assert.equal(p.hp, before)
    p.x = 0
    p.y = 1.1
    assert(!game.inDanger(bear))
    p.y = 1.08
    assert(game.inDanger(bear))
    p.y = 0
    game.startWind(bear, 'fissure', 1)
    assert(bear.lanes.every((l) => l.w > l.d))
    p.x = 24
    assert(!game.inDanger(bear))
    p.x = 0
    game.attack(bear)
    assert(p.hp < before)
    game.attack({ ...bear, act: 'flake' })
    assert(game.projectiles.length >= 18)
  }
  iceLanes()
  powerups()
  for (let i = 0; i < campaigns.length; i++) {
    geometry(i)
    shieldTest(i)
    travel(i)
    rewards(i)
    spring(i)
    console.log(
      'PASS',
      campaigns[i].name,
      'arena clearance, pursuit, gates, bonus routes, checkpoint, jump pad, boss guards'
    )
  }
  assert.equal(sim.readRecords([{}, {}, {}])[3].medals, 0)
  assert.equal(sim.readRecords([{ medals: 255 }])[0].medals, 7)
  console.log('PASS all three cores, reflected shots, dragon breath, ice lanes, cover and shield carry')
}

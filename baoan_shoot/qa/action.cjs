// Offline campaign played through the public controls and camera. No
// teleportation, injected damage, mocked objectives or forced victory.
const test = require('./browser.cjs'),
  assert = require('node:assert/strict')
test(
  async (p, shot, wait) => {
    const click = (a) =>
      p.click('#dialog:not([hidden]) [data-action="' + a + '"], #home:not([hidden]) [data-action="' + a + '"]')
    const key = (k) => p.keyboard.press(k)
    const step = (n) => p.evaluate((n) => demo.advance(n), n)
    const run = (until, frames = 6000) =>
      p.evaluate(([until, frames]) => autoRun(until, frames), [until, frames])
    await p.evaluate(() => {
      const g = demo.g
      g.settings.mute = true
      g.settings.lockMouse = false
      const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
      const bearing = (a, b) => Math.atan2(b.x - a.x, a.z - b.z)
      const dt = 1 / 60
      let blind = 0,
        walk
      const modes = new Set()
      window.autoRun = (until, frames) => {
        const s = g.sim,
          p = s.p,
          ctrl = g.input
        const steer = (dest) => {
          if (!dest) return
          const route = dest === s.waypoint ? s.route : null
          walk.x = p.x
          walk.z = p.z
          const waypoint = route?.[1]
            ? route[2] && dist(p, route[1]) < 0.62
              ? route[2]
              : route[1]
            : s.nav.guide(walk, dest, dt)
          if (dest.kind === 'stop' && s.nearStop === dest) {
            ctrl.edge.add('KeyE')
            return
          }
          if (dist(p, dest) < 0.54) return
          ctrl.down.add('KeyW')
          ctrl.down.add('ShiftLeft')
          ctrl.yaw = bearing(p, waypoint)
          ctrl.pitch = 0.023
          walk.slow = p.speed < 0.34 ? walk.slow + dt : 0
          if (walk.slow > 0.34) ctrl.edge.add('Space')
        }
        walk = { id: 501, x: p.x, z: p.z, body: 0.34, height: 1.76, navTime: 0, path: [], slow: 0 }
        for (let n = 0; n < frames && g.state === 'play'; n++) {
          ctrl.reset()
          if (until === 'battle' && s.active) break
          if (until === 'hold' && s.objective.inside && s.objective.progress > 0.29) break
          if (until === 'boss' && s.boss?.phase === 2) break
          if (until !== 'wait') {
            if (!s.active || s.tethered) steer(s.waypoint)
            else {
              const live = s.enemies.filter((e) => !e.dead).sort((a, b) => a.hp - b.hp)
              const cam = g.r.camera
              let found = false
              for (const e of live) {
                if (!e.hp) continue
                for (let j = 0; j < 4; j++) {
                  g.camera.place(dt, true)
                  ctrl.yaw = bearing(cam.position, e)
                  ctrl.pitch = Math.atan2(e.y - cam.position.y, dist(cam.position, e))
                }
                const data = {}
                g.camera.apply(data, dt)
                const shot = s.trace(data.origin, data.dir, 169, 0.003)
                if (!shot.target) continue
                const q = { x: p.x, y: p.y + 1.47, z: p.z },
                  v = { x: shot.point.x - q.x, y: shot.point.y - q.y, z: shot.point.z - q.z }
                const mag = Math.hypot(v.x, v.y, v.z)
                if (g.space.ray(q, { x: v.x / mag, y: v.y / mag, z: v.z / mag }, mag) < mag - 0.002) continue
                ctrl.down.add('aim')
                ctrl.down.add('fire')
                found = true
                break
              }
              if (found) blind = 0
              else {
                blind += dt
                if (s.waypoint && !s.objective.inside) steer(s.waypoint)
                else if (!s.waypoint && blind > 0.5 && live.length) steer(live[0])
              }
              if (!p.support) ctrl.edge.add('KeyX')
              if (!p.emp && live.some((e) => dist(e, p) < p.empRadius)) ctrl.edge.add('KeyQ')
              if (!live.length && !p.reload && p.ammo < p.mag) ctrl.edge.add('KeyR')
            }
          }
          g.t += dt
          g.step(dt)
          if (s.objective) modes.add(s.objective.kind)
        }
        ctrl.reset()
        g.ui.hint('')
        g.frame(0.001)
        return {
          map: g.profile.id,
          state: g.state,
          stage: s.stage,
          active: s.active,
          hp: Math.round(p.hp),
          score: s.score,
          kills: s.kills,
          time: +s.time.toFixed(1),
          progress: s.objective.progress,
          xy: [p.x, p.z].map((x) => +x.toFixed(2)),
          near: s.nearStop?.name,
          title: s.title,
          left: s.remaining,
          boss: s.boss?.type,
          types: [...modes],
          n: s.enemies.filter((e) => !e.dead).map((e) => e.type),
        }
      }
    })
    for (const map of ['baoan', 'campus']) {
      const prefix = map === 'campus' ? 'campus-' : ''
      if (prefix) {
        await p.click('[data-map=campus]')
        await p.waitForFunction(() => demo.space.mapId === 'campus' && !demo.g.loading)
      }
      await p.click('[data-diff="1"]')
      await click('mission')
      await step(3)
      await key('m')
      const time = await p.evaluate(() => demo.sim.time)
      await step(80)
      assert.equal(await p.evaluate(() => demo.sim.time), time)
      await shot(prefix + 'map')
      await key('m')
      await key('v')
      await key('3')
      await p.mouse.down({ button: 'right' })
      await step(28)
      if (!prefix) await shot('scope')
      await p.mouse.up({ button: 'right' })
      await key('1')
      await key('v')
      await step(36)
      for (let i = 0; i < 4; i++) {
        const battle = await run('battle')
        console.log('Ready', JSON.stringify(battle))
        assert.ok(battle.active && battle.stage === i)
        if (i === 1) await run('hold')
        else if (i === 3) await run('boss')
        else await run('short', 9)
        await shot(prefix + ['battle', 'defense', 'signals', 'boss'][i])
        const result = await run('complete')
        console.log('Done', JSON.stringify(result))
        assert.equal(result.state, i === 3 ? 'won' : 'upgrade')
        if (i !== 3) {
          if (i === 0) await shot(prefix + 'upgrade')
          await key(i === 2 ? '2' : '1')
          await step(2)
        } else {
          assert.equal(result.kills, 33)
          assert.equal(result.boss, map === 'campus' ? 5 : 2)
          assert.equal(result.types.length, 4)
          await shot(prefix + 'won')
        }
      }
      await click('mission')
      await run('battle')
      const dead = await run('wait', 3300)
      assert.equal(dead.state, 'lost')
      await click('retry')
      await step(6)
      assert.equal(await p.evaluate(() => demo.sim.p.hp), 100)
      await key('Escape')
      await click('menu')
      await step(1)
      console.log('PASS', map, 'campaign, upgrades, death and retry')
    }
  },
  1280,
  720
)

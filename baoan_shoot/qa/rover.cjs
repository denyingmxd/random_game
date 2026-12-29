const test = require('./browser.cjs')
test(
  async (p, shot, wait, file) => {
    const assert = require('node:assert/strict')
    const key = (k) => p.keyboard.press(k)
    const step = (n = 1) =>
      p.evaluate((n) => {
        const g = demo.g,
          s = g.sim
        demo.advance(n)
        g.ui.hint('')
        g.hud.update(0)
        return {
          phase: g.state,
          can: s.linkable?.name,
          dog: !!s.companion,
          shots: window.dogShots,
          x: s.companion?.x,
          leash: s.companion?.leash,
          remaining: s.remaining,
          added: s.score,
          kills: s.kills,
        }
      }, n)
    await p.evaluate(() => {
      demo.g.settings.lockMouse = false
      demo.g.settings.mute = true
    })
    for (const id of ['baoan', 'campus']) {
      if (id === 'campus') {
        await p.click('button[data-map=campus]')
        await p.waitForFunction(() => demo.space.mapId === 'campus' && !demo.g.loading)
      }
      await p.click('[data-diff="1"]')
      await p.click('[data-action=mission]')
      const point = await p.evaluate(() => {
        const g = demo.g,
          s = g.sim
        Object.assign(s.p, { x: 0, z: s.target.z + 17 })
        g.input.sync()
        demo.advance(2)
        const a = s.enemies.find((e) => e.type === 3)
        for (let i = 0; i < 18; i++) {
          const u = { x: a.x + Math.sin(0.35 * i) * 5.9, z: a.z + Math.cos(0.35 * i) * 5.9 }
          if (!s.nav.free(u.x, u.z, 0.42, 1.74) || !s.nav.clear(u, a, 0.34, 1.2)) continue
          Object.assign(s.p, { ...u, yaw: Math.atan2(a.x - u.x, u.z - a.z), pitch: -0.041 })
          break
        }
        g.camera.reset()
        g.input.sync()
        if (!g.fx.watchDog) {
          const base = g.fx.fire.bind(g.fx)
          g.fx.fire = (ev) => {
            if (ev.type === 'allyShot' && ev.from.y < 1.1) window.dogShots++
            base(ev)
          }
          g.fx.watchDog = true
        }
        window.dogShots = 0
        return [s.active, s.p.x, s.p.z, a.x, a.z]
      })
      console.log(id, point)
      await key('q')
      let q = await step(39)
      console.log('Q', q)
      assert.ok(q.can && !q.dog)
      await shot(id + '-linkable', 100)
      await key('e')
      const hit = await step(17)
      console.log('E', hit)
      assert.ok(hit.dog && hit.remaining === q.remaining - 1 && hit.kills === q.kills + 1 && !hit.can)
      await shot(id + '-friend', 120)
      const after = await step(207)
      assert.ok(after.dog && after.shots >= 1 && Number.isFinite(after.x))
      await shot(id + '-friendRun', 115)
      await key('x')
      const joined = await step(3)
      assert.ok(joined.dog)
      await key('m')
      await step(2)
      await shot(id + '-friendMap', 100)
      await key('m')
      const ok = await p.evaluate(() => {
        const s = demo.sim
        s.p.protection = 25
        demo.advance(1480)
        return [s.companion === null, s.phase]
      })
      console.log('expiration', ok)
      assert.ok(ok[0])
      if (ok[1] === 'upgrade') await key('1')
      await key('p')
      await p.click('[data-action=menu]')
    }
  },
  1280,
  720
)

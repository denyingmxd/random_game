const test = require('./browser.cjs')
test(
  async (p, shot, wait, file) => {
    const assert = require('node:assert/strict')
    const key = (k) => p.keyboard.press(k),
      step = (n = 1, dt = 1 / 60) =>
        p.evaluate(
          ([n, dt]) => {
            const g = demo.g
            demo.advance(n, dt)
            g.ui.hint('')
            g.hud.update(0)
            return [
              g.state,
              g.outings.active,
              g.outings.riding,
              g.outings.venue?.height,
              g.outings.venue?.q?.score,
            ]
          },
          [n, dt]
        )
    await p.evaluate(() => (demo.g.settings.lockMouse = false))
    for (const map of ['baoan', 'campus']) {
      const wheel = map === 'baoan',
        name = wheel ? 'wheel' : 'hoops'
      if (!wheel) {
        await p.click('[data-map=campus]')
        await p.waitForFunction(() => demo.g.space.mapId === 'campus' && !demo.g.loading)
      }
      await p.click('[data-action=free]')
      await key('m')
      await key('7')
      await step()
      const info = await p.evaluate(() => {
        const g = demo.g,
          v = g.profile.activity
        Object.assign(g.sim.p, { x: v.x, z: v.z, yaw: -1.57 })
        g.input.sync()
        demo.advance(3)
        g.ui.hint('')
        g.hud.update(0)
        return [g.outings.nearby, g.space.free(v.x, v.z, 0.34), g.destination?.name]
      })
      console.log('near', info)
      assert.ok(info[0] && info[1])
      await shot(name + '-ready')
      await key('e')
      const a = await step(3)
      assert.ok(a[1])
      console.log('entered', a)
      await shot(name + '-enter')
      if (wheel) {
        console.log('wheel', await step(465, 0.052))
        await shot('wheel-high')
        await key('g')
        await step(2)
        await shot('wheel-photo')
        await key('g')
        console.log('resume', await step(16))
        await key('v')
        await p.keyboard.down('ArrowLeft')
        await step(44)
        await p.keyboard.up('ArrowLeft')
        await shot('wheel-manual')
        await key('e')
        assert.ok(!(await step(3))[1])
        await key('e')
        assert.ok((await step(1))[1])
        const out = await step(580, 0.1)
        console.log('done', out)
        assert.ok(!out[1])
      } else {
        await p.keyboard.down('Space')
        await step(25)
        await shot('hoops-charge')
        await p.keyboard.up('Space')
        await step(37)
        await shot('hoops-shot')
        await step(39)
        await shot('hoops-net')
        await key('p')
        await p.click('[data-action=resume]')
        const scores = await p.evaluate(() => {
          const g = demo.g,
            b = g.outings.venue.q
          const dt = 1 / 60
          for (let i = 0; i < 3000 && b.state !== 'done'; i++) {
            if (b.state === 'ready' && b.power < b.goal) g.input.down.add('Space')
            else g.input.down.delete('Space')
            g.t += dt
            g.step(dt)
          }
          g.frame(0.016)
          return [b.results, b.score, b.longest, g.record.hoops]
        })
        console.log(scores)
        assert.ok(scores[1] >= 23 && scores[3] === scores[1])
        await shot('hoops-finish')
        await key('e')
        assert.ok(!(await step(2))[1])
      }
      await key('p')
      await p.click('[data-action=menu]')
      await step()
    }
  },
  1280,
  720
)

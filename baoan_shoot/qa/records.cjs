const test = require('./browser.cjs')
test(
  async (p, shot, wait, file) => {
    const assert = require('node:assert/strict')
    const key = (k) => p.keyboard.press(k),
      act = (m) => p.click('[data-action="' + m + '"]'),
      start = (m) => p.click('[data-challenge="' + m + '"]')
    const step = (n = 2, dt = 0.04) =>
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
            g.record.rides,
            !!g.sim.car,
            g.pursuit.running,
            g.circuit.running,
            g.tour.site?.name,
          ]
        },
        [n, dt]
      )
    await p.evaluate(() => {
      demo.g.settings.lockMouse = false
    })
    for (const map of ['baoan', 'campus']) {
      if (map === 'campus') {
        await p.click('button[data-map=campus]')
        await p.waitForFunction(() => demo.space.mapId === 'campus' && !demo.g.loading)
      }
      await shot(map + '-menu', 150)
      await act('records')
      await shot(map + '-records', 230)
      await start('local')
      let active = await step(5)
      console.log('local', map, active)
      assert.ok(active[1] && active[2] === (map === 'baoan'))
      if (active[2]) {
        await step(275, 0.1)
        assert.equal(await p.evaluate(() => demo.g.outings.follow), true)
        await shot('wheel-city-view', 120)
        const info = await step(295, 0.1)
        assert.ok(!info[1] && info[3] === 1)
      } else {
        await p.keyboard.down('Space')
        await step(35, 0.016)
        await shot('postgame-hoops', 150)
        await p.keyboard.up('Space')
        await step(56, 0.02)
        await key('e')
        assert.ok(!(await step())[1])
      }
      await key('p')
      await act('menu')
      for (const opt of ['pursuit', 'race', 'album']) {
        await act('records')
        await start(opt)
        if (opt === 'album') await p.click('.postcard[data-sight="3"]')
        const check = await step(7)
        if (opt === 'pursuit') assert.ok(check[4] && check[5] && !check[6])
        else if (opt === 'race') assert.ok(check[4] && check[6] && !check[5])
        else assert.ok(!check[4] && check[7])
        await key('p')
        await act('menu')
        console.log(opt, ...check)
      }
      await p.evaluate(() => {
        const r = demo.g.record
        r.scores = [2375, 5567, 10744]
        r.waves = [1, 11, 5]
        r.survival = [400, 12780, 6880]
        r.race = 51.583
        r.pursuit = 17.09
        r.hoops = 19
        demo.g.ui.save()
      })
      await act('records')
      await shot(map + '-record-values', 240)
      await act('close')
      await act('settings')
      await p.click('[data-action=restore]')
      await act('close')
      const keep = await p.evaluate(() => {
        const g = demo.g
        g.settings.lockMouse = false
        return [g.record.scores[2], g.record.waves[1], g.record.pursuit, g.record.rides]
      })
      assert.deepEqual(keep, [10744, 11, 17.09, map === 'campus' ? 0 : 1])
    }
    for (const [width, height] of [
      [1000, 590],
      [856, 480],
      [390, 844],
      [1500, 880],
    ]) {
      await p.setViewport({ width, height, deviceScaleFactor: 1 })
      await p.evaluate(() => demo.g.frame(0.016))
      const ok = await p.evaluate(() => {
        const a = document.querySelector('.foot>div'),
          b = document.querySelector('.foot .weather'),
          c = document.querySelector('.home-copy'),
          k = document.querySelector('[data-action=records]')
        return [
          a.getBoundingClientRect().bottom < innerHeight,
          b.getBoundingClientRect().width < 2 ||
            a.getBoundingClientRect().right + 8 < b.getBoundingClientRect().left,
          c.getBoundingClientRect().bottom < a.getBoundingClientRect().top,
          k.getBoundingClientRect().right < innerWidth,
        ]
      })
      console.log(width, ok)
      if (!ok.every(Boolean)) await shot('record-issue-' + width)
      assert.ok(ok.every(Boolean))
    }
  },
  1366,
  768
)

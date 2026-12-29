const test = require('./browser.cjs')
test(
  async (p, shot, wait, file) => {
    const assert = require('node:assert/strict')
    const key = (k) => p.keyboard.press(k)
    const act = (n) => p.click('[data-action="' + n + '"]')
    const step = (n = 1) =>
      p.evaluate((n) => {
        const g = demo.g,
          s = demo.sim
        demo.advance(n)
        g.hud.update(0)
        return [
          s.p.x,
          s.p.z,
          g.hud.big,
          s.nearStop?.name,
          s.stops.map((o) => o.name),
          g.tour.site?.name,
          g.tour.waypoint?.name,
          s.p.ammo,
          !!s.car,
          !!g.hud.arrival,
        ]
      }, n)
    await p.evaluate(() => {
      demo.g.settings.mute = true
      demo.g.settings.lockMouse = false
    })
    for (const area of ['baoan', 'campus']) {
      if (area === 'campus') {
        await p.click('button[data-map=campus]')
        await p.waitForFunction(() => demo.space.mapId === 'campus' && !demo.g.loading)
      }
      await act('free')
      await step(2)
      await key('y')
      const before = await step(5)
      assert.equal(before[6], before[4][0])
      await key('m')
      await step(1)
      const coords = await p.evaluate(() => {
        const h = demo.g.hud,
          row = h.plan.rows.find((r) => r.express === 1)
        return [((row.left + row.right) * 0.5 * innerWidth) / h.w, (row.y * innerHeight) / h.h]
      })
      await p.mouse.move(...coords)
      await step(1)
      await shot(area + '-express', 100)
      await p.mouse.click(...coords)
      const moved = await step(22)
      assert(!moved[2] && moved[9])
      assert.equal(moved[3], before[4][1])
      assert.equal(moved[6], before[5])
      assert.equal(moved[7], before[7])
      console.log('click', area, moved)
      await shot(area + '-arrival', 150)
      await key('m')
      await key('8')
      const back = await step(19)
      assert.equal(back[3], before[4][0])
      assert.equal(back[5], before[5])
      await key('e')
      const ride = await step(143)
      assert.equal(ride[3], before[4][1])
      assert.equal(ride[9], false)
      await key('m')
      await key('8')
      await step(1)
      await key('m')
      await key('9')
      const again = await step(6)
      assert.equal(again[3], before[4][1])
      await key('p')
      await act('menu')
      for (const mode of ['mission', 'endless']) {
        await act(mode)
        const start = await step(1)
        await key('m')
        await key('9')
        const test = await step(6)
        assert.equal(test[2], true)
        assert.equal(test[3], null)
        assert.equal(test[0], start[0])
        assert.equal(test[1], start[1])
        await key('m')
        await key('p')
        await act('menu')
      }
      await act('records')
      await p.click('[data-challenge=race]')
      await step(2)
      await key('t')
      await key('m')
      await key('8')
      const car = await step(4)
      assert.ok(car[8] && car[2])
      await key('m')
      await key('p')
      await act('menu')
    }
    console.log(
      'PASS direct transfer, retained navigation, station return, no shortcut in vehicle or in combat'
    )
  },
  1366,
  768
)

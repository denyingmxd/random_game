// Follow game-provided route arrows using movement controls, with ambient traffic enabled.
require('./browser.cjs')(
  async (p, shot, wait, file) => {
    const assert = require('node:assert/strict')
    const key = (k) => p.keyboard.press(k)
    const act = (n) => p.click('[data-action="' + n + '"]')
    await p.evaluate(() => {
      const g = demo.g
      g.settings.lockMouse = false
      g.settings.mute = true
    })
    const segment = async (which) =>
      p.evaluate((which) => {
        const g = demo.g,
          s = g.sim,
          p = s.p,
          nav = g.tour
        const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
        const t0 = s.time
        let node = 1,
          way = null,
          guard = 0
        const touch = () => (which === 'stop' ? !!s.nearStop : g.outings.nearby)
        let last = {}
        for (let j = 0; j < 2100 && !touch(); j++) {
          const route = nav.route,
            goal = nav.waypoint
          if (!goal) break
          if (route !== way) {
            way = route
            node = 1
          }
          while (node < route.length - 1 && dist(route[node], p) < 0.72) node++
          const v = route[node] || goal
          g.input.yaw = Math.atan2(v.x - p.x, p.z - v.z)
          g.input.down.add('KeyW')
          if (dist(p, v) > 2) g.input.down.add('ShiftLeft')
          else g.input.down.delete('ShiftLeft')
          const dt = 0.04
          g.t += dt
          g.step(dt)
          guard = p.speed < 0.04 ? guard + 1 : 0
          if (guard > 170) break
          last = {
            x: p.x.toFixed(2),
            z: p.z.toFixed(2),
            goal: goal.name,
            vx: v.x.toFixed(2),
            vz: v.z.toFixed(2),
          }
        }
        g.input.down.clear()
        demo.advance(6)
        g.ui.hint('')
        g.hud.update(0)
        return [
          touch(),
          s.nearStop?.name || nav.site?.name,
          Math.round(s.time - t0),
          last,
          s.space.traffic.length,
        ]
      }, which)
    for (const id of ['baoan', 'campus']) {
      if (id === 'campus') {
        await p.click('button[data-map=campus]')
        await p.waitForFunction(() => demo.space.mapId === 'campus' && !demo.g.loading)
      }
      await act('free')
      await key('y')
      await p.evaluate(() => demo.advance(3))
      const near = await segment('stop')
      console.log(id, 'walk from spawn', near)
      await shot(id + '-walk-to-bus', 120)
      assert(near[0] && near[4] === 8)
      await key('e')
      const arrived = await p.evaluate(() => {
        demo.advance(9)
        return demo.sim.nearStop?.name
      })
      assert(arrived && arrived !== near[1])
      const venue = await segment('venue')
      console.log(id, 'walk from shuttle to venue', venue)
      await shot(id + '-walk-to-venue', 120)
      assert(venue[0])
      await key('e')
      assert(
        await p.evaluate(() => {
          demo.advance(5)
          return demo.g.outings.active
        })
      )
      await key('e')
      await p.evaluate(() => demo.advance(2))
      await key('p')
      await act('menu')
    }
    console.log('PASS follow ground arrows on foot past traffic, use shuttle, enter both local activities')
  },
  1280,
  720
)

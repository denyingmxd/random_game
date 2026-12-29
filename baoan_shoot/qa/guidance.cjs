const test = require('./browser.cjs')
test(
  async (p, shot, wait, file) => {
    const assert = require('node:assert/strict')
    const key = (k) => p.keyboard.press(k),
      step = (n = 1) =>
        p.evaluate((n) => {
          const g = demo.g
          demo.advance(n)
          g.ui.hint('')
          g.hud.update(0)
          return {
            stage: g.state,
            map: g.hud.big,
            site: g.tour.site?.name,
            tip: g.gps.tip,
            route: g.route,
            kind: g.tour.site?.kind,
            vehicle: !!g.sim.car,
            ammo: g.sim.p.ammo,
          }
        }, n)
    await p.evaluate(() => (demo.g.settings.lockMouse = false))
    for (const map of ['baoan', 'campus']) {
      const bay = map === 'baoan'
      if (!bay) {
        await p.click('[data-map=campus]')
        await p.waitForFunction(() => demo.g.space.mapId === 'campus' && !demo.g.loading)
      }
      await p.click('[data-action=free]')
      await step()
      await key('m')
      const n = await step()
      assert.equal(n.map, true)
      const [x, y, a, b] = await p.evaluate((bay) => {
        const h = demo.g.hud,
          q = h.plan,
          w = innerWidth / h.w,
          s = innerHeight / h.h
        return [
          (q.cx + (25 - q.centre.x) * q.k) * w,
          (q.cy + ((bay ? 106 : -95) - q.centre.z) * q.k) * s,
          q.rows[6].left * w + 32,
          q.rows[6].y * s,
        ]
      }, bay)
      await p.mouse.move(x, y)
      await step()
      await shot(map + '-pin', 105)
      await p.mouse.click(x, y)
      const pin = await step()
      assert.equal(pin.kind, 'pin')
      assert.equal(pin.map, false)
      assert.equal(pin.ammo, n.ammo)
      await shot(map + '-marked', 120)
      await key('m')
      await step()
      await p.mouse.click(x, y, { button: 'right' })
      const cleared = await step()
      assert.equal(cleared.site, undefined)
      await key('m')
      await step()
      await p.mouse.click(a, b)
      let play = await step()
      assert.ok(['wheel', 'hoops'].includes(play.kind))
      console.log(map, 'on foot', play.site, play.route.length)
      const at = await p.evaluate(() => {
        const g = demo.g,
          c = g.sim.cars[0]
        Object.assign(g.sim.p, { x: c.x, z: c.z + 1.91 })
        demo.advance(3)
        return g.sim.nearCar !== null
      })
      assert.ok(at)
      await key('e')
      let drive = await step(7)
      console.log('drive', drive)
      assert.ok(drive.vehicle && drive.tip.length && drive.route.length >= 3)
      await shot(map + '-driveGPS', 135)
      await key('m')
      await step()
      await shot(map + '-GPSmap', 120)
      await key('m')
      await key('v')
      await step(6)
      await shot(map + '-GPSdash', 130)
      await key('t')
      await step(6)
      await key('m')
      await step()
      await shot(map + '-raceMap', 100)
      await key('m')
      await key('t')
      await step(4)
      await key('p')
      await p.click('[data-action=menu]')
    }
  },
  1280,
  720
)

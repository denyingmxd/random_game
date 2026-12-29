const test = require('./browser.cjs')
test(
  async (p, shot, wait, file) => {
    const assert = require('node:assert/strict')
    const key = (k) => p.keyboard.press(k)
    const advance = (n = 1) =>
      p.evaluate((n) => {
        const g = demo.g
        demo.advance(n)
        g.ui.hint('')
        g.hud.update(0)
        return [!!g.sim.car, g.pursuit.running, g.pursuit.time, g.sim.racing]
      }, n)
    const run = ({ stopAt, hold }) => {
      const g = demo.g,
        s = g.sim,
        c = s.car,
        a = g.pursuit,
        dt = 1 / 60
      const dist = (u, v) => Math.hypot(u.x - v.x, u.z - v.z)
      const controls = g.input
      const path = a.course
      let j = 0,
        closest = Infinity
      if (!window.practice) window.practice = { pos: a.launch - 21, maxError: 0, crashes: 0 }
      const h = window.practice
      for (; j < 4500; j++) {
        if (a.finished || !a.running) break
        if (a.ready && a.hits === stopAt && !hold) break
        if (a.hits >= stopAt && hold && a.cooldown > 0 && a.cooldown < 5.23) break
        let best = Infinity,
          newS = h.pos
        for (let t = h.pos - 3.5; t <= h.pos + 4; t += 0.25) {
          const d = dist(c, path.sample(t))
          if (d < best) {
            newS = t
            best = d
          }
        }
        h.pos = newS
        h.maxError = Math.max(best, h.maxError)
        const lead = a.mileage - h.pos
        const bend = [0, 7, 14, 20].some((q) => path.sample(h.pos + q).curve)
        const u = path.sample(h.pos + Math.max(6, Math.min(c.speed * 0.51, 9.2)))
        const bearing = Math.atan2(u.x - c.x, c.z - u.z) - c.yaw
        const d = Math.atan2(Math.sin(bearing), Math.cos(bearing))
        const target = Math.max(
          5,
          Math.min(23, bend ? 11.8 : 25, (a.started ? a.speed : 17) + (lead - 14) * 0.72)
        )
        controls.down.clear()
        if (c.speed < target - 0.4) controls.down.add('KeyW')
        else if (c.speed > target + 2.5) controls.down.add('KeyS')
        if (d > 0.066) controls.down.add('KeyD')
        if (d < -0.066) controls.down.add('KeyA')
        if (a.ready) controls.edge.add('KeyQ')
        if (s.crashCooldown > 0.539) h.crashes++
        g.t += dt
        g.step(dt)
      }
      controls.down.clear()
      g.frame(0.0002)
      g.ui.hint('')
      g.hud.update(0)
      return [
        a.started,
        a.won,
        a.hits,
        a.ready,
        a.gap?.toFixed(2),
        a.time.toFixed(2),
        c.speed.toFixed(2),
        h.crashes,
        h.maxError.toFixed(1),
        [c.x.toFixed(), c.z.toFixed()],
        g.record.pursuit,
        j,
      ]
    }
    await p.evaluate(() => {
      demo.g.settings.lockMouse = false
      demo.g.settings.mute = true
    })
    for (const id of ['baoan', 'campus']) {
      if (id === 'campus') {
        await p.click('button[data-map=campus]')
        await p.waitForFunction(() => demo.space.mapId === 'campus' && !demo.g.loading)
      }
      await p.click('[data-action=free]')
      await p.evaluate(() => {
        const g = demo.g,
          c = g.sim.cars[0]
        window.practice = null
        Object.assign(g.sim.p, { x: c.x, z: c.z + 1.91 })
        g.input.sync()
        demo.advance(5)
      })
      await key('e')
      assert.ok((await advance(3))[0])
      await key('x')
      await advance(7)
      await shot(id + '-pursuitStart', 110)
      await key('m')
      await advance(1)
      await shot(id + '-pursuitMap', 110)
      await key('m')
      await key('x')
      const cancel = await advance(2)
      assert.ok(!cancel[1] && !cancel[3])
      await key('x')
      await advance(2)
      let r = await p.evaluate(run, { stopAt: 0 })
      console.log('lock1', id, r)
      assert.ok(r[3])
      await shot(id + '-pursuitLock', 140)
      await key('m')
      const before = await advance(1)
      await key('q')
      await key('1')
      const after = await advance(35)
      assert.equal(before[2], after[2])
      await shot(id + '-chaseMap', 110)
      await key('m')
      await key('q')
      let result = await p.evaluate(run, { stopAt: 1, hold: true })
      console.log('emp1', id, result)
      assert.equal(result[2], 1)
      await shot(id + '-pursuitEmp', 140)
      r = await p.evaluate(run, { stopAt: 1 })
      console.log('lock2', id, r)
      assert.ok(r[3])
      await shot(id + '-pursuitTurn', 140)
      await key('v')
      await advance(3)
      await shot(id + '-pursuitCockpit', 140)
      r = await p.evaluate(run, { stopAt: 4 })
      console.log('won', id, r)
      assert.ok(r[1] && r[2] === 3 && r[10] > 0 && r[10] < 75)
      await shot(id + '-pursuitWin', 140)
      await key('t')
      const timing = await advance(1)
      assert.ok(timing[3] && !timing[1])
      await key('t')
      await key('p')
      await p.click('[data-action=menu]')
    }
  },
  1280,
  720
)

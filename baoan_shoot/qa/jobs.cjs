// Drives the same keyboard, mouse and camera controls as a player on both
// maps. No teleports, forced hits or injected progress on the walking routes.
const test = require('./browser.cjs')
const assert = require('node:assert/strict')
test(
  async (p, shot, wait) => {
    const key = (k) => p.keyboard.press(k)
    const act = (a) =>
      p.click(
        ['#home', '#sheet', '#dialog', '#nav']
          .map((id) => id + ':not([hidden]) [data-action="' + a + '"]')
          .join(',')
      )
    const step = (n = 3) => p.evaluate((n) => demo.advance(n), n)
    const read = () =>
      p.evaluate(() => {
        const g = demo.g,
          s = g.sim
        return {
          state: g.state,
          near: g.jobNearby,
          active: s.active,
          job: !!s.incident,
          free: s.free,
          wave: s.wave,
          hp: s.p.hp,
          kills: s.kills,
          score: s.score,
          remaining: s.remaining,
          shots: s.shots,
          breaks: s.incident?.breaks,
          map: g.profile.id,
          nav: g.tour.site?.kind,
          stage: s.stage,
          targets: s.targets.length,
          saved: g.record.flights[1],
          campaign: g.record.scores[1],
          best: g.record.examBest,
          papers: g.record.papers,
          big: g.hud.big,
          live: s.enemies.filter((e) => !e.dead).length,
        }
      })
    const walk = async () =>
      p.evaluate(() => {
        const g = demo.g,
          s = g.sim,
          p = s.p,
          nav = g.tour
        const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
        const t0 = s.time
        let node = 1,
          way = null,
          guard = 0
        const touch = () => g.jobNearby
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
      })

    const playUntil = async (wave = 4, waitForLoss = false) =>
      p.evaluate(
        ([until, waitForLoss]) => {
          const g = demo.g,
            s = g.sim,
            ctrl = g.input,
            dt = 1 / 60
          const d = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
          for (let i = 0; i < 4200 && g.state === 'play' && s.wave < until; i++) {
            ctrl.reset()
            if (!waitForLoss) {
              const live = s.enemies.filter((e) => !e.dead)
              const v = live.find((e) => e.relay) || live.at(-1)
              if (v) {
                const cam = g.r.camera
                for (let j = 0; j < 4; j++) {
                  g.camera.place(dt, true)
                  ctrl.yaw = Math.atan2(v.x - cam.position.x, cam.position.z - v.z)
                  ctrl.pitch = Math.atan2(v.y - cam.position.y, d(cam.position, v))
                }
                ctrl.down.add('aim')
                ctrl.down.add('fire')
              }
            }
            g.t += dt
            g.step(dt)
          }
          ctrl.reset()
          g.ui.hint('')
          g.frame(0.016)
        },
        [wave, waitForLoss]
      )
    await p.evaluate(() => {
      demo.g.settings.lockMouse = false
      demo.g.settings.mute = true
    })
    for (const id of ['baoan', 'campus']) {
      if (id === 'campus') {
        await p.click('button[data-map=campus]')
        await p.waitForFunction(() => demo.space.mapId === 'campus' && !demo.g.loading)
      }
      const exam = id === 'campus'
      await act('job')
      await step(1)
      await shot(id + '-dispatch', 240)
      await act('job-route')
      await step()
      assert.equal((await read()).nav, 'job')
      await key('l')
      assert(!(await read()).nav)
      await key('m')
      await step(1)
      await shot(id + '-dispatch-map', 130)
      const row = await p.evaluate(() => {
        const h = demo.g.hud,
          r = h.plan.rows.find((r) => r.index === demo.g.profile.job)
        return [((r.left + r.right) * innerWidth) / (2 * h.w), (r.y * innerHeight) / h.h]
      })
      await p.mouse.click(...row)
      assert.equal((await read()).nav, 'job')
      assert(!(await read()).big)
      await key('m')
      await key('l')
      assert(!(await read()).nav)
      await key('l')
      const arrived = await walk()
      console.log('Reached', id, ...arrived)
      assert(arrived[0] && arrived[4] === 8)
      await key('e')
      await step(5)
      let r = await read()
      if (!exam) {
        assert(r.job && r.active && r.wave === 1 && r.shots === 0 && !r.free && r.live === 3)
        await key('m')
        await step(80)
        await shot('flight-zone', 180)
        assert((await read()).big)
        await key('m')
        await playUntil(4, true)
        assert.equal((await read()).state, 'lost')
        await shot('flight-lost', 200)
        await act('retry')
        await step(18)
        r = await read()
        assert(r.hp === 100 && r.remaining === 9 && r.active)
        await p.evaluate(() => {
          demo.g.ui.hint('')
          demo.advance(3)
        })
        await shot('flight-first', 180)
        await playUntil(2)
        assert.equal((await read()).wave, 2)
        await playUntil(3)
        assert.equal((await read()).wave, 3)
        await step(14)
        await shot('flight-boss', 180)
        await playUntil()
        r = await read()
        console.log('Flight scored', r)
        assert(
          r.state === 'won' &&
            r.kills === 9 &&
            r.score === r.saved &&
            r.saved > 0 &&
            r.campaign === 0 &&
            r.breaks === 3
        )
        await shot('flight-complete', 225)
        await act('retry')
        await step(2)
        assert((await read()).wave === 1)
        await key('p')
        await act('leave-job')
        await step()
        r = await read()
        assert(r.free && r.near && !r.job && r.targets === 4 && !r.live && r.saved > 0)
      } else {
        assert.equal(r.state, 'exam')
        await key('Escape')
        assert.equal(await p.evaluate(() => demo.g.ui.mode), 'leave-exam')
        await key('Escape')
        assert.equal((await read()).state, 'exam')
        const paper = () => p.evaluate(() => demo.g.exam.paper.map((q) => ({ text: q.text, truth: q.truth })))
        let prev = []
        for (let points of [1, 2, 3]) {
          const qs = await paper()
          assert(qs.every((q, i) => q.text !== prev[i]?.text))
          prev = qs
          for (let i = 0; i < qs.length; i++) {
            await key('Enter') // unmarked answers cannot be skipped
            const correct = i < points,
              yes = correct === qs[i].truth
            if (points === 1 && !i) await shot('job-exam', 210)
            if (i === 1) await p.click(yes ? '[data-exam=yes]' : '[data-exam=no]')
            else await key(yes ? '1' : '2')
            await key(yes ? '2' : '1')
            const mark = await p.evaluate(() => [
              demo.g.exam.question.answer,
              document.querySelector('.review p')?.textContent,
            ])
            assert(mark[0] === yes && mark[1])
            if (!correct && points === 1 && i === 1) await shot('job-feedback', 210)
            if (i === 1) await p.click('[data-exam=next]')
            else await key('Enter')
          }
          const scores = await p.evaluate(() => [
            demo.g.exam.score,
            demo.g.exam.passed,
            demo.g.record.examBest,
            demo.g.record.papers,
          ])
          console.log('Graded', scores)
          assert.deepEqual(scores, [points, points >= 2, points, points])
          await shot('job-grade-' + points, 220)
          if (points < 3) await p.click('[data-exam=again]')
        }
        await act('leave-job')
        await step()
        assert((await read()).free)
      }
      await key('p')
      await act('menu')
      await act('records')
      await p.click('[data-challenge=job]')
      await act('job-site')
      await step(19)
      assert((await read()).near)
      await shot(id + '-job-door', 140)
      if (exam) {
        await key('j')
        await step()
        assert.equal((await read()).shots, 0)
        await key('e')
        await step()
        await key('1')
        await key('Escape')
        await act('leave-job')
        assert.equal((await read()).papers, 3)
      }
      await key('p')
      await act('menu')
      await act('mission')
      await step(1)
      r = await read()
      assert(!r.job && !r.free && r.targets === 4 && r.stage === 0 && r.campaign === 0)
      await key('p')
      await act('menu')
    }
    await act('settings')
    await act('restore')
    await act('close')
    await p.reload({ waitUntil: 'load' })
    await p.waitForFunction(() => window.demo && document.getElementById('load').hidden)
    let r = await read()
    assert(r.map === 'campus' && r.best === 3 && r.papers === 3 && r.saved === 0)
    await p.click('button[data-map=baoan]')
    await p.waitForFunction(() => demo.space.mapId === 'baoan' && !demo.g.loading)
    r = await read()
    assert(r.saved > 0 && r.papers === 0 && !r.campaign)
    console.log(
      'PASS street navigation, both side jobs, failure, retry, grading, restore, map and save isolation'
    )
  },
  1366,
  768
)

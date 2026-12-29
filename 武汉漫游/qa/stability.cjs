// Repeat a set of actual arrivals at low and high altitude. After the first
// circuit most geometry should be resident. Streamed roadside items can vary.
const { check } = require('./browser.cjs')
check(
  async ({ p, click, expect, delay, key }) => {
    await click('#start')
    const logs = await p.evaluate(async () => {
      const { app, r, u, g } = window.__whTest
      app.debugStop = true
      const stats = []
      for (let i = 0; i < 4; i++) {
        const begin = performance.now()
        for (const id of [0, 1, 4, 3, 2, 7, 10, 12, 11, 13, 8, 14, 6, 9, 15, 5]) {
          app.map.handle('viewpoint', String(id))
          app.draw(0.025, true)
          u.rotate(0.12, 0)
          app.draw(0.031)
          const [a, b] = u.camera()
          if (![a.x, a.z, a.y, b.x, b.z, b.y].every(Number.isFinite) || !g.inside(u.x, u.z))
            throw Error('bad arrival ' + id)
          if (r.renderer.getContext().getError()) throw Error('bad render ' + id)
          await new Promise(requestAnimationFrame)
        }
        const info = r.renderer.info
        stats.push([
          info.memory.geometries,
          info.memory.textures,
          info.programs.length,
          r.scene.children.length,
          Math.round(performance.now() - begin),
        ])
      }
      app.debugStop = false
      return stats
    })
    console.log('geometry, texture, programs, scene objects, circuit time in ms', logs)
    expect.ok(logs[3][0] <= logs[1][0] + 12, 'geometry growth')
    expect.ok(logs[3][1] <= logs[1][1] + 2, 'texture growth')
    expect.ok(logs[3][2] <= logs[1][2] + 2, 'material growth')
    expect.ok(logs[3][3] <= logs[1][3] + 14, 'scene node growth')
    await key('j')
    await delay(930)
    expect.ok(await p.evaluate(() => window.__whTest.u.speed > 1))
    await key('Escape')
    const a = await p.evaluate(() => window.__whTest.u.progress)
    await delay(430)
    expect.equal(await p.evaluate(() => window.__whTest.u.progress), a, 'pause must freeze travel')
    await key('Escape')
    await delay(850)
    expect.ok((await p.evaluate(() => window.__whTest.u.progress)) > a)
  },
  { w: 1152, h: 648, dpr: 1.25 },
)

const test = require('./browser.cjs')
test(
  async (p, shot, wait, file) => {
    const assert = require('node:assert/strict')
    const key = (k) => p.keyboard.press(k)
    await p.evaluate(() => {
      demo.g.settings.lockMouse = false
      demo.g.settings.mute = true
    })
    for (const map of ['baoan', 'campus']) {
      if (map === 'campus') {
        await p.click('button[data-map=campus]')
        await p.waitForFunction(() => demo.space.mapId === 'campus' && !demo.g.loading)
      }
      await p.click('[data-action=free]')
      await key('m')
      await shot(map + '-map-tour', 100)
      await key('m')
      for (let i = 0; i < 6; i++) {
        await key('m')
        await key(String(i + 1))
        const came = await p.evaluate((i) => {
          const g = demo.g,
            s = g.tour.site
          if (!s || s.index !== i || !g.sim.free || g.hud.big) return null
          Object.assign(g.sim.p, { x: s.x, y: 0, z: s.z })
          g.input.sync()
          g.camera.reset()
          demo.advance(14)
          return g.tour.close?.index
        }, i)
        assert.equal(came, i)
        await key('g')
        await key('z')
        await key('Enter')
        const info = await p.evaluate((i) => {
          const g = demo.g,
            site = g.tour.sights[i]
          return [site.name, g.tour.count, localStorage.getItem(site.key)?.length || 0, g.state]
        }, i)
        console.log(map, ...info)
        assert.equal(info[1], i + 1)
        assert.ok(info[2] > 1700)
        assert.equal(info[3], 'photo')
        await p.evaluate(() => {
          demo.g.ui.hint('')
          demo.g.photo.pane.hidden = true
          demo.g.frame(0.016)
        })
        await shot(map + '-postcard-' + (i + 1), 125)
        await key('g')
      }
      await key('p')
      await p.click('[data-action=menu]')
      await p.click('[data-action=album]')
      await p.waitForFunction(
        () =>
          Array.from(document.querySelectorAll('.postcard img')).filter((o) => o.naturalWidth > 300).length ===
          6
      )
      await shot(map + '-album', 190)
      await p.click('[data-action=close]')
    }
    await p.reload({ waitUntil: 'load' })
    await p.waitForFunction(() => window.demo?.g && document.getElementById('load').hidden)
    assert.deepEqual(
      await p.evaluate(() => [demo.g.settings.map, demo.g.settings.stamps, demo.g.settings.campus.stamps]),
      ['campus', 63, 63]
    )
    console.log('both collections persist')
  },
  1280,
  720
)

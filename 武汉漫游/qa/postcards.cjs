// In-engine travel photographs. No post-processing or compositing.
const { check } = require('./browser.cjs')
const shots = [
  { id: 'aerial', fly: [-1819, 333, 604, 0, 15, -1000], aim: 0.183, ui: true },
  { id: 'panorama', fly: [-1717, 310, 665, 0, 35, -1000], aim: 0.182 },
  { id: 'sunset', fly: [-1483, 235, 693, 30, 80, -1296], aim: 0.142, t: 1 },
  { id: 'sky', fly: [231, 86, -986, -877, 51, -313], aim: 0.153, t: 0, ui: true },
  { id: 'flight', tour: 8, at: 0.285, turn: 0.51 },
  { id: 'plane', fly: [-1550, 311, -4041, 415, 15, -2680, 4], aim: 0.314, t: 1 },
  { id: 'bridge', tour: 4, at: 0.299, v: 1, ui: true },
  { id: 'driver', tour: 4, at: 0.539, v: 0, turn: -0.175, t: 1 },
  { id: 'suspension', tour: 5, at: 0.233, v: 0, turn: 0.065 },
  { id: 'wet', tour: 4, at: 0.295, v: 1, t: 2, rain: true },
  { id: 'bus', tour: 18, at: 0.311, v: 0, turn: 0.76, t: 1 },
  { id: 'coach', tour: 17, at: 0.355, v: 1, turn: 0.229, t: 0 },
  { id: 'boat', tour: 1, at: 0.475, turn: -0.545 },
  { id: 'deck', tour: 16, at: 0.54, t: 1, v: 1, turn: -0.85 },
  { id: 'night', tour: 15, at: 0.225, t: 2, v: 0, turn: -1.2, aim: 0.144 },
  { id: 'lights', fly: [430, 140, -4015, 2800, 99, -4000], aim: 0.194, v: 1, t: 2 },
  { id: 'confluence', fly: [-2022, 415, 590, -66, 13, -1781], aim: 0.281, v: 1, t: 2 },
  { id: 'tower', site: 0 },
  { id: 'snacks', site: 1, t: 2 },
  { id: 'campus', site: 56 },
  { id: 'gallery', site: 18 },
  { id: 'rain', site: 19, rain: true },
  { id: 'gates', site: 5 },
  { id: 'han', site: 31, t: 1 },
  { id: 'pagoda', site: 32, look: true, turn: 0.14, t: 1 },
  { id: 'lake', tour: 3, at: 0.321, t: 3 },
  { id: 'hankou', fly: [187, 66, -2900, 475, 8, -3839], aim: 0.188, v: 1 },
  { id: 'river', tour: 0, at: 0.331, t: 0, ui: true },
  { id: 'nightwalk', site: 21, t: 2 },
  { id: 'wuhan', fly: [-1456, 230, 1032, 74, 63, -1266], aim: 0.159, t: 0 },
]
check(
  async ({ p, key, take, click, delay, expect }) => {
    const ids = process.argv.slice(4)
    const want = (id) => !ids.length || ids.includes(id)
    if (want('start')) {
      await delay(650)
      await take('card-start')
    }
    await p.evaluate(() => {
      const { app, r } = window.__whTest
      app.debugStop = true
      app.start()
      r.preset(2)
      app.options.quality = 2
    })
    for (const a of shots) {
      if (!want(a.id)) continue
      const stat = await p.evaluate((a) => {
        const { app, r, g, u, sites, tours } = window.__whTest
        app.hide = !a.ui
        document.querySelector('#hud').hidden = app.hide
        if (a.site != null) {
          app.map.chosen = sites[a.site]
          app.map.place(a.look ? 'see' : 'jump')
        } else if (a.fly) {
          const [x, y, z, tx, ty, tz, m = 3] = a.fly
          u.moveTo(m, x, z, Math.atan2(tx - x, z - tz), y)
        } else {
          let path = tours[a.tour]
          u.route(path)
          u.seek(a.at)
        }
        u.view = a.v || 0
        if (a.aim != null) u.aim = a.aim
        if (a.turn) u.rotate(a.turn, 0)
        r.u.rain.value = a.rain ? 1 : 0
        app.options.rain = !!a.rain
        app.options.time = a.t || 0
        r.period(a.t || 0, true)
        app.renderSettings()
        app.modeChanged()
        app.closeToast()
        app.hide = !a.ui
        document.querySelector('#hud').hidden = app.hide
        app.dressing.update(u, true)
        for (let i = 0; i < 3; i++) app.draw(0.032, i === 0)
        return [Math.round(u.y), r.renderer.getContext().getError(), r.draws]
      }, a)
      console.log(a.id, ...stat)
      expect.equal(stat[1], 0)
      await delay(112)
      await take('card-' + a.id)
    }
    if (want('map')) {
      await p.evaluate(() => {
        const { app, u } = window.__whTest
        app.start()
        app.openMap('poi')
      })
      await delay(430)
      await take('card-map')
    }
  },
  { w: 1600, h: 900 },
)

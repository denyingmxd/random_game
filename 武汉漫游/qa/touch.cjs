// Synthetic pointer events only, in a temporary Chrome profile.
const { check } = require('./browser.cjs')
check(
  async ({ p, take, delay, expect }) => {
    const tap = async (selector) => {
      try {
        await p.tap(selector)
      } catch (e) {
        throw Error(selector + ': ' + e.message)
      }
    }
    const press = (key) => tap('[data-act="' + key + '"]')
    const num = async (sel) => +(await p.$eval(sel, (e) => e.textContent))
    const center = (sel) =>
      p.$eval(sel, (e) => {
        const r = e.getBoundingClientRect()
        return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height }
      })
    const hold = async (sel, ms) => {
      const { x, y } = await center(sel)
      const t = await p.touchscreen.touchStart(x, y)
      await delay(ms)
      await t.end()
    }
    const slide = async (sel, vx, vy, ms = 260) => {
      const { x, y, w, h } = await center(sel),
        t = await p.touchscreen.touchStart(x, y)
      for (let i = 1; i <= 4; i++) await t.move(x + (w * vx * i) / 4, y + (h * vy * i) / 4)
      await delay(ms)
      await t.end()
    }
    const shot = async (n) => {
      await delay(340)
      await take('touch' + n)
    }
    const state = () =>
      p.evaluate(() => {
        const { u, app } = window.__whTest
        return [app.state, u.mode, u.speed, u.focus, app.map.a.zoom]
      })
    await shot('opening')
    await tap('#start')
    await shot('sky')
    expect.ok((await center('#joystick')).w > 65, 'touch stick available')
    let alt = await num('#alt')
    await hold('#lift', 850)
    await delay(220)
    expect.ok((await num('#alt')) > alt + 5, 'touch lift')
    const was = await state()
    await slide('#world', 0.13, 0.05)
    expect.ok(Math.abs((await state())[3] - was[3]) > 0.15, 'touch look')
    await slide('#joystick', 0, -0.32, 850)
    expect.ok((await state())[2] > 4, 'touch stick')
    await hold('#brake', 500)
    for (let n of [4, 2, 0, 1]) {
      await tap('#travelmodes [data-act="travel:' + n + '"]')
      await delay(164)
      expect.equal((await state())[1], n)
    }
    await shot('car')
    await tap('#radar')
    await delay(370)
    expect.equal((await state())[0], 'map')
    const z = (await state())[4],
      { x, y } = await center('#chart')
    const a = await p.touchscreen.touchStart(x - 30, y)
    const b = await p.touchscreen.touchStart(x + 30, y)
    await a.move(x - 70, y)
    await b.move(x + 70, y)
    await a.end()
    await b.end()
    await delay(340)
    expect.ok((await state())[4] > z, 'touch pinch')
    await slide('#chart', -0.13, 0.02)
    await press('choose:0')
    await shot('chart')
    await press('jump')
    await delay(250)
    expect.equal((await state())[1], 0)
    await tap('#event')
    await shot('tower')
    expect.ok(await p.evaluate(() => !!window.__whTest.u.lookout))
    await tap('#event')
    await p.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })
    await shot('up')
    await tap('#location')
    await press('choose:0')
    await shot('portraitMap')
    await press('see')
    await delay(240)
    expect.ok(await p.evaluate(() => !!window.__whTest.u.lookout))
    await tap('#tourBtn')
    await press('choose:9')
    await press('depart')
    await delay(560)
    expect.equal((await state())[1], 0)
    await shot('tour')
    await slide('#joystick', 0.21, -0.19)
    expect.ok(await p.evaluate(() => !window.__whTest.u.tour))
    console.log(
      'Touch pass: stick, lift, look, brake, five transport modes, pinch and pan, portrait, tower, walk, takeover',
    )
  },
  { w: 844, h: 390, touch: true },
)

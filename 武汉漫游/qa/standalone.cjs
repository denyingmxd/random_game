// Check what a recipient can do with just the HTML, even without storage.
const { check } = require('./browser.cjs')
check(
  async ({ p, click, expect, delay, key }) => {
    await p.evaluateOnNewDocument(() => {
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() {
          throw new DOMException('Storage blocked in this test', 'SecurityError')
        },
      })
    })
    await p.reload({ waitUntil: 'load' })
    const visible = (sel) => p.waitForSelector(sel, { visible: true, timeout: 47000 })
    const action = (key) => click('[data-act="' + key + '"]')
    const value = (sel) => p.$eval(sel, (b) => b.textContent.trim())
    await visible('#home')
    expect.equal(
      await p.evaluate(() => {
        try {
          localStorage.getItem('x')
          return false
        } catch (e) {
          return e.name === 'SecurityError'
        }
      }),
      true,
    )
    const first = ['直升机', '驾车', '游船', '步行']
    for (let i = 0; i < 4; i++) {
      await action('origin:' + i)
      await click('#start')
      await visible('#hud')
      expect.equal(await value('#travelmodes .active b'), first[i])
      console.log(first[i], await value('#road'))
      if (i === 3) {
        await key('e')
        await delay(240)
        expect.match(await value('#road'), /观景台/)
        await key('e')
        await key('m')
        await action('choose:0')
        await action('favorite')
        await action('maptab:star')
        expect.equal(await value('#sitelist button strong'), '黄鹤楼')
        await key('Escape')
      }
      await key('h')
      await visible('#settings')
      await action('home')
      await visible('#home')
    }
    await key('i')
    await visible('#sitelist.album')
    await action('viewpoint:3')
    await visible('#hud')
    await key('j')
    await delay(840)
    expect.ok(+(await value('#speed')) > 0)
    await key('v')
    await key('j')
    await delay(320)
    expect.equal(+(await value('#speed')), 0)
    console.log('Four starts, map, session favorites, ferry and gallery without browser storage')
  },
  { w: 1280, h: 670, dpr: 1.25 },
)

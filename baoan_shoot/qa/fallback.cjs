// Simulate a restrictive file origin without changing any browser preferences.
require('./browser.cjs')(
  async (p, shot, wait) => {
    const assert = require('node:assert/strict')
    const waitMenu = () =>
      p.waitForFunction(
        () => document.querySelector('#home:not([hidden])') && document.getElementById('load')?.hidden
      )
    const state = () =>
      p.evaluate(() => [
        document.querySelector('#dialog').dataset.kind,
        !!document.pointerLockElement,
        !!document.fullscreenElement,
        typeof window.demo,
      ])
    const click = (n) => p.click('[data-action="' + n + '"]')
    const key = (k) => p.keyboard.press(k)
    await p.evaluateOnNewDocument(() => {
      // Simulate a local-file origin whose browser blocked persistence and capture.
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get: () => {
          throw new DOMException('Storage is disabled in this test', 'SecurityError')
        },
      })
      Element.prototype.requestPointerLock = () =>
        Promise.reject(new DOMException('capture denied', 'NotAllowedError'))
      Element.prototype.requestFullscreen = () =>
        Promise.reject(new DOMException('fullscreen denied', 'NotAllowedError'))
    })
    await p.reload({ waitUntil: 'load' })
    await waitMenu()
    assert.deepEqual(await state(), ['menu', false, false, 'undefined'])
    await click('full')
    await p.waitForFunction(() => document.querySelector('#toast').textContent.includes('F11'))
    await p.click('button[data-map=campus]')
    await p.waitForFunction(
      () => document.querySelector('#home')?.dataset.map === 'campus' && document.getElementById('load').hidden
    )
    await click('free')
    await p.waitForFunction(() => document.querySelector('#toast').textContent.includes('拖动'))
    assert.deepEqual(await state(), ['play', false, false, 'undefined'])
    await p.keyboard.down('w')
    await p.mouse.move(345, 286)
    await p.mouse.down()
    await p.mouse.move(395, 267, { steps: 4 })
    await p.mouse.up()
    await p.keyboard.up('w')
    await key('v')
    await key('m')
    await key('9')
    await wait(510)
    await key('g')
    await wait(300)
    assert.equal((await state())[0], 'photo')
    await key('g')
    await key('p')
    await click('menu')
    await click('album')
    assert.equal(await p.evaluate(() => document.querySelectorAll('.postcard').length), 6)
    await click('close')
    await click('records')
    await p.click('[data-challenge="local"]')
    await p.keyboard.down('Space')
    await wait(700)
    await p.keyboard.up('Space')
    await key('p')
    await click('menu')
    await click('mission')
    await key('q')
    await key('x')
    await key('v')
    await key('m')
    await key('m')
    await p.evaluate(() => window.dispatchEvent(new Event('blur')))
    assert.equal((await state())[0], 'pause')
    await click('menu')
    await p.reload({ waitUntil: 'load' })
    await waitMenu()
    assert.equal(await p.evaluate(() => document.querySelector('#home').dataset.map), 'baoan')
    console.log(
      'PASS no storage, refused mouse capture and fullscreen, undisturbed fallback controls, focus loss'
    )
  },
  1160,
  655,
  process.argv[2] || true
)

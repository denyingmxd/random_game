const puppeteer = require('puppeteer-core')
const path = require('node:path')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const temp = path.resolve(process.argv[2] || '.')
const url = pathToFileURL(path.resolve(process.argv[3] || 'index.html')).href
const script = async (cb) => {
  const browser = await puppeteer.launch({
    headless: true,
    pipe: true,
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    args: [
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-networking',
      '--mute-audio',
      '--disable-extensions',
      '--noerrdialogs',
      '--disable-dev-shm-usage',
    ],
  })
  try {
    const errors = [],
      external = []
    async function page({
      manual = true,
      natural = false,
      disableStorage = false,
      w = 1280,
      h = 720,
      dpr = 1,
    } = {}) {
      const p = await browser.newPage()
      await p.setOfflineMode(true)
      await p.setViewport({ width: w, height: h, deviceScaleFactor: dpr })
      p.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text().slice(0, 200))
      })
      p.on('pageerror', (e) => {
        errors.push(e.stack?.slice(0, 700) || e.message)
      })
      p.on('requestfailed', (r) => {
        errors.push(r.url().slice(0, 140))
      })
      p.on('request', (r) => {
        if (!r.url().startsWith('data:') && r.url() !== url) external.push(r.url().slice(0, 120))
      })
      await p.evaluateOnNewDocument(
        (manual, disableStorage) => {
          if (disableStorage)
            Object.defineProperty(window, 'localStorage', {
              get() {
                throw Error('storage disabled')
              },
            })
          if (manual) {
            const queue = new Map()
            let now = 1234,
              c = 0
            window.requestAnimationFrame = (fn) => {
              queue.set(++c, fn)
              return c
            }
            window.cancelAnimationFrame = (id) => queue.delete(id)
            window.playMs = (ms = 100) => {
              while (ms > 0) {
                const step = Math.min(ms, 100)
                now += step
                ms -= step
                const a = [...queue.values()]
                queue.clear()
                for (const fn of a) fn(now)
              }
            }
          }
        },
        manual,
        disableStorage
      )
      await p.goto(url, { waitUntil: 'load' })
      assert.deepEqual(errors, [])
      if (!natural) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
      if (!natural)
        await p.addStyleTag({
          content: '*,*:before,*:after{animation:none!important;transition:none!important;}',
        })
      if (manual) await p.evaluate(() => playMs(1))
      return p
    }
    const take = async (p, name) => p.screenshot({ path: path.join(temp, name + '.png') })
    const player = (p) => ({
      run: (ms) => p.evaluate((ms) => playMs(ms), ms),
      press: (key) => p.keyboard.press(key),
      query: (sel) => p.$eval(sel, (el) => el.innerText),
      exists: (sel) => p.evaluate((sel) => Boolean(document.querySelector(sel)), sel),
      click: async (sel) => {
        const point = await p.$eval(sel, (el) => {
          const r = el.getBoundingClientRect()
          if (!r.width) throw Error('Hidden ' + el.dataset.act)
          return [r.x + r.width / 2, r.y + r.height / 2]
        })
        await p.mouse.click(...point)
      },
      act: async (act, id) => {
        const sel = '[data-act="' + act + '"]' + (id !== undefined ? '[data-id="' + id + '"]' : '')
        const point = await p.evaluate((sel) => {
          const el =
            document.querySelector('#popup:not([hidden]) ' + sel) || document.querySelector('#content ' + sel)
          if (!el || !el.offsetWidth)
            throw Error('Missing ' + sel + ' @ ' + document.querySelector('#game').className)
          const r = el.getBoundingClientRect()
          return [r.x + r.width / 2, r.y + r.height / 2]
        }, sel)
        await p.mouse.click(...point)
      },
      view: () => p.$eval('#game', (el) => el.className),
      saved: () => p.evaluate(() => JSON.parse(localStorage.getItem('orchard.guardians.run.v1'))),
      options: () => p.evaluate(() => JSON.parse(localStorage.getItem('orchard.guardians.player.v1'))),
    })
    console.log(await browser.version(), url.split('/').at(-1))
    await cb({ page, player, take, temp, browser, errors, external })
    assert.deepEqual(external, [])
    assert.deepEqual(errors, [])
    console.log('PASS offline, no console/runtime errors, no external requests')
  } finally {
    await browser.close()
  }
}
module.exports = { script, assert, temp }

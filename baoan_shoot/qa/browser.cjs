const puppeteer = require('puppeteer-core'),
  path = require('node:path'),
  fs = require('node:fs')
const { pathToFileURL } = require('node:url')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const file = (n) => path.join(__dirname, n)
module.exports = async function test(run, w = 1280, h = 720, prod = false) {
  let b,
    errors = []
  try {
    b = await puppeteer.launch({
      headless: true,
      pipe: true,
      executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
      defaultViewport: { width: w, height: h, deviceScaleFactor: 1 },
      args: [
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-background-networking',
        '--enable-unsafe-swiftshader',
        '--mute-audio',
        '--disable-extensions',
        '--noerrdialogs',
        '--window-size=' + w + ',' + h,
      ],
    })
    const p = await b.newPage()
    await p.evaluateOnNewDocument((mock) => {
      // Emulate both successful and refused requests. Never use the host pointer
      // or fullscreen, even when the game under test requests them.
      if (mock) {
        let lock = null,
          full = null
        Object.defineProperty(document, 'pointerLockElement', { get: () => lock })
        Object.defineProperty(document, 'fullscreenElement', { get: () => full })
        const set = (what, value) => {
          if (what === 'pointerlock') lock = value
          else full = value
          queueMicrotask(() => document.dispatchEvent(new Event(what + 'change')))
          return Promise.resolve()
        }
        document.exitPointerLock = () => set('pointerlock', null)
        document.exitFullscreen = () => set('fullscreen', null)
        Element.prototype.requestPointerLock = function () {
          return set('pointerlock', this)
        }
        Element.prototype.requestFullscreen = function () {
          return set('fullscreen', this)
        }
        return
      }
      for (const prop of [
        'requestPointerLock',
        'requestFullscreen',
        'webkitRequestFullscreen',
        'webkitRequestPointerLock',
      ])
        for (const o of [Element.prototype, HTMLElement.prototype, HTMLCanvasElement.prototype])
          Object.defineProperty(o, prop, {
            value: () => Promise.reject(new DOMException('Disabled during QA', 'NotAllowedError')),
          })
    }, !!prod)
    if (!prod)
      await p.evaluateOnNewDocument(() => {
        window.__static = true
      })
    p.setDefaultTimeout(35000)
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log('ERROR', e.stack.slice(0, 1400))
    })
    p.on('request', (r) => {
      if (/^https?:/.test(r.url())) errors.push('external resource')
    })
    p.on('console', (m) => {
      if (m.type() === 'error' || /GL_INVALID_|Feedback loop formed|WebGL: CONTEXT_LOST/.test(m.text()))
        errors.push(m.text().slice(0, 220))
      if (m.type() !== 'debug') console.log(m.type(), m.text().slice(0, 1200))
    })
    await p.setOfflineMode(true)
    const start = Date.now()
    await p.goto(
      pathToFileURL(file(prod ? (typeof prod === 'string' ? prod : '../index.html') : 'preview.html')).href,
      { waitUntil: 'load' }
    )
    const shot = async (name, ms = 235) => {
      await wait(ms)
      await p.screenshot({ path: file(name + '.png') })
    }
    await p.waitForFunction(() => document.getElementById('load')?.hidden)
    await p.evaluate(() => document.fonts.ready)
    console.log('Loaded', Date.now() - start, 'ms')
    await run(p, shot, wait, file)
    if (errors.length) throw Error(errors.join(' | ').slice(0, 250))
  } catch (e) {
    console.error(String(e.stack || e).slice(0, 880))
    process.exitCode = 1
  } finally {
    await b?.close()
  }
}

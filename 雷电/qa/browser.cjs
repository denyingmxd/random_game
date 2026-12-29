// 独立临时无界面 Chrome，所有页面强制离线，不连接桌面会话。
const puppeteer = require('puppeteer-core'),
  path = require('node:path'),
  fs = require('node:fs')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
const delay = (ms) => new Promise((r) => setTimeout(r, ms))
const tmp = path.resolve(process.argv[2] || '.')
const url = pathToFileURL(path.resolve(process.argv[3] || 'index.html')).href
async function test(callback) {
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
    console.log(await browser.version(), path.basename(url))
    let errors = [],
      external = []
    async function open({
      w = 1280,
      h = 720,
      dpr = 1,
      touch = false,
      manual = true,
      storage = 'ok',
      motion = false,
    } = {}) {
      const p = await browser.newPage()
      await p.setOfflineMode(true)
      await p.setViewport({
        width: w,
        height: h,
        deviceScaleFactor: dpr,
        isMobile: touch,
        hasTouch: touch,
      })
      p.on('pageerror', (e) => {
        console.log('ERROR', String(e).slice(0, 240))
        errors.push(String(e).slice(0, 200))
      })
      p.on('console', (m) => {
        if (m.type() === 'error') {
          errors.push(m.text().slice(0, 180))
          console.log('CONSOLE', errors.at(-1))
        }
      })
      p.on('request', (r) => {
        if (!r.url().startsWith('data:') && r.url() !== url) external.push(r.url().slice(0, 164))
      })
      p.on('requestfailed', (r) => errors.push(r.url().slice(0, 150)))
      if (!motion) await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
      await p.evaluateOnNewDocument(
        (manual, storage) => {
          if (storage === 'off')
            Object.defineProperty(window, 'localStorage', {
              get() {
                throw Error('disabled')
              },
            })
          if (storage === 'bad') {
            localStorage.setItem('dawnflight.settings.v1', '{"best": "string", "mode": [], "jet": 99}')
            localStorage.setItem('dawnflight.checkpoint.v1', '{"kind":"stage","run":{"hp":0}}')
          }
          if (manual) {
            let id = 0,
              t = 1050,
              q = new Map()
            window.requestAnimationFrame = (fn) => {
              q.set(++id, fn)
              return id
            }
            window.cancelAnimationFrame = (k) => q.delete(k)
            window.tick = (ms = 16, delta = 100) => {
              do {
                let d = Math.min(ms, delta)
                t += d
                ms -= d
                let a = [...q.values()]
                q.clear()
                for (let fn of a) fn(t)
              } while (ms > 1e-6)
            }
          }
        },
        manual,
        storage
      )
      async function ready() {
        await p.waitForSelector('#root[data-view="home"]', { timeout: 10000 })
        if (manual) await p.evaluate(() => tick(1))
        assert.deepEqual(errors, [])
      }
      await p.goto(url, { waitUntil: 'load' })
      await ready()
      const state = () => p.$eval('#root', (el) => el.dataset.view)
      const read = (selector) => p.$eval(selector, (e) => e.innerText)
      const ptr = async (name, id) =>
        p.evaluate(
          (name, id) => {
            let sel = `button[data-act="${name}"]` + (id === undefined ? '' : `[data-id="${id}"]`)
            const el = [...document.querySelectorAll(sel)].find(
              (el) => el.offsetWidth && !el.closest('[inert],[hidden]')
            )
            if (!el)
              throw Error(
                'Missing control ' + name + ' on ' + document.querySelector('#root').dataset.view
              )
            let r = el.getBoundingClientRect()
            return [r.x + r.width / 2, r.y + r.height / 2]
          },
          name,
          id
        )
      const act = async (name, id) => {
        let [x, y] = await ptr(name, id)
        if (touch) await p.touchscreen.tap(x, y)
        else await p.mouse.click(x, y)
      }
      const take = (name) => p.screenshot({ path: path.join(tmp, name + '.png') })
      const run = (ms = 16, d = 100) => p.evaluate((ms, d) => tick(ms, d), ms, d)
      const key = (k) => p.keyboard.press(k),
        save = () => p.evaluate(() => JSON.parse(localStorage.getItem('dawnflight.checkpoint.v1')))
      const opts = () => p.evaluate(() => JSON.parse(localStorage.getItem('dawnflight.settings.v1')))
      const area = () =>
        p.$eval('#world', (el) => {
          let r = el.getBoundingClientRect()
          return [r.x, r.y, r.width, r.height]
        })
      const reload = async () => {
        await p.reload()
        await ready()
      }
      return { p, state, read, act, ptr, take, run, key, save, opts, area, reload }
    }
    await callback({ open, tmp, url, browser, external, errors })
    assert.deepEqual(errors, [])
    assert.deepEqual(external, [])
    console.log('PASS offline, no external requests or console errors')
  } finally {
    await browser.close()
  }
}
module.exports = { test, assert, delay, tmp, url }

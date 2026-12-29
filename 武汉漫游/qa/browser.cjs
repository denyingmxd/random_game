const puppeteer = require('puppeteer-core')
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict'),
  { pathToFileURL } = require('node:url')
const tmp = process.argv[2] || '.'
const file = process.argv[3] || 'index.html',
  url = pathToFileURL(path.resolve(file)).href
const delay = (ms) => new Promise((res) => setTimeout(res, ms))
const test = async (fn, config = {}) => {
  const browser = await puppeteer.launch({
    headless: true,
    protocolTimeout: process.argv.includes('all') ? 660000 : 180000,
    pipe: true,
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    args: [
      '--no-first-run',
      '--disable-background-networking',
      '--disable-extensions',
      '--disable-dev-shm-usage',
      '--noerrdialogs',
      '--mute-audio',
      '--no-default-browser-check',
    ],
  })
  try {
    const p = await browser.newPage()
    await p.setOfflineMode(true)
    await p.setViewport({
      width: config.w || 1366,
      height: config.h || 768,
      deviceScaleFactor: config.dpr || 1,
      hasTouch: !!config.touch,
      isMobile: !!config.touch,
    })
    const errors = [],
      external = []
    p.on('request', (r) => {
      let s = r.url()
      if (!s.startsWith('data:') && s !== url && !s.startsWith('blob:')) external.push(s.slice(0, 100))
    })
    p.on('pageerror', (e) => {
      errors.push(String(e))
      if(errors.length<4)console.log('page',e.stack?.slice(0,615)||e.message)
    })
    p.on('console', (m) => {
      if (
        m.type() === 'error' ||
        /GL_INVALID_|GL_OUT_OF_MEMORY|Framebuffer is incomplete|too many errors/i.test(m.text())
      ) {
        errors.push(m.text())
        if (errors.length <= 4) console.log('ERROR', m.text().slice(0, 1480))
      } else if (m.type() !== 'debug') console.log('console', m.text().slice(0, 245))
    })
    p.on('error', (m) => {
      console.log('crash', m.message)
      errors.push(m.message)
    })
    const take = async (name) => p.screenshot({ path: path.join(tmp, name + '.png') })
    const key = (k) => p.keyboard.press(k)
    const click = (selector) => p.click(selector)
    const start = Date.now()
    await p.goto(url, { timeout: 65000, waitUntil: 'load' })
    await p.waitForFunction(
      () =>
        document.querySelector('#load').hidden ||
        document.querySelector('#load p').textContent.includes('失败'),
      { polling: 100, timeout: 45000 },
    )
    assert.equal(await p.$eval('#load', (e) => e.hidden), true, 'load failed')
    let ms = Date.now() - start
    console.log('Ready', ms, 'ms', await browser.version(), path.basename(file))
    await fn({ p, browser, take, key, click, tmp, expect: assert, errors, external, delay, ms })
    assert.equal(errors.length, 0, 'browser errors')
    assert.deepEqual(external, [])
    console.log('OK offline without external requests')
  } finally {
    await browser.close()
  }
}
function check(fn, options) {
  test(fn, options).catch((e) => {
    console.error(String(e).slice(0, 660), e.stack?.slice(0, 470))
    process.exitCode = 1
  })
}
module.exports = { check, test, tmp, url, delay, assert }

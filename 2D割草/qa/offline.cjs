// 检查发行文件、自带资源、音效开关及异常本地存储。浏览器进程始终静音、离线。
const { script, assert } = require('./browser.cjs')
const fs = require('node:fs')
const path = require('node:path')
const html = fs.readFileSync(path.resolve(process.argv[3] || 'index.html'), 'utf8')
assert(!html.includes('__orchardTest'))
assert(!html.includes('/*__JS__*/'))
assert(!/<(?:script|img|audio|video)\b[^>]*?\bsrc\s*=/.test(html))
assert(!/\bfetch\(|\bXMLHttpRequest\b|\bWebSocket\b|\beval\(/.test(html))
assert.equal((html.match(/data:image\/webp;base64,/g) || []).length, 6)
script(async ({ page, player }) => {
  const p = await page()
  const driver = player(p)
  assert(
    await p.evaluate(async () => {
      const root = getComputedStyle(document.documentElement)
      for (const name of ['orchard', 'team', 'field0', 'field1', 'field2', 'field3']) {
        const raw = root.getPropertyValue('--' + name).trim()
        const pic = new Image()
        pic.src = raw.replace(/^url\(["']?|["']?\)$/g, '')
        await pic.decode()
        if (pic.naturalWidth < 1200 || pic.naturalHeight < 660) return false
      }
      return true
    })
  )
  console.log('PASS single HTML and six decodable illustrations')
  await p.evaluate(() => {
    const native = window.AudioContext
    window.__sounds = { tones: 0, noise: 0 }
    window.AudioContext = class extends native {
      constructor(...args) {
        super(...args)
        window.__ctx = this
      }
      createOscillator(...a) {
        window.__sounds.tones++
        return super.createOscillator(...a)
      }
      createBufferSource(...a) {
        window.__sounds.noise++
        return super.createBufferSource(...a)
      }
    }
  })
  await driver.act('start')
  await driver.run(6000)
  await driver.press('Space')
  await driver.run(700)
  const playing = await p.evaluate(() => ({ ...window.__sounds, state: window.__ctx?.state }))
  assert(playing.tones > 0 && playing.noise > 0 && playing.state === 'running', JSON.stringify(playing))
  await driver.press('m')
  await driver.run(3100)
  assert.deepEqual(await p.evaluate(() => window.__sounds), { tones: playing.tones, noise: playing.noise })
  console.log('PASS Web Audio was started by user gesture, SFX and mute work')
  await p.evaluate(() => {
    localStorage.setItem('orchard.guardians.run.v1', '{"role":"blade","wave":20,"level":20,"hp":2,"shop":{}}')
    localStorage.setItem('orchard.guardians.player.v1', '{"role":"unknown","speed":70,"best":-8}')
  })
  await p.reload({ waitUntil: 'load' })
  await driver.run(1)
  assert.equal(await driver.view(), 'home')
  assert(!(await driver.exists('[data-act=continue]')))
  await driver.act('start')
  assert.equal((await driver.saved()).level, 1)
  assert.equal((await driver.options()).speed, 1)
  console.log('PASS a stale/corrupt checkpoint does not auto-launch, end the game or corrupt a fresh run')
}).catch((e) => {
  console.error(e)
  process.exitCode = 1
})

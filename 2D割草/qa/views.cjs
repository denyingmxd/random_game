const puppeteer = require('puppeteer-core')
const fs = require('node:fs'),
  path = require('node:path')
const { pathToFileURL } = require('node:url')
const dir = path.resolve(process.argv[2] || '.'),
  choose = process.argv[3]?.split(',') || []
const ww = Number(process.argv[4] || 1280)
const filter = (id) => !choose.length || choose.includes(id)
async function run() {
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
    const p = await browser.newPage()
    await p.setOfflineMode(true)
    await p.setViewport({ width: ww, height: Math.round((ww * 9) / 16), deviceScaleFactor: 1 })
    const errors = []
    p.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text().slice(0, 200))
    })
    p.on('pageerror', (e) => {
      errors.push(e.stack?.slice(0, 500) || e.message)
    })
    p.on('requestfailed', (r) => {
      errors.push(r.url().slice(0, 150))
    })
    await p.goto(pathToFileURL(path.join(dir, 'preview.html')).href)
    if (errors.length) throw Error(JSON.stringify(errors))
    await p.evaluate(() => {
      window.test = window.__orchardTest
      test.setManual()
      test.refresh()
    })
    await p.addStyleTag({
      content: '*,*::before,*::after{animation:none !important;transition:none !important;}',
    })
    const set = (role = 'blade', wave = 1, kit = true) =>
      p.evaluate(
        ({ role, wave, kit }) => {
          const r = test.createRun(role, 278327)
          r.level = r.wave = wave
          if (kit && wave > 1) {
            r.coins = wave * 3
            r.gear = {
              [{ orb: 'staff', bow: 'bow', blade: 'sword' }[role]]: Math.min(3, Math.ceil(wave / 5)),
              fruit: 1,
            }
            if (wave > 3) {
              r.gear.leaf = 1
              r.gear.charm = 1
            }
            if (wave > 8) {
              r.gear.bee = 2
              r.gear.vest = 2
            }
            if (wave > 4) r.skills = { orbit: 1, storm: 1, fast: 1, blaze: 1, heart: 1 }
            if (wave > 12)
              r.skills = { ...r.skills, orbit: 2, rocket: 1, fast: 2, strong: 2, regen: 2, storm: 2 }
          }
          test.start(r)
          test.state.b.p.hp = test.state.b.S.hp
        },
        { role, wave, kit }
      )
    const snap = async (name) => {
      if (!filter(name)) return
      await p.evaluate(
        () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      )
      const info = await p.evaluate(() =>
        Array.from(
          document.querySelectorAll(
            'button, .panel, .campBoard, .campView, .charFoot, .learn>div, .goodsItem p, .inventory, .invRow'
          )
        ).flatMap((e) => {
          if (!e.offsetHeight || e.classList.contains('invList')) return []
          const b = e.getBoundingClientRect()
          let clip = e.scrollHeight > e.clientHeight + 4 || e.scrollWidth > e.clientWidth + 4
          let outside =
            b.bottom > window.innerHeight + 1 || b.right > window.innerWidth + 1 || b.top < 0 || b.left < 0
          return (clip || outside) && !e.classList.contains('char') && !e.classList.contains('invRow')
            ? [
                [
                  e.className,
                  (e.textContent || '').trim().slice(0, 16),
                  e.clientWidth,
                  e.scrollWidth,
                  e.clientHeight,
                  e.scrollHeight,
                ],
              ]
            : []
        })
      )
      console.log(name, info.length ? JSON.stringify(info) : 'ok')
      await p.screenshot({ path: path.join(dir, name + '.png') })
    }
    const act = (a, id) => p.evaluate(({ a, id }) => test.action(a, id), { a, id })
    const skip = (s) => p.evaluate((s) => test.skip(s), s)
    await snap('menu')
    if (filter('help')) {
      await act('help')
      await snap('help')
      await act('close')
    }
    if (filter('card2')) {
      await act('select', 'bow')
      await snap('card2')
    }
    if (filter('intro')) {
      await set()
      await skip(0.45)
      await snap('intro')
    }
    if (filter('stage1')) {
      await set()
      await skip(6.28)
      await snap('stage1')
    }
    for (const [name, role, wave, time] of [
      ['apples', 'blade', 2, 8.48],
      ['pack', 'blade', 8, 7.1],
      ['crowd', 'orb', 13, 6.12],
      ['swarm', 'bow', 18, 14.75],
      ['warning', 'orb', 10, 10.29],
      ['hero', 'blade', 3, 11.12],
      ['fight', 'blade', 5, 10.96],
      ['queen', 'bow', 10, 13.8],
      ['mage', 'orb', 8, 11.64],
      ['autumn', 'orb', 15, 12.1],
      ['night', 'bow', 18, 12.3],
      ['boss', 'blade', 20, 15.7],
      ['last', 'orb', 20, 13.55],
    ]) {
      if (filter(name)) {
        await set(role, wave)
        await skip(time)
        await snap(name)
      }
    }
    if (filter('pause') || filter('bag') || filter('defeat')) {
      await set('bow', 19)
      await skip(4.5)
      await act('pause')
      await snap('pause')
      await act('inspect')
      await snap('bag')
      await act('close')
      await act('close')
      await p.evaluate(() => test.lose())
      await snap('defeat')
    }
    if (filter('bark')) {
      await set('bow', 20)
      await p.evaluate(() => {
        const r = test.state.r
        r.gear = { bow: 3, leaf: 3, stone: 3, glove: 3, vest: 3, glass: 3 }
        r.skills = { ranger: 3, pin: 3, fury: 3, fast: 3, crit: 2, blaze: 2, orbit: 1, friend: 1, regen: 1 }
        test.start(r)
        const b = test.state.b
        b.p.hp = b.S.hp
        for (let i = 0; i < 60 * 55 && b.state === 'fight'; i++) {
          b.command.point = { x: 640 + 338 * Math.cos(b.t * 0.67), y: 357 + 175 * Math.sin(b.t * 0.67) }
          b.step()
          if (b.boss && b.boss.barkUntil > b.t) break
        }
        if (!b.boss?.phase) throw Error('Tree did not retaliate')
        test.render()
      })
      await snap('bark')
      const res = await p.evaluate(() => {
        const b = test.state.b
        const start = b.t
        for (let i = 0; i < 60 * 55 && b.state === 'fight'; i++) {
          b.command.point = { x: 640 + 338 * Math.cos(b.t * 0.67), y: 357 + 175 * Math.sin(b.t * 0.67) }
          b.step()
        }
        return [b.state, b.boss.born, start, b.t, b.boss.special]
      })
      console.log('Rapid archer final wave', res)
    }
    if (filter('camp') || filter('ready') || filter('homeSave')) {
      await set('blade', 1)
      await p.evaluate(() => test.finish())
      await snap('camp')
      await act('learn', await p.evaluate(() => test.state.r.shop.choices[0]))
      await snap('ready')
      await act('home')
      await snap('homeSave')
    }
    if (filter('tip')) {
      await set('blade', 1)
      await p.evaluate(() => test.finish())
      await act('learn', await p.evaluate(() => test.state.r.shop.choices[0]))
      await p.hover('[data-act="buy"][data-id="0"]')
      await snap('tip')
    }
    if (filter('later') || filter('sale')) {
      await set('orb', 15)
      await p.evaluate(() => test.finish())
      await act('learn', await p.evaluate(() => test.state.r.shop.choices[1]))
      await snap('later')
      await act('trade', 'staff')
      await snap('sale')
      await act('close')
    }
    if (filter('victory')) {
      await set('bow', 20)
      await p.evaluate(() => {
        Object.assign(test.state.b.run, { time: 451, kills: 1304, elite: 3, earned: 634, damage: 120381 })
        test.state.b.eliteDown = true
        test.finish()
      })
      await snap('victory')
    }
    if (errors.length) throw Error(JSON.stringify(errors))
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})

const { script, assert } = require('./browser.cjs')
script(async ({ page, take, errors }) => {
  const p = await page()
  const qa = await p.evaluate(() => !!window.__orchardTest)
  assert(qa, 'Use preview.html for layout tests')
  const log = async (w, h, stage) => {
    const report = await p.evaluate(() => {
      const shell = document.getElementById('game').getBoundingClientRect()
      const list = []
      let targets = 0
      for (const e of document.querySelectorAll(
        'button,.goods p,.learn p,.char p,.modalTitle,.homeGuide,.progress,.tag,.campBoard,.outcome,.manual,.stats'
      )) {
        if (
          !(e instanceof HTMLElement) ||
          e.offsetHeight === 0 ||
          e.inert ||
          e.closest('[inert]') ||
          e.closest('.invList')
        )
          continue
        const b = e.getBoundingClientRect()
        if (
          b.left < shell.x - 3 ||
          b.right > shell.right + 3 ||
          b.top < shell.y - 3 ||
          b.bottom > shell.bottom + 3
        )
          list.push(['outside', e.className])
        if (e.scrollWidth > e.clientWidth + 5 || e.scrollHeight > e.clientHeight + 5) {
          if (!e.classList.contains('char'))
            list.push([
              'content overflow',
              e.className,
              e.scrollWidth - e.clientWidth,
              e.scrollHeight - e.clientHeight,
            ])
        }
        if (e.tagName === 'BUTTON' && !e.disabled) {
          targets++
          const t = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)
          if (!e.contains(t))
            list.push(['blocked click', e.dataset.act, t?.tagName, t?.className?.baseVal || t?.className])
        }
      }
      return { targets, list }
    })
    assert.deepEqual(
      report.list,
      [],
      w + 'x' + h + ' ' + stage + ' ' + JSON.stringify(report.list.slice(0, 10))
    )
  }
  const action = (key, id) => p.evaluate(([key, id]) => window.__orchardTest.action(key, id), [key, id])
  for (const [w, h, dpr] of [
    [1024, 768, 1],
    [1366, 651, 1.25],
    [1920, 1080, 1],
    [1920, 840, 1],
    [944, 614, 1],
    [844, 390, 2],
    [667, 375, 2],
  ]) {
    await p.setViewport({ width: w, height: h, deviceScaleFactor: dpr })
    await p.evaluate(() => window.dispatchEvent(new Event('resize')))
    await log(w, h, 'home')
    await action('help')
    await log(w, h, 'help')
    await action('close')
    await action('select', 'orb')
    await action('new')
    await p.evaluate(() => playMs(2780))
    await log(w, h, 'fight')
    await action('pause')
    await log(w, h, 'pause')
    await action('inspect')
    await log(w, h, 'stats')
    await action('close')
    await action('close')
    await p.evaluate(() => window.__orchardTest.finish())
    await log(w, h, 'camp')
    await action('learn', await p.evaluate(() => window.__orchardTest.state.r.shop.choices[1]))
    await action('buy', '0')
    await log(w, h, 'shop')
    if (w === 844 || w === 1366) await take(p, 'shop-' + w)
    await action('trade', 'staff')
    await log(w, h, 'sale')
    await action('close')
    await action('next')
    await p.evaluate(() => window.__orchardTest.lose())
    await log(w, h, 'defeat')
    await action('home')
    await log(w, h, 'save')
    if (w === 1366 || w === 667) await take(p, 'home-' + w)
    console.log('PASS hit targets and bounds', w, h, dpr)
  }
  await p.close()
  const t = await page()
  await t.setViewport({ width: 844, height: 390, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })
  await t.goto(require('node:url').pathToFileURL(require('node:path').resolve(process.argv[3])).href)
  await t.addStyleTag({ content: '*{animation:none!important;transition:none!important}' })
  await t.evaluate(() => playMs(1))
  await t.tap('[data-act="select"][data-id="bow"]')
  await t.tap('[data-act="start"]')
  if (await t.$('.question')) await t.tap('[data-act="new"]')
  await t.touchscreen.tap(566, 167)
  await t.evaluate(() => playMs(1000))
  const pos = await t.evaluate(() => window.__orchardTest.state.b?.p.x)
  assert(pos > 799, 'touch position ' + pos)
  await t.tap('[data-act="speed"][data-id="2"]')
  await t.tap('[data-act="dash"]')
  await t.evaluate(() => playMs(200))
  assert(
    await t.evaluate(
      () => window.__orchardTest.state.b?.dashCd > 0 && window.__orchardTest.state.opt.speed === 2
    )
  )
  await take(t, 'touch-live')
  console.log('PASS landscape touch selection, movement, speed and dash')
}).catch((e) => {
  console.error(e)
  process.exitCode = 1
})

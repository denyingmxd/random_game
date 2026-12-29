const { test, assert, delay } = require('./browser.cjs')
test(async ({ open }) => {
  let a = await open()
  const { p, take, act, run, state } = a
  let issues = []
  async function scan(name) {
    const data = await p.evaluate(() => {
      let errors = []
      for (let el of document.querySelectorAll(
        'button,#frame,#left,#right,.rack,.topline,.action,.dialog,.panel,.node,.modList,.cap,.pips,.launch,.plane,.portrait,h1,h2,.target,.best,.homeKeys'
      )) {
        if (!el.offsetWidth || el.closest('[hidden],[inert]')) continue
        let rect = el.getBoundingClientRect(),
          which = el.id || el.dataset.act || el.className
        if (
          rect.left < -2 ||
          rect.top < -2 ||
          rect.bottom > innerHeight + 2 ||
          rect.right > innerWidth + 2
        ) {
          if (!el.closest('.dialog'))
            errors.push([
              which,
              'off',
              Math.round(rect.x),
              Math.round(rect.y),
              Math.round(rect.width),
              Math.round(rect.height),
            ])
        } else if (
          el.matches('button') &&
          !el.closest('.dialog') &&
          !el.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2))
        )
          errors.push([which, 'covered'])
        // frame 外侧有 5px 设计边灯，检测范围以 canvas 的实际边界为准。
        if (el.id !== 'frame' && el.scrollWidth > el.clientWidth + 3)
          errors.push([which, 'scrollX', el.scrollWidth, el.clientWidth])
      }
      let [l, b, s, t] = ['h1', '.rack', '.best', '.topline'].map((sel) =>
        document.querySelector(sel)?.getBoundingClientRect()
      )
      if (l && l.width > 0 && l.top < s.bottom - 1 && l.x < s.right)
        errors.push(['title top overlap', l.top, s.bottom])
      if (l && l.width > 0 && l.bottom > b.top + 1)
        errors.push(['title overlap with planes', l.bottom, b.top])
      if (document.querySelector('#game:not([hidden])')) {
        const c = document.querySelector('#frame').getBoundingClientRect()
        if (Math.abs(c.width / c.height - 640 / 840) > 0.002)
          errors.push(['bad aspect', c.width, c.height])
      }
      return errors
    })
    for (const q of data) issues.push([name, ...q])
  }
  for (let [w, h] of [
    [1920, 1080],
    [1536, 801],
    [1366, 768],
    [1280, 610],
    [1024, 768],
    [1024, 840],
    [960, 900],
    [960, 540],
    [844, 390],
    [667, 375],
    [390, 844],
    [375, 667],
    [320, 568],
    [768, 1024],
    [600, 515],
    [2560, 1080],
  ]) {
    const prefix = 'size' + w + 'x' + h
    await p.setViewport({ width: w, height: h, deviceScaleFactor: 1 })
    // 让 Chrome 的异步 resize/合成提交完成后再测量。
    await p.waitForFunction(
      ([w, h]) =>
        innerWidth === w &&
        innerHeight === h &&
        Math.abs(
          parseFloat(document.documentElement.style.getPropertyValue('--deck')) -
            Math.min(w / 1280, h / 720)
        ) < 1e-5,
      { polling: 25, timeout: 2500 },
      [w, h]
    )
    await run(10)
    if ((await state()) !== 'home') await p.evaluate(() => __flightQA.act('home'))
    await scan(prefix + 'home')
    if ([1536, 1024, 844, 768, 390, 375, 667, 320, 2560].includes(w)) await take(prefix + 'h')
    await p.evaluate(() => __flightQA.act('start'))
    if ((await state()) === 'reset') await p.evaluate(() => __flightQA.act('fresh'))
    await run(3700)
    await scan(prefix + 'play')
    if ([1536, 1024, 844, 768, 390, 375, 667, 320, 2560].includes(w)) await take(prefix + 'f')
    await p.evaluate(() => __flightQA.act('pause'))
    await scan(prefix + 'pause')
    await p.evaluate(() => __flightQA.act('help'))
    await scan(prefix + 'guide')
    await p.evaluate(() => __flightQA.act('dismiss'))
    await p.evaluate(() => __flightQA.act('home'))
    await scan(prefix + 'saved')
  }
  console.log('issues', issues.length, JSON.stringify(issues.slice(0, 25)))
  assert.equal(issues.length, 0)
}).catch((e) => {
  console.error(e)
  process.exitCode = 1
})

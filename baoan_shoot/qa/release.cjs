const test = require('./browser.cjs'),
  assert = require('node:assert/strict')
test(
  async (p, shot, wait) => {
    const inspectFailure = async (reason) => {
      const info = await p.evaluate(() => ({
        title: document.title,
        stage: document.querySelector('#dialog')?.dataset.kind,
        selected: document.querySelector('#home')?.dataset.map,
        visible: document.visibilityState,
        loading: document.getElementById('load')?.hidden ? '' : document.getElementById('loading')?.textContent,
        panel: document.querySelector('#sheet:not([hidden])')?.dataset.mode,
        error: document.querySelector('#toast:not([hidden])')?.textContent,
      }))
      console.log('Game during failed load', info)
      throw reason
    }
    const click = (a) =>
      p.click(
        '#home:not([hidden]) [data-action="' +
          a +
          '"],#dialog:not([hidden]) [data-action="' +
          a +
          '"], #nav:not([hidden]) [data-action="' +
          a +
          '"], #sheet:not([hidden]) [data-action="' +
          a +
          '"]'
      )
    const state = () =>
      p.evaluate(() => [
        document.getElementById('dialog').dataset.kind,
        !!document.pointerLockElement,
        !!document.fullscreenElement,
        typeof window.demo,
      ])
    assert.deepEqual(await state(), ['menu', false, false, 'undefined'])
    await click('full')
    assert.equal((await state())[2], true)
    await p.keyboard.press('f')
    assert.equal((await state())[2], false)
    await click('settings')
    await p.click('[data-quality="0"]')
    await p.click('[data-opt="fps"]')
    await p.click('[data-opt="first"]')
    await p.click('[data-opt="music"]')
    await click('close')
    await click('mute')
    await click('help')
    await click('close')
    await p.click('[data-diff="0"]')
    await click('free')
    await wait(500)
    assert.deepEqual(await state(), ['play', true, false, 'undefined'])
    await p.keyboard.down('w')
    await p.mouse.down()
    await wait(1270)
    await p.keyboard.up('w')
    await p.mouse.up()
    await p.evaluate(() => document.exitPointerLock())
    assert.deepEqual(await state(), ['pause', false, false, 'undefined'])
    await click('resume')
    await p.keyboard.press('v')
    await p.keyboard.press('g')
    assert.deepEqual(await state(), ['photo', false, false, 'undefined'])
    await p.keyboard.press('Escape')
    assert.equal((await state())[0], 'pause')
    await click('menu')
    await click('mission')
    await p.keyboard.press('2')
    await p.keyboard.press('q')
    await wait(250)
    await p.keyboard.press('p')
    await click('menu')
    assert.equal((await state())[0], 'menu')
    console.log('Reload after switching to first-person controls')
    await p.reload({ waitUntil: 'load' })
    await p.waitForFunction(() => document.getElementById('load')?.hidden).catch(inspectFailure)
    assert.equal((await state())[0], 'menu')
    const saved = await p.evaluate(() => [
      document.querySelector('button[aria-pressed=true][data-diff]').dataset.diff,
      document.querySelector('nav button[data-action=mute]').title,
    ])
    assert.deepEqual(saved, ['0', '开启声音'])
    // Only this disposable offline browser profile receives the old-format save.
    const key = (k) => p.keyboard.press(k)
    const reload = async (map) => {
      console.log('Reloading on', map)
      await p.reload({ waitUntil: 'load' })
      await waitForMap(map)
      assert.deepEqual(await state(), ['menu', false, false, 'undefined'])
    }
    const waitForMap = (map) =>
      p
        .waitForFunction(
          (id) => document.querySelector('#home')?.dataset.map === id && document.getElementById('load').hidden,
          {},
          map
        )
        .catch(inspectFailure)
    const switchTo = async (map) => {
      console.log('Selecting', map)
      await p.click('button[data-map="' + map + '"]')
      await waitForMap(map)
    }
    const home = async () => {
      await key('p')
      assert.equal((await state())[0], 'pause')
      await click('menu')
      assert.deepEqual(await state(), ['menu', false, false, 'undefined'])
    }
    const challenge = async (action) => {
      await click('records')
      await p.click('button[data-challenge="' + action + '"]')
      await wait(320)
      assert.deepEqual(await state(), ['play', true, false, 'undefined'])
    }
    const readSave = () => p.evaluate(() => JSON.parse(localStorage.getItem('sz.baoan.afterrain.v1')))
    await p.evaluate(() =>
      localStorage.setItem(
        'sz.baoan.afterrain.v1',
        JSON.stringify({
          quality: 0,
          diff: 1,
          mute: true,
          first: true,
          scores: [703, 2123, 1497],
          race: 72.68,
        })
      )
    )
    await reload('baoan')
    await switchTo('campus')
    const migrated = await readSave()
    assert.deepEqual(migrated.scores, [703, 2123, 1497])
    assert.equal(migrated.race, 72.68)
    assert.deepEqual(migrated.campus.scores, [0, 0, 0])
    assert.equal(migrated.campus.race, 0)
    // Exercise both dispatches through the real built file, with only
    // browser capture mocked. No debug globals or internal game hooks.
    assert.equal(migrated.campus.examBest, 0)
    assert.equal(migrated.campus.papers, 0)
    assert.deepEqual(migrated.flights, [0, 0, 0])
    await click('job')
    await click('job-site')
    await key('e')
    console.log('Opening campus exam')
    await p.waitForSelector('.exam-paper').catch(inspectFailure)
    assert.deepEqual(await state(), ['exam', false, false, 'undefined'])
    for (let i = 0; i < 3; i++) {
      await key(i === 0 ? '1' : '2')
      assert(await p.$('.review p'))
      if (i === 2) await p.click('[data-exam=next]')
      else await key('Enter')
    }
    assert(await p.$('.transcript'))
    assert.equal((await readSave()).campus.papers, 1)
    await click('leave-job')
    assert.deepEqual(await state(), ['play', true, false, 'undefined'])
    await home()
    await challenge('local')
    await p.keyboard.down('Space')
    await wait(540)
    await p.keyboard.up('Space')
    await wait(320)
    await key('e')
    await wait(320)
    await home()
    await click('endless')
    await key('m')
    await wait(230)
    await key('m')
    await key('x')
    await home()
    await click('free')
    await key('m')
    await key('7')
    await wait(220)
    await key('m')
    await key('9')
    await wait(270)
    await key('m')
    await key('8')
    await wait(270)
    await key('v')
    await key('g')
    assert.equal((await state())[0], 'photo')
    await key('g')
    assert.deepEqual(await state(), ['play', true, false, 'undefined'])
    await home()
    await click('album')
    await p.click('.postcard[data-sight="4"]')
    await wait(350)
    await key('m')
    await p.mouse.move(470, 284)
    await p.mouse.click(470, 284, { button: 'right' })
    await wait(300)
    await home()
    await reload('campus')
    await switchTo('baoan')
    await click('job')
    await click('job-site')
    await key('e')
    await p.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
    )
    await key('p')
    assert.equal((await state())[0], 'pause')
    console.log('Checked flight controls')
    assert.match(await p.$eval('#dialog', (el) => el.textContent), /影石试飞区/)
    await click('leave-job')
    await home()
    await challenge('pursuit')
    await key('v')
    await key('q')
    await wait(380)
    await key('x')
    await home()
    await challenge('race')
    await key('t')
    await home()
    await challenge('local')
    await key('v')
    await key('g')
    assert.equal((await state())[0], 'photo')
    await key('g')
    await key('e')
    await wait(400)
    await home()
    const back = await readSave()
    assert.deepEqual(back.scores, migrated.scores)
    assert.equal(back.race, migrated.race)
    assert.equal(back.map, 'baoan')
    // Left during the warm-up, before reaching the first wave.
    assert.equal(back.campus.waves[1], 0)
    assert.equal(back.waves[1], 0)
    assert.equal(back.campus.papers, 1)
    assert.equal(back.papers, 0)
    assert.deepEqual(back.flights, [0, 0, 0])
    console.log(
      'PASS offline game, both maps, both side missions, legacy records, all modes, shortcuts, photography, and reload'
    )
  },
  1000,
  628,
  process.argv[2] || true
)

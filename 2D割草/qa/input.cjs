const { script, assert } = require('./browser.cjs')
script(async ({ page, player, take }) => {
  const p = await page()
  const { run, press, query, exists, act, view, saved, options } = player(p)
  const get = (code) => p.evaluate((x) => window.__orchardTest.state.b?.p[x], code)
  const precision = () => p.evaluate(() => window.__orchardTest.state.b?.t)
  const qa = await p.evaluate(() => !!window.__orchardTest)
  const shown = (sel) => p.evaluate((sel) => !!document.querySelector(sel)?.offsetWidth, sel)
  assert.equal(await view(), 'home')
  await act('help')
  assert(await shown('.manual'))
  await press('Escape')
  assert(!(await shown('.manual')))
  await act('sound')
  assert((await options()).muted)
  await press('m')
  assert(!(await options()).muted)
  await act('fullscreen')
  await new Promise((resolve) => setTimeout(resolve, 140))
  if (await p.evaluate(() => !!document.fullscreenElement)) {
    console.log('PASS headless full screen via button')
    await press('f')
    await new Promise((resolve) => setTimeout(resolve, 150))
    assert(!(await p.evaluate(() => !!document.fullscreenElement)))
  } else console.log('INFO headless environment did not grant full screen')
  await act('select', 'orb')
  assert(await exists('.orb.chosen'))
  await press('ArrowLeft')
  assert(await exists('.bow.chosen'))
  await act('start')
  assert.equal(await view(), 'fight')
  assert.equal((await saved()).role, 'bow')
  assert.equal(await query('#gold'), '0')
  assert.equal(await p.$$eval('.slot.empty', (a) => a.length), 6)
  await p.keyboard.down('d')
  await run(200)
  await p.keyboard.up('d')
  if (qa) {
    assert(Math.abs((await get('x')) - 692.4) < 0.2)
  }
  await p.mouse.click(451, 440)
  await run(1100)
  if (qa) {
    assert(Math.abs((await get('x')) - 451) < 3)
    assert(Math.abs((await get('y')) - 440) < 3)
  }
  await p.mouse.move(451, 440)
  await p.mouse.down()
  await p.mouse.move(700, 443)
  await run(200)
  await p.mouse.move(800, 440)
  await run(200)
  await p.mouse.up()
  if (qa) assert((await get('x')) > 550)
  await p.keyboard.down('a')
  await run(150)
  await p.keyboard.up('a')
  if (qa) assert((await get('x')) < 523)
  const x = qa ? await get('x') : 0
  await run(150)
  if (qa) assert.equal(await get('x'), x)
  await press('Space')
  await run(90)
  assert(await query('#dashCd'))
  await act('speed', 2)
  assert.equal((await options()).speed, 2)
  await press('3')
  assert.equal((await options()).speed, 3)
  let before = qa ? await precision() : 0
  await run(300)
  if (qa) assert(Math.abs((await precision()) - before - 0.9) < 0.02)
  await press('1')
  assert.equal((await options()).speed, 1)
  await press('t')
  assert(!(await options()).auto)
  await run(500)
  await press('q')
  await act('auto')
  assert((await options()).auto)
  await press('r')
  assert((await options()).range)
  await press('b')
  assert(await shown('.stats'))
  await press('b')
  assert(!(await shown('.stats')))
  await press('Escape')
  assert(await shown('.pause'))
  before = qa ? await precision() : 0
  await run(2000)
  if (qa) assert.equal(before, await precision())
  await act('switch', 'shake')
  assert(!(await options()).shake)
  await act('switch', 'numbers')
  assert(!(await options()).numbers)
  await act('inspect')
  assert(await shown('.stats'))
  await act('close')
  assert(await shown('.pause'))
  await act('askRetry')
  await act('retry')
  if (qa) {
    assert.equal(await precision(), 0)
    assert.equal(await get('x'), 640)
  }
  await run(1120)
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  assert(await shown('.pause'))
  await act('home')
  assert.equal(await view(), 'home')
  await act('select', 'blade')
  await act('start')
  assert(await shown('.question'))
  await act('close')
  assert.equal((await saved()).role, 'bow')
  await act('continue')
  await run(400)
  assert.equal(await view(), 'fight')
  await press('3')
  for (let i = 0; i < 35 && (await view()) === 'fight'; i++) await run(400)
  assert.equal(await view(), 'camp')
  let s = await saved()
  assert.equal(s.level, 2)
  assert.equal(s.coins, 27)
  assert.equal(s.earned, 27)
  assert.equal(s.shop.selection, null)
  await act('buy', 0)
  assert.equal((await saved()).coins, 27)
  await act('next')
  assert.equal(await view(), 'camp')
  await act('learn', s.shop.choices[0])
  await act('buy', 0)
  assert.equal((await saved()).coins, 3)
  assert.deepEqual((await saved()).gear, { bow: 1 })
  await p.reload({ waitUntil: 'load' })
  await run(1)
  assert.equal(await view(), 'home')
  await act('continue')
  assert.equal(await view(), 'camp')
  await act('trade', 'bow')
  assert(await shown('.question'))
  await act('close')
  await act('next')
  assert.equal((await saved()).wave, 2)
  await act('pause')
  await act('home')
  await act('select', 'orb')
  await act('start')
  await act('new')
  s = await saved()
  assert.equal(s.role, 'orb')
  assert.equal(s.level, 1)
  assert.equal(s.coins, 0)
  if (qa) {
    await p.evaluate(() => window.__orchardTest.lose())
    assert(await shown('.outcome.loss'))
    await act('retry')
    assert.equal((await saved()).wave, 1)
    await p.evaluate(() =>
      window.__orchardTest.camp(
        Object.assign(window.__orchardTest.state.r, {
          shop: {
            choices: ['heart', 'nova', 'regen'],
            stock: ['staff', 'staff', 'staff', 'leaf'],
            selection: null,
            reward: 28,
            healed: 0,
            ate: false,
            rerolls: 0,
          },
          level: 2,
          hp: 25,
          coins: 200,
        })
      )
    )
    await act('learn', 'nova')
    for (let i = 0; i < 3; i++) await act('buy', i)
    assert.equal((await saved()).gear.staff, 3)
    await act('meal')
    assert((await saved()).hp > 25)
    const gold = (await saved()).coins
    await act('meal')
    assert.equal((await saved()).coins, gold)
    await act('reroll')
    assert.equal((await saved()).coins, gold - 4)
    await act('inspect')
    await act('trade', 'staff')
    await act('sell', 'staff')
    assert(await shown('.stats'))
    assert.deepEqual((await saved()).gear, {})
    await act('close')
    await act('next')
    await run(200)
    await p.evaluate(() =>
      window.__orchardTest.camp(
        Object.assign(window.__orchardTest.state.r, {
          gear: { staff: 3, leaf: 2, fruit: 1, shoe: 1, charm: 2, glass: 1 },
          skills: {
            nova: 1,
            strong: 1,
            fast: 3,
            double: 1,
            storm: 2,
            regen: 1,
            heart: 2,
            frost: 1,
            cactus: 2,
            orbit: 2,
            blaze: 2,
            fury: 1,
          },
          shop: {
            choices: ['strong', 'nova', 'regen'],
            stock: ['stone', 'vest', 'mint', 'bee'],
            selection: 'strong',
            reward: 31,
            healed: 4,
            ate: false,
            rerolls: 0,
          },
          level: 3,
          coins: 15,
        })
      )
    )
    await act('inspect')
    const boxes = await p.$$eval('.invList', (arr) => arr.map((el) => [el.clientHeight, el.scrollHeight]))
    assert(boxes[0][1] <= boxes[0][0] + 1, 'all six equipment rows fit ' + JSON.stringify(boxes))
    assert(boxes[1][1] > boxes[1][0])
    assert((await query('.inventory')).includes('51%'))
    await p.mouse.move(4, 284)
    await take(p, 'bag-full')
    await p.$$eval('.invList', (els) => {
      els[1].scrollTop = els[1].scrollHeight
    })
    assert(await p.$$eval('.invList', (els) => els[1].scrollTop > 0))
    await act('close')
    const atStart = await saved()
    await act('buy', '0')
    assert(await shown('.swapGrid'))
    await p.mouse.move(11, 380)
    await take(p, 'trade-grid')
    await act('pickSwap', 'staff')
    await take(p, 'trade-confirm')
    await act('close')
    await act('close')
    assert.deepEqual(atStart, await saved())
    await act('buy', '0')
    await act('pickSwap', 'staff')
    await act('swap', 'staff')
    const after = await saved()
    assert.equal(after.coins, 15 + Math.floor(0.6 * 38 * 3) - 40)
    assert.equal(after.gear.stone, 1)
    assert(!after.gear.staff)
    console.log('PASS preview, cancel, exchange from a full inventory')
  }
  console.log('PASS controls, combat, pause, inventory, rewards, save, reload, continue, new game')
  await p.close()
  const q = await page({ disableStorage: true, w: 1366, h: 768 })
  const qp = player(q)
  await qp.act('start')
  await qp.run(500)
  await qp.press('Escape')
  await qp.act('home')
  assert(await qp.exists('[data-act="continue"]'))
  console.log('PASS disabled storage still works in memory')
}).catch((e) => {
  console.error(e)
  process.exitCode = 1
})

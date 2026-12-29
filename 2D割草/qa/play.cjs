// 正常计时跑一次离线发行版。输入只送到无界面 Chrome 的测试页。
const { script, assert } = require('./browser.cjs')
const { setTimeout: wait } = require('node:timers/promises')
const fs = require('node:fs'),
  path = require('node:path')
script(async ({ page, player, take, temp }) => {
  const p = await page({ manual: false, natural: true })
  const a = player(p)
  assert(
    await p.evaluate(
      () => typeof window.playMs === 'undefined' && typeof window.__orchardTest === 'undefined'
    )
  )
  const log = path.join(temp, 'play-progress.txt')
  const t0 = Date.now()
  fs.writeFileSync(log, 'real time, offline\n')
  const trace = (s) => fs.appendFileSync(log, Math.round((Date.now() - t0) / 1000) + 's ' + s + '\n')
  await wait(850)
  await take(p, 'live-home')
  const role = process.argv[4] || 'bow'
  await a.act('select', role)
  await wait(230)
  await a.act('start')
  await a.act('speed', 3)
  let attempts = 0
  const route = ['ds', 'd', 'wd', 'w', 'wa', 'a', 'sa', 's']
  let held = ''
  async function walk(next) {
    for (const key of held) if (!next.includes(key)) await p.keyboard.up(key)
    for (const key of next) if (!held.includes(key)) await p.keyboard.down(key)
    held = next
  }
  for (let n = 1; n <= 20; n++) {
    const before = await a.saved()
    assert.equal(before.wave, n)
    const t = Date.now()
    let k = 0,
      taken = false
    await p.mouse.move(12, 284)
    while ((await a.view()) === 'fight') {
      await walk(route[(k + attempts * 3) % route.length])
      if (attempts && k % 13 === 7) await p.keyboard.press('Space')
      if (
        !taken &&
        [2, 4, 5, 8, 10, 12, 15, 18, 19, 20].includes(n) &&
        Date.now() - t > (n === 20 ? 4810 : n % 5 === 0 ? 4400 : n >= 16 ? 5030 : 3220)
      ) {
        await take(p, 'live-' + n)
        taken = true
      }
      await wait(274)
      k++
      if (Date.now() - t > 80000) throw Error('Timeout in wave ' + n)
    }
    await walk('')
    const v = await a.view()
    trace('wave ' + n + ' ' + v)
    if (v === 'defeat') {
      assert.deepEqual(before, await a.saved())
      if (++attempts > 5) throw Error('Too many defeats')
      await wait(330)
      await a.act('retry')
      n--
      continue
    }
    if (n === 20) {
      assert.equal(v, 'victory')
      assert.equal(await a.saved(), null)
      assert((await a.query('.numbers')).includes('4 / 4'))
      await wait(750)
      await take(p, 'live-win')
      console.log('PASS real-time', role, JSON.stringify(await a.query('.numbers')), 'retries', attempts)
      trace('victory, ' + attempts + ' retries')
      break
    }
    assert.equal(v, 'camp')
    const camp = await a.saved()
    assert.equal(camp.level, n + 1)
    const priorities = [
      'ranger',
      'edge',
      'double',
      'pin',
      'fury',
      'nova',
      'fast',
      'strong',
      'orbit',
      'friend',
      'regen',
      'drain',
      'storm',
      'crit',
      'heart',
    ]
    const pick = priorities.find((id) => camp.shop.choices.includes(id)) || camp.shop.choices[0]
    await a.act('learn', pick)
    if (n === 1 || n === 10) {
      await p.mouse.move(15, 377)
      await wait(235)
      await take(p, 'live-shop' + n)
    }
    const hp = (await a.query('.equipInfo span:last-child')).split('/').map(Number)
    if (hp[0] < 0.75 * hp[1]) await a.act('meal')
    for (let i = 0; i < 3; i++) {
      const index = await p.evaluate(() => {
        const r = JSON.parse(localStorage.getItem('orchard.guardians.run.v1'))
        for (const id of [
          'sword',
          'staff',
          'bow',
          'leaf',
          'stone',
          'fang',
          'glove',
          'charm',
          'bee',
          'vest',
          'fruit',
          'glass',
          'mine',
          'clock',
        ]) {
          const j = r.shop.stock.indexOf(id)
          if (
            j >= 0 &&
            !document.querySelector('[data-act="buy"][data-id="' + j + '"]').matches('.locked,.exchange')
          )
            return j
        }
        return -1
      })
      if (index >= 0) await a.act('buy', index)
      else if ((await a.saved()).coins > 43 && i < 2) await a.act('reroll')
      else break
    }
    await a.act('next')
  }
}).catch((e) => {
  console.error(e)
  process.exitCode = 1
})

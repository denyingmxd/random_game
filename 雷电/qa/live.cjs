const { test, assert, delay } = require('./browser.cjs')
const fs = require('fs'),
  path = require('path')
const jet = +process.argv[4] || 0,
  mode = +process.argv[5] || 0
test(async ({ open, tmp }) => {
  const a = await open({ manual: false, motion: true }),
    { p, take, state, act, save, read } = a
  assert.equal(await p.evaluate(() => !!(window.__flightQA || window.tick)), false)
  const prefix = 'live' + jet + '-' + mode
  const start = Date.now(),
    log = path.join(tmp, prefix + '.txt')
  fs.writeFileSync(log, 'real-time, offline\n')
  const say = (s) => fs.appendFileSync(log, Math.round((Date.now() - start) / 1000) + 's ' + s + '\n')
  await delay(920)
  await take(prefix + 'home')
  await act('jet', jet)
  await act('mode', mode)
  await act('start')
  let retries = 0
  for (let n = 0; n < 5; n++) {
    assert.equal(await state(), 'fly')
    const cp = await save()
    assert.equal(cp.run.stage, n)
    const [x, y, w, h] = await a.area()
    const t = Date.now()
    let isDown = false,
      seen = new Set(),
      used = 0
    for (;;) {
      let tm = (Date.now() - t) / 1000
      if (tm > 140) throw Error('Timeout stage ' + n)
      let view = await state()
      if (view !== 'fly') break
      let xx = 320 + 195 * Math.sin(1.52 * tm + retries * 0.77),
        yy = 700 + 48 * Math.sin(0.91 * tm)
      await p.mouse.move(x + (xx * w) / 640, y + (yy * h) / 840)
      if (!isDown) {
        await p.mouse.down()
        isDown = true
      }
      if (tm > 40 + n * 4 + 10 * (used + 1) && used < 2) {
        await a.key('Space')
        used++
      }
      if (tm > 11.5 && !seen.has('wave')) {
        seen.add('wave')
        await take(prefix + 'wave' + n)
      }
      if (tm > 47 + n * 4 && !seen.has('boss')) {
        seen.add('boss')
        await take(prefix + 'boss' + n)
      }
      if (n === 4 && tm > 74 && !seen.has('late')) {
        seen.add('late')
        await take(prefix + 'late')
      }
      await delay(57)
    }
    if (isDown) await p.mouse.up()
    const v = await state()
    say('stage ' + (n + 1) + ' ' + v)
    if (v === 'lose') {
      await take(prefix + 'lose')
      assert.deepEqual(await save(), cp)
      if (++retries > 4) throw Error('Too many retries')
      await delay(380)
      await act('again')
      n--
      continue
    }
    if (n === 4) {
      assert.equal(v, 'win')
      assert.equal(await save(), null)
      await delay(600)
      await take(prefix + 'win')
      const report = (await read('#modal article')).trim().replaceAll('\n', ' ')
      console.log('PASS', jet, mode, retries, report)
      say(report)
      assert(report.includes('5 / 5 关'))
      assert(report.includes('胜利'))
      await a.reload()
      assert.equal(await a.save(), null)
      assert((await a.opts()).wins === 1)
      break
    }
    assert.equal(v, 'upgrade')
    let won = await save()
    assert.equal(won.kind, 'upgrade')
    assert.equal(won.run.stage, n)
    assert(won.run.score > cp.run.score)
    await delay(350)
    await act('mod', [0, 1, 2, 1][n])
    await delay(220)
    await take(prefix + 'gear' + n)
    await act('next')
  }
}).catch((e) => {
  console.error(e)
  process.exitCode = 1
})

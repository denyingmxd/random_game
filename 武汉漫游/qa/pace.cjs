const { check } = require('./browser.cjs')
check(async ({ p, key, delay, click, take, expect }) => {
  await click('#start')
  await key('g')
  await click('[data-act="choose:4"]')
  await click('[data-act="depart"]')
  await delay(680)
  await key('j')
  await delay(220)
  const progress = () => p.$eval('#progress', (v) => +v.value)
  const num = await progress()
  await delay(410)
  expect.equal(await progress(), num, 'pause cruise progress')
  await key('x')
  expect.equal(await p.$eval('#pace', (v) => v.textContent), '2×')
  await click('#pace')
  expect.equal(await p.$eval('#pace', (v) => v.textContent), '4×')
  let box = await (await p.$('#progress')).boundingBox()
  await p.mouse.click(box.x + 0.64 * box.width, box.y + box.height * 0.5)
  await delay(220)
  expect.ok(Math.abs((await progress()) - 6400) < 220, 'scrub')
  await key('v')
  await delay(125)
  await take('pace')
  await click('#pauseTrip')
  await delay(1419)
  let n = await progress()
  expect.ok(n > 6550, 'cruise restarts')
  await key('x')
  await key('w')
  await delay(200)
  expect.ok(await p.$eval('.tracking', (v) => v.hidden), 'manual takeover')
  const traces = await p.evaluate(() => {
    const { u, g, r, app, tours } = window.__whTest
    app.debugStop = true
    const neutral = { forward: 0, side: 0, rise: 0, shift: false, brake: false, lx: 0, ly: 0 }
    let arrivals = []
    for (let t of tours) {
      u.route(t)
      u.rate = 4
      u.parked = true
      u.seek(0.61)
      const pos = t.at(t.len * 0.61)
      let err = Math.hypot(pos.x - u.x, pos.z - u.z, pos.y - u.y)
      u.update(0.01, neutral)
      err += Math.abs(u.progress - 0.61 * t.len)
      u.seek(0.977)
      u.parked = false
      let tm = 0
      while (u.tour && tm < 180) {
        u.update(1 / 75, neutral)
        tm += 1 / 75
      }
      const dest = t.at(t.len)
      err += Math.hypot(dest.x - u.x, dest.z - u.z, dest.y - u.y)
      arrivals.push([t.name, err, !!u.tour])
    }
    return arrivals
  })
  console.log(
    'sought and arrived',
    traces.length,
    'defects',
    traces.filter((a) => a[1] > 0.15 || a[2]),
  )
  expect.ok(traces.every((a) => a[1] < 0.15 && !a[2]))
})

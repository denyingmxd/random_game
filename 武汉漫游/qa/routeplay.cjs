const { check } = require('./browser.cjs')
check(async ({ p, take, key, click, expect, delay }) => {
  const act = (k) => click('[data-act="' + k + '"]')
  const shot = async (k) => {
    await delay(300)
    await take('ride-' + k)
  }
  const state = () =>
    p.evaluate(() => {
      const { app, u } = window.__whTest
      let a = app.map.a,
        m = app.markers.mesh
      return {
        mode: u.mode,
        t: u.tour?.name,
        leg: u.stopLeg?.len,
        target: a.waypoint?.name,
        path: a.autoRoad?.len,
        foot: a.autoRoad?.walk,
        marks: m.visible ? m.count : 0,
        prompt: document.querySelector('#event').innerText,
        guide: document.querySelector('#guide').innerText,
        x: u.x,
        z: u.z,
      }
    })
  await click('#start')
  await key('m')
  const load = async (i) => {
    await act('maptab:plan')
    if (!(await p.$('[data-act="sample:0"]'))) await act('terminal:to')
    await act('sample:' + i)
  }
  await load(0)
  await act('begin:auto')
  await shot('start')
  let v = await state()
  console.log(v)
  expect.ok(v.marks >= 6)
  await p.evaluate(() => window.__whTest.u.seek(0.318))
  await shot('road')
  await p.evaluate(() => window.__whTest.u.seek(0.54))
  await shot('pass')
  await p.evaluate(() => window.__whTest.u.seek(0.95))
  await shot('end')
  await p.evaluate(() => window.__whTest.u.seek(1))
  await p.waitForFunction(() => !!window.__whTest.u.stopLeg)
  await shot('park')
  v = await state()
  console.log(v)
  expect.match(v.prompt, /下车步行/)
  await key('e')
  await shot('walk')
  let w = await state()
  console.log(w)
  expect.ok(w.foot && w.mode === 0 && w.marks > 0)
  expect.equal(w.target, '黄鹤楼')
  expect.ok(Math.hypot(v.x - w.x, v.z - w.z) < 5)
  await key('m')
  await load(0)
  await act('begin:auto')
  await p.keyboard.down('w')
  await delay(270)
  await p.keyboard.up('w')
  await shot('takeover')
  v = await state()
  console.log('takeover', v)
  expect.ok(!v.t && v.target === '黄鹤楼' && v.path > 5900 && v.marks > 0)
  await p.evaluate(() => {
    const { u, app } = window.__whTest
    const f = app.map.a.autoRoad.finish
    u.moveTo(1, f.x, f.z)
    app.hud(true)
  })
  await key('e')
  await delay(340)
  v = await state()
  console.log('manual to foot', v)
  expect.ok(v.foot && v.mode === 0)
  await key('m')
  await load(3)
  await act('begin:guide')
  await shot('bridge')
  expect.ok((await state()).foot)
  await key('m')
  await load(4)
  await shot('nanhu')
  await act('begin:auto')
  await delay(160)
  v = await state()
  expect.match(v.t, /南湖/)
  await key('m')
  await act('maptab:poi')
  await click('#search')
  await p.keyboard.type('武昌南湖')
  await delay(290)
  await key('Enter')
  await shot('nhdetail')
  const title = await p.$eval('#detail h3', (q) => q.textContent)
  expect.match(title, /南湖湖畔/)
  await act('jump')
  await shot('ashore')
  await key('3')
  await shot('lake')
  const nav = await p.evaluate(() => {
    const { app, g, u } = window.__whTest
    const dir = app.map.dir
    return [
      dir.all.length,
      u.mode,
      g.waterName(u.x, u.z),
      ['南湖', '南湖花园', '南湖东站', '南湖大道', '南湖绿道', '民大双子塔'].map(
        (q) => dir.search(q)[0]?.name,
      ),
    ]
  })
  console.log(nav)
  expect.equal(nav[1], 2)
  expect.equal(nav[2], '南湖')
})

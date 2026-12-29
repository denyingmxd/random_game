// Exercise the actual file handed to players using only visible controls.
const { check } = require('./browser.cjs')
check(async ({ p, delay, take, click, key, expect }) => {
  const act = (s) => click('[data-act="' + s + '"]')
  const visible = (sel) => p.waitForSelector(sel, { visible: true, timeout: 12000 })
  const text = (sel) => p.$eval(sel, (e) => e.textContent.trim())
  const go = async (query, match) => {
    await key('m')
    await act('maptab:poi')
    await click('#search')
    await p.keyboard.type(query)
    await key('Enter')
    await visible('#detail h3')
    const title = await text('#detail h3')
    expect.match(title, match)
    await act('jump')
    await visible('#hud')
    await delay(400)
    console.log(query, title, await text('#road'))
  }
  const choose = async (word) => {
    await visible('#sitelist button')
    const id = await p.$$eval('#sitelist button', (buttons, word) =>
      buttons.find((v) => v.innerText.includes(word))?.dataset.act, word)
    expect.ok(id, 'entry for ' + word)
    await act(id)
  }
  await key('i')
  await visible('#sitelist.album img')
  await p.evaluate(() =>
    Promise.all(Array.from(document.querySelectorAll('#sitelist img'), (v) => v.decode())),
  )
  await take('album')
  await choose('南湖双塔')
  await visible('#hud')
  await delay(510)
  await take('released-towers')
  await go('南湖花园', /南湖街道|南湖花园/)
  await take('released-neighborhood')
  await go('武昌南湖', /南湖湖畔/)
  await key('3')
  await delay(365)
  expect.equal(await text('#travelmodes .active b'), '游船')
  expect.match(await text('#road'), /南湖/)
  await take('released-lake')
  for (const word of ['南湖泛舟', '狮子山下散步', '南湖北岸散步']) {
    await key('g')
    await choose(word)
    await act('depart')
    await visible('#hud')
    await delay(420)
    expect.ok((await text('#routeTitle')).includes(word))
    await take('released-' + word)
    console.log(word, await text('#travelmodes .active b'), await text('#road'))
  }
}, { w: 1440, h: 900 })

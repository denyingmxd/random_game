const test = require('./browser.cjs')
const assert = require('node:assert/strict')
test(
  async (p, shot, wait) => {
    await p.click('[data-action="free"]')
    const update = (n) =>
      p.evaluate((n) => {
        const g = demo.g
        g.ui.hint('')
        demo.advance(n)
        return [g.cabin, g.sim.p.driving]
      }, n)
    await p.keyboard.down('d')
    await update(77)
    await p.keyboard.up('d')
    await p.keyboard.press('e')
    await update(2)
    await p.keyboard.press('v')
    assert.deepEqual(await update(5), [true, true])
    await shot('pilot')
    await p.keyboard.down('w')
    await update(116)
    await shot('pilot-drive')
    await p.keyboard.down('d')
    await update(18)
    await shot('pilot-turn')
    await p.keyboard.up('d')
    await p.keyboard.up('w')
    await p.keyboard.press('m')
    await update(1)
    await shot('pilot-map')
    await p.keyboard.press('m')
    await p.keyboard.press('v')
    assert.deepEqual(await update(6), [false, true])
    await shot('backdrive')
  },
  1280,
  720,
)

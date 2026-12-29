const test = require('./browser.cjs'),
  fs = require('fs')
test(
  async (p, shot, wait, file) => {
    const views = [
      ['start', [-3.3, 2.1, 37.4], [-3.4, 7.4, -22], 62],
      ['plaza', [-13, 2.04, 11], [0, 9, -22], 64],
      ['car', [7.98, 1.37, 35.2], [3.4, 0.86, 31.6], 55],
      ['rear', [-1.46, 1.54, 28], [3.84, 1.14, 31.55], 57],
      ['street', [-61, 2.48, 28], [-24, 4, 26], 64],
      ['metro', [-55, 1.98, 22], [-43, 4, 9], 60],
      ['park', [0, 2.48, 39], [0, 6, 110], 62],
      ['high', [-75, 24, 66], [6, 19, -26], 62],
    ]
    fs.writeFileSync(file('obstacles.json'), JSON.stringify(await p.evaluate(() => window.demo.space.walls)))
    for (let [name, pos, tar, f] of views) {
      if (process.argv[2] && !process.argv.slice(2).includes(name)) continue
      const info = await p.evaluate(({ pos, tar, f }) => window.demo.render(pos, tar, f), { pos, tar, f })
      console.log(name, info.calls, info.triangles)
      await shot(name, 240)
    }
  },
  1280,
  720,
)

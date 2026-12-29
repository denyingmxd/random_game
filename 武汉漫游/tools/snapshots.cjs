// Renders a new set of postcards straight from the game canvas.
// node tools/snapshots.cjs <temporary folder> <QA HTML> <output file>
const fs = require('node:fs')
const { check } = require('../qa/browser.cjs')
const dest = process.argv[4] || 'assets/sights.json'
check(
  async ({ p, expect, delay }) => {
    const pictures = {}
    const ids = await p.evaluate(() => {
      const { app, r } = window.__whTest
      app.debugStop = true
      r.preset(2)
      return app.map.views.map((v) => v.id)
    })
    for (let i = 0; i < ids.length; i++) {
      const [picture,sample] = await p.evaluate(async (i) => {
        const { app, r, u } = window.__whTest
        app.map.handle('viewpoint', String(i))
        app.dressing.update(u, true)
        app.closeToast()
        app.hide = true
        for (let j = 0; j < 3; j++) app.draw(0.027, j === 0)
        if(u.lookout?.cinema){
          await new Promise(done=>setTimeout(done,240))
          app.draw(0.016, true)
        }
        return [r.canvas.toDataURL('image/webp', 0.856),r.canvas.toDataURL('image/jpeg',.9)]
      }, i)
      expect.ok(picture.startsWith('data:image/webp;base64,') && picture.length > 2600, ids[i])
      pictures[ids[i]] = picture
      if(process.argv.includes('--contact')) fs.writeFileSync(require('node:path').join(process.argv[2],'postcard-'+i+'.jpg'),Buffer.from(sample.split(',')[1],'base64'))
    }
    const content = JSON.stringify(pictures)
    fs.writeFileSync(dest, content)
    console.log('Rendered', ids.length, 'locations.', content.length, 'bytes')
  },
  { w: 512, h: 288 },
)

// Only a full-size WebP format conversion. The PNG originals are retained.
const fs = require('node:fs'),
  path = require('node:path'),
  puppeteer = require('puppeteer-core')
const asset = path.resolve(__dirname, '..', 'assets')
;(async () => {
  const browser = await puppeteer.launch({
    pipe: true,
    headless: true,
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    args: ['--no-first-run', '--disable-background-networking', '--disable-extensions', '--mute-audio'],
  })
  try {
    const pg = await browser.newPage()
    await pg.setOfflineMode(true)
    for (const name of fs.readdirSync(asset).filter((x) => x.endsWith('.png'))) {
      const target = path.join(asset, name.replace('.png', '.webp'))
      if (fs.existsSync(target)) continue
      const [blob, w, h, a] = await pg.evaluate(
        async (src, n) => {
          const im = new Image()
          im.src = src
          await im.decode()
          const c = document.createElement('canvas')
          c.width = im.width
          c.height = im.height
          const ctx = c.getContext('2d')
          ctx.drawImage(im, 0, 0)
          let d = ctx.getImageData(0, 0, c.width, c.height).data
          let a = [0, 0, 0, 0]
          for (let i = 3; i < d.length; i += 4) a[Math.floor(d[i] / 64)]++
          return [
            c
              .toDataURL(
                'image/webp',
                n === 'ground.png' ? 0.87 : n === 'sky.png' || n === 'dusk.png' ? 0.93 : 0.89,
              )
              .split(',')[1],
            im.width,
            im.height,
            a.map((x) => Math.round((400 * x) / d.length)),
          ]
        },
        'data:image/png;base64,' + fs.readFileSync(path.join(asset, name)).toString('base64'),
        name,
      )
      const raw = Buffer.from(blob, 'base64')
      fs.writeFileSync(target, raw)
      console.log(name, w, h, a, raw.length)
    }
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})

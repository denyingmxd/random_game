// 打包前只进行同分辨率的 WebP 编码。保留原始 PNG 及其透明通道。
const fs = require('node:fs'),
  path = require('node:path')
const puppeteer = require('puppeteer-core')
const art = path.join(__dirname, '..', 'assets')
;(async () => {
  const browser = await puppeteer.launch({
    headless: true,
    pipe: true,
    executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    args: ['--no-first-run', '--disable-background-networking', '--disable-extensions', '--mute-audio'],
  })
  try {
    const page = await browser.newPage()
    await page.setOfflineMode(true)
    const files = fs.readdirSync(art).filter((f) => /\.png$/.test(f))
    for (const name of files) {
      const pathIn = path.join(art, name),
        pathOut = pathIn.replace(/\.png$/, '.webp')
      if (fs.existsSync(pathOut) && fs.statSync(pathOut).mtimeMs > fs.statSync(pathIn).mtimeMs) continue
      let [data, w, h, alpha] = await page.evaluate(
        async (src, q) => {
          let image = new Image()
          image.src = src
          await image.decode()
          let c = document.createElement('canvas')
          c.width = image.width
          c.height = image.height
          let g = c.getContext('2d')
          g.drawImage(image, 0, 0)
          let a = g.getImageData(0, 0, c.width, c.height).data,
            alpha = [0, 0, 0, 0]
          for (let i = 3; i < a.length; i += 4) {
            let v = a[i]
            alpha[v === 0 ? 0 : v < 100 ? 1 : v < 245 ? 2 : 3]++
          }
          let url = c.toDataURL('image/webp', q)
          if (!url.startsWith('data:image/webp;')) throw Error('WebP unavailable')
          return [
            url.split(',')[1],
            c.width,
            c.height,
            alpha.map((a) => Math.round((a * 100) / (c.width * c.height))),
          ]
        },
        'data:image/png;base64,' + fs.readFileSync(pathIn).toString('base64'),
        name === 'cover.png' ? 0.92 : name.startsWith('land') ? 0.835 : 0.9
      )
      let bytes = Buffer.from(data, 'base64')
      fs.writeFileSync(pathOut, bytes)
      console.log(name, w, h, bytes.length, 'alpha %', alpha)
    }
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})

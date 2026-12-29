// npm install then npm run build. The distributed HTML file does not need Node.
const fs = require('node:fs'),
  path = require('node:path'),
  { buildSync } = require('esbuild')
const qa = process.argv.includes('--check')
const at = (...p) => path.join(__dirname, ...p)
const modules = path.dirname(path.dirname(path.dirname(require.resolve('three'))))
const read = (name) => fs.readFileSync(at(name), 'utf8')
const code = buildSync({
  entryPoints: [at('src/main.js')],
  bundle: true,
  format: 'iife',
  target: 'chrome108',
  charset: 'utf8',
  define: { __DEV__: JSON.stringify(qa) },
  nodePaths: [modules],
  legalComments: 'inline',
  write: false,
  minify: !qa,
}).outputFiles[0].text
const assets = {}
for (const f of [
  'shop.jpg',
  'office.jpg',
  'clouds.jpg',
  'twilight.jpg',
  'reading.jpg',
  'campusCard.jpg',
  'baoanCard.jpg',
  'residence.jpg',
  'original/banyan.png',
  'flats.jpg',
  'ads.jpg',
  'asphalt.jpg',
  'night.mp3',
  'rain.mp3',
  'grove.mp3',
  'shore.mp3',
]) {
  const [name, type] = path.basename(f).split('.')
  if (!fs.existsSync(at('assets', f))) {
    if (qa) continue
    throw new Error('Missing ' + f)
  }
  const format = { png: 'image/png', jpg: 'image/jpeg', mp3: 'audio/mpeg' }[type]
  assets[name] = 'data:' + format + ';base64,' + fs.readFileSync(at('assets', f)).toString('base64')
}
const html = read('src/shell.html.in')
  .replace('/*STYLE*/', () => read('src/ui.css'))
  .replace('/*MEDIA*/', () => JSON.stringify(assets))
  .replace('/*GAME*/', () => code.replace(/<\/script/gi, '<\\/script'))
  .replace(
    '<!--NOTICES-->',
    () =>
      '<!-- Three.js\n' +
      fs.readFileSync(path.join(modules, 'three/LICENSE'), 'utf8').replaceAll('-->', '-- >') +
      '\n-->'
  )
const target = at(qa ? 'qa/preview.html' : 'index.html')
fs.writeFileSync(target, html)
console.log(
  path.relative(__dirname, target),
  '·',
  Buffer.byteLength(html),
  'bytes ·',
  Object.keys(assets).length,
  'embedded assets'
)

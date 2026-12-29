const fs = require('node:fs'),
  path = require('node:path'),
  { buildSync, transformSync } = require('esbuild')
process.chdir(__dirname)
const dev = process.argv.includes('--qa')
const idx = process.argv.indexOf('--out'),
  out = idx < 0 ? 'index.html' : process.argv[idx + 1]
if (dev && path.resolve(out).toLowerCase() === path.resolve('index.html').toLowerCase())
  throw Error('Use --out for the test build')
const modules = path.dirname(path.dirname(path.dirname(require.resolve('three'))))
const read = (p) => fs.readFileSync(p, 'utf8')
const js = buildSync({
  entryPoints: ['src/main.js'],
  bundle: true,
  format: 'iife',
  target: 'chrome110',
  charset: 'utf8',
  define: { __QA__: String(dev) },
  nodePaths: [modules],
  legalComments: 'inline',
  write: false,
  minify: !dev,
}).outputFiles[0].text
const css = transformSync(read('src/style.css') + '\n' + read('src/atlas-ui.css') + '\n' + read('src/rail.css') + '\n' + read('src/bus.css') + '\n' + read('src/local.css'), {
  loader: 'css',
  charset: 'utf8',
  minify: !dev,
  target: 'chrome110',
}).code
let media = {}
for (let id of ['sky', 'dusk', 'ground', 'trees', 'spring', 'flats', 'residence', 'bund', 'storefront']) {
  const file = 'assets/' + id + '.webp'
  media[id] = 'data:image/webp;base64,' + fs.readFileSync(file).toString('base64')
}
for (let id of ['shore', 'grove'])
  media[id] = 'data:audio/mpeg;base64,' + fs.readFileSync('assets/' + id + '.mp3').toString('base64')
const data = fs.readFileSync('assets/wuhan.json.gz').toString('base64')
const lic = read(path.join(modules, 'three/LICENSE')).replaceAll('-->', '–>')
const cards = fs.existsSync('assets/sights.json') ? read('assets/sights.json') : '{}'
if (!dev) {
  const { views } = require('./src/views.js')
  const shots=JSON.parse(cards)
  if(Object.keys(shots).length!==views.length||views.some(v=>!shots[v.id]))
    throw Error('Generate the scene previews first')
}
const html = read('src/main.html.in')
  .replace('/*THUMBS*/', () => cards)
  .replace('/*CSS*/', () => css)
  .replace('<!--THREE-->', () => '<!-- Three.js\n' + lic + '\n-->')
  .replace('/*SEEDS*/', () => fs.readFileSync('assets/trees.bin.gz').toString('base64'))
  .replace('/*DB*/', () => data)
  .replace('/*FABRIC*/', () => fs.readFileSync('assets/fabric.json.gz').toString('base64'))
  .replace('/*ASSETS*/', () => JSON.stringify(media))
  .replace('/*JS*/', () => js.replace(/<\/script/gi, '<\\/script'))
if (!dev && html.includes('__whTest')) throw Error('QA hooks must not ship')
fs.writeFileSync(out, html)
console.log('Built', out, Buffer.byteLength(html))

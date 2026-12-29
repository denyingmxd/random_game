// npm install && npm run build  (the generated index.html has no external requests)
const fs = require('node:fs'),
  path = require('node:path'),
  { buildSync } = require('esbuild')
const here = (...p) => path.join(__dirname, 'src', ...p)
const asset = (name) => path.join(__dirname, 'assets', name)
const txt = (file) => fs.readFileSync(file, 'utf8')
const data = (file) => fs.readFileSync(file).toString('base64')
const modules = path.dirname(path.dirname(path.dirname(require.resolve('three'))))
const font = (family, name) => path.join(modules, '@fontsource', family, name)
const preview = process.env.ISLAND_QA_OUTPUT
// QA can regenerate the postcards directly from the playable worlds with
// ISLAND_LIVE_CARDS=1. Normal builds open only the selected 3D world.
const cards = [0, 1, 2, 3, 4].map((i) => asset('card-' + i + '.webp'))
const liveCards = process.env.ISLAND_LIVE_CARDS === '1' || !cards.every((f) => fs.existsSync(f))
const bundle = buildSync({
  define: {
    __TEST_BUILD__: preview ? 'true' : 'false',
    __POSTCARDS__: JSON.stringify(liveCards ? [] : cards.map((f) => 'data:image/webp;base64,' + data(f))),
  },
  entryPoints: [here('main.js')],
  bundle: true,
  write: false,
  format: 'iife',
  target: 'chrome99',
  minify: true,
  legalComments: 'inline',
  nodePaths: [modules],
  charset: 'utf8',
}).outputFiles[0].text
const licenses = [
  'Three.js\n' + txt(path.join(modules, 'three', 'LICENSE')),
  ...['lilita-one', 'noto-sans-sc'].map((f) => f + '\n' + txt(font(f, 'LICENSE'))),
].join('\n\n')
const css = txt(here('style.css'))
  .replace('@@LATIN@@', data(font('lilita-one', 'files/lilita-one-latin-400-normal.woff2')))
  .replace(
    '@@CHINESE@@',
    data(font('noto-sans-sc', 'files/noto-sans-sc-chinese-simplified-900-normal.woff2'))
  )
const html = txt(here('game.html.in'))
  .replace('/*@@STYLE@@*/', () => css)
  .replace('@@MUSIC@@', () => data(asset('beach.mp3')))
  .replace('@@SPLASH@@', () => data(asset('splash.wav')))
  .replace('/*@@JS@@*/', () => bundle.replace(/<\/script/gi, '<\\/script'))
  .replace('@@NOTICES@@', () => licenses.replaceAll('-->', '-- >'))
const target = preview || path.join(__dirname, 'index.html')
fs.writeFileSync(target, html)
console.log(path.basename(target), Buffer.byteLength(html), 'bytes')

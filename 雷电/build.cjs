// 所有媒体、代码与样式合并为单个本地文件。测试开关只能写入单独的预览文件。
const fs = require('node:fs'),
  path = require('node:path'),
  { buildSync, transformSync } = require('esbuild')
process.chdir(__dirname)
const qa = process.argv[2] === '--qa',
  out = path.resolve(qa || process.argv[2] === '--out' ? process.argv[3] : 'index.html')
if (qa && out.toLowerCase() === path.resolve('index.html').toLowerCase())
  throw Error('Choose a separate preview file')
const read = (f) => fs.readFileSync(f, 'utf8')
const media = Object.fromEntries(
  [
    'cover',
    'dawn',
    'fleet',
    'armada',
    'phoenix',
    'convoy',
    'land0',
    'land1',
    'land2',
    'land3',
    'land4',
  ].map((n) => [
    n,
    'data:image/webp;base64,' + fs.readFileSync('assets/' + n + '.webp').toString('base64'),
  ])
)
const js = buildSync({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  minify: !qa,
  platform: 'browser',
  format: 'iife',
  target: 'chrome108',
  charset: 'utf8',
  legalComments: 'none',
  define: { __QA__: String(qa) },
}).outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const css = transformSync(read('src/style.css'), {
  loader: 'css',
  minify: !qa,
  charset: 'utf8',
  target: 'chrome108',
}).code
const html = read('src/game.html.in')
  .replace('/*STYLE*/', () => css)
  .replace('/*MEDIA*/', () => JSON.stringify(media))
  .replace('/*CODE*/', () => js)
if (!qa && html.includes('__flightQA')) throw Error('Test hooks in distribution')
fs.writeFileSync(out, html)
console.log('Built', out, Buffer.byteLength(html))

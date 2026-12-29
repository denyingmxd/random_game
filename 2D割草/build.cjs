// node build.cjs 生成可以离线双击的单个 HTML。QA 版本仅写到指定的临时文件。
const fs = require('node:fs'),
  path = require('node:path')
const { buildSync, transformSync } = require('esbuild')
process.chdir(__dirname)
const read = (file) => fs.readFileSync(file, 'utf8')
const qa = process.argv[2] === '--check'
const out = qa ? path.resolve(process.argv[3]) : path.resolve('index.html')
if (qa && out === path.resolve('index.html')) throw Error('Use a separate file for test hooks')
const assets = ['team', 'orchard', 'field0', 'field1', 'field2', 'field3']
const base = assets
  .map(
    (name) =>
      '--' +
      name +
      ':url("data:image/webp;base64,' +
      fs.readFileSync('assets/' + name + '.webp').toString('base64') +
      '");'
  )
  .join('')
const js = buildSync({
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  minify: !qa,
  format: 'iife',
  charset: 'utf8',
  platform: 'browser',
  legalComments: 'none',
  target: ['chrome108'],
  define: { __DEV__: String(qa) },
}).outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const css = transformSync(read('src/style.css'), {
  loader: 'css',
  minify: !qa,
  charset: 'utf8',
  target: 'chrome108',
}).code
const html = read('src/page.html.in')
  .replace('/*__CSS__*/', () => ':root{' + base + '}' + css)
  .replace('/*__JS__*/', () => js)
if (!qa && html.includes('__orchardTest')) throw Error('QA hooks leaked')
fs.writeFileSync(out, html)
console.log(
  qa ? 'Test build' : 'Standalone build',
  out,
  (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MiB'
)

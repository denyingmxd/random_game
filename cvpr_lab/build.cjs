// Build only the CVPR simulator. Both the font and the game's illustrations
// must be present in this file because it opens directly with a file:// URL.
const fs = require('node:fs')
const path = require('node:path')
const { buildSync } = require('esbuild')
const file = (...parts) => path.join(__dirname, ...parts)
const source = (name) => fs.readFileSync(file('src', name), 'utf8')
const asset = (name) => fs.readFileSync(file('assets', name)).toString('base64')
const webp = (name) => 'data:image/webp;base64,' + asset(name + '.webp')
const font = path.dirname(require.resolve('@fontsource/noto-sans-sc/package.json'))
const chinese = fs.readFileSync(path.join(font, 'files/noto-sans-sc-chinese-simplified-900-normal.woff2')).toString('base64')
const license = fs.readFileSync(path.join(font, 'LICENSE'), 'utf8')
const code = buildSync({
  entryPoints: [file('src', 'paper.mjs')],
  bundle: true,
  write: false,
  format: 'iife',
  target: 'chrome99',
  minify: true,
  legalComments: 'inline',
  charset: 'utf8',
}).outputFiles[0].text
const css = source('paper.css')
  .replace('@@CJK@@', () => chinese)
  .replace('@@LAB@@', () => webp('lab'))
  .replace('@@CITY@@', () => webp('hall'))
  .replace('@@LIFE@@', () => webp('life'))
  .replace('@@WORK@@', () => webp('work'))
  .replace('@@SHOP@@', () => webp('shop'))
const html = source('paper.html.in')
  .replace('/*STYLE*/', () => css)
  .replace('/*SCRIPT*/', () => code.replace(/<\/script/gi, '<\\/script'))
  .replace('@@TRACK@@', () => asset('paper.mp3'))
  .replace('@@NOTICES@@', () => 'Noto Sans SC\n' + license.replaceAll('-->', '-- >'))
if (/@@[A-Z]+@@/.test(html)) throw Error('Unresolved asset in the CVPR page')
fs.writeFileSync(file('index.html'), html)
console.log('index.html', Buffer.byteLength(html), 'bytes')

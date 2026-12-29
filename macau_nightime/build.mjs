// No build-time network requests or CDN imports in the exported document.
import {readFileSync, writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const here = name => new URL(name, import.meta.url)
const read = file => readFileSync(here(file), 'utf8').replace(/\r\n/g, '\n')
const asModule = source => 'data:text/javascript;base64,' + Buffer.from(source).toString('base64')
const three = 'node_modules/three/'
const license = read(three + 'LICENSE')
const core = read(three + 'build/three.core.min.js')
const mod = read(three + 'build/three.module.min.js')
assert.match(mod, /from["']\.\/three\.core\.min\.js["']/)
const imports = {
  'three': asModule(mod.replaceAll('./three.core.min.js', 'three-core')),
  'three-core': asModule(core)
}
const src = read('macau-night.html')
const html = src.replace(/<script type="importmap">.*?<\/script>/, () =>
  '<!--\n' + license + '\n-->\n<script type="importmap">' + JSON.stringify({imports}) + '</script>')
assert.ok(!html.includes('cdn.jsdelivr.net') && html.includes(imports.three))
assert.ok(html.includes('window.renderJourney') && html.includes('window.renderAt'))
if (process.argv.includes('--check')) {
  assert.equal(read('index.html') === html, true, 'Run npm run build to update index.html')
  for (const f of ['macau-crossing.mp4', 'macau-night.mp4']) {
    assert.equal(readFileSync(here(f)).toString('ascii',4,8), 'ftyp')
  }
} else {
  writeFileSync(here('index.html'), html)
}
console.log('Macau single-file HTML · ' + Buffer.byteLength(html) + ' bytes')

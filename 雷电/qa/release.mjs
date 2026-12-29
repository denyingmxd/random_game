// 直接检查玩家拿到的 HTML。可追加一个解压后的副本路径做逐字节比较。
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = (p) => readFileSync(resolve(root, p))
const player = read('index.html')
if (process.argv[2]) {
  const extracted = readFileSync(resolve(process.argv[2]))
  assert(player.equals(extracted), '解压的 HTML 与当前发行版不一致')
}
const page = player.toString('utf8')
assert(page.startsWith('<!doctype html>') && page.trimEnd().endsWith('</html>'))
assert(page.includes('<title>雷电 · 破晓航线</title>'))
const tag = '<script id="media" type="application/json">'
const start = page.indexOf(tag)
const end = page.indexOf('</script>', start)
assert(start > 0 && end > start)
const embedded = JSON.parse(page.slice(start + tag.length, end))
const names = readdirSync(resolve(root, 'assets'))
  .filter((name) => name.endsWith('.webp'))
  .map((name) => name.slice(0, -5))
  .sort()
assert.equal(names.length, 11)
assert.deepEqual(Object.keys(embedded).sort(), names)
for (const name of names) {
  const src = read('assets/' + name + '.webp')
  assert.equal(src.toString('ascii', 8, 12), 'WEBP')
  assert(embedded[name] === 'data:image/webp;base64,' + src.toString('base64'), name)
}
const shell = (page.slice(0, start) + page.slice(end + '</script>'.length))
  .replaceAll('http://www.w3.org/2000/svg', '')
assert(!/__flightQA|__QA__|[A-Z]:\\Users\\|https?:\/\/|file:\/\/|\/\*(?:MEDIA|CODE|STYLE)\*\//i.test(shell))
assert(!/<script\b[^>]*\bsrc\s*=|<link\b[^>]*rel=["']stylesheet|@import\s|\bfetch\(|XMLHttpRequest|WebSocket/i.test(shell))
console.log('发行文件检查通过，内嵌', names.length, '张图像，HTML', player.length, '字节')

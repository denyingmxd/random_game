// Run with an optional copy of index.html to validate the distribution offline.
// The expected payload comes from this project's original assets directory.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { gunzipSync } from 'node:zlib'
import { views } from '../src/views.js'
const root = new URL('../', import.meta.url)
const original = (name) => fs.readFileSync(new URL('assets/' + name, root))
const page = fs.readFileSync(process.argv[2] || new URL('index.html', root), 'utf8')
assert.ok(page.endsWith('</html>\n') || page.trimEnd().endsWith('</html>'))
assert.doesNotMatch(
  page,
  /<script [^>]*\bsrc\s*=|<link [^>]*\bhref=["'](?!data:)|__whTest|\/\*(DB|FABRIC|CSS|JS|ASSETS|SEEDS|THUMBS)\*\//i,
)
for (const term of [
  'OpenStreetMap contributors',
  '关于武汉漫游 · 3.0',
  'zenodo.org/records/7824061',
  'opendatacommons.org/licenses/odbl/1-0/',
  'Permission is hereby granted, free of charge',
])
  assert.ok(page.includes(term), term)
const payload = (key) => {
  const fragment = page.match(new RegExp('<script [^>]*id="' + key + '">([^<]+)</script>'))
  assert.ok(fragment, key + ' must be embedded')
  return fragment[1].trim()
}
for (const [key, name] of [
  ['db', 'wuhan.json.gz'],
  ['seeds', 'trees.bin.gz'],
  ['fabric', 'fabric.json.gz'],
]) {
  const raw = Buffer.from(payload(key), 'base64')
  assert.ok(raw.equals(original(name)), name)
  assert.ok(gunzipSync(raw).length > 100000)
}
const media = JSON.parse(payload('assets'))
const mediaNames = fs.readdirSync(new URL('assets/', root)).filter((s) => /\.(webp|mp3)$/.test(s))
assert.equal(Object.keys(media).length, mediaNames.length)
for (const file of mediaNames) {
  const src = media[file.split('.')[0]]
  assert.ok(
    src.startsWith(file.endsWith('.mp3') ? 'data:audio/mpeg;base64,' : 'data:image/webp;base64,'),
    file,
  )
  assert.ok(Buffer.from(src.split(',')[1], 'base64').equals(original(file)), file)
}
const previews = JSON.parse(payload('postcards'))
assert.deepEqual(previews, JSON.parse(original('sights.json')))
assert.deepEqual(Object.keys(previews).sort(), views.map((v) => v.id).sort())
for (const src of Object.values(previews)) {
  assert.match(src, /^data:image\/webp;base64,/)
  const img = Buffer.from(src.split(',')[1], 'base64')
  assert.equal(img.toString('ascii', 8, 12), 'WEBP')
  assert.equal(img.readUInt32LE(4) + 8, img.length)
}
console.log(
  'Standalone file verified, including notices, all compressed data sets,',
  mediaNames.length,
  'media files and',
  views.length,
  'thumbnails.',
)

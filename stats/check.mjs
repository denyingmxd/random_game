import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'

const source = readFileSync(new URL('../arcade/visits.js', import.meta.url), 'utf8')
const site = 'https://denyingmxd.github.io/random_game/'
const storage = new Map()
const requests = []
const dayKey = 'random-game.stats.last-day'

function openPage(path, options = {}) {
  const events = new Map()
  const window = {self: 1, top: options.frame ? 2 : 1}
  const document = {
    referrer: options.from || '',
    addEventListener: (name, fn) => events.set(name, fn),
    removeEventListener: name => events.delete(name),
    visibilityState: options.hidden ? 'hidden' : 'visible',
    prerendering: !!options.prerender
  }
  const localStorage = {
    getItem(key) {
      if (options.private) throw new Error('no storage')
      return storage.get(key)
    },
    setItem(key, value) {storage.set(key, value)}
  }
  const navigator = {
    globalPrivacyControl: options.gpc,
    doNotTrack: options.dnt,
    locks: options.noLocks ? undefined : {request: async (key, fn) => fn()}
  }
  runInNewContext(source, {
    document, navigator, window, localStorage, URL, URLSearchParams,
    location:new URL(path, site),
    fetch:async (url, config) => {
      requests.push([url, config])
      if (options.offline) throw new Error('offline')
    }
  })
  return () => {
    document.visibilityState = 'visible'
    document.prerendering = false
    for (const fn of [...events.values()]) fn()
  }
}
function expect(marker) {
  assert.equal(requests.length, 1)
  const [url, cfg] = requests.shift()
  assert.equal(url.origin + url.pathname, 'https://librecounter.org/count')
  assert.deepEqual([...url.searchParams], [['url', site + 'v1/' + marker]])
  assert.equal(cfg.credentials,'omit')
  assert.equal(cfg.referrerPolicy,'no-referrer')
  assert.equal(cfg.mode,'no-cors')
  assert.equal(cfg.redirect,'follow')
}

for (const [page, options] of [
  ['file:///C:/game.html'], ['http://localhost:8080/random_game/'], ['https://elsewhere.org/random_game/'],
  ['../'], ['bogus/index.html'], ['%A%/'], ['?stats=off'], ['', {frame:true}], ['', {gpc:true}],
  ['', {dnt:'1'}], ['macau_nightime/macau-night.html']
]) openPage(page, options)
storage.set('random-game.stats.disabled','yes')
openPage('')
assert.equal(storage.has(dayKey),false)
storage.clear()
const reveal = openPage('?my-private-info=foo#support',{hidden:true, prerender:true})
assert.equal(requests.length,0)
reveal()
reveal()
expect('hall/first/direct')
openPage('index.html',{from:'https://github.com/denyingmxd?foo=bar'})
expect('hall/repeat/github')
for (const [path, label] of [
  ['武汉漫游','wuhan'],['雷电','flight'],['2D割草','orchard'],['cvpr_lab','cvpr'],
  ['bubble_shoot','bubble'],['baoan_shoot','baoan'],['macau_nightime','macau']
]) {
  openPage(path+'/index.html?token=hidden#fragment',{from:site+'?private', noLocks:true})
  expect(label+'/repeat/inside')
  openPage(path+'/',{from:'https://www.baidu.com/s?wd=sample'})
  expect(label+'/repeat/search')
}
storage.set(dayKey,'2001-01-01')
openPage('macau_nightime/',{from:'https://m.bilibili.com/someuser',offline:true})
expect('macau/first/social')
openPage('',{private:true,from:'https://unrelated.example/file?code=x'})
expect('hall/unknown/other')
assert.equal(storage.size,1)
console.log('OK · 8 pages, allowed fields only, privacy controls, hidden tabs and offline mode')

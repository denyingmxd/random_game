import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {collect, section} from './report.mjs'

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
  ['bubble_shoot','bubble'],['baoan_shoot','baoan'],['macau_nightime','macau'],['market_sim','market']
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
console.log('OK · 9 pages, allowed fields only, privacy controls, hidden tabs and offline mode')

const sample = {
  total:13,
  byPage:{
    '/random_game/v1/hall/first/direct':2,
    '/random_game/v1/cvpr/repeat/inside':3,
    '/random_game/v1/macau/unknown/github':1,
    '/random_game/v1/market/repeat/direct':1,
    '/random_game/v1/unlisted/first/direct':1,
    '/elsewhere':5
  },
  byDay:[{day:'2026-01-01',value:13}],
  byCountry:{CN:10,XX:3},
  byBrowser:{'<img onerror="alert(1)">':13}
}
const metrics = collect(sample)
assert.equal(metrics.hits,7)
assert.equal(metrics.visitors,2)
assert.equal(metrics.unknown,1)
assert.equal(metrics.games.get('macau'),1)
assert.equal(metrics.games.get('market'),1)
assert.equal(metrics.sources.get('inside'),3)
const markup = section(sample,7,new Date('2026-01-01T12:00:00Z'))
assert.ok(!markup.includes('<img') && markup.includes('&lt;img'))
assert.ok(markup.includes('2025-12-26') && markup.includes('2026-01-01'))
assert.equal(collect({total:0,byDay:[]}).hits,0)
assert.throws(()=>collect({error:'not available'}))
console.log('OK · reporting scope, unrecognized paths, escaped labels and UTC dates')

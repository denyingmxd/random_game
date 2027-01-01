// Check the published HTML (including the shareable standalone files), without a network or a browser.
import {strict as assert} from 'node:assert'
import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'

const dir=fileURLToPath(new URL('../',import.meta.url))
const site='https://denyingmxd.github.io/random_game/'
const read=name=>readFileSync(resolve(dir,name),'utf8')
const hall=read('index.html')
const urls=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1])
const cards=[...hall.matchAll(/<article class="game [^"]+">[\s\S]*?<\/article>/g)].map(m=>m[0])
const names=new Set(),descriptions=new Set()
function one(text,pattern,url){
  const values=[...text.matchAll(pattern)]
  assert.equal(values.length,1,url+' '+pattern.source)
  return values[0][1]
}
function local(url) {
  assert.equal(new URL(url).href,url)
  assert.ok(url.startsWith(site) && !/[?#]/.test(url),url)
  const path=decodeURIComponent(url.slice(site.length))
  assert.ok(!/(^|\/)\.\.?($|\/)|\\/.test(path))
  return path
}
assert.equal(urls[0],site)
assert.equal(new Set(urls).size,urls.length)
assert.equal(cards.length+1,urls.length)
const gamesOnly=read('games-sitemap.txt').replace(/\r?\n$/,'').split(/\r?\n/)
assert.deepEqual(gamesOnly.sort(),urls.slice(1).sort(),'games-sitemap.txt must list each game page once and omit the lobby')
const links=cards.map(block=>new URL(one(block,/<a class="launch" href="([^"]+)"/g,site),site).href)
assert.deepEqual([...links].sort(),urls.slice(1).sort())

let objects
for(const url of [site,...links]){
  const path=local(url)
  assert.ok(url.endsWith('/'))
  const html=read(path+'index.html')
  // Include titles, directions and structured data ahead of the large, self-contained game assets.
  const start=Buffer.from(html).subarray(0,2_000_000).toString('utf8')
  const head=start.slice(0,16_384)
  const title=one(head,/<title>([^<]+)<\/title>/g,url)
  const summary=one(head,/<meta name="description" content="([^"]+)"/g,url)
  const data=JSON.parse(one(head,/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,url))
  assert.equal(one(head,/<link rel="canonical" href="([^"]+)"/g,url),url)
  assert.equal(data.url,url)
  assert.equal(data.description,summary)
  assert.ok(data.isAccessibleForFree)
  assert.ok(existsSync(resolve(dir,local(data.image))),data.image)
  for(const [key,val] of Object.entries({url,title,description:summary,image:data.image})){
    assert.ok(head.includes('property="og:'+key+'" content="'+val+'"'),url+' · '+key)
  }
  assert.ok(!/<meta\b[^>]*\bnoindex\b/i.test(start))
  names.add(title)
  descriptions.add(summary)
  if(!path){
    assert.equal(data['@type'],'CollectionPage')
    objects=data.mainEntity.itemListElement
    assert.equal(data.mainEntity.numberOfItems,cards.length)
    assert.deepEqual(objects.map(o=>o.url),links)
    continue
  }
  const i=links.indexOf(url)
  assert.equal(data.isPartOf.url,site)
  assert.equal(data.name,objects[i].name)
  assert.equal(data.name,one(cards[i],/<h2>([^<]+)<\/h2>/g,url))
  assert.match(start,/<(?:aside|div) class="play-hint"[^>]*>[^<]{12,}</,url)
  assert.match(cards[i],/<img class="art"[^>]+alt="[^"]+"/,url)
  const download=one(cards[i],/<a class="download" href="([^"]+)"/g,url)
  assert.equal(new URL(download,site).href,url+'index.html')
  assert.ok(cards[i].includes((Buffer.byteLength(html)/1048576).toFixed(1)+' MB'),url)
  console.log('OK',title)
}
assert.equal(names.size,urls.length)
assert.equal(descriptions.size,urls.length)
console.log('PASS',urls.length,'canonical pages · sitemap, early content, unique metadata, covers and links')

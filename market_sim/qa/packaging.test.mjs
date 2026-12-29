import test from 'node:test'
import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {ASSETS,KEYS,dayOf as d} from '../src/universe.mjs'
import {bulletins} from '../src/bulletins.mjs'

const file=k=>new URL('../'+k,import.meta.url)
const read=k=>readFileSync(file(k),'utf8')
test('standalone HTML contains both artwork sizes, the selected quote archive and attribution',()=>{
  const html=read('index.html')
  const encoded=html.match(/<script id="archive"[^>]*>([^<]+)<\/script>/)
  assert.ok(encoded)
  assert.ok(Buffer.from(encoded[1],'base64').equals(readFileSync(file('data/tape.json.gz'))))
  for(const size of ['clock','banner']){
    const data=readFileSync(file('art/'+size+'.webp')).toString('base64')
    assert.ok(html.includes('data:image/webp;base64,'+data))
  }
  const sources=JSON.parse(read('tools/inputs.json')).sources
  for(const [repo,rev] of Object.values(sources))assert.ok(html.includes(repo+'/tree/'+rev))
  assert.ok(!/<(?:script|img)\b[^>]*\bsrc=["']/i.test(html))
  assert.ok(!/<!--@[A-Z]+-->/.test(html))
  assert.ok(html.includes('每日盈亏贡献')&&html.includes('组合下单'))
})
test('dataset manifest, historical event links and simulation universe agree',()=>{
  const inputs=JSON.parse(read('tools/inputs.json'))
  const tickers=KEYS.flatMap(x=>[...inputs[x],...inputs[x+'fund']||[]])
  assert.deepEqual(tickers.sort(),ASSETS.map(a=>a.id).sort())
  const news=bulletins({end:d(inputs.end),areas:KEYS})
  assert.equal(Object.keys(news).length,53)
  for(const [day,story] of Object.entries(news)){
    assert.ok(+day>=d('2020-01-01')&&+day<=d(inputs.end))
    assert.ok(story.source&&new URL(story.url).protocol==='https:')
  }
})
test('published card, both mode shortcuts, file size and sitemap refer to the same game',
  {skip:!existsSync(file('../arcade/hall.css'))},()=>{
    const hall=read('../index.html')
    const card=hall.match(/<article class="game market">[\s\S]*?<\/article>/)?.[0]
    assert.ok(card)
    for(const part of ['','#history','#future'])assert.ok(card.includes('href="./market_sim/'+part+'"'))
    assert.match(card, /<a class="download" href="\.\/market_sim\/index\.html" download="时光交易所\.html"/)
    assert.ok(card.includes((readFileSync(file('index.html')).length/1048576).toFixed(1)+' MB'))
    const address='https://denyingmxd.github.io/random_game/market_sim/'
    assert.ok(read('../sitemap.xml').includes('<loc>'+address+'</loc>'))
    assert.ok(read('index.html').includes('rel="canonical" href="'+address+'"'))
  })

// Usage: node stats/report.mjs. The generated report is a local snapshot.
import { readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const base = 'https://librecounter.org/denyingmxd.github.io/'
const pages = new Map(Object.entries({
  hall:'游戏大厅', market:'时光交易所', macau:'澳门夜景', wuhan:'武汉漫游', bubble:'泡泡大作战', cvpr:'截稿前夜',
  orchard:'果园守卫战', baoan:'湾区夜巡', flight:'雷电 · 破晓航线'
}))
const channels = new Map(Object.entries({
  direct:'直接打开或未知', inside:'站内跳转', search:'搜索引擎', github:'GitHub', social:'社交平台', other:'其他网站'
}))
const devices = new Map(Object.entries({desktop:'电脑',smartphone:'手机',tablet:'平板',bot:'爬虫',unknown:'未识别'}))
const regions = new Intl.DisplayNames(['zh-CN'], {type:'region'})
const fmt = n => n.toLocaleString('zh-CN')
const number = n => Number.isSafeInteger(n) && n >= 0 ? n : 0
const html = value => String(value).replace(/[&<>"]/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;'})[ch])

export function collect(data) {
  if (!Number.isSafeInteger(data?.total) || data.total < 0 || !Array.isArray(data.byDay)) throw Error('统计数据结构异常')
  const games = new Map([...pages.keys()].map(k => [k,0]))
  const sources = new Map()
  let hits = 0, visitors = 0, unknown = 0
  for (const [path, value] of Object.entries(data.byPage || {})) {
    const match = /^\/random_game\/v1\/([a-z]+)\/(first|repeat|unknown)\/([a-z]+)$/.exec(path)
    if (!match || !pages.has(match[1]) || !channels.has(match[3])) continue
    const [,page,kind,source] = match, n = number(value)
    hits += n
    if (kind === 'first') visitors += n
    if (kind === 'unknown') unknown += n
    games.set(page,games.get(page)+n)
    sources.set(source,(sources.get(source)||0)+n)
  }
  return {games,sources,hits,visitors,unknown}
}

function rows(list, label) {
  const items = [...list].map(([key,n]) => [key,number(n)]).sort((a,b) => b[1]-a[1])
  if (!items.length) return '<p>暂无记录</p>'
  const max = Math.max(1,items[0][1])
  return items.slice(0,15).map(([key,n]) =>
    '<div class="row"><span>'+html(label(key))+'</span><span class="bar" aria-hidden="true"><i style="width:'+(100*n/max)+'%"></i></span><strong>'+fmt(n)+'</strong></div>'
  ).join('')
}

function trend(data,days,now) {
  const byDay = new Map(data.byDay.map(d => [d.day,number(d.value)]))
  const dates = Array.from({length:days},(_,i) => new Date(now - (days-1-i)*86400000).toISOString().slice(0,10))
  const peak = Math.max(1, ...dates.map(d => byDay.get(d)||0))
  return dates.map((day,i) => {
    const n = byDay.get(day)||0
    const text = day.slice(5).replace('-','/')
    const show = days<10 || i%7===0 && i<days-3 || i===days-1
    return '<div class="day" title="'+day+' · '+fmt(n)+' 次"><b>'+(n && (show||n===peak) ? fmt(n) : '')+'</b><i style="height:'+Math.max(2,86*n/peak)+'px"></i><small>'+(show?text:'')+'</small></div>'
  }).join('')
}

export function section(data,days,now) {
  const {games,sources,hits,visitors,unknown} = collect(data)
  const opens = hits-games.get('hall')
  const country = code => /^[A-Z]{2}$/.test(code) ? regions.of(code) : '未识别'
  const card = (title,body) => '<article><h2>'+title+'</h2>'+body+'</article>'
  const metric = (title,n) => '<article class="metric">'+title+'<strong>'+fmt(n)+'</strong></article>'
  const notes = []
  if (data.total !== hits) notes.push('全域名有 '+fmt(data.total)+' 次打开，能归入游戏厅与作品的有 '+fmt(hits)+' 次。趋势、设备、地区按全域名汇总。')
  if (unknown) notes.push('其中 '+fmt(unknown)+' 次打开无法判断当日是否首次访问。')
  return '<div class="metrics">'+metric('页面浏览量',hits)+metric(days===1?'今日访客估算':'每日访客合计',visitors)+metric('作品打开次数',opens)+'</div>'+
    '<p class="tip">同一浏览器一天多次打开只算一位访客，跨天分别计入。统计按 UTC 日期划分，可能包含自测和自动访问。'+notes.map(html).join(' ')+'</p>'+
    '<div class="panels">'+card('页面打开次数',rows(games,k=>pages.get(k)))+
    card('每日浏览量','<div class="trend">'+trend(data,days,now)+'</div>')+
    card('访问来源',rows(sources,k=>channels.get(k)))+
    card('国家或地区',rows(Object.entries(data.byCountry||{}),country))+
    card('设备类型',rows(Object.entries(data.byType||{}),k=>devices.get(k)||'其他'))+
    card('浏览器',rows(Object.entries(data.byBrowser||{}),k=>k.slice(0,48)))+'</div>'
}

async function read(days) {
  const response = await fetch(base+'siteStats?days='+days, {signal:AbortSignal.timeout(20000), redirect:'error',cache:'no-store'})
  if(!response.ok) throw Error('HTTP '+response.status)
  return response.json()
}

async function main() {
  const now = new Date()
  const frames = await Promise.allSettled([1,7,30].map(async days => section(await read(days),days,now)))
  if(frames.every(r=>r.status==='rejected')) throw frames[0].reason
  const stamp = now.toLocaleString('zh-CN',{hour12:false})
  let doc = readFileSync(new URL('view.html.in',import.meta.url),'utf8').replace('<!--STAMP-->',html(stamp))
  for (const [i,days] of [1,7,30].entries()) {
    const content = frames[i].status==='fulfilled' ? frames[i].value : '<p>此时段数据读取失败，请重新生成报表。</p>'
    doc = doc.replace('<!--DAYS'+days+'-->', () => content)
  }
  writeFileSync(new URL('latest.html',import.meta.url), doc)
  console.log('已生成 stats/latest.html · '+stamp)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {console.error('读取统计失败，保留原有报表。',error.message);process.exitCode=1})
}

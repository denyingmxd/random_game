// Count visits on the published game site only. No remote JavaScript is loaded.
// The reporting path has a fixed vocabulary. Never send the user's URL or referrer.
(() => {
  'use strict'
  const publicSite = 'https://denyingmxd.github.io'
  const prefix = '/random_game/'
  const optout = 'random-game.stats.disabled'
  const dayKey = 'random-game.stats.last-day'
  if (location.origin !== publicSite || !location.pathname.startsWith(prefix) || window.top !== window.self) return
  const names = new Map([
    ['', 'hall'], ['武汉漫游', 'wuhan'], ['bubble_shoot', 'bubble'], ['cvpr_lab', 'cvpr'],
    ['2D割草', 'orchard'], ['baoan_shoot', 'baoan'], ['雷电', 'flight'], ['macau_nightime', 'macau'],
    ['market_sim', 'market'],
  ])
  let path
  try { path = decodeURIComponent(location.pathname.slice(prefix.length)) } catch { return }
  const game = names.get(path.replace(/(^|\/)index\.html$/, '').replace(/\/$/, ''))
  if (!game) return

  const read = key => { try { return localStorage.getItem(key) } catch { return null } }
  const blocked = () => navigator.globalPrivacyControl === true || navigator.doNotTrack === '1' ||
    window.doNotTrack === '1' || read(optout) === 'yes' || new URLSearchParams(location.search).get('stats') === 'off'

  function channel() {
    if (!document.referrer) return 'direct'
    let from
    try { from = new URL(document.referrer) } catch { return 'other' }
    const domain = from.hostname
    if (from.origin === publicSite && from.pathname.startsWith(prefix)) return 'inside'
    if (/(^|\.)github\.com$/.test(domain)) return 'github'
    if (/(^|\.)(baidu\.com|bing\.com|google\.[a-z.]+|duckduckgo\.com|sogou\.com|so\.com|yahoo\.com)$/.test(domain)) return 'search'
    if (/(^|\.)(qq\.com|weixin\.com|bilibili\.com|weibo\.com|douyin\.com|xiaohongshu\.com|zhihu\.com|x\.com|t\.co|reddit\.com|facebook\.com|youtube\.com|instagram\.com|t\.me)$/.test(domain)) return 'social'
    return 'other'
  }

  function count() {
    if (blocked()) return
    // The only deduplication data kept on the device is the current UTC day.
    const day = new Date().toISOString().slice(0, 10)
    let visitor = 'unknown'
    try {
      if (localStorage.getItem(dayKey) === day) visitor = 'repeat'
      else {
        localStorage.setItem(dayKey, day)
        visitor = 'first'
      }
    } catch { /* Storage restrictions should never prevent playing. */ }
    const metric = publicSite + prefix + 'v1/' + game + '/' + visitor + '/' + channel()
    const target = new URL('https://librecounter.org/count')
    target.searchParams.set('url', metric)
    fetch(target, {
      mode: 'no-cors', method: 'GET', cache: 'no-store', redirect: 'follow',
      referrerPolicy: 'no-referrer', credentials: 'omit', keepalive: true
    }).catch(() => {})
  }

  let handled = false
  function visible() {
    if (handled || document.visibilityState !== 'visible' || document.prerendering) return
    handled = true
    document.removeEventListener('visibilitychange', visible)
    document.removeEventListener('prerenderingchange', visible)
    if (blocked()) return
    // Prevent two tabs opened at once from both claiming today's first visit.
    if (navigator.locks?.request) {
      navigator.locks.request(dayKey, count).catch(() => {})
    } else count()
  }
  document.addEventListener('visibilitychange', visible)
  document.addEventListener('prerenderingchange', visible)
  visible()
})()

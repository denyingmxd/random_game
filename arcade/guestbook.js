// FeedPulse Threads public widget protocol. Only request JSON, never execute a
// remote widget in the page that hosts downloads and the author's payment code.
(() => {
  'use strict'
  const site = 'https://denyingmxd.github.io/random_game/'
  const api = 'https://feed-pulse.com/api/threads'
  const thread = 'denyingmxd.github.io-random_game'
  const get = id => document.getElementById(id)
  const modal = get('guestbook')
  const open = get('open-guestbook')
  const refresh = get('read-notes')
  const readStatus = get('read-status')
  const list = get('notes')
  const name = get('note-name')
  const body = get('note-body')
  const send = get('note-send')
  const status = get('sent-status')
  const defaults = {credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer', redirect:'error'}
  const dates = new Intl.DateTimeFormat('zh-CN', {dateStyle:'short', timeStyle:'short'})
  let reading
  function note(row) {
    const li = document.createElement('li')
    const heading = document.createElement('div')
    const author = document.createElement('b')
    const text = document.createElement('p')
    author.textContent = typeof row.author === 'string' && row.author.trim() ? row.author : '匿名玩家'
    text.textContent = row.body
    text.dir = author.dir = 'auto'
    heading.append(author)
    const date = new Date(row.created_at)
    if (row.created_at && Number.isFinite(date.getTime())) {
      const time = document.createElement('time')
      time.dateTime = date.toISOString()
      time.textContent = dates.format(date)
      heading.append(time)
    }
    li.append(heading, text)
    return li
  }
  async function load() {
    reading?.abort()
    const controller = reading = new AbortController()
    const timer = setTimeout(() => controller.abort(), 15000)
    refresh.disabled = true
    readStatus.textContent = '正在读取留言…'
    try {
      const result = await fetch(api + '/' + thread, {...defaults, signal:controller.signal})
      if (!result.ok) throw new Error()
      const {comments} = await result.json()
      if (reading !== controller) return
      const rows = comments.filter(r => typeof r?.body === 'string' && r.body.trim())
      rows.sort((a,b) => Date.parse(b.created_at) - Date.parse(a.created_at))
      list.replaceChildren(...rows.map(note))
      readStatus.textContent = rows.length ? '' : '还没有留言，来坐沙发吧。'
    } catch {
      if (reading === controller && modal.open) readStatus.textContent = '没能读取最新留言，请稍后点刷新。'
    } finally {
      clearTimeout(timer)
      if (reading === controller) refresh.disabled = false
    }
  }
  get('write-note').addEventListener('submit', async event => {
    event.preventDefault()
    if (!modal.open || send.disabled) return
    const message = body.value.trim()
    if (!message) {
      status.textContent = '写点内容再发送吧。'
      body.focus()
      return
    }
    send.disabled = name.readOnly = body.readOnly = true
    send.textContent = '发送中…'
    status.textContent = '正在发布公开留言…'
    try {
      const result = await fetch(api, {
        ...defaults, method:'POST', signal:AbortSignal.timeout(20000),
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({thread_key:thread, author:name.value.trim() || '匿名玩家',
          body:message, reply_to:null, mod_email:''})
      })
      if (!result.ok) {
        status.textContent = result.status === 429 ? '发送太频繁，请稍后再试。' : '留言未发送，请稍后重试。'
        return
      }
      const receipt = await result.json()
      if (receipt.error || receipt.success === false) throw new Error()
      body.value = ''
      status.textContent = receipt.pending_mod ? '留言已提交，等待服务处理。' : '已发送，所有人都能看到这条留言。'
      if (modal.open) load()
    } catch {
      status.textContent = '发送结果未确认，请先刷新留言，避免重复发送。'
    } finally {
      send.disabled = name.readOnly = body.readOnly = false
      send.textContent = '发送'
    }
  })
  body.addEventListener('input', () => { status.textContent = '免注册，留言对所有人公开。' })
  refresh.addEventListener('click', load)
  function show() {
    if (document.querySelector('dialog[open]')) return
    modal.showModal()
    modal.scrollTop = 0
    load()
  }
  if (!location.href.startsWith(site)) {
    open.removeAttribute('aria-haspopup')
    open.removeAttribute('aria-controls')
    open.title = '前往网页版留言板'
    open.addEventListener('click', () => window.open(site + '#guestbook', '_blank', 'noopener,noreferrer'))
    return
  }
  open.addEventListener('click', show)
  modal.addEventListener('close', () => {
    reading?.abort()
    if (location.hash === '#guestbook') history.replaceState(null, '', location.pathname + location.search)
  })
  const followLink = () => { if (location.hash === '#guestbook') show() }
  window.addEventListener('hashchange', followLink)
  followLink()
})()

import {
  DAYS,
  SAVE,
  NOTES,
  events,
  effects,
  locations,
  manuscript,
  weekday,
  names,
  stages,
  stage,
  average,
  paper,
  actions,
  newRun,
  predict,
  answerEvent,
  changes,
  act,
  hint,
  review,
  verdict,
  decide,
  counts,
  badge,
  timeline,
  memory,
  updateStory,
} from './engine.mjs'
import { restoreGames, saveGame } from './progress.mjs'
import { chapters, rank, nextGoal, contribution, FINAL } from './journey.mjs'
import { icon } from './icons.mjs'
import { inventory, goods, startMoney, nextPay, allowance, blocked, buy, ledger } from './shop.mjs'
import { activate, isMuted, toggle, sound } from './audio.mjs'

const $ = (id) => document.getElementById(id)
const main = $('play'),
  modal = $('modal')
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x]
  )
const two = (n) => String(n).padStart(2, '0')
const tool = (id, glyph, text, label = text) =>
  `<button class="tool" id="${id}" data-do="${id}" aria-label="${label}" title="${label}">${icon(glyph)}${text ? '<span>' + text + '</span>' : ''}</button>`
const button = (doIt, label, cls = 'plain') => `<button class="${cls}" data-do="${doIt}">${label}</button>`
const art = (scene, extra = '') =>
  `<div class="frame-art art-${scene} ${extra}" aria-hidden="true"><i></i></div>`
const markup = { idea: 'bulb', exp: 'chip', write: 'pen', power: 'bolt', mood: 'heart' }
let panel = '',
  oldFocus = null,
  lastInput = -1000,
  timeout,
  temporary = false,
  saved = false,
  historyList = []
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}
function loadSlots() {
  const games = restoreGames(read)
  if (games.active) updateStory(games.active)
  if (games.submission) updateStory(games.submission)
  return games
}
let slots = loadSlots()
let state = slots.active || newRun()
saved = Boolean(slots.active)
const archive = read(NOTES)
if (Array.isArray(archive))
  historyList = archive
    .filter((e) => e && typeof e.id === 'string' && Number.isFinite(e.score) && Number.isFinite(e.quality))
    .slice(0, 12)
function storeRun() {
  slots = saveGame(slots, state)
  try {
    localStorage.setItem(SAVE, JSON.stringify(slots))
    temporary = false
    saved = true
  } catch {
    temporary = true
    saved = false
  }
  showSave()
}
function remember(run) {
  // A player who leaves at the first vote should still have a saved result.
  // A later reply replaces this record without counting the paper twice.
  const { id } = run
  const result = run.result || verdict(run)
  const entry = {
    id,
    score: result.score,
    quality: average(run),
    accept: result.accept,
    oral: result.oral,
    name: badge({ ...run, result }),
  }
  historyList = [entry, ...historyList.filter((e) => e.id !== id)].slice(0, 12)
  try {
    localStorage.setItem(NOTES, JSON.stringify(historyList))
  } catch {}
}
function showSave() {
  $('saveLabel').innerHTML =
    icon(temporary ? 'help' : 'save') + (temporary ? '无法保存' : saved ? '已保存' : '自动存档')
  $('saveLabel').title = temporary ? 'Chrome 已禁止本地存储，离开游戏后进度将丢失' : '进度保存在当前浏览器'
}
function wallet() {
  const node = $('funds')
  const label = state.phase === 'day' ? '小卖部' : '经费'
  node.innerHTML = icon('coin') + '<b>$' + state.stats.cash + '</b><span>' + label + '</span>' + icon('play')
  node.setAttribute('aria-label', '经费 ' + state.stats.cash + ' 虚拟美元，' + label)
}
function showNav() {
  $('tools').innerHTML =
    tool('journal', 'log', '日志', '科研日志  J') +
    tool('help', 'help', '', '玩法与重新开始') +
    tool('audio', isMuted() ? 'mute' : 'sound', '', isMuted() ? '开启声音  M' : '关闭声音  M') +
    tool(
      'full',
      document.fullscreenElement ? 'mini' : 'full',
      '',
      document.fullscreenElement ? '退出全屏  F' : '全屏  F'
    )
  showSave()
}
function toast(msg) {
  clearTimeout(timeout)
  $('toast').textContent = msg
  $('toast').hidden = false
  timeout = setTimeout(() => ($('toast').hidden = true), 2300)
}
function closeDialog() {
  if (!panel) return
  modal.hidden = true
  modal.replaceChildren()
  panel = ''
  $('shell').inert = false
  document.body.classList.remove('blocked')
  if (oldFocus?.isConnected) oldFocus.focus({ preventScroll: true })
  oldFocus = null
}
function dialog(id, title, body, cls = '', locked = false) {
  if (!panel) oldFocus = document.activeElement
  panel = id
  $('shell').inert = true
  document.body.classList.add('blocked')
  modal.innerHTML = `<article class="window ${cls}" role="dialog" aria-modal="true" aria-labelledby="popupTitle" tabindex="-1">
   <header class="modal-head"><h2 id="popupTitle">${title}</h2>${locked ? '' : tool('close', 'close', '', '关闭')}</header>
   ${body}</article>`
  modal.hidden = false
  modal.querySelector('article').focus({ preventScroll: true })
}
function deltas(delta, empty = '已满') {
  let data = Object.entries(delta).filter(([k, v]) => Object.hasOwn(names, k) && typeof v === 'number' && v)
  if (!data.length) return '<span class="same">' + empty + '</span>'
  return data
    .map(
      ([k, v]) =>
        `<span class="change ${v > 0 ? 'plus' : 'minus'}">${names[k]} ${v > 0 ? '+' : '−'}${k === 'cash' ? '$' : ''}${Math.abs(v)}</span>`
    )
    .join('')
}
function status(key, delta = {}) {
  const val = state.stats[key],
    diff = delta[key] || 0
  return `<div class="line line-${key}">
  <div class="key">${icon(markup[key])}${names[key]}</div>
  <div class="meter" role="meter" aria-label="${names[key]}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${val}"><i style="--to:${val}%;--from:${val - diff}%"></i></div>
  <b>${val}</b>
  ${diff ? '<em class="pop ' + (diff < 0 ? 'loss' : '') + '">' + (diff > 0 ? '+' : '') + diff + '</em>' : ''}
 </div>`
}
const paperStatus = (delta) => paper.map((k) => status(k, delta)).join('')
const lastEntry = () => state.log.at(-1)
function sceneCard() {
  const s = state,
    entry = lastEntry()
  const speaker = entry?.discovery
    ? '突破 · ' + chapters[entry.discovery].title
    : entry
      ? entry.type === 'shop'
        ? '橘子店长 · ' + esc(entry.title)
        : entry.type === 'act'
          ? '第 ' + entry.day + ' 天 · ' + esc(entry.title)
          : '今天 · ' + esc(events[entry.id]?.name || '小插曲')
      : '实验室的橘子'
  const sentence = entry?.discovery
    ? chapters[entry.discovery].story
    : entry
      ? esc(entry.body)
      : '你才刚听说 CNN，就想用 50 天做出新网络投 CVPR？先教电脑认出我吧！'
  const tools =
    (s.ai
      ? `<button data-do="shop" class="buff ai">${inventory[s.ai.id].short} · ${s.ai.left} 天</button>`
      : '') + (s.cards ? `<button data-do="shop" class="buff">租用显卡 · ${s.cards} 次</button>` : '')
  const buffs =
    tools +
    Object.entries(s.buff)
      .map(
        ([key, days]) =>
          `<button data-do="buff" class="buff" title="${effects[key][1]}">${effects[key][0]} ${days}天</button>`
      )
      .join('')
  return `<section class="scene raised">
   ${art(s.scene)}
   <div class="scene-head">
    <div class="calendar"><span>第 <b>${two(s.day)}</b> 天</span><span>${weekday(s.day)}</span></div>
    <div class="place">${icon('pin')}${locations[s.scene]}</div>
   </div>
   ${buffs ? '<div class="buffs">' + buffs + '</div>' : ''}
   <div class="talk">
    <div class="avatar">${icon('cat')}</div>
    <div class="comment"><div class="speaker"><strong>${speaker}</strong>${entry ? '<div class="summary">' + deltas(entry.delta, '') + '</div>' : ''}</div>
     <p>${sentence}</p></div>
   </div>
  </section>`
}
function statusCard(delta) {
  const left = DAYS + 1 - state.day
  const previous = slots.submission ? button('previous', icon('paper') + '上局结果', 'link previous') : ''
  return `<aside class="status raised">
   <div class="deadline ${left <= 7 ? 'urgent' : ''}">
     <strong>CVPR 截稿</strong>
     ${previous}
     <span>还剩 <b>${left}</b> 天</span>
   </div>
   <div class="stat-inner">
    <div class="life">${status('power', delta)}${status('mood', delta)}</div>
    <div class="paper-heading"><button class="chapter" data-do="road" title="查看研究历程"><b>${rank(state.stats)}/6</b> ${contribution(state.stats).title}</button>${button('draft', icon('paper') + '查看草稿', 'link')}</div>
    <div class="study">${paperStatus(delta)}</div>
   </div>
  </aside>`
}
function choice(index) {
  const a = predict(state, index)
  const cost = Object.fromEntries(Object.entries(a.change).filter(([k]) => k === 'power' || k === 'mood'))
  const key = a.key || (index === 4 ? 'mood' : 'power')
  const primary = a.change[key],
    p = primary ? { [key]: primary } : {}
  delete cost[key]
  const none = Object.keys(a.change).length === 0
  return `<button data-do="act" data-index="${index}" class="action a-${a.id} ${a.reason ? 'unavailable' : ''}" aria-disabled="${!!a.reason}" title="${a.reason || a.note}">
   <kbd>${index + 1}</kbd>
   <div class="action-art">${icon(a.icon)}</div>
   <strong>${a.label}</strong>
   <div class="gain">${a.reason ? '<span>' + a.reason + '</span>' : primary ? deltas(p) : none ? '状态已满' : deltas(cost)}</div>
   <div class="cost">${a.reason ? (a.reason === '精力不足' ? '需要 ' + -a.delta.power + ' 精力' : '') : primary ? deltas(cost, '') : ''}</div>
  </button>`
}
function situation() {
  const e = lastEntry()
  if (state.day === DAYS || state.buff.cold) return hint(state)
  if (e?.type === 'shop') return '购买成功，今天还能行动。按钮已计入加成。'
  if (e?.note) return e.note + '，可以去小卖部续订。'
  if (state.day === 2 && !state.ai) return '上方小卖部可以订阅 AI，也能帮同学修代码赚经费。'
  if (state.day === 1 && !state.ai) return '先学卷积，把创新提高到 15。小卖部可以订阅 AI。'
  if (e?.pay) return '补助到账，科研经费 +$' + e.pay + '。'
  if (state.stats.power < 13 || state.stats.mood < 35 || state.day >= 46) return hint(state)
  if (rank(state.stats) < FINAL) return nextGoal(state.stats)
  return hint(state)
}
function board(delta) {
  main.innerHTML = `<div class="workspace">${sceneCard()}${statusCard(delta)}</div>
   <section class="actions">
    <div class="ask"><h2>${icon('play')}今天做什么？</h2><p id="tip">${situation()}</p></div>
    <div class="options">${actions
      .slice(0, 6)
      .map((_, i) => choice(i))
      .join('')}</div>
   </section>`
}
function eventPopup() {
  const event = events[state.pending]
  const prior = lastEntry()
  const recap =
    prior?.type === 'act'
      ? `<div class="recap"><span>昨日 · ${esc(prior.title)}</span>${deltas(prior.delta, '')}</div>`
      : ''
  const opts = event.options
    .map((o, i) => {
      const poor = (o.delta.cash || 0) < -state.stats.cash
      const extra = Object.entries(o.buff || {})
        .map(([k, n]) => `<span class="effect">${effects[k][0]} ${n} 天 · ${effects[k][1]}</span>`)
        .join('')
      return `<button class="event-option" ${poor ? 'disabled' : ''} data-do="event" data-index="${i}">
    <span class="event-title"><kbd>${i + 1}</kbd> ${o.title}</span>
    <span class="impact">${poor ? '经费不足，需 $' + -o.delta.cash : deltas(changes(state.stats, o.delta), '状态已满')}</span>
    ${extra}${o.next ? '<span class="effect">稍后会收到回信</span>' : ''}
   </button>`
    })
    .join('')
  dialog(
    'event',
    `<span class="day-stamp">第 ${state.day} 天</span> 校园事件`,
    `<div class="event-art">${art(event.scene)}${recap}</div>
   <div class="event-copy"><h3>${event.name}</h3><p>${event.story}</p></div>
   <div class="event-options">${opts}</div>
   <div class="free">选择不消耗今天的行动</div>`,
    'event-window',
    true
  )
}
function buffPopup() {
  const items = Object.entries(state.buff).map(
    ([k, n]) => `<p><b>${effects[k][0]} · 剩 ${n} 天</b><br>${effects[k][1]}。</p>`
  )
  dialog('buff', '当前状态', '<div class="copy">' + items.join('') + '</div>')
}
function refresh(delta = {}) {
  closeDialog()
  wallet()
  if (state.phase === 'day') {
    board(delta)
    if (state.pending && !state.highlight) eventPopup()
  } else if (state.phase === 'review') reviewsPage()
  else endPage()
  if (state.highlight) lessonPopup()
  const e = lastEntry()
  $('reader').textContent =
    state.phase === 'day'
      ? '第 ' + state.day + ' 天。' + (e?.body || '开始研究')
      : state.phase === 'review'
        ? '初审结果，' + resultText(verdict(state)) + '。可点击查看最终结果，或选择一项回复。'
        : 'CVPR 最终决定，' + resultText(state.result)
}

function diagram(level = rank(state.stats)) {
  const start = `<svg class="method" viewBox="0 0 610 131" role="img" aria-label="${chapters[level].title}示意图">
  <defs><marker id="arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto" markerUnits="strokeWidth"><path fill="#4e4974" d="M0 0L6 3 0 6z"/></marker></defs>`
  const arrow = (d) =>
    `<path fill="none" stroke="#4e4974" stroke-width="2.8" marker-end="url(#arrow)" d="${d}"/>`
  const txt = (x, y, t) => `<text x="${x}" y="${y}" style="font-size:16px">${t}</text>`
  const box = (x, y, w, t, fill) =>
    `<rect x="${x}" y="${y}" width="${w}" height="45" fill="${fill}" stroke="#504a71" stroke-width="2" rx="6"/>${txt(x + w / 2, y + 28, t)}`
  if (level < 3) {
    const cat = icon('cat').replace('<svg ', '<svg x="17" y="23" width="75" height="72" ')
    const layer = level === 0 ? '？' : level === 1 ? '卷积核' : '卷积层'
    return (
      start +
      cat +
      txt(54, 117, '输入图片') +
      arrow('M100 61H140') +
      box(144, 39, 105, layer, '#fcdda4') +
      arrow('M252 61H290') +
      box(295, 39, 109, level === 0 ? '？' : level === 1 ? '特征图' : '分类头', '#c8e6fd') +
      arrow('M407 61H450') +
      box(455, 39, 131, level === 0 ? '这是猫吗？' : level === 1 ? '猫耳边缘' : '预测为猫', '#bcf2d9') +
      txt(275, 116, level < 2 ? '从小图案开始' : '第一版卷积分类器') +
      '</svg>'
    )
  }
  if (level === 3)
    return (
      start +
      `<path d="M70 18V105H365" stroke="#373855" fill="none" stroke-width="2"/>
  <path d="M73 24C115 55 135 55 163 75S286 92 355 96" stroke="#187eac" fill="none" stroke-width="4"/>
  <path d="M73 20C88 25 112 35 143 44S288 60 355 61" stroke="#d56748" fill="none" stroke-width="4"/>
  <path d="M398 48h32" stroke="#d56748" stroke-width="4"/><path d="M398 83h32" stroke="#187eac" stroke-width="4"/>
  ${txt(505, 54, '34 层普通网络')}${txt(505, 89, '18 层普通网络')}${txt(220, 125, '训练轮数')}${txt(434, 22, '训练误差越低越好')}</svg>`
    )
  if (level === FINAL) {
    const block = (x, f) => box(x, 48, 97, '残差块', f) + arrow('M' + (x + 6) + ' 48v-23h81v19')
    return (
      start +
      box(4, 48, 72, '卷积', '#bdeafa') +
      arrow('M77 70H103') +
      block(108, '#ffdea0') +
      arrow('M208 70H232') +
      block(238, '#c7f2db') +
      txt(358, 75, '···') +
      block(382, '#e3d8ff') +
      arrow('M482 70H509') +
      box(514, 48, 88, '分类头', '#fec4b4') +
      txt(305, 119, 'ResNet · 堆叠残差模块') +
      '</svg>'
    )
  }
  if (level === 5)
    return (
      start +
      txt(85, 19, '普通模块') +
      txt(85, 81, '残差模块') +
      box(158, 5, 97, '卷积', '#c2e6ff') +
      arrow('M257 27H290') +
      box(294, 5, 95, '卷积', '#c2e6ff') +
      arrow('M392 27H436') +
      txt(518, 33, '直接学习 H(x)') +
      box(158, 63, 97, '卷积', '#b6ecd8') +
      arrow('M257 85H290') +
      box(294, 63, 95, '卷积', '#b6ecd8') +
      arrow('M392 85H423') +
      arrow('M124 85H154') +
      arrow('M138 85V123H443V105') +
      `<circle cx="443" cy="85" r="16" fill="#ffdd83" stroke="#504a71" stroke-width="2"/><path d="M435 85h16 M443 77v16" stroke="#504a71" stroke-width="3"/>` +
      txt(532, 91, 'F(x) + x') +
      '</svg>'
    )
  return (
    start +
    txt(29, 86, 'x') +
    arrow('M44 80H97') +
    box(100, 57, 127, '卷积 + 激活', '#c2e6ff') +
    arrow('M231 80H265') +
    box(268, 57, 90, '卷积', '#b6ecd8') +
    arrow('M362 80H417') +
    txt(387, 68, 'F(x)') +
    arrow('M67 80V30H441V57') +
    txt(251, 20, '捷径 · 直接传递 x') +
    `<circle cx="441" cy="80" r="19" fill="#ffdd83" stroke="#4e4974" stroke-width="2.5"/><path d="M431 80H451 M441 70V90" stroke="#41395b" stroke-width="3.5"/>` +
    arrow('M462 80H501') +
    box(504, 57, 86, '激活', '#ebdafa') +
    txt(307, 126, 'F(x) + x') +
    '</svg>'
  )
}
function draftPopup() {
  const s = state,
    c = contribution(s.stats),
    level = rank(s.stats)
  const description =
    s.stats.write < 15
      ? '摘要还空着。先试着写下你想解决的问题。'
      : level < 3
        ? '目标是训练一套能在 ImageNet 上识别不同物体的卷积神经网络。'
        : level < 5
          ? '我们探索加深 CNN 后的训练退化。即使更深的网络能表示浅层网络的解，直接训练也未必找得到。'
          : level < 6
            ? '本工作尝试让卷积层学习残差，通过捷径保存原始输入，以缓解深层网络的训练困难。'
            : '我们提出深度残差网络 ResNet，让一组卷积层学习输入所需的修正量。在模拟的 ImageNet 实验中，该结构使更深的网络更容易训练。'
  const method = c.theory,
    data = c.test
  dialog(
    'draft',
    icon('paper') + '我的草稿',
    `<div class="doc-wrap">
   <article class="sheet">
    <div class="paper-meta">CVPR　 /　匿名稿件 <span>${stages[stage(s)]}</span></div>
    <h3>${manuscript(state)}</h3><p class="author">匿名作者　·　计算机视觉实验室</p>
    ${diagram()}
    <div class="columns">
     <div><h4>摘要</h4><p>${description}</p></div>
     <div><h4>1　方法</h4><p>${method}</p><h4>2　实验</h4><p>${data}</p></div>
    </div>
   </article>
   <div class="draft-stats">${paperStatus()}</div>
   <p class="free">研究阶段 ${level}/6　·　${c.title}　·　示意图为游戏内容</p>
  </div>`,
    'draft-window'
  )
}
function journalPopup(tab = 'daily') {
  const financial = tab === 'cash',
    tracing = tab === 'recap'
  const { earned, spent } = ledger(state)
  const list = state.log
    .filter((e) => !financial || e.delta.cash)
    .slice()
    .reverse()
    .map(
      (e) => `<li>
   <div class="journal-date"><b>${two(e.day)}</b><span>${e.type === 'act' ? '行动' : e.type === 'shop' ? '购买' : '事件'}</span></div>
   <div class="journal-text"><strong>${esc(e.title)}${e.discovery ? ' · ' + chapters[e.discovery].title : ''}</strong><p>${e.discovery ? chapters[e.discovery].story + ' ' : ''}${esc(e.body)}${e.pay ? ' 另收到补助 $' + e.pay + '。' : ''}${e.note ? esc(e.note) + '。' : ''}</p><div>${deltas(e.delta, '')}</div></div>
  </li>`
    )
    .join('')
  const records = historyList
    .map(
      (e, i) => `<li>
   <div class="journal-date medal">${icon(e.accept ? 'star' : 'paper')}</div>
   <div class="journal-text"><strong class="verdict ${e.accept ? 'accept' : 'reject'}">${resultText(e)}</strong><p>${esc(e.name)}　·　审稿总分 ${e.score} / 18　·　论文均分 ${e.quality}${i === 0 ? '　·　最近一局' : ''}</p></div>
  </li>`
    )
    .join('')
  dialog(
    'journal',
    icon('log') + '科研日志',
    `<div class="tabs">
    ${button('daily', '每日记录', tab === 'daily' ? 'on' : '')}
    ${button('recap', '本局回顾', tracing ? 'on' : '')}
    ${button('cash', '经费明细', financial ? 'on' : '')}
    ${button('archive', '投稿档案', tab === 'archive' ? 'on' : '')}
   </div>
   ${financial ? `<p class="ledger">初始 $${startMoney}　收入 $${earned}　支出 $${spent}　余额 $${state.stats.cash}</p>` : ''}
   ${tracing ? recapView() : `<ol class="loglist">${tab !== 'archive' ? list || '<li class="empty">第一页还空着。选一次行动，写下你的第一天吧。</li>' : records || '<li class="empty">完成一局后，你的投稿结果会收在这里。</li>'}</ol>`}
   <div class="endrow">${restartButton()}${button('close', '返回', 'gold')}</div>`,
    'journal-window'
  )
  if (tracing) connectChart()
}
function helpPopup() {
  dialog(
    'help',
    icon('bulb') + '这 50 天怎么玩',
    `<div class="copy guide-copy">
   <h3>投一篇 CVPR</h3>
   <p>每天选一次行动。校园事件可以另外做选择。第 50 天行动后自动投稿，立即显示接收或拒稿。可直接查看最终结果，也可先回复一位审稿人争取加分。</p>
   <p>投稿后再进入会从第 1 天开始。点「上局结果」可查看最近一次投稿，未结算时还能回复。最近 12 篇论文的成绩会保存在日志的投稿档案里。</p>
   <h3>让论文站得住脚</h3>
   <p>你是 CNN 新手。前两个行动分别提高创新和实验，名称会随研究进展变化。点击研究阶段能看到下一步目标。组内讨论每 4 天可约一次。</p>
   <h3>别把自己累坏了</h3>
   <p>睡觉补精力，打球提心情。心情达到 80，前三项行动收益 +1，低于 35 则 −2。感冒时睡一觉就能提前康复。</p>
   <h3>经费能做什么？</h3>
   <p>小卖部可以订阅 AI、租显卡、买补给。每 10 天收到 $20，还能帮同学修代码赚 $30。金额、价格及账号事件均属游戏虚构。</p>
   <h3>接收条件</h3>
   <p>创新和实验都到 65，完成第 6 次突破，写作至少 45，且三位审稿人中至少两位支持接收。三项都冲到 80 会更稳。剧情与评分均为游戏设定。</p>
   <div class="shortcuts"><span><kbd>1–6</kbd> 行动</span><span><kbd>J</kbd> 日志</span><span><kbd>B</kbd> 商店</span><span><kbd>M</kbd> 声音</span><span><kbd>F</kbd> 全屏</span></div>
   </div>
   <div class="endrow">${restartButton()}${button('close', '知道了', 'gold')}</div>`,
    'guide'
  )
}
function dayLabel() {
  return slots.active?.log.length ? '回到第 ' + slots.active.day + ' 天' : '从第 1 天开始'
}
function restartButton() {
  return state.phase === 'day' ? button('new', '重新开始', 'quiet') : button('returnDay', dayLabel(), 'quiet')
}
function openPrevious() {
  if (!slots.submission || state.phase !== 'day') return
  // An untouched first day has no autosave yet. Keep it while reading a prior paper.
  slots.active = state
  state = slots.submission
  saved = !temporary
  showSave()
  refresh()
  window.scrollTo(0, 0)
}
function returnDay() {
  if (state.phase === 'day') return
  state = slots.active || newRun()
  saved = Boolean(state.log.length) && !temporary
  showSave()
  refresh()
  window.scrollTo(0, 0)
}
function confirmReset() {
  if (state.phase !== 'day') return returnDay()
  const info = '本局进度会被新的一局替换。上局稿件和已经结算的投稿档案会保留。'
  dialog(
    'confirm',
    '从第 1 天重新开始？',
    `<div class="copy"><p>${info}</p></div>
   <div class="endrow">${button('close', '再想想', 'quiet')}${button('reset', '开始新一局', 'gold')}</div>`,
    'confirm'
  )
}
function reviewBlocks(done = false) {
  const old = review(state),
    rr = done ? review(state, state.result.response) : old
  return rr
    .map((r, i) => {
      return `<div class="reviewer ${r.positive ? 'positive' : 'negative'}">
     <div class="review-meta"><span class="r-id">R${i + 1}</span><strong>${r.title}</strong><span class="opinion">${r.label}</span></div>
     <p>${r.comment}</p>
     ${
       done
         ? `<span class="ballot">${r.gain ? (old[i].rating === r.rating ? '已回复 · ' : '已回复 · ' + old[i].rating + ' → ') : ''}${r.rating} / 6 分</span>`
         : `<button data-do="reply" data-key="${r.key}" class="reply"><kbd>${i + 1}</kbd>${r.response}${icon('play')}</button>`
     }
    </div>`
    })
    .join('')
}
function resultText(r) {
  return r.accept ? (r.oral ? 'ACCEPT · 口头报告' : 'ACCEPT · 接收') : 'REJECT · 拒稿'
}
function reviewsPage() {
  const r = verdict(state)
  const comeback = !r.accept && paper.some((key) => verdict(state, key).accept)
  const advice = comeback
    ? '还有翻盘机会！可先回复下方的一条意见。'
    : !r.complete
      ? rank(state.stats) !== FINAL
        ? '尚未完成 ResNet，回复无法弥补研究进度。'
        : '写作未达 45，回复无法弥补缺失的正文。'
      : '可直接结算，或先回复一位审稿人争取加分。'
  main.innerHTML = `<article class="decision raised initial">
   <div class="mailhead"><span>${icon('paper')} CVPR · 初审结果</span><div class="mail-actions">${button('draft', '查看稿件', 'link')}${button('returnDay', dayLabel(), 'link return-day')}</div></div>
   <div class="mail-body">
   <div class="mail-intro">
    <div class="intro-image">${art('desk')}<b class="submission-date">第 50 天 · 已投稿</b></div>
    <div class="intro-copy">
      <div class="verdict-row"><h2 class="verdict ${r.accept ? 'accept' : 'reject'}">${resultText(r)}</h2><strong>${r.support} / 3 位支持接收</strong></div>
      <p class="paper-title">《${manuscript(state)}》</p>
      <div class="paper-values">${paper.map((k) => '<span>' + icon(markup[k]) + names[k] + ' ' + state.stats[k] + '</span>').join('')}</div>
      <div class="resolve-row">${button('settle', '查看最终结果 ' + icon('play'), 'gold settle')}<p>${advice}</p></div>
    </div>
   </div>
   <div class="review-grid">${reviewBlocks()}</div>
   <p class="explain">点击紫色按钮可以预览回复。提交回复只会提高或维持评分。</p>
  </div></article>`
}
function replyPopup(key) {
  const response = review(state).find((r) => r.key === key)
  if (!response) return
  const idx = paper.indexOf(key) + 1
  const v = state.stats[key]
  const text =
    v >= 72
      ? '你从文中找到了充分的证据，可以有把握地答复。'
      : v >= 55
        ? '你能结合稿件做出部分解释，还有些细节需要继续研究。'
        : '这方面的积累偏少。你会如实说明目前的局限。'
  dialog(
    'reply',
    '回复审稿人 R' + idx,
    `<div class="copy"><h3>${response.response}</h3><p class="quote">“${response.responseText}”</p><p>${text}</p></div>
   <div class="endrow">${button('close', '换个重点', 'quiet')}${button('send', icon('check') + '提交回复并结算', 'gold')}</div>`,
    'confirm'
  )
  modal.querySelector('[data-do=send]').dataset.key = key
}
function endPage() {
  const r = state.result,
    n = counts(state)
  const label = resultText(r)
  main.innerHTML = `<article class="decision raised finished">
  <div class="mailhead"><span>${icon(r.accept ? 'star' : 'paper')} CVPR · 最终决定</span>${button('draft', '查看稿件', 'link')}</div>
  <div class="mail-body">
   <div class="mail-intro">
    <div class="intro-image">${art(r.accept ? 'park' : 'dorm')}<b class="seal ${r.accept ? 'yes' : 'no'}">${r.accept ? 'ACCEPT' : 'REJECT'}</b></div>
    <div class="intro-copy"><small>${r.support} / 3 位支持接收　·　审稿总分 ${r.score} / 18</small>
     <h2 class="verdict ${r.accept ? 'accept' : 'reject'}">${label}</h2><p>${esc(r.body)}</p>
     <div class="paper-values">${paper.map((k) => '<span>' + icon(markup[k]) + names[k] + ' ' + state.stats[k] + '</span>').join('')}</div>
    </div>
   </div>
   <div class="review-grid">${reviewBlocks(true)}</div>
   <div class="endrow">
    <div class="memory"><strong>${icon('cat')} ${badge(state)}</strong><span>科研 ${n.work} 天 · 休闲 ${n.rest} 天${n.gig ? ' · 兼职 ' + n.gig + ' 天' : ''} · ${n.events} 次事件</span></div>
    <div class="end-buttons">${button('recap', '本局回顾', 'quiet')}${slots.active ? button('returnDay', dayLabel(), 'gold') : button('reset', '再来一局 ' + icon('play'), 'gold')}</div>
   </div>
  </div>
 </article>`
}

async function full() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
  } catch {
    toast('未进入全屏，可用 Chrome 的 F11 键')
  }
}
const ui = {
  full,
  road: roadPopup,
  learned: finishLesson,
  shop: shopPopup,
  recap: () => journalPopup('recap'),
  cash: () => journalPopup('cash'),
  shopList: shopPopup,
  order: (btn) => order(btn.dataset.item),
  purchase: (btn) => purchase(btn.dataset.item),
  gig: gigPopup,
  audio() {
    toggle()
    activate()
    showNav()
  },
  help: helpPopup,
  journal: () => journalPopup(),
  daily: () => journalPopup(),
  archive: () => journalPopup('archive'),
  buff: buffPopup,
  draft: draftPopup,
  new: confirmReset,
  previous: openPrevious,
  returnDay,
  close: closeDialog,
  reset() {
    if (state.phase !== 'day' && slots.active) return returnDay()
    state = newRun()
    storeRun()
    refresh()
    window.scrollTo(0, 0)
  },
  reply: (btn) => replyPopup(btn.dataset.key),
}
function use(btn) {
  if (!btn || btn.disabled || !btn.isConnected || (panel && !modal.contains(btn))) return
  const action = btn.dataset.do
  $('toast').hidden = true
  activate()
  if (action === 'act' || action === 'event' || action === 'send' || action === 'settle') {
    if (performance.now() - lastInput < 145) return
    if (action === 'act') {
      const idx = +btn.dataset.index
      if (!act(state, idx)) {
        const a = predict(state, idx)
        toast(a.reason === '精力不足' ? '精力不够，先睡一觉或打球放松吧。' : a.reason)
        return
      }
    } else if (action === 'event') {
      if (!answerEvent(state, +btn.dataset.index)) return
    } else {
      if (!decide(state, action === 'settle' ? null : btn.dataset.key)) return
    }
    if (state.phase !== 'day') remember(state)
    lastInput = performance.now()
    sound('page')
    storeRun()
    refresh(lastEntry()?.delta || {})
    if (state.phase !== 'day') window.scrollTo(0, 0)
    return
  }
  if (Object.hasOwn(ui, action)) {
    sound()
    ui[action](btn)
  }
}
document.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-do]')
  if (btn) use(btn)
  else if (e.target === modal && !['event', 'lesson'].includes(panel)) closeDialog()
})
document.addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
  const code = e.code
  if (code === 'Tab' && panel) {
    const focusables = Array.from(modal.querySelectorAll('button:not(:disabled),input:not(:disabled)'))
    const first = focusables[0],
      last = focusables.at(-1)
    if (e.shiftKey && (!focusables.includes(document.activeElement) || document.activeElement === first)) {
      e.preventDefault()
      last?.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first?.focus()
    }
    return
  }
  if (
    panel === 'lesson' &&
    ['Escape', 'Enter', 'Space'].includes(code)
  ) {
    e.preventDefault()
    finishLesson()
    return
  }
  if (code === 'Escape' && panel && panel !== 'event' && panel !== 'lesson') {
    e.preventDefault()
    closeDialog()
    return
  }
  if (code === 'KeyM' || code === 'KeyF') {
    e.preventDefault()
    activate()
    ui[code === 'KeyM' ? 'audio' : 'full']()
    return
  }
  if (code === 'KeyB' && (!panel || panel === 'shop')) {
    e.preventDefault()
    if (panel) closeDialog()
    else use($('funds'))
    return
  }
  if (code === 'KeyJ' && panel === 'journal') {
    e.preventDefault()
    closeDialog()
    return
  }
  if (!panel && code === 'KeyJ') {
    e.preventDefault()
    use($('journal'))
    return
  }
  if (/^(Digit|Numpad)[1-6]$/.test(code)) {
    e.preventDefault()
    const index = Number(code.at(-1)) - 1
    if (panel === 'event') use(modal.querySelectorAll('[data-do=event]')[index])
    else if (!panel)
      use(main.querySelectorAll(state.phase === 'review' ? '[data-do=reply]' : '[data-do=act]')[index])
  }
})
document.addEventListener('fullscreenchange', showNav)
window.addEventListener('storage', (e) => {
  if (e.key !== SAVE || !e.newValue) return
  try {
    const next = loadSlots()
    if (next.active || next.submission) {
      const reading = state.phase !== 'day' && next.submission?.id === state.id
      slots = next
      // Other tabs may submit a paper. Never pull a player into the review screen.
      state = reading ? slots.submission : slots.active || newRun()
      saved = Boolean(reading || slots.active)
      temporary = false
      const latest = read(NOTES)
      if (Array.isArray(latest))
        historyList = latest
          .filter(
            (e) => e && typeof e.id === 'string' && Number.isFinite(e.score) && Number.isFinite(e.quality)
          )
          .slice(0, 12)
      showSave()
      refresh()
      toast('已同步另一窗口的进度')
    }
  } catch {}
})
function shopPopup() {
  if (state.phase !== 'day') {
    journalPopup('cash')
    return
  }
  const s = state,
    a = s.ai,
    day = nextPay(s.day)
  const product = (id) => {
    const item = inventory[id],
      why = blocked(s, id)
    const age = item.days ? item.days + ' 天' : ''
    return `<button class="product item-${id} ${why ? 'unavailable' : ''}" data-do="order" data-item="${id}" aria-disabled="${!!why}">
    <span class="product-top">${icon(item.icon)}<strong>${item.name}</strong></span>
    <span class="desc">${item.desc}</span>
    <span class="buy-strip"><b>$${item.price}</b><small>${why || age || '购买'}</small></span>
   </button>`
  }
  const gig = predict(s, 6)
  const active = a ? inventory[a.id].short + ' · 剩 ' + a.left + ' 天' : '尚未订阅 AI'
  dialog(
    'shop',
    icon('coin') + '科研小卖部',
    `<div class="store-body">
    <div class="store-front">
     <div class="store-art">${art('shop')}</div>
     <div class="account">
      <div class="balance"><span>可用经费</span> <b>$${s.stats.cash}</b> ${button('cash', '明细', 'link')}</div>
      <p>${day > DAYS ? '本局补助已发完' : '第 ' + day + ' 天补助 +$' + allowance}　·　${active}</p>
      <button class="job-link" data-do="gig">${icon('chip')} 帮同学修代码 <b>+$30</b> <span>${gig.reason || '花 1 天'}</span></button>
     </div>
    </div>
    <div class="catalog-heading"><strong>AI 订阅</strong><span>限用一个 · 从今天开始计时</span></div>
    <div class="catalog">${goods
      .filter((k) => inventory[k].kind === 'ai')
      .map(product)
      .join('')}</div>
    <div class="catalog-heading"><strong>实验室补给</strong><span>咖啡和小鱼干每天二选一</span></div>
    <div class="catalog supplies">${goods
      .filter((k) => inventory[k].kind !== 'ai')
      .map(product)
      .join('')}</div>
    <p class="notice">购物不消耗天数。虚拟美元、商品价格和封号剧情均为游戏设定。</p>
   </div>`,
    'shop-window'
  )
}
function order(id) {
  const why = blocked(state, id)
  if (why) {
    toast(why)
    return
  }
  const item = inventory[id]
  const remaining = DAYS - state.day + 1
  const replacing =
    state.ai && item.kind === 'ai'
      ? `<p class="warn">将替换${inventory[state.ai.id].name}，现有的 ${state.ai.left} 天不会退费。</p>`
      : ''
  const time = item.days
    ? `<p>含今天在内共 ${item.days} 天。${remaining < item.days ? '离截稿只剩 ' + remaining + ' 天，剩余天数不会转入下一局。' : ''}</p>`
    : ''
  const restore = item.delta ? `<p>本次实际恢复　${deltas(changes(state.stats, item.delta))}</p>` : ''
  dialog(
    'order',
    icon(item.icon) + item.name,
    `<div class="copy">
  <p>${item.desc}</p>${time}${replacing}${restore}
  <p class="balance-after">经费 $${state.stats.cash}　→　$${state.stats.cash - item.price}</p>
  <p class="smallnote">仅使用游戏内的虚拟美元，购买不占用今天的行动。</p>
  </div><div class="endrow">${button('shopList', '再看看', 'quiet')}${button('purchase', '确认购买　$' + item.price, 'gold')}</div>`,
    'confirm'
  )
  modal.querySelector('[data-do=purchase]').dataset.item = id
}
function purchase(id) {
  if (!buy(state, id)) return
  storeRun()
  sound('page')
  refresh(lastEntry().delta)
  $('toast').hidden = true
}
function gigPopup() {
  const gig = predict(state, 6)
  if (gig.reason) {
    toast(gig.reason === '精力不足' ? '精力不足，今天先歇歇吧' : gig.reason)
    return
  }
  dialog(
    'gig',
    '帮同学修代码',
    `<div class="copy">
  <p>“我什么都没改，昨天还能跑的。”</p><p>花 1 天检查同学的项目。每 5 天能接一次活，今天无法再安排其他行动。${state.day === DAYS ? '今天就是截稿日！' : ''}</p>
  <div class="impact">${deltas(gig.change)}</div>
  </div>
  <div class="endrow">${button('shopList', '再看看', 'quiet')}<button class="gold" data-do="act" data-index="6">接活 · 花 1 天</button></div>`,
    'confirm'
  )
}

// Interactive notebook chart. The user can revisit any completed or partially played day.
const tints = { idea: '#c97618', exp: '#2583c8', write: '#8952c5' }
function recapView() {
  const points = timeline(state)
  const total = points.length - 1
  const x = (day) => 38 + day * 12
  const y = (v) => 208 - 1.86 * v
  const series = paper
    .map(
      (k) =>
        `<polyline stroke="${tints[k]}" fill="none" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round" points="${points.map((pt) => x(pt.day) + ',' + y(pt.stats[k])).join(' ')}"/>`
    )
    .join('')
  return `<section class="recap-view">
   <div class="recap-title">${icon('cat')}<div><h3>${state.result ? badge(state) : '我的科研轨迹'}</h3><p>${esc(memory(state))}</p></div></div>
   <div class="plot-wrap">
     <div class="plot-key">${paper.map((k) => `<span><i style="background:${tints[k]}"></i>${names[k]} <b id="val-${k}"></b></span>`).join('')}</div>
     <svg id="chart" viewBox="0 0 660 242" role="img" aria-label="论文三项指标的每日变化">
      ${[0, 25, 50, 75, 100].map((v) => `<path d="M38 ${y(v)}H638"/><text x="31" y="${y(v) + 5}" text-anchor="end">${v}</text>`).join('')}
      ${[0, 10, 20, 30, 40, 50].map((v) => `<path d="M${x(v)} 22V208"/><text x="${x(v)}" y="231" text-anchor="middle">${v === 0 ? '开始' : v + '天'}</text>`).join('')}
      ${series}
      <line id="mark" x1="0" x2="0" y1="22" y2="208" stroke="#54405d" stroke-width="2" stroke-dasharray="5 4"/>
      ${paper.map((k) => `<circle id="at-${k}" r="6" cy="0" cx="0" fill="${tints[k]}" stroke="#fff" stroke-width="2"/>`).join('')}
     </svg>
   </div>
   <div class="plot-nav">
     <button id="prev-day" aria-label="前一天">${icon('left')}</button>
     <input id="scrub" type="range" min="0" max="${total}" value="${total}" aria-label="回顾天数">
     <button id="next-day" aria-label="后一天">${icon('left')}</button>
   </div>
   <div class="snapshot" aria-live="polite"><div><strong id="trace-day"></strong><span id="trace-stats"></span></div><p id="trace-event"></p></div>
  </section>`
}
function connectChart() {
  const points = timeline(state)
  const input = $('scrub'),
    svg = $('chart')
  const show = (n) => {
    n = Math.max(0, Math.min(n, points.length - 1))
    const pt = points[n],
      stats = pt.stats
    input.value = n
    $('prev-day').disabled = n === 0
    $('next-day').disabled = n === points.length - 1
    $('mark').setAttribute('transform', 'translate(' + (38 + n * 12) + ' 0)')
    for (const k of paper) {
      $('val-' + k).textContent = stats[k]
      $('at-' + k).setAttribute('cx', 38 + n * 12)
      $('at-' + k).setAttribute('cy', 208 - 1.86 * stats[k])
    }
    $('trace-day').textContent = n === 0 ? '开局' : '第 ' + n + ' 天'
    $('trace-event').textContent = pt.actions.join('  /  ') || '一篇稿子，一个刚刚萌芽的想法。'
    $('trace-stats').textContent = '精力 ' + stats.power + '　心情 ' + stats.mood + '　经费 $' + stats.cash
  }
  $('prev-day').onclick = () => show(+input.value - 1)
  $('next-day').onclick = () => show(+input.value + 1)
  input.oninput = () => show(+input.value)
  const select = (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse())
    show(Math.round((p.x - 38) / 12))
  }
  svg.onpointerdown = (e) => {
    svg.setPointerCapture(e.pointerId)
    select(e)
  }
  svg.onpointermove = (e) => {
    if (svg.hasPointerCapture(e.pointerId)) select(e)
  }
  show(points.length - 1)
}

// Bring a pending submission from the old single-slot format into the archive.
if (slots.submission && !historyList.some((entry) => entry.id === slots.submission.id))
  remember(slots.submission)
showNav()
refresh()
function finishLesson() {
  state.highlight = state.highlight < rank(state.stats) ? state.highlight + 1 : 0
  storeRun()
  refresh()
}
function lessonPopup() {
  const level = state.highlight,
    c = chapters[level]
  if (!c) return
  dialog(
    'lesson',
    icon('star') + '研究突破　' + level + ' / 6',
    `<div class="lesson-body"><h3>${level === FINAL ? '你发明了 ResNet！' : c.title}</h3>
   <p>${c.story}</p><div class="diagram-board">${diagram(level)}</div>
   <p class="lesson-note">${level >= 3 ? c.theory : c.test}</p></div>
   <div class="endrow"><span>${level < rank(state.stats) ? '同一天，你还有一项新发现。' : state.phase === 'day' ? nextGoal(state.stats) : '投稿时间到了。'}</span>${button('learned', '继续 ' + icon('play'), 'gold')}</div>`,
    level === FINAL ? 'lesson invention' : 'lesson',
    true
  )
}
function roadPopup() {
  const n = rank(state.stats)
  const marks = chapters
    .map((c, i) => {
      const achieved = i <= n
      const entry = state.log.find((e) => e.discovery === i || (e.firstDiscovery <= i && i <= e.discovery))
      return `<li class="${achieved ? 'reached' : 'future'}"><b>${i}</b><div><strong>${achieved ? c.title : '尚未解锁'}</strong>
     <small>${achieved ? '第 ' + (entry?.day || 1) + ' 天' : '创新 ' + c.idea + ' · 实验 ' + c.exp}</small>
     ${achieved ? '<p>' + c.story + '</p>' : ''}</div></li>`
    })
    .join('')
  dialog(
    'road',
    icon('book') + '研究历程',
    `<ol class="path-list">${marks}</ol>
  <div class="endrow"><span>${n < FINAL ? nextGoal(state.stats) : '你的深度残差网络已经诞生。'}</span>
  ${button('draft', '查看草稿', 'gold')}</div>`,
    'journey-window'
  )
}

import { FIGHTERS, STAGES, MODES, UP, PICK, offer, pad, clock, MAX_P, MAX_B } from './data.js'
import { icon, sprite, logo } from './icons.js'
import { showCards } from './art.js'
export const $ = (sel) => document.querySelector(sel)
const fn = (c) => document.querySelectorAll(c)
const ctl = (act, key, title) =>
  `<button class="round" data-act="${act}" title="${title}" aria-label="${title}">${icon(key)}</button>`
const soundBtn = (o) => ctl('audio', o.muted ? 'mute' : 'sound', o.muted ? '开启音效 M' : '关闭音效 M')
const fullBtn = () =>
  ctl(
    'full',
    document.fullscreenElement ? 'exit' : 'full',
    document.fullscreenElement ? '退出全屏 F' : '全屏 F'
  )
const btn = (act, label, style = '', symbol = '') =>
  `<button data-act="${act}" class="action ${style}">${symbol ? icon(symbol) : ''}<span>${label}</span></button>`
const kbd = (t) => `<kbd>${t}</kbd>`
const stat = (nm, num) => `<div class="stat"><span>${nm}</span><strong>${num}</strong></div>`
const pips = (kind, n) =>
  `<div class="pips ${kind}">${Array.from({ length: n }, () => '<i></i>').join('')}</div>`
const title = (name, en, glyph = 'wing') =>
  `<h2>${icon(glyph)}${name}</h2><div class="kicker">${en}</div>`
const num = (n) => pad(n, 8)
const insignia = (r, practice) =>
  `<div class="insignia">航线星章 <div>${STAGES.map((_, i) => (practice && r.stage !== i ? '' : `<i class="${r.medals & (1 << i) ? 'gold' : ''}">${icon('star')}</i>`)).join('')}</div></div>`
const labels = {
  home: '机库',
  pause: '暂停',
  lose: '坠毁',
  win: '胜利',
  upgrade: '改装',
  help: '操作指南',
  reset: '确认重新开始',
  retry: '确认重试',
  practice: '单关练习',
  records: '本机战绩',
}
export class HUD {
  constructor(art, options) {
    this.art = art
    this.o = options
    this.home = $('#home')
    this.modal = $('#modal')
    this.game = $('#game')
    this.compactTop = $('#compactTop')
    this.compactFloor = $('#compactFloor')
    this.state = 'boot'
    $('#loading').hidden = true
  }
  view(s) {
    this.state = s
    $('#root').dataset.view = s
    this.modal.classList.remove('homecoming')
    this.modal.hidden = s === 'fly' || s === 'home'
    if (this.modal.hidden) {
      this.modal.innerHTML = ''
      this.modal.removeAttribute('aria-label')
    } else this.modal.setAttribute('aria-label', labels[s] || '游戏菜单')
    this.game.inert = s !== 'fly'
    this.home.inert = s !== 'home'
  }
  toast(message) {
    clearTimeout(this.timer)
    let t = $('#toast')
    t.textContent = message
    t.hidden = false
    this.timer = setTimeout(() => {
      t.hidden = true
    }, 2200)
  }
  icons() {
    for (let a of fn('[data-act="audio"]')) {
      let t = this.o.muted ? '开启音效 M' : '关闭音效 M'
      a.title = t
      a.setAttribute('aria-label', t)
      a.innerHTML = icon(this.o.muted ? 'mute' : 'sound')
    }
    for (let a of fn('[data-act="full"]')) {
      let t = document.fullscreenElement ? '退出全屏 F' : '全屏 F'
      a.title = t
      a.setAttribute('aria-label', t)
      a.innerHTML = icon(document.fullscreenElement ? 'exit' : 'full')
    }
  }
  hangar(checkpoint) {
    this.view('home')
    this.game.hidden = true
    this.home.hidden = false
    const o = this.o
    let saved = checkpoint?.run
    this.home.innerHTML = `<div class="skyArt"></div><div class="contrail ct1"></div><div class="contrail ct2"></div>
   <div class="topline"><button class="best" data-act="records" title="查看本机战绩" aria-label="查看本机战绩">${icon('cup')}<span>最高分</span><b id="bestScore"></b>${icon('next')}</button>
   <nav><button data-act="practice" class="round practiceLink" aria-label="单关练习">${icon('focus')}<span>单关</span>练习</button>${ctl('help', 'help', '操作指南 H')}${soundBtn(o)}${fullBtn()}</nav></div>
   <div class="base"><h1>${logo()}</h1>
     <div class="rack">
       <div class="rackHead"><span>${icon('wing')}选择战机</span><i></i><span class="meta">01 — 03</span></div>
       <div id="planes">${FIGHTERS.map((f, i) => `<button class="plane" style="--accent:${f.color}" data-act="jet" data-id="${i}" title="${f.desc}" aria-label="${f.name}，${f.gun}"><div><em>${f.no}</em>${sprite(i, 224)}<strong>${f.name}</strong><small>${f.gun}</small><span class="selected">${icon('check')}</span></div></button>`).join('')}</div>
       <div id="levels"><span>难度</span>${MODES.map((m, i) => `<button data-act="mode" data-id="${i}" title="${m.desc}">${m.name}</button>`).join('')}</div>
       <div class="launch ${saved ? 'hasRun' : ''}">
       ${saved ? `<button class="action sun" data-act="continue">${icon('play')}<span>继续航线<small>${FIGHTERS[saved.jet].name} · ${MODES[saved.mode].name} · 第 ${saved.stage + 1} 关${checkpoint.kind === 'upgrade' ? '结算' : ''}</small></span></button>` : ''}
       <button data-act="start" class="action ${saved ? 'secondary' : 'sun'}">${saved ? '新游戏' : `${icon('play')}开始作战${icon('go')}`}</button>
       </div>
     </div>
   </div>
   <div class="homeKeys"><span>${icon('key')} WASD / 方向键移动</span><i></i><span>${icon('mouse')}按住左键拖动</span><i></i><span>自动开火</span></div>`
    this.select()
    showCards(this.home, this.art)
  }
  select() {
    for (let el of fn('#home [data-id]')) {
      let chosen = +el.dataset.id === this.o[el.dataset.act]
      el.classList.toggle('active', chosen)
      el.setAttribute('aria-pressed', String(chosen))
    }
    $('#bestScore').textContent = num(this.o.best[this.o.mode])
    $('.rackHead .meta').textContent = pad(this.o.jet + 1) + ' / 03'
  }
  play(g) {
    this.home.hidden = true
    this.game.hidden = false
    this.view('fly')
    const r = g.run,
      n = r.stage,
      s = STAGES[n],
      jet = g.jet,
      o = this.o
    this.game.style.setProperty('--zone', 'url("' + this.art.urls['land' + n] + '")')
    this.game.style.setProperty('--tone', s.tint)
    const bombs = `<div class="ord">${Array.from({ length: MAX_B }, () => icon('bomb')).join('')}</div>`
    $('#left').innerHTML = `<div class="flightLogo">${logo('hud')}</div>
    <section class="panel readout"><div class="cap"><span>得分</span><small>${g.training ? g.training + ' · ' : ''}${MODES[r.mode].name}</small></div>
     <div class="score" data-hud="score">00000000</div>
     <div class="record">${icon('cup')} 最高分 <strong data-hud="record">${num(o.best[r.mode])}</strong></div>
    </section>
    <section class="panel airframe"><div class="portrait" style="--accent:${jet.color}">${sprite(r.jet, 244)}<div><h3>${jet.name}</h3><small>${jet.gun}</small></div></div>
    <div class="cap"><span>机体装甲</span><strong data-hud="armor"></strong></div>
    ${pips('armor', g.maxHp)}
    <div class="cap"><span>火力</span><strong data-hud="power"></strong></div>
    ${pips('power', 6)}
    <div class="cap"><span>超载</span><strong data-hud="energy"></strong></div>
    <div class="meter"><i data-bar="energy"></i></div>
    <div class="cap stock"><span>雷暴</span>${bombs}</div></section>
    <button data-act="bomb" class="bombButton" title="清除弹幕并短暂无敌">${icon('bolt')}<span>释放雷暴</span>${kbd('空格')}</button>`
    $('#right').innerHTML =
      `<nav>${ctl('help', 'help', '操作指南 H')}${soundBtn(o)}${fullBtn()}${ctl('pause', 'pause', '暂停 Esc')}</nav>
   <section class="panel tracker">
    <div class="cap"><span>航线进度</span><small>${pad(n + 1)} / 05</small></div>
    <div class="stages">${STAGES.map((s, i) => `<div class="node ${i === n ? 'current' : i < n ? 'done' : ''}"><em>${i < n ? icon('check') : pad(i + 1)}</em><span>${s.name}</span>${i === n ? icon('go') : ''}</div>`).join('')}</div>
    <div class="meter travel"><i data-bar="travel"></i></div>
    <div class="target"><div><span data-hud="boss">敌方首领</span><b>${s.boss}</b></div>${sprite(n + 9, 300, 201)}</div>
   </section>
   <section class="panel tips"><div class="cap"><span>飞行操作</span>${icon('key')}</div>
    <div>移动 <span>${kbd('WASD')} / ${kbd('方向键')}</span></div>
    <div>低速瞄准 ${kbd('Shift')}</div><div>释放雷暴 ${kbd('空格 / 右键')}</div><div>暂停 ${kbd('Esc / P')}</div>
   </section>
   <div class="advice">${icon('focus')}<span>仅机身中心亮点会中弹</span></div>`
    this.compactTop.innerHTML = `<div class="miniHp">${sprite(r.jet, 100)}<section>${pips('armor', g.maxHp)}<div class="meter"><i data-bar="energy"></i></div></section></div>
    <div class="miniScore"><span>${pad(r.stage + 1)} · ${s.name}</span><strong data-hud="score"></strong></div>
    <nav>${ctl('audio', o.muted ? 'mute' : 'sound', '音效')}${fullBtn()}${ctl('pause', 'pause', '暂停')}</nav>`
    this.compactFloor.innerHTML = `<div class="miniPower"><strong data-hud="power"></strong><span data-hud="shield"></span></div>
     <button class="focusButton" data-act="focus">${icon('focus')}低速</button>
     <button class="bombButton" data-act="bomb">${icon('bolt')}雷暴 <strong data-hud="stocks"></strong></button>`
    showCards(this.game, this.art)
    this.refresh()
    this.update(g)
  }
  refresh() {
    this.ticks = {}
    for (let el of this.game.querySelectorAll('[data-hud]')) (this.ticks[el.dataset.hud] ??= []).push(el)
    this.spare = {}
    this.lamps = {}
    for (let n of ['armor', 'power'])
      this.lamps[n] = [...this.game.querySelectorAll('.pips.' + n)].map((el) => [...el.children])
    this.lamps.ord = [[...this.game.querySelectorAll('.ord svg')]]
    this.chargeBars = this.game.querySelectorAll('[data-bar="energy"]')
    this.travel = this.game.querySelector('[data-bar="travel"]')
    this.bombBtns = this.game.querySelectorAll('.bombButton')
    this.stars = Array.from(this.game.querySelectorAll('.node'), (el) => {
      const tag = document.createElement('span')
      tag.className = 'routeStar'
      tag.innerHTML = icon('star')
      el.appendChild(tag)
      return tag
    })
  }
  hud(k, v) {
    if (this.spare[k] === v) return
    this.spare[k] = v
    for (let el of this.ticks[k]) el.textContent = v
  }
  setLamps(k, v) {
    if (this.spare['l' + k] === v) return
    this.spare['l' + k] = v
    for (let list of this.lamps[k]) list.forEach((el, i) => el.classList.toggle('lit', i < v))
  }
  update(g) {
    let r = g.run,
      v = g.over > 0 ? g.over / g.overMax : r.charge / 100
    this.hud('score', num(r.score))
    this.hud('record', num(g.training ? this.o.best[r.mode] : Math.max(this.o.best[r.mode], r.score)))
    this.hud('armor', (r.shield ? '护盾  ' : '') + r.hp + ' / ' + g.maxHp)
    this.hud('shield', r.shield ? '护盾' : '装甲 ' + r.hp)
    this.hud('power', r.power === MAX_P ? 'Lv. 6 MAX' : 'Lv. ' + r.power)
    this.hud('stocks', '×' + r.bombs)
    this.hud('energy', g.over > 0 ? '已激活  ' + g.over.toFixed(1) + 's' : Math.floor(v * 100) + '%')
    this.setLamps('armor', r.hp)
    this.setLamps('power', r.power)
    this.setLamps('ord', r.bombs)
    for (let el of this.chargeBars) el.style.transform = 'scaleX(' + v + ')'
    this.travel.style.transform = 'scaleX(' + Math.min(1, g.elapsed / g.spec.time) + ')'
    this.hud('boss', g.boss ? '正在交战' : g.warning ? '首领来袭' : '敌方首领')
    this.stars.forEach((el, i) => {
      el.hidden = !(r.medals & (1 << i))
    })
    this.game.classList.toggle('hot', g.over > 0)
    this.game.classList.toggle('low', r.hp <= 2)
    this.game.classList.toggle('guarded', !!r.shield)
    this.game.classList.toggle('focused', g.p.focus)
    for (let el of this.bombBtns)
      el.classList.toggle('empty', r.bombs === 0 || g.bomb > 0 || g.warning === 1 || g.boss?.t < 1.7)
  }
  panel(s, html) {
    this.view(s)
    this.modal.innerHTML = `<article class="dialog ${s}">${html}</article>`
    showCards(this.modal, this.art)
  }
  records() {
    const o = this.o,
      wins = o.wins,
      chain = Math.max(...o.scores.map((s) => s.chain))
    const times = o.scores.filter((s) => s.bestTime).map((s) => s.bestTime)
    this.panel(
      'records',
      `${ctl('dismiss', 'close', '关闭')}${title('本机战绩', 'FLIGHT RECORDS', 'cup')}
   <div class="results">${stat('累计通关', wins)}${stat('通关最高连击', chain || '—')}${stat('最快通关', times.length ? clock(Math.min(...times)) : '—')}</div>
   <div class="logBook"><div class="entry captionRow"><span>难度</span><span>最高分</span><span>通关</span><span>已收集星章</span></div>
   ${MODES.map((m, i) => `<div class="entry ${i === o.mode ? 'chosen' : ''}"><span>${m.name}</span><strong>${num(o.best[i])}</strong><b>${o.scores[i].wins}</b><span class="starCells">${STAGES.map((_, n) => `<i class="${o.scores[i].stars & (1 << n) ? 'gold' : ''}">${icon('star')}</i>`).join('')}</span></div>`).join('')}</div>
   <p class="note">最高分包含未通关的挑战。星章按难度累计，只统计通关的航线。</p>
   ${btn('dismiss', '返回机库', 'sun', 'home')}`
    )
  }
  practice(duel) {
    this.panel(
      'practice',
      `${ctl('dismiss', 'close', '关闭')}${title('单关练习', FIGHTERS[this.o.jet].name + '　/　' + MODES[this.o.mode].name, 'focus')}
   <div class="practiceSwitch">
    <button data-act="drilltype" data-id="0">完整关卡</button>
    <button data-act="drilltype" data-id="1">直达首领</button>
   </div>
   <div class="trainingRows">${STAGES.map((s, i) => `<button class="trainingRow" data-act="train" data-id="${i}" style="--tone:${s.tint}"><i>${pad(i + 1)}</i><div><strong>${s.name}</strong><small>${s.boss}</small></div>${sprite(i + 9, 231, 152)}${icon('go')}</button>`).join('')}</div>
   <p class="note">选择航线直接出击。练习不影响存档和最高分。</p>`
    )
    this.modal
      .querySelectorAll('.trainingRow')
      .forEach((el, i) => el.style.setProperty('--preview', 'url("' + this.art.urls['land' + i] + '")'))
    this.switchPractice(duel)
  }
  switchPractice(duel) {
    for (let b of this.modal.querySelectorAll('[data-act=drilltype]')) {
      let selected = +b.dataset.id === Number(duel)
      b.classList.toggle('active', selected)
      b.setAttribute('aria-pressed', String(selected))
    }
  }
  help() {
    this.panel(
      'help',
      `${ctl('dismiss', 'close', '关闭')}${title('飞行手册', 'FLIGHT MANUAL', 'help')}
   <div class="guide">
    <div class="manual">
     <p><b>自动开火</b>　对准敌机，躲开红色、粉色和橙色的敌弹。只有机身中央的<span class="aqua">青色亮点</span>会中弹。</p>
     <p><b>雷暴</b>　清除弹幕和预警，对全屏敌机造成伤害，获得短暂无敌。休闲模式剩 2 格装甲或更少时会自动消耗雷暴挡伤。</p>
     <p><b>雷电超载</b>　击落敌机或擦弹来充能。能量满后强化火力 5 秒，连锁闪电最多同时命中三架敌机。</p>
     <p><b>首领战</b>　打掉两侧副炮可减少弹幕，瞄准核心伤害更高。每关结束后可选一项改装。</p>
    </div>
    <div class="commands">
     <div>移动 ${kbd('WASD / 方向键')}</div><div>鼠标移动 ${kbd('按住左键拖动')}</div>
     <div>低速瞄准 ${kbd('长按 Shift')}</div><div>雷暴 ${kbd('空格 / 右键')}</div>
     <div>暂停 ${kbd('Esc / P')}</div><div>全屏 · 音效 ${kbd('F · M')}</div>
     <div>触屏 <b>滑动操控，点按雷暴</b></div>
    </div>
   </div>
   <div class="supplies">${Object.values(PICK)
     .map((d) => `<span><b style="--swatch:${d.color}">${d.label}</b>${d.name}</span>`)
     .join('')}</div>
   <p class="note">靠近道具自动吸取，飞到战场上方可收回所有补给。<br>每关一艘金色运输艇。拾取星章可以清弹、充能并获得额外分数。</p>
   ${btn('dismiss', '知道了', 'sun')}`
    )
  }
  paused(g, saved) {
    const r = g.run
    this.panel(
      'pause',
      `${title('作战暂停', pad(r.stage + 1) + '　/　' + g.spec.name, 'pause')}
   <div class="pauseInfo">${sprite(r.jet, 170)}<div><h3>${g.jet.name} · ${g.jet.gun}</h3><p>${g.jet.desc}</p></div></div>
   ${r.mods.length ? `<div class="modList">${r.mods.map((k) => `<span title="${UP[k].desc}">${icon(UP[k].icon)}${UP[k].name}</span>`).join('')}</div>` : ''}
   <div class="barActions">${soundBtn(this.o)}${fullBtn()}${ctl('help', 'help', '操作指南')}<button data-act="shake" class="toggle">震屏 <b>${this.o.shake ? '开' : '关'}</b></button></div>
   ${btn('resume', '继续作战', 'sun', 'play')}
   <div class="pairs">${btn('retry', '重试本关', 'secondary', 'replay')}${btn('home', '返回机库', 'secondary', 'home')}</div>
   <p class="note">${g.training ? '练习模式不影响闯关存档。' : saved ? '已保存至本关开头，返回机库后可继续。' : '当前浏览器无法存档，请勿关闭页面。'}</p>`
    )
  }
  confirm(retry) {
    this.panel(
      retry ? 'retry' : 'reset',
      `${title(retry ? '重试本关？' : '开始新游戏？', retry ? 'RETRY' : 'NEW FLIGHT', 'replay')}
  <p>${retry ? '本关成绩将重置，保留前几关的改装和积分。' : '开始新航线会覆盖上次的进度，最高分会保留。'}</p>
  <div class="pairs">${btn('dismiss', '取消', 'secondary')}${btn(retry ? 'again' : 'fresh', retry ? '重试' : '开始', 'sun')}</div>`
    )
  }
  upgrade(run, q, picked) {
    const n = run.stage,
      ids = offer(n, run.mods)
    this.panel(
      'upgrade',
      `<div class="brief">${icon('check')}第 ${n + 1} 关通过　·　${STAGES[n].name}</div>
  <h2>${STAGES[n].boss} 已击破</h2>
  <div class="results">${stat('本关得分', '+' + q.points)}${stat('击落', q.kills)}${stat('最高连击', q.chain)}${stat('受击', q.hits)}</div>
  ${insignia(run, false)}
  <div class="caption"><b>选择一项改装</b><span>下关补给　装甲 +1　雷暴 +1</span></div>
  <div class="modules">${ids
    .map((id, i) => {
      let item = UP[id]
      return `<button data-act="mod" data-id="${i}" aria-pressed="${picked === i}" class="mod ${picked === i ? 'active' : ''}" style="--accent:${item.color}"><em>${i + 1}</em>${icon(item.icon)}<strong>${item.name}</strong><span>${item.desc}</span></button>`
    })
    .join(
      ''
    )}</div><div class="pairs">${btn('home', '返回机库', 'secondary', 'home')}${btn('next', '出击 · ' + STAGES[n + 1].name, 'sun', 'go')}</div>`
    )
  }
  result(g, won, newBest) {
    const r = g.run,
      n = r.stage
    const rank = !won ? '' : r.retries > 0 ? 'B' : r.hit <= 4 ? 'S' : r.hit < 19 ? 'A' : 'B'
    this.panel(
      won ? 'win' : 'lose',
      `${title(g.training ? (won ? '练习成功' : '练习未通过') : won ? '胜利 · 航线贯通' : '战机坠毁', won ? 'MISSION COMPLETE' : 'MISSION FAILED', won ? 'cup' : 'wing')}
   <div class="resultLead">${sprite(r.jet, 200)}
     <div><small>${MODES[r.mode].name}　·　${FIGHTERS[r.jet].name}　·　${won && !g.training ? '5 / 5 关' : '第 ' + (n + 1) + ' 关'}</small>
     <b>${num(r.score)}</b><span>${newBest ? '刷新最高分！' : '累计得分'}</span></div>
     ${won ? `<i>${rank}</i>` : ''}</div>
   <div class="results">${stat('击落敌机', r.kills)}${stat('擦弹', r.graze)}${stat('最高连击', r.combo)}${stat('飞行时间', clock(r.seconds))}</div>
   ${g.training === '首领练习' ? '' : insignia(r, g.training)}
   <p>${won ? (g.training ? g.spec.boss + ' 已击破。用时 ' + clock(r.seconds) + '，受击 ' + r.hit + ' 次。' : '烬日天凰已被击落。风暴消散，五段航线全部恢复通航。') : g.boss ? g.spec.tip : '敌弹快要撞到机身中央时，用雷暴清场。'}</p>
   <div class="pairs">${g.training ? btn('practice', '选择关卡', 'secondary', 'route') : btn('home', '返回机库', 'secondary', 'home')}${btn(won && !g.training ? 'fresh' : 'again', g.training ? '再练一次' : won ? '再来一局' : '重试本关', 'sun', 'replay')}</div>
  `
    )
    if (won && !g.training) this.modal.classList.add('homecoming')
  }
}

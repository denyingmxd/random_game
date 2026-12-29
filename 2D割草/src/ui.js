import { ROLES, ID_LIST, ITEMS, SKILLS, stats, BOSSES, TIPS, ZONES, zoneOf, fmtTime } from './data.js'
import { canBuy, sellValue, priceOf, rerollCost, MEAL_COST, exchangePlan } from './run.js'
import { icon as I } from './icons.js'

const touch = () => window.matchMedia('(pointer:coarse)').matches
const bossTip = { 5: '横向躲开冲锋', 10: '从弹幕间隙穿过', 15: '离开紫色毒池', 20: '绕开树根和冲锋' }
const roleIndex = (key) => ID_LIST.indexOf(key)
const portrait = (role, cls = '') =>
  `<span class="portrait face${roleIndex(role)} ${cls}" aria-hidden="true"></span>`
export const button = (act, body, cls = '', tip = '', attr = '') =>
  `<button type="button" class="btn ${cls}" data-act="${act}" ${tip ? 'data-tip="' + tip + '"' : ''} ${attr}>${body}</button>`
const tool = (act, key, title) => button(act, I(key), 'tool', title, `aria-label="${title}"`)
const keys = (t) => `<kbd>${t}</kbd>`
const price = (n) => `<b class="money">${I('coin')}${n}</b>`
const name = (r) => ROLES[r].name
const tools = (opt, home = false) =>
  `<div class="tools">${home ? tool('help', 'help', '玩法说明  H') : ''}${tool('sound', opt.muted ? 'mute' : 'sound', opt.muted ? '开启音效  M' : '关闭音效  M')}${tool('fullscreen', 'full', '切换全屏  F')}</div>`
const stars = (n) =>
  `<span class="stars" aria-label="${n}星">${Array.from({ length: n }, () => I('star')).join('')}</span>`
export function home(role, opt, save, record) {
  const best = record.wins
    ? '已通关 ' + record.wins + ' 次'
    : record.best
      ? '最佳进度  ' + record.best + ' / 20'
      : '挑战 20 关'
  return `<div class="homeTop"><div class="record">${I('trophy')}<strong>${best}</strong></div>${tools(opt, true)}</div>
 <div class="logo" aria-label="2D割草 果园守卫战">
  <div class="title"><span data-t="2D">2D</span><span data-t="割草">割草</span><i>${I('crownleaf')}</i></div>
  <div class="sub"><span>${I('star')}果园守卫战${I('star')}</span></div>
 </div>
 <div class="characters" role="group" aria-label="选择职业">${ID_LIST.map((id, i) => {
   const b = ROLES[id]
   return `<button type="button" data-act="select" data-id="${id}" class="char ${id} ${id === role ? 'chosen' : ''}" aria-pressed="${id === role}" aria-label="选择${b.name}">
 <div class="art">
  <div class="rays"></div><i class="glisten g1">✦</i><i class="glisten g2">✧</i><i class="glisten g3">✦</i>
  <span class="ground"></span>${portrait(id)}
 </div>
 <div class="charFoot">
  <div class="roleName"><span class="job">${I(b.icon)}${b.name}</span><span class="tag">${b.tag}</span></div>
  <p>${b.desc}</p>
  <div class="essence">${I('heart')}${b.hp}<i></i>${I('target')}${b.range}<i></i>${I('zap')}${b.move}</div>
 </div>
 <span class="chosenBadge">${I('check')}</span>
 </button>`
 }).join('')}</div>
 <div class="launch ${save ? 'withSave' : ''}">
 ${save ? button('continue', I('play') + '<span>继续冒险<small>' + name(save.role) + ' · 第 ' + save.wave + ' 关' + (save.shop ? '营地' : '') + '</small></span>', 'big gold primary') : ''}
 ${button('start', I(save ? 'refresh' : 'play') + (save ? '新局 · ' + name(role) : '开始冒险'), save ? 'fresh' : 'big gold primary')}
 </div>
 <div class="homeGuide">${touch() ? '轻触或按住地面移动' : keys('WASD') + ' 或点击移动'} <i></i> 自动攻击 <i></i> 每 5 关挑战首领</div>`
}
export function selectCard(role) {
  const fresh = document.querySelector('.fresh')
  if (fresh) fresh.innerHTML = I('refresh') + '新局 · ' + name(role)
  document.querySelectorAll('.char').forEach((el) => {
    const on = el.dataset.id === role
    el.classList.toggle('chosen', on)
    el.setAttribute('aria-pressed', String(on))
  })
}
export function speedOptions(speed) {
  return [1, 2, 3]
    .map((n) =>
      button(
        'speed',
        n + '×',
        'speed ' + (speed === n ? 'on' : ''),
        '战斗速度 ×' + n + '　数字键 ' + n,
        'data-id="' + n + '" aria-pressed="' + (speed === n) + '"'
      )
    )
    .join('')
}
// 预览用和战斗同一套数值公式，避免百分比叠加或四舍五入时误导玩家。
const percent = (x) => Math.round(100 * x) + '%'
const secs = (x) => x.toFixed(2) + ' 秒'
const projected = [
  ['dmg', '攻击', String],
  ['cd', '每秒攻击', (x) => (1 / x).toFixed(2)],
  ['hp', '生命上限', String],
  ['range', '射程', String],
  ['blast', '爆炸半径', Math.round],
  ['crit', '暴击率', percent],
  ['def', '护甲', String],
  ['resist', '减伤', percent],
  ['regen', '每 5 秒恢复', percent],
  ['steal', '吸血', (x) => Number((x * 100).toFixed(1)) + '%'],
  ['speed', '移动速度', String],
  ['dodge', '闪避率', percent],
  ['ult', '大招冷却', secs],
  ['dash', '冲刺冷却', secs],
  ['bees', '蜂群数量', String],
  ['stars', '环星数量', String],
]
function statLines(r, fresh) {
  const old = stats(r)
  const lines = []
  for (const [k, n, fmt] of projected) {
    if (k === 'blast' && r.role !== 'orb') continue
    if (fmt(old[k]) !== fmt(fresh[k])) lines.push(n + '　' + fmt(old[k]) + ' → ' + fmt(fresh[k]))
  }
  return lines
}
function extraEffect(id, rank, fresh) {
  const extras = {
    storm: '闪电最多弹射 ' + (1 + rank * 2) + ' 个目标',
    rocket: '每 4 秒落下 ' + rank + ' 颗陨石',
    frost: '冻结半径 ' + (145 + 38 * rank),
    blaze: '附加灼伤 ' + 30 * rank + '%',
    cactus: '反击强度 ' + Math.round(fresh.potency * 1.15 * rank),
    trap: '陷阱伤害 ' + Math.round(fresh.potency * 2.1 * rank),
    drain: '每 8 次击杀回复 ' + 4 * rank + ' 点生命',
    fury: '对首领伤害 +' + 28 * rank + '%',
    edge: '剑气伤害 ' + Math.round(fresh.dmg * 0.58 * rank),
    ranger: '每轮额外射出 ' + rank + ' 支箭',
    double: '回响伤害为普攻的 ' + 45 * rank + '%',
    pin: '额外穿透 ' + rank + ' 个敌人',
    mine: '爆炸伤害 ' + Math.round(fresh.potency * 1.55 * rank) + ' · 范围 ' + (98 + 13 * rank),
    mint: '每关额外获得 ' + 8 * rank + ' 金币',
    fang: '每秒恢复上限 ' + 2 * rank + ' 点',
  }
  return extras[id]
}
export function skillLine(id, n, s) {
  const effects = {
    orbit: n + ' 颗星环绕攻击，每颗造成 ' + Math.round(s.potency * 0.82) + ' 点伤害',
    friend: n + ' 只蜜蜂助战，每次造成 ' + Math.round(s.potency * 0.58) + ' 点伤害',
    strong: '基础攻击加成 +' + 18 * n + '%',
    fast: '攻击速度 +' + 17 * n + '%',
    crit: '暴击率 +' + 9 * n + '%，暴击造成双倍伤害',
    heart: '生命上限 +' + 24 * n,
    regen: '每 5 秒回复最大生命的 ' + 3 * n + '%',
    swift: '移动速度 +' + 9 * n + '% · 闪避率 +' + 4 * n + '%',
    haste: '职业大招冷却缩短 ' + 13 * n + '%',
    fort: '横扫范围 +' + 12 * n + '% · 护甲 +' + 8 * n,
    nova: '法球爆炸半径 +' + 18 * n + '% · 攻速 +' + 6 * n + '%',
    storm:
      '每 3 秒电击 ' + (1 + 2 * n) + ' 个目标，每次 ' + Math.round(s.potency * (0.75 + 0.45 * n)) + ' 点',
    frost: '每 6 秒冻结半径 ' + (145 + 38 * n) + ' 内的敌人',
    cactus: '受伤反击 ' + Math.round(s.potency * 1.15 * n) + ' 点 · 护甲 +' + n * 5,
    trap: '冲刺冷却缩短 ' + n * 12 + '% · 陷阱伤害 ' + Math.round(s.potency * 2.1 * n),
    pin: '穿透 ' + n + ' 个额外目标 · 攻击 +' + 8 * n + '%',
  }
  return effects[id] || extraEffect(id, n, s) || SKILLS[id][2]
}
export function preview(r, group, id) {
  const rank = (r[group][id] || 0) + 1
  const fresh = stats({ ...r, [group]: { ...r[group], [id]: rank } })
  const lines = statLines(r, fresh)
  const effect = extraEffect(id, rank, fresh)
  if (effect) lines.push(effect)
  return lines.join('｜')
}
const getSlot = (r, id, action = 'inspect') => {
  const item = ITEMS[id],
    count = r.gear[id]
  const hint =
    item[1] +
    '　' +
    count +
    ' 星｜每星　' +
    item[2] +
    (action === 'trade' ? '｜点击管理 · 售价 ' + sellValue(r, id) + ' 金币' : '')
  return button(
    action,
    I(item[0]) + stars(count),
    'slot item' + count,
    hint,
    'data-id="' + id + '" aria-label="' + item[1] + ' ' + count + ' 星"'
  )
}
function slots(r, action = 'inspect') {
  const ids = Object.keys(r.gear)
  return `<div class="slots">${Array.from({ length: 6 }, (_, i) => (ids[i] ? getSlot(r, ids[i], action) : '<span class="slot empty"></span>')).join('')}</div>`
}
export function fight(b, profile) {
  const r = b.run,
    w = r.wave,
    job = ROLES[r.role]
  const progress = Array.from(
    { length: 5 },
    (_, i) => '<i class="' + (i === (w - 1) % 5 ? 'now' : i < (w - 1) % 5 ? 'done' : '') + '"></i>'
  ).join('')
  return `<div class="hudWrap ${b.role}">
 <div class="healthPlate">
 <div class="head">${portrait(r.role)}<strong>Lv.<em id="level">${r.level}</em></strong></div>
 <div class="healthText"><b>${job.name}</b><span id="hpValue"></span></div>
 <div class="gauge health"><div id="health"></div></div>
 <div class="gauge xp"><div id="xp"></div></div>
 <span class="xpName" id="xpText"></span>
 </div>
 <div class="stagePlate">
 <div><b>第 ${w} 关</b><small> / 20</small><span class="stageName">${ZONES[zoneOf(w)]}</span></div>
 <div class="progress">${progress}<span id="remaining"></span></div>
 </div>
 <div class="hudRight">${price('<span id="gold"></span>')}<div id="speeds">${speedOptions(profile.speed)}</div>${tool('pause', 'pause', '暂停 / 查看装备  Esc')}</div>
 <div id="bossHud" hidden>${I('boss')}<span>${BOSSES[w] || ''}</span><span class="warningText">即将出现 · ${bossTip[w] || ''}</span><div class="gauge enemy"><div id="bossLife"></div></div><b id="bossNumber"></b><span class="barkTag">树皮减伤 70%</span></div>
 <div class="combatBottom">
  ${button('inspect', I('bag') + '<span>背包</span>', 'pack', '装备与属性  B')}
  ${slots(r)}
  <div class="chain" id="chain"></div>
  <div class="abilities">
  ${button('auto', profile.auto ? '自动大招' : '手动大招', 'mode ' + (profile.auto ? 'on' : ''), '切换自动 / 手动大招  T')}
  ${button('ult', `<i></i>${I(job.icon)}<strong id="ultCd"></strong><span>${keys('Q')} ${job.move}</span>`, 'skillButton special', job.move + '｜' + job.power + '｜按 Q 手动施放')}
  ${button('dash', '<i></i>' + I('dash') + '<strong id="dashCd"></strong><span>' + keys('空格') + ' 冲刺</span>', 'skillButton rush', '空格或右键冲刺 · 短暂无敌')}
  </div>
 </div>
 <div id="stageIntro">
 <b>${I(w % 5 === 0 ? 'boss' : 'leaf')} 第 ${w} 关　${BOSSES[w] || ZONES[zoneOf(w)]}</b>
 <span>${w === 1 ? (touch() ? '轻触地面移动，按住可跟随手指' : 'WASD 或点地移动，靠近怪物自动攻击') : w === 4 ? '红圈会长出地刺，离开后别急着折返' : w === 20 ? '顶住第一波攻势，击败荆棘树王！' : w % 5 === 0 ? '击败精英并清除小怪' : '清除所有怪物'}</span>
 </div>
 </div>`
}
export function makeHUD() {
  const names = [
    'hpValue',
    'health',
    'xp',
    'xpText',
    'remaining',
    'gold',
    'bossHud',
    'bossLife',
    'bossNumber',
    'ultCd',
    'dashCd',
    'chain',
    'stageIntro',
  ]
  return Object.fromEntries(names.map((id) => [id, document.getElementById(id)]))
}
function change(node, s) {
  s = String(s)
  if (node.textContent !== s) node.textContent = s
}
function cooldown(el, now, full) {
  const on = now > 0,
    text = on ? (now >= 1 ? Math.ceil(now) : now.toFixed(1)) : ''
  el.parentElement.style.setProperty('--cool', ((now / full) * 100).toFixed(1) + '%')
  if (el.dataset.time === String(text)) return
  el.dataset.time = text
  el.parentElement.classList.toggle('waiting', on)

  change(el, text)
}
export function updateHUD(h, b) {
  const { p, S, run: r } = b
  const hp = p.hp / S.hp
  h.hpValue.closest('.healthPlate').classList.toggle('ghostHUD', p.y < 155 && p.x < 340)
  h.remaining.closest('.stagePlate').classList.toggle('ghostHUD', p.y < 137 && Math.abs(p.x - 640) < 206)
  h.bossHud.classList.toggle('ghostHUD', p.y < 170 && Math.abs(p.x - 640) < 218)
  h.gold.closest('.hudRight').classList.toggle('ghostHUD', p.y < 144 && p.x > 890)
  change(h.hpValue, p.hp + ' / ' + S.hp)
  h.health.style.width = hp * 100 + '%'
  h.health.parentElement.classList.toggle('low', hp <= 0.28)
  h.xp.style.width = (r.level === 20 ? 100 : (100 * b.ko) / b.count) + '%'
  change(h.xpText, r.level === 20 ? 'MAX' : '经验 ' + Math.floor((100 * b.ko) / b.count) + '%')
  change(h.gold, r.coins)
  change(
    h.remaining,
    b.wave === 20
      ? b.t < b.bossTime
        ? '树王倒计时 ' + Math.ceil(b.bossTime - b.t) + 's'
        : '击败树王'
      : '剩余 ' + (b.count - b.ko)
  )
  const e = b.boss
  const arriving = !e && b.portals.some((o) => o.elite)
  h.bossHud.hidden = !arriving && (!e || e.hp <= 0)
  h.bossHud.classList.toggle('incoming', arriving)
  if (e && e.hp > 0) {
    h.bossLife.style.width = (100 * e.hp) / e.maxhp + '%'
    h.bossHud.classList.toggle('rage', !!e.phase)
    h.bossHud.classList.toggle('bark', e.barkUntil > b.t)
    change(h.bossNumber, Math.ceil((100 * e.hp) / e.maxhp) + '%')
  }
  cooldown(h.ultCd, b.ultCd, S.ult)
  cooldown(h.dashCd, b.dashCd, S.dash)
  const show = b.chain >= 5 && b.comboTime > 0
  h.chain.classList.toggle('visible', show)
  if (show) change(h.chain, b.chain + ' 连击！')
  h.stageIntro.style.opacity = String(Math.min(1, Math.max(0, (1.95 - b.t) / 0.53)))
  h.stageIntro.hidden = b.t > 2
}
export function campPage(r) {
  const s = r.shop,
    n = r.wave + 1,
    ready = !!s.selection,
    v = stats(r)
  const head = `<div class="campTop">
 <div class="cleared">${I('trophy')}第 ${r.wave} 关通过 <i></i><span>${I('coin')}+${s.reward}</span><span>${I('heart')}+${s.healed}</span></div>
 <div class="flex">${price(r.coins)}${tool('inspect', 'bag', '查看背包  B')}${tool('home', 'home', '保存并返回选人')}</div></div>`
  const skill = `<div class="learnHead"><h2>${I('star')}升到 Lv.${r.level}</h2><span class="pill ${ready ? 'green' : ''}">${ready ? '已选 · ' + SKILLS[s.selection][1] : '免费选 1 项'}</span><span class="muted">${ready ? '可以购买装备，或直接出发' : touch() ? '轻触一张技能卡' : '按 1 / 2 / 3 快速选择'}</span></div>
 <div class="learnList">${s.choices
   .map((id, i) => {
     const [ic, name, desc] = SKILLS[id]
     const on = s.selection === id
     return button(
       'learn',
       `<span class="learnIcon">${I(ic)}</span><div><h3>${name}<em>${(r.skills[id] || 0) + (on ? 0 : 1)} 阶</em></h3><p>${desc}</p></div><aside>${ready ? (on ? I('check') : '') : keys(i + 1)}</aside>`,
       'learn ' + (on ? 'picked' : ready ? 'skip' : ''),
       ready ? '' : preview(r, 'skills', id),
       'data-id="' + id + '" ' + (ready ? 'disabled' : '')
     )
   })
   .join('')}</div>`
  const shop = `<div class="shopHead"><h2>${I('shop')}松果商店</h2><span class="muted">同名装备自动升星，最高 3 星</span>
 <div class="shopActions">
 ${button('meal', I('potion') + (s.ate ? '已补给' : '回复 45%') + (s.ate ? '' : price(MEAL_COST)), 'small ' + (!ready || s.ate || r.hp === v.hp || r.coins < MEAL_COST ? 'off' : ''), '每次营地限买一次')}
 ${button('reroll', I('refresh') + '刷新 ' + price(rerollCost(r)), 'small ' + (!ready || r.coins < rerollCost(r) ? 'off' : ''), '替换全部商品，每次加 3 金币')}
 </div></div>
 <div class="goods">${s.stock
   .map((id, i) => {
     if (!id) return '<div class="sold">' + I('check') + '已售出</div>'
     const [ic, name, desc, , specific] = ITEMS[id],
       next = (r.gear[id] || 0) + 1,
       why = canBuy(r, i)
     const replace = why === '装备栏已满'
     const state =
       next > 1
         ? '升至 ' + next + ' 星'
         : specific
           ? r.wave === 1
             ? '首关特惠'
             : ROLES[r.role].name + '专属'
           : ''
     return button(
       'buy',
       `<span class="goodsArt">${I(ic)}</span><h3>${name}</h3><p>${desc}</p>
 <div class="buyBar">${replace ? '替换' : why && ready ? why : next > 1 ? '升星' : '购买'} ${price(priceOf(r, id))}</div>
 ${state ? '<span class="ribbon">' + state + '</span>' : ''}`,
       'goodsItem ' +
         (replace ? 'exchange ' : why ? 'locked ' : '') +
         (next > 1 ? 'upgrade' : specific ? 'classItem' : ''),
       replace ? '点击选择要换下的装备' : (why ? why + '｜' : '') + preview(r, 'gear', id),
       'data-id="' + i + '"'
     )
   })
   .join('')}</div>`
  const bottom = `<div class="equipment">
 <div class="equipInfo"><span>Lv.${r.level} ${ROLES[r.role].name}</span><span>${I('heart')}${r.hp} / ${v.hp}</span></div>
 ${slots(r, 'trade')}<span class="slotHint">装备 ${Object.keys(r.gear).length}/6<br>点击可出售</span>
 ${button('next', '<span>第 ' + n + ' 关<small>' + (BOSSES[n] ? '首领 · ' + BOSSES[n] : ZONES[zoneOf(n)]) + '</small></span>' + I('next'), 'next gold ' + (ready ? '' : 'disabled'), ready ? '出发  Enter' : '先选一项免费技能')}
 </div>`
  return `<div class="shade"></div><div class="campView ${r.role}">${head}<div class="campBoard">${skill}${shop}${bottom}</div></div>`
}

const cap = (s) => `<h2 class="modalTitle">${s}</h2>`
function close() {
  return tool('close', 'close', '关闭  Esc')
}
export function howTo() {
  const rows = [
    ['sword', '自动攻击', '移动到攻击范围内就会自动打怪。每关清场升 1 级，最高 20 级。'],
    ['star', '选择技能', '过关后免费三选一，同名技能最多 3 阶。职业大招默认自动施放。'],
    ['coin', '购买装备', '金币自动回收。营地有 6 个装备位，买同款会升星，点装备可出售。'],
    ['crown', '守住果园', '第 5、10、15 关有精英。避开红圈和冲锋路线，第 20 关击败树王即胜利。'],
  ]
  return `<div class="panel manual">${close()}${cap('冒险手册')}
 <div class="helpRows">${rows.map(([ic, a, d]) => '<div>' + I(ic) + '<strong>' + a + '</strong><span>' + d + '</span></div>').join('')}</div>
 <div class="touchKeys"><span>轻触目标位置移动，按住地面跟随手指。</span><span>右下角可以冲刺、释放大招或切换自动大招。</span><span>右上角切换倍速和暂停，左下角查看背包与属性。</span></div>
 <div class="keys">
 <span>${keys('WASD')} / 点地或按住左键移动</span><span>${keys('空格')} / 右键冲刺</span>
 <span>${keys('Q')} 大招　${keys('T')} 切换自动大招</span><span>${keys('1 / 2 / 3')} 战斗倍速</span>
 <span>${keys('Esc')} 暂停　${keys('B')} 背包　${keys('R')} 射程</span><span>${keys('F')} 全屏　${keys('M')} 音效</span></div>
 <p class="note">清场后自动保存。中途退出可从本关开头继续。${touch() ? '点装备可出售。' : '悬停技能或商品可预览属性。'}</p>
 ${button('close', '知道了', 'gold wide')}</div>`
}
export function pause(b, opt) {
  return `<div class="panel pause">
 ${cap(I('pause') + '已暂停')}<p>第 ${b.wave} 关 · ${ZONES[zoneOf(b.wave)]}　　Lv.${b.run.level} ${name(b.role)}</p>
 <div class="pauseOptions">
 ${[
   ['auto', '自动大招'],
   ['range', '显示射程'],
   ['numbers', '伤害数字'],
   ['shake', '受伤震动'],
 ]
   .map(([id, key]) =>
     button(
       'switch',
       key + '<i></i>',
       'switch ' + (opt[id] ? 'on' : ''),
       '',
       'data-id="' + id + '" aria-pressed="' + opt[id] + '"'
     )
   )
   .join('')}
 </div>
 <div class="pauseTools">${button('inspect', I('bag') + ' 背包 / 属性', 'small')}${tools(opt, true)}</div>
 ${button('close', I('play') + ' 继续战斗', 'gold wide')}
 <div class="pauseTools">${button('askRetry', I('refresh') + ' 重试本关', 'small')}${button('home', I('home') + ' 保存并返回', 'small')}</div>
 </div>`
}
export function bag(r, source, tradeAllowed) {
  const s = stats(r),
    base = ROLES[r.role]
  const list = [
    ['攻击', s.dmg],
    ['每秒攻击', (1 / s.cd).toFixed(2)],
    ['攻击范围', s.range],
    ['移动速度', s.speed],
    ['伤害减免', percent(s.resist)],
    ['暴击率', Math.round(s.crit * 100) + '%'],
    ['闪避率', Math.round(s.dodge * 100) + '%'],
    ['冲刺冷却', s.dash.toFixed(1) + ' 秒'],
  ]
  return `<div class="panel stats ${r.role}">${close()}
 <div class="summary">${portrait(r.role)}<div><h2>Lv.${r.level}　${base.name}</h2>
 <span>${I('heart')} ${r.hp} / ${s.hp}　${price(r.coins)}</span></div>
 <div class="ultimate">${I(base.icon)}<div><strong>${base.move} · ${s.ult.toFixed(1)} 秒</strong><small>${base.power}</small></div></div>
 </div>
 <div class="specs">${list.map(([key, v]) => '<div>' + key + '<b>' + v + '</b></div>').join('')}</div>
 <div class="inventory">
 <div><h3>${I('bag')}已装备 · ${Object.keys(r.gear).length}/6</h3><div class="invList">
 ${
   Object.entries(r.gear)
     .map(([id, v]) =>
       button(
         'trade',
         I(ITEMS[id][0]) +
           '<div><b>' +
           ITEMS[id][1] +
           ' ' +
           stars(v) +
           '</b><small>每星 ' +
           ITEMS[id][2] +
           '</small></div>',
         'invRow',
         tradeAllowed ? '点击出售' : '营地选完技能后可出售',
         'data-id="' + id + '"'
       )
     )
     .join('') || '<p>在营地购买装备后<br>会自动穿戴到这里</p>'
 }
 </div></div>
 <div><h3>${I('zap')}已学技能 · ${Object.keys(r.skills).length}${Object.keys(r.skills).length > 6 ? '<small>' + (touch() ? '滑动查看' : '滚动查看') + ' ↓</small>' : ''}</h3><div class="invList" tabindex="0" aria-label="已学技能列表">
 ${
   Object.entries(r.skills)
     .map(
       ([id, v]) =>
         '<div class="invRow">' +
         I(SKILLS[id][0]) +
         '<div><b>' +
         SKILLS[id][1] +
         ' · ' +
         v +
         ' 阶</b><small>' +
         skillLine(id, v, s) +
         '</small></div></div>'
     )
     .join('') || '<p>打完第一关<br>就能解锁技能</p>'
 }
 </div></div>
 </div>
 ${button('close', source === 'fight' ? '返回战斗' : source === 'pause' ? '返回暂停菜单' : '返回', 'gold wide')}</div>`
}
export function confirmBox(title, body, action, label, id = '') {
  return `<div class="panel question">${cap(title)}<p>${body}</p><div class="flex">${button('close', '取消', 'wide')}${button(action, label, 'gold wide', '', 'data-id="' + id + '"')}</div></div>`
}
export function trades(r, index) {
  const item = r.shop.stock[index],
    title = ITEMS[item][1],
    cost = priceOf(r, item)
  const buttons = Object.entries(r.gear)
    .map(([id, tier]) => {
      const plan = exchangePlan(r, index, id)
      const enough = !!plan.after
      const hint = enough
        ? statLines(r, stats(plan.after)).join('｜')
        : '还差 ' + (cost - plan.gain - r.coins) + ' 金币'
      return button(
        'pickSwap',
        `${I(ITEMS[id][0])}<div><strong>${ITEMS[id][1]}${stars(tier)}</strong><small>${enough ? '售出得 ' + plan.gain + ' 金币' : hint}</small></div>`,
        'swapItem ' + (enough ? '' : 'noMoney'),
        hint,
        'data-id="' + id + '" ' + (enough ? '' : 'disabled')
      )
    })
    .join('')
  return `<div class="panel swapBox">${close()}${cap('选择换下的装备')}
 <div class="swapGoal">${I(ITEMS[item][0])}<div><b>换入 · ${title}</b><small>${ITEMS[item][2]}</small></div>${price(cost)}</div>
 <p>会卖出选中的整件装备，用所得抵扣价格。</p>
 <div class="swapGrid">${buttons}</div><div class="pauseTools">已有 ${price(r.coins)} ${button('close', '取消', 'wide')}</div></div>`
}
export function swapConfirm(r, index, id) {
  const plan = exchangePlan(r, index, id)
  const wanted = r.shop.stock[index]
  const lines = statLines(r, stats(plan.after))
  return `<div class="panel swapBox">${cap('确认替换')}
 <div class="exchangeView"><span>${I(ITEMS[id][0])} ${ITEMS[id][1]} · ${r.gear[id]} 星</span>${I('next')}<span>${I(ITEMS[wanted][0])} ${ITEMS[wanted][1]} · 1 星</span></div>
 <p>卖出获得 ${plan.gain} 金币，买入花费 ${plan.cost} 金币</p>
 <div class="diff"><b>剩余金币　${r.coins} → ${plan.after.coins}</b>${lines.map((x) => '<span>' + x + '</span>').join('')}</div>
 <div class="pauseTools">${button('close', '返回', 'wide')}${button('swap', '确认替换', 'wide gold', '', 'data-id="' + id + '"')}</div></div>`
}
export function saleBox(r, id) {
  const [ic, n, d] = ITEMS[id]
  return confirmBox(
    I(ic) + '出售' + n,
    '将整件 ' + r.gear[id] + ' 星装备换成 ' + sellValue(r, id) + ' 枚金币。<br>每星属性　' + d,
    'sell',
    '确认出售',
    id
  )
}
function confetti() {
  const colors = ['#ffd649', '#82d34e', '#ff7956', '#fbc3fb', '#64deee', '#ffeba2']
  return (
    '<div class="confetti">' +
    Array.from({ length: 50 }, (_, i) => {
      const x = (i * 73.43) % 100,
        d = 2.99 + (i % 7) * 0.42,
        y = -((i * 3.62) % 6.18),
        v = (((i * 9) % 21) - 10) * 6
      return (
        '<i style="left:' +
        x.toFixed(1) +
        '%;--speed:' +
        d.toFixed(2) +
        's;--delay:' +
        y.toFixed(2) +
        's;--drift:' +
        v +
        'px;background:' +
        colors[i % 6] +
        '"></i>'
      )
    }).join('') +
    '</div>'
  )
}
export function outcome(b) {
  const r = b.run,
    win = b.state === 'victory'
  const records = [
    ['boss', '击败怪物', r.kills],
    ['star', '最终等级', r.level],
    ['crown', '击败首领', r.elite + ' / 4'],
    ['hour', '战斗用时', fmtTime(r.time)],
  ]
  const caption = win ? '荆棘树王倒下，果园又迎来了丰收！' : TIPS[(r.wave + 1) % TIPS.length]
  return `<div class="shade endShade"></div>${win ? confetti() : ''}<div class="panel outcome ${win ? 'win' : 'loss'} ${r.role}">
 <div class="medal">${I(win ? 'trophy' : 'heart')}</div>
 <h1>${win ? '守卫成功！' : '挑战失败'}</h1>
 <div class="outHero">${portrait(r.role)}<div>
 <h2>${win ? '通关 20 / 20' : '第 ' + r.wave + ' 关 · ' + ZONES[zoneOf(r.wave)]}</h2>
 <p>${caption}</p><div class="roleSummary" title="战斗累计伤害与获得的金币">${I(ROLES[r.role].icon)} ${name(r.role)} · 总伤害 ${r.damage.toLocaleString('zh-CN')}　${price(r.earned)}</div>
 </div></div>
 <div class="numbers">${records.map(([ic, key, v]) => '<div>' + I(ic) + '<span>' + key + '</span><b>' + v + '</b></div>').join('')}</div>
 <div class="endGear">${slots(r)}${button('inspect', I('bag') + '查看搭配', 'small')}</div>
 <div class="endActions">${button('home', I('home') + '选择职业', 'wide')}${button(win ? 'new' : 'retry', I('refresh') + (win ? '再来一局' : '重试本关'), 'wide gold')}</div>
 </div>`
}

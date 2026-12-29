import { W, H, FIELD, ROLES, ID_LIST, ITEMS, zoneOf, clamp } from './data.js'
import {
  SAVE_KEY,
  PROFILE_KEY,
  copy,
  createRun,
  validateRun,
  learn,
  canBuy,
  purchase,
  reroll,
  meal,
  proceed,
  sell,
  sellValue,
  exchange,
} from './run.js'
import { Battle, STEP } from './battle.js'
import { installIcons, icon } from './icons.js'
import { paint, ambience } from './render.js'
import { prepare } from './sprites.js'
import { Feedback } from './sound.js'
import * as ui from './ui.js'

const $ = (id) => document.getElementById(id)
const game = $('game'),
  surface = $('surface'),
  content = $('content'),
  popup = $('popup'),
  finish = $('finish'),
  hint = $('tip')
const defaults = {
  role: 'blade',
  auto: true,
  speed: 1,
  muted: false,
  range: false,
  shake: true,
  numbers: true,
  wins: 0,
  best: 0,
}
let storageOK = true
function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null')
  } catch {
    storageOK = false
    return null
  }
}
function write(key, data) {
  try {
    if (data === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(data))
  } catch {
    if (storageOK) notice('浏览器没有开放存档，本次游戏可正常游玩')
    storageOK = false
  }
}
const stored = read(PROFILE_KEY)
const opt = { ...defaults }
if (stored) {
  for (const key of ['auto', 'muted', 'range', 'shake', 'numbers'])
    if (typeof stored[key] === 'boolean') opt[key] = stored[key]
  if ([1, 2, 3].includes(stored.speed)) opt.speed = stored.speed
  if (ID_LIST.includes(stored.role)) opt.role = stored.role
  for (const key of ['wins', 'best'])
    if (Number.isSafeInteger(stored[key]) && stored[key] >= 0) opt[key] = stored[key]
}
const mixer = new Feedback(opt)
function profile() {
  write(PROFILE_KEY, opt)
}
let saved = read(SAVE_KEY)
try {
  if (!validateRun(saved)) saved = null
} catch {
  saved = null
}
function save(run) {
  saved = run ? copy(run) : null
  write(SAVE_KEY, saved)
}
let mode = 'home',
  role = opt.role,
  b = null,
  r = null,
  hud = null,
  scale = 1,
  paused = [],
  noticeTimer = 0
let clock = 0,
  acc = 0,
  last = 0,
  ending = 0,
  selected = null,
  held = null,
  stopFrames = false
const down = new Set(),
  motion = matchMedia('(prefers-reduced-motion: reduce)')
function notice(text) {
  $('notice').textContent = text
  $('notice').classList.add('show')
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => $('notice').classList.remove('show'), 1580)
}
function resize() {
  scale = Math.min(innerWidth / W, innerHeight / H)
  $('box').style.width = W * scale + 'px'
  $('box').style.height = H * scale + 'px'
  game.style.transform = 'scale(' + scale + ')'
  const pixel = clamp(scale * devicePixelRatio, 1, 1.8)
  const w = Math.round(W * pixel),
    h = Math.round(H * pixel)
  if (w !== surface.width || h !== surface.height) {
    surface.width = w
    surface.height = h
    draw()
  }
}
function clearKeys() {
  down.clear()
  held = null
  if (b) {
    b.command.x = b.command.y = 0
    b.command.point = null
  }
}
function hideTip() {
  selected = null
  hint.hidden = true
}
function locateTip() {
  if (!selected || !selected.isConnected || hint.hidden) return
  const v = $('box').getBoundingClientRect()
  const r = selected.getBoundingClientRect()
  const x = (r.left + r.width / 2 - v.left) / scale
  const y = (r.top - v.top) / scale
  hint.style.left = clamp(x - hint.offsetWidth / 2, 9, W - hint.offsetWidth - 9) + 'px'
  hint.style.top =
    (y > hint.offsetHeight + 21 ? y - hint.offsetHeight - 10 : y + r.height / scale + 12) + 'px'
}
game.addEventListener('pointerover', (e) => {
  if (e.pointerType === 'touch') return
  const el = e.target.closest('[data-tip]')
  if (!el || el === selected) return
  selected = el
  hint.replaceChildren()
  el.dataset.tip.split('｜').forEach((s, i) => {
    if (i) hint.append(document.createElement('br'))
    hint.append(s)
  })
  hint.hidden = false
  locateTip()
})
game.addEventListener('pointerout', (e) => {
  if (selected && e.target === selected) hideTip()
})
function clearView() {
  clearKeys()
  hideTip()
  paused = []
  popup.hidden = true
  popup.innerHTML = ''
  content.inert = false
  finish.hidden = true
  ending = 0
  acc = 0
  $('notice').classList.remove('show')
}
function setView(kind, body) {
  clearView()
  mode = kind
  game.className = kind
  content.innerHTML = body
  if (r && r.wave) game.style.setProperty('--field', 'var(--field' + zoneOf(r.wave) + ')')
}
function showHome() {
  clearKeys()
  b = r = hud = null
  setView('home', ui.home(role, opt, saved, opt))
  draw()
}
function chooseRole(id) {
  if (!ID_LIST.includes(id)) return
  role = opt.role = id
  ui.selectCard(role)
  profile()
}
function begin(run) {
  r = copy(run)
  role = opt.role = r.role
  profile()
  b = new Battle(r, { sound: (id) => mixer.cue(id) })
  b.command.auto = opt.auto
  b.command.range = opt.range
  setView('fight', ui.fight(b, opt))
  hud = ui.makeHUD()
  prepare(b)
  save(r)
  draw()
}
function redrawCamp() {
  hideTip()
  content.innerHTML = ui.campPage(r)
  save(r)
}
function showCamp(run) {
  r = copy(run)
  role = opt.role = r.role
  b = hud = null
  setView('camp', ui.campPage(r))
  save(r)
  profile()
  draw()
}
function resumeSave() {
  if (!saved) return
  if (saved.shop) showCamp(saved)
  else begin(saved)
}
function settle() {
  if (!b || b.state === 'fight' || ending) return
  clearKeys()
  hideTip()
  opt.best = Math.max(opt.best, b.state === 'defeat' ? b.wave - 1 : b.wave)
  if (b.state === 'victory') {
    opt.wins++
    save(null)
  }
  if (b.state === 'camp') save(b.run)
  profile()
  ending = b.state === 'victory' ? 1.13 : 0.66
  const text = { camp: '关卡通过！', victory: '树王已击败！', defeat: '挑战失败' }[b.state]
  finish.innerHTML =
    '<div class="finishBadge">' + icon(b.state === 'defeat' ? 'heart' : 'trophy') + text + '</div>'
  finish.hidden = false
  content.inert = true
}
function finalize() {
  ending = 0
  if (b.state === 'camp') {
    showCamp(b.run)
    return
  }
  r = b.run
  setView(b.state, ui.outcome(b))
  draw()
}
function active() {
  return mode === 'fight' && b?.state === 'fight' && !paused.length && !ending
}
function currentRun() {
  return mode === 'fight' ? { ...b.run, hp: b.p.hp } : r
}
function renderDialog() {
  hideTip()
  const dialog = paused.at(-1)
  popup.hidden = !dialog
  content.inert = !!dialog
  if (!dialog) {
    popup.innerHTML = ''
    acc = 0
    return
  }
  const { type, id } = dialog
  const list = {
    help: () => ui.howTo(),
    pause: () => ui.pause(b, opt),
    inspect: () =>
      ui.bag(
        currentRun(),
        paused.at(-2)?.type === 'pause' ? 'pause' : mode,
        mode === 'camp' && !!r.shop.selection
      ),
    askRetry: () =>
      ui.confirmBox(
        '重试第 ' + r.wave + ' 关？',
        '回到本关开头，保留进场时的技能、装备和生命。',
        'retry',
        '重新挑战'
      ),
    fresh: () =>
      ui.confirmBox(
        '开始新的冒险？',
        '当前还有 ' +
          ROLES[saved.role].name +
          ' 的第 ' +
          saved.wave +
          ' 关进度。<br>开始新冒险会替换这份存档。',
        'new',
        '开始新局'
      ),
    sale: () => ui.saleBox(r, id),
    tradeGrid: () => ui.trades(r, id),
    swapCheck: () => ui.swapConfirm(r, paused.at(-2).id, id),
  }
  popup.innerHTML = list[type]()
  const panel = popup.querySelector('.panel')
  panel.setAttribute('role', 'dialog')
  panel.setAttribute('aria-modal', 'true')
  panel.setAttribute('aria-label', panel.querySelector('h2')?.textContent.trim() || '游戏菜单')
  panel.tabIndex = -1
  panel.focus({ preventScroll: true })
}
function open(type, id) {
  if (ending) return
  clearKeys()
  paused.push({ type, id })
  renderDialog()
}
function close() {
  paused.pop()
  renderDialog()
}
function redrawSettings() {
  if (mode === 'home') {
    content.innerHTML = ui.home(role, opt, saved, opt)
  } else if (mode === 'fight') {
    b.command.auto = opt.auto
    b.command.range = opt.range
    const m = content.querySelector('.mode')
    m.textContent = opt.auto ? '自动大招' : '手动大招'
    m.classList.toggle('on', opt.auto)
    $('speeds').innerHTML = ui.speedOptions(opt.speed)
  }
  if (paused.length) renderDialog()
  profile()
}
async function fullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else if (document.fullscreenEnabled) await document.documentElement.requestFullscreen()
    else notice('当前环境可使用 F11 切换全屏')
  } catch {
    notice('可按 F11 切换 Chrome 全屏')
  }
}
function speed(value) {
  if (!active() || ![1, 2, 3].includes(value)) return
  opt.speed = value
  redrawSettings()
}
function ult() {
  if (!active()) return
  if (!b.ult(true)) notice(b.ultCd > 0 ? '大招还在冷却' : '靠近怪物后再施放大招')
}
function action(act, id) {
  if (ending) return
  hideTip()
  if (act !== 'sound') {
    mixer.unlock()
    if (!['dash', 'ult', 'buy', 'sell', 'meal'].includes(act)) mixer.cue('click')
  }
  switch (act) {
    case 'select':
      chooseRole(id)
      break
    case 'start':
      if (saved) open('fresh')
      else begin(createRun(role))
      break
    case 'new':
      begin(createRun(role))
      break
    case 'continue':
      resumeSave()
      break
    case 'home':
      showHome()
      break
    case 'retry':
      if (saved) resumeSave()
      else begin(r)
      break
    case 'trade':
      if (mode !== 'camp') {
        notice('装备只能在营地出售')
        break
      }
      if (!r.shop.selection) {
        notice('先选择一项升级技能')
        break
      }
      if (r.gear[id]) open('sale', id)
      break
    case 'pickSwap':
      open('swapCheck', id)
      break
    case 'swap': {
      const idx = paused.at(-2)?.id
      const item = r.shop.stock[idx]
      if (exchange(r, idx, id)) {
        mixer.cue('buy')
        paused = []
        redrawCamp()
        renderDialog()
        notice('已装备 ' + ITEMS[item][1])
      } else notice('无法完成替换')
      break
    }
    case 'sell': {
      const gain = sellValue(r, id)
      if (sell(r, id)) {
        mixer.cue('buy')
        redrawCamp()
        close()
        notice('已出售 ' + ITEMS[id][1] + '　+' + gain + ' 金币')
      }
      break
    }
    case 'pause':
    case 'help':
    case 'inspect':
    case 'askRetry':
      open(act)
      break
    case 'close':
      close()
      break
    case 'fullscreen':
      fullscreen()
      break
    case 'switch':
      if (['auto', 'range', 'shake', 'numbers'].includes(id)) {
        opt[id] = !opt[id]
        redrawSettings()
      }
      break
    case 'sound':
      opt.muted = !opt.muted
      if (!opt.muted) {
        mixer.unlock()
        mixer.cue('click')
      }
      mixer.apply()
      redrawSettings()
      notice(opt.muted ? '音效已关闭' : '音效已开启')
      break
    case 'speed':
      speed(Number(id))
      break
    case 'auto':
      opt.auto = !opt.auto
      redrawSettings()
      break
    case 'dash':
      if (active()) b.dash()
      break
    case 'ult':
      ult()
      break
    case 'learn':
      if (learn(r, id)) {
        mixer.cue('ready')
        redrawCamp()
      }
      break
    case 'buy': {
      const i = Number(id),
        item = r.shop.stock[i],
        err = canBuy(r, i)
      if (err === '装备栏已满') {
        open('tradeGrid', i)
        break
      }
      if (err) {
        notice(err)
        break
      }
      if (purchase(r, i)) {
        mixer.cue('buy')
        redrawCamp()
        notice(ITEMS[item][1] + (r.gear[item] > 1 ? ' 升至 ' + r.gear[item] + ' 星' : ' 已装备'))
      }
      break
    }
    case 'reroll':
      if (reroll(r)) redrawCamp()
      else notice(!r.shop.selection ? '先选择一项升级技能' : '金币不足')
      break
    case 'meal':
      if (meal(r)) {
        mixer.cue('buy')
        redrawCamp()
        notice('已使用生命药水')
      } else
        notice(
          !r.shop.selection
            ? '先选择一项升级技能'
            : r.shop.ate
              ? '本次已补给'
              : r.coins < 9
                ? '金币不足'
                : '生命已满'
        )
      break
    case 'next':
      if (proceed(r)) begin(r)
      else notice('先选择一项免费技能')
      break
  }
}
game.addEventListener('click', (e) => {
  if (e.target === popup) {
    close()
    return
  }
  const button = e.target.closest('button')
  if (!button || button.disabled || !button.dataset.act) return
  if (paused.length && !popup.contains(button)) return
  if (e.detail > 0) button.blur()
  action(button.dataset.act, button.dataset.id)
})
function coords(e) {
  const rect = surface.getBoundingClientRect()
  return {
    x: clamp(((e.clientX - rect.left) * W) / rect.width, FIELD.x + 2, FIELD.right - 2),
    y: clamp(((e.clientY - rect.top) * H) / rect.height, FIELD.y + 2, FIELD.bottom - 2),
  }
}
surface.addEventListener('contextmenu', (e) => e.preventDefault())
surface.addEventListener('pointerdown', (e) => {
  if (!active()) return
  e.preventDefault()
  mixer.unlock()
  const point = coords(e)
  b.command.cursor = point
  if (e.button === 2) {
    if (!b.command.x && !b.command.y) {
      const old = b.command.point
      b.command.point = point
      b.dash()
      b.command.point = held !== null ? old : null
    } else b.dash()
    return
  }
  if (e.button !== 0) return
  b.command.point = point
  held = e.pointerId
  surface.setPointerCapture(e.pointerId)
})
surface.addEventListener('pointermove', (e) => {
  if (!active()) return
  b.command.cursor = coords(e)
  if (held === e.pointerId) b.command.point = b.command.cursor
})
for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
  surface.addEventListener(event, (e) => {
    if (held === e.pointerId) held = null
  })
const movement = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])
function syncMove() {
  if (!b) return
  const key = (a, b) => (down.has(a) || down.has(b) ? 1 : 0)
  b.command.x = key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft')
  b.command.y = key('KeyS', 'ArrowDown') - key('KeyW', 'ArrowUp')
  if (b.command.x || b.command.y) {
    b.command.point = null
    held = null
  }
}
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || ending) return
  const k = e.code
  if (active() && movement.has(k)) {
    e.preventDefault()
    down.add(k)
    syncMove()
    return
  }
  if (e.repeat) return
  if (k === 'KeyM') {
    action('sound')
    return
  }
  if (k === 'KeyF') {
    action('fullscreen')
    return
  }
  if (k === 'Escape' || k === 'KeyP') {
    if (paused.length) action('close')
    else if (active()) action('pause')
    else if (mode === 'camp') action('inspect')
    return
  }
  if (paused.length) {
    if (k === 'KeyB' && paused.at(-1).type === 'inspect') action('close')
    else if (k === 'KeyH' && paused.at(-1).type === 'help') action('close')
    return
  }
  if (document.activeElement?.tagName === 'BUTTON' && (k === 'Enter' || k === 'Space')) return
  if (k === 'KeyH') {
    action('help')
    return
  }
  if (k === 'KeyB' && mode !== 'home') {
    action('inspect')
    return
  }
  if (mode === 'home') {
    if (k === 'ArrowLeft' || k === 'KeyA' || k === 'ArrowRight' || k === 'KeyD') {
      e.preventDefault()
      const i = ID_LIST.indexOf(role)
      action('select', ID_LIST[(i + (k === 'KeyD' || k === 'ArrowRight' ? 1 : 2)) % 3])
    }
    if (k === 'Enter') {
      e.preventDefault()
      action(saved ? 'continue' : 'start')
    }
    return
  }
  const digit = /^(Digit|Numpad)[123]$/.test(k) ? Number(k.at(-1)) : 0
  if (mode === 'camp') {
    if (digit && !r.shop.selection) action('learn', r.shop.choices[digit - 1])
    else if (k === 'Enter') action('next')
    return
  }
  if (!active()) return
  if (digit) action('speed', digit)
  if (k === 'KeyT') action('auto')
  if (k === 'KeyR') {
    action('switch', 'range')
    notice(opt.range ? '显示攻击范围' : '已隐藏射程辅助')
  }
  if (k === 'Space') {
    e.preventDefault()
    action('dash')
  }
  if (k === 'KeyQ') action('ult')
})
window.addEventListener('keyup', (e) => {
  down.delete(e.code)
  syncMove()
})
function interrupt() {
  clearKeys()
  last = 0
  if (active()) open('pause')
}
window.addEventListener('blur', interrupt)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) interrupt()
  mixer.apply()
})
window.addEventListener('resize', resize)
document.addEventListener('fullscreenchange', resize)
function draw() {
  if (mode === 'fight' && hud) {
    paint(surface, b, opt)
    ui.updateHUD(hud, b)
  } else {
    const c = surface.getContext('2d')
    c.setTransform(surface.width / W, 0, 0, surface.height / H, 0, 0)
    c.clearRect(0, 0, W, H)
    if ((mode === 'home' || mode === 'victory') && !motion.matches) ambience(c, clock, 0, true)
  }
}
function tick(dt) {
  clock += dt
  if (ending > 0) {
    ending -= dt
    if (ending <= 0) finalize()
    else if (b.state !== 'defeat' && !motion.matches) {
      b.transient(dt)
      draw()
    }
    return
  }
  if (active()) {
    acc += Math.min(dt, 0.12) * opt.speed
    while (acc + 1e-9 >= STEP && b.state === 'fight') {
      b.step()
      acc -= STEP
    }
    if (b.state !== 'fight') settle()
    draw()
  } else if ((mode === 'home' || mode === 'victory') && !paused.length && !motion.matches) draw()
}
function frame(now) {
  if (!stopFrames && !document.hidden) tick(last ? Math.min(0.16, (now - last) / 1000) : 0)
  last = now
  requestAnimationFrame(frame)
}
installIcons()
resize()
showHome()
if (!storageOK) notice('本次存档仅保留在当前页面')
requestAnimationFrame(frame)
if (__DEV__) {
  window.__orchardTest = {
    get state() {
      return { mode, r, b, opt, saved, paused, ending, role }
    },
    step(seconds) {
      for (let i = 0; i < Math.round(seconds * 60); i++) tick(STEP)
    },
    skip(seconds) {
      for (let i = 0; i < Math.round(seconds * 60) && active(); i++) b.step()
      if (b.state !== 'fight' && !ending) settle()
      draw()
    },
    setManual(flag = true) {
      stopFrames = flag
    },
    render: draw,
    start: begin,
    camp: showCamp,
    createRun,
    action,
    finish() {
      if (b.state === 'fight') b.end(true)
      settle()
      finalize()
    },
    lose() {
      b.p.hp = 0
      b.end(false)
      settle()
      finalize()
    },
    refresh() {
      hideTip()
      draw()
    },
  }
}

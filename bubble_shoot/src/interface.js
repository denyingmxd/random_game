import { T, lights, clamp } from './art.js'
import { mapNames } from './layout.js'
import { levels, skills, upgradeText, quickLoad } from './match.js'
import { campaigns, readRecords, stageCount, tenths, raceTime, betterTime } from './campaigns.js'
import { toy } from './toys.js'
import { arsenal, displayGun } from './weapons.js'
import { displayPilot } from './pilot.js'
import { kits, unlocked, mastery, paint } from './paint.js'
function cloth(i) {
  const [a, b, c] = kits[i].swatch
  return '--one:' + a + ';--two:' + b + ';--three:' + c
}
import { trials, medalCount, bonusShield, bonusScore, trialText } from './expedition.js'
import { tricks, springDelay } from './springPower.js'
import { icon, icons } from './icons.js'

const postcards = __POSTCARDS__
export const $ = (id) => document.getElementById(id)
export const defaults = {
  muted: false,
  music: 42,
  sfx: 78,
  level: 1,
  quality: 1,
  sensitivity: 100,
  shake: 1,
  numbers: 1,
  lockMouse: 1,
  view: 0,
  weapon: 0,
  skin: 0,
  map: 0,
  best: 0,
}
const saveKey = 'island-blitz-prefs-v1'
// The three-map edition may still be open in another tab. It strips
// unfamiliar fields when saving, so preserve earned records separately.
const awardsKey = 'island-blitz-awards-v2'
function mergeAwards(settings, key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null')
    const other = readRecords(saved?.records)
    settings.records.forEach((record, i) => {
      record.best = Math.max(record.best, other[i].best)
      record.cleared |= other[i].cleared
      record.medals |= other[i].medals
      record.times = record.times.map((t, j) => betterTime(t, other[i].times[j]))
      record.passed = Math.max(record.passed, other[i].passed)
    })
    settings.best = Math.max(
      settings.best,
      Number.isSafeInteger(saved?.best) ? saved.best : 0,
      ...settings.records.map((r) => r.best)
    )
  } catch {}
}
export function load() {
  let out = { ...defaults },
    records
  try {
    const obj = JSON.parse(localStorage.getItem(saveKey))
    records = obj?.records
    if (!Number.isInteger(obj?.skin)) {
      try {
        out.skin = JSON.parse(localStorage.getItem(awardsKey))?.skin ?? 0
      } catch {}
    }
    for (const k in out) if (typeof obj?.[k] === typeof out[k]) out[k] = obj[k]
  } catch {}
  for (let k of ['level', 'quality', 'weapon']) out[k] = clamp(Math.round(out[k]), 0, 2)
  out.view = Number(out.view === 1)
  out.map = Number.isInteger(out.map) && campaigns[out.map] ? out.map : 0
  out.records = readRecords(records)
  out.best = Math.max(
    Number.isSafeInteger(out.best) ? out.best : 0,
    ...out.records.map((record) => record.best)
  )
  mergeAwards(out, awardsKey)
  if (!Number.isInteger(out.skin) || !unlocked(out.records, out.skin)) out.skin = 0
  out.sensitivity = clamp(out.sensitivity, 20, 220)
  return out
}
export function save(settings) {
  mergeAwards(settings, saveKey)
  mergeAwards(settings, awardsKey)
  try {
    localStorage.setItem(saveKey, JSON.stringify(settings))
    localStorage.setItem(
      awardsKey,
      JSON.stringify({ best: settings.best, records: settings.records, skin: settings.skin })
    )
  } catch {}
}
const ico = (name) => '<i data-icon="' + name + '"></i>'
const button = (id, text, sym = '', big = false) =>
  '<button id="' +
  id +
  '" class="' +
  (big ? 'big' : 'small') +
  '">' +
  (sym ? ico(sym) : '') +
  text +
  '</button>'
const close = '<button id="close" class="round close" aria-label="关闭">' + ico('close') + '</button>'
let noteTime = 0
export function notice(text, ms = 1700) {
  clearTimeout(noteTime)
  $('notice').hidden = false
  $('notice').textContent = text
  noteTime = setTimeout(() => ($('notice').hidden = true), ms)
}
export class Panels {
  constructor(app) {
    this.app = app
    this.kind = ''
    this.idx = app.config.weapon
    this.gallery = new T.Scene()
    this.cam = new T.PerspectiveCamera(35, 1, 0.01, 12)
    this.cam.position.z = 1.423
    lights(this.gallery)
    this.galleryModels = []
    this.spin = -1.06
    icons()
    $('start').onclick = () => this.scenes()
    $('settings').onclick = () => this.options()
    $('homeView').onclick = () => app.setView(1 - app.config.view)
    $('map').onclick = () => this.scenes()
    $('guide').onclick = () => this.guide()
    $('armory').onclick = () => {
      this.idx = app.config.weapon
      this.onPilot = false
      this.skinPreview = app.config.skin
      this.armory()
    }
    $('full').onclick = () => this.full()
    $('sound').onclick = () => this.toggleSound()
    document.addEventListener('fullscreenchange', () => this.reflect())
    document.addEventListener(
      'click',
      (e) => {
        if (e.target.closest('button') && e.target.closest('button').parentElement !== $('touch'))
          this.app.mixer.cue('click')
      },
      true
    )
    $('dialog').addEventListener('click', (e) => {
      if (e.target === $('dialog') && this.dismissible()) this.back()
    })
    this.reflect()
  }
  reflect() {
    const c = this.app.config
    $('mapName').textContent = mapNames[c.map]
    $('viewName').textContent = c.view ? '第三人称' : '第一人称'
    $('homeView').setAttribute('aria-label', '当前' + $('viewName').textContent + '，点击切换视角')
    $('homeView').title = (c.view ? '切换到第一人称' : '切换到第三人称') + (this.app.touch ? '' : '  V')
    $('homeView').firstElementChild.innerHTML = icon(c.view ? 'pilot' : 'eye')
    for (const btn of document.querySelectorAll('[data-perspective]'))
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.perspective) === c.view))
    $('record').textContent = Math.round(c.best).toLocaleString('en-US')
    $('tally').textContent = '已通关 ' + c.records.filter((x) => x.cleared).length + ' / ' + campaigns.length
    $('sound').firstElementChild.innerHTML = icon(c.muted ? 'mute' : 'sound')
    $('sound').title = (c.muted ? '开启' : '关闭') + '声音 M'
    const active = !!document.fullscreenElement
    const label = active ? '退出全屏' : '进入全屏'
    const glyph = icon(active ? 'small' : 'full')
    $('full').firstElementChild.innerHTML = glyph
    $('screenLabel').textContent = active ? '退出全屏' : '全屏'
    $('full').setAttribute('aria-label', label)
    $('full').title = label + (this.app.touch ? '' : '  F')
    if ($('deployFull')) $('deployFull').hidden = active
    if ($('pauseFull'))
      $('pauseFull').innerHTML = '<i class="ic">' + glyph + '</i>' + label + (this.app.touch ? '' : '  F')
  }
  // Fullscreen is only entered directly from a click or F key. Nothing
  // is persisted, and a denied request never interrupts the match.
  async full(enter = !document.fullscreenElement) {
    if (this.changingScreen || enter === !!document.fullscreenElement) return
    this.changingScreen = true
    this.exitingScreen = !enter
    try {
      if (enter) {
        await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
      } else await document.exitFullscreen()
    } catch {
      this.exitingScreen = false
      notice(
        this.app.touch
          ? '当前浏览器不支持全屏，请继续用窗口模式游玩'
          : enter
            ? '全屏未开启，可按 F11 使用 Chrome 全屏'
            : '可按 Esc 退出全屏',
        2800
      )
    } finally {
      this.changingScreen = false
      this.reflect()
    }
  }
  toggleSound() {
    const a = this.app,
      c = a.config
    c.muted = !c.muted
    if (!c.muted) a.mixer.unlock()
    a.mixer.apply()
    a.mixer.cue('click')
    this.reflect()
    save(c)
    if (this.kind === 'options') this.options()
  }
  dismissible() {
    return ['options', 'guide', 'armory', 'confirm', 'retry', 'scenes', 'difficulty'].includes(this.kind)
  }
  hide() {
    this.kind = ''
    $('dialog').hidden = true
    $('home').inert = $('top').inert = false
    $('panelBody').replaceChildren()
  }
  back() {
    if (this.kind === 'pause') {
      this.app.resume()
      return
    }
    if (this.kind === 'confirm' || this.kind === 'retry') {
      const s = this.app.state
      if (s === 'paused') this.pause()
      else if (s === 'upgrade') this.upgrade()
      return
    }
    if (this.kind === 'difficulty') return this.scenes()
    if (!this.dismissible()) return
    if (this.app.state === 'paused') this.pause()
    else this.hide()
  }
  show(kind, html) {
    this.kind = kind
    $('dialog').querySelector('.celebrate')?.remove()
    $('dialog').hidden = false
    $('home').inert = $('top').inert = true
    $('panelBody').innerHTML = html
    $('panelBody').querySelector('h2').id = 'panelTitle'
    icons($('panelBody'))
    $('dialog').dataset.kind = kind
    if ($('close')) $('close').onclick = () => (this.kind === 'difficulty' ? this.hide() : this.back())
    if ($('okay')) $('okay').onclick = () => this.back()
    document.activeElement?.blur?.()
  }
  scenes() {
    const { config, touch } = this.app
    const cleared = config.records.filter((x) => x.cleared).length
    const cards = campaigns
      .map((campaign, i) => {
        const { best, cleared, passed, medals } = config.records[i]
        const tag = cleared ? '已通关' : passed ? '已过 ' + passed + ' 关' : '未通关'
        const marks = levels
          .map(
            (v, n) =>
              '<i data-icon="star" title="' +
              v.name +
              (cleared & (1 << n) ? '已通关' : '未通关') +
              '" class="' +
              (cleared & (1 << n) ? 'earned' : '') +
              '"></i>'
          )
          .join('')
        return (
          '<button class="sceneCard" id="scene' +
          i +
          '" data-map="' +
          i +
          '" aria-label="' +
          campaign.name +
          '，' +
          tag +
          '，首领' +
          campaign.enemies[3].name +
          '">' +
          '<span class="postcard">' +
          (postcards[i]
            ? '<img width="540" height="432" alt="" draggable="false" id="shot' +
              i +
              '" src="' +
              postcards[i] +
              '">'
            : '<canvas width="540" height="432" id="shot' + i + '"></canvas>') +
          '<span class="chapter">0' +
          (i + 1) +
          '</span><span class="stamp ' +
          (cleared ? 'done' : '') +
          '">' +
          (cleared ? ico('check') : '') +
          tag +
          '</span></span>' +
          '<b>' +
          campaign.name +
          '</b><span class="rival">首领 · ' +
          campaign.enemies[3].name +
          '</span>' +
          '<span class="sceneMove">' +
          campaign.special +
          '</span>' +
          '<span class="cardFoot"><span class="medals">' +
          marks +
          '</span><span>' +
          ico('cup') +
          (best ? best.toLocaleString('en-US') : '—') +
          '</span></span><span class="trialRow"><span>支线收集</span><span class="badges">' +
          trials
            .map(
              (t, n) =>
                '<i data-icon="' +
                t.icon +
                '" title="' +
                t.name +
                ' · ' +
                (medals & (1 << n) ? '已完成' : '未完成') +
                '" class="' +
                (medals & (1 << n) ? 'got' : '') +
                '"></i>'
            )
            .join('') +
          '</span></span></button>'
        )
      })
      .join('')
    this.show(
      'scenes',
      close +
        '<h2>选择场景</h2>' +
        '<p class="muted">每个场景各有 5 关，单独计分　·　已通关 ' +
        cleared +
        ' / ' +
        campaigns.length +
        '</p>' +
        '<div class="sceneDeck">' +
        cards +
        '</div><p class="muted sceneTip">' +
        (touch ? '点选场景' : '点击场景或按 1 / 2 / 3 / 4 / 5') +
        '  ·  每打通一种难度，就点亮一颗星</p>'
    )
    for (let i = 0; i < campaigns.length; i++) $('scene' + i).onclick = () => this.chooseScene(i)
    if (!this.postcards) this.postcards = []
    this.pendingShots = []
    for (let i = 0; i < campaigns.length; i++) {
      if (postcards[i]) continue
      const canvas = $('shot' + i)
      if (this.postcards[i]) canvas.getContext('2d').drawImage(this.postcards[i], 0, 0)
      else this.pendingShots.push(i)
    }
  }
  chooseScene(i) {
    if (this.kind !== 'scenes' || this.app.state !== 'menu') return
    this.app.setMap(i)
    save(this.app.config)
    this.difficulty()
  }
  // Fallback and art export. Cache a single render of each world and boss.
  drawSceneCard(renderer) {
    const i = this.pendingShots.shift()
    if (i === undefined) return
    const el = $('shot' + i)
    const { scene, island } = this.app.worldFor(i)
    const cam = new T.PerspectiveCamera(62, el.width / el.height, 0.055, 240)
    cam.position.set([0, 1.17, 0, 0, 0.39][i], 2.35, 7.76)
    cam.rotation.set([0.166, 0.172, 0.192, 0.159, 0.162][i], [0.084, 0.019, 0.09, 0.044, 0.038][i], 0, 'YXZ')
    const target = renderer.domElement,
      d = renderer.getPixelRatio()
    const scale = Math.min(1, target.width / el.width, target.height / el.height)
    const w = Math.floor(el.width * scale),
      h = Math.floor(el.height * scale)
    renderer.setViewport(0, 0, w / d, h / d)
    island.update(0)
    renderer.clear()
    renderer.shadowMap.needsUpdate = true
    renderer.render(scene, cam)
    const bossScene = new T.Scene()
    lights(bossScene)
    const boss = toy(3, true, i)
    bossScene.add(boss.object)
    boss.object.rotation.set(
      -0.067,
      [-0.265, 0.156, -0.238, 0.215, -0.176][i],
      [-0.092, 0.083, -0.062, 0.06, -0.092][i],
      'YXZ'
    )
    boss.object.position.y = [-0.894, -0.883, -0.641, -0.716, -0.819][i]
    boss.update(0.63)
    cam.fov = 40
    cam.position.set(0, 0, [7.43, 7.08, 6.65, 7.03, 7.54][i])
    cam.rotation.set(0, 0, 0)
    cam.updateProjectionMatrix()
    renderer.clearDepth()
    renderer.render(bossScene, cam)
    el.getContext('2d').drawImage(target, 0, target.height - h, w, h, 0, 0, el.width, el.height)
    this.postcards[i] = el
    renderer.setViewport(0, 0, target.width / d, target.height / d)
    renderer.shadowMap.needsUpdate = true
  }
  difficulty() {
    const a = this.app,
      chosen = a.config.level,
      trick = tricks[a.config.map],
      times = a.config.records[a.config.map].times,
      timed = times.some(Boolean)
    const tiles = levels
      .map(
        (v, i) =>
          '<button class="levelCard" id="difficulty' +
          i +
          '" aria-pressed="' +
          (chosen === i) +
          '"><span class="tick">' +
          ico('check') +
          '</span><canvas width="324" height="324" id="face' +
          i +
          '"></canvas><b>' +
          v.name +
          (a.config.records[a.config.map].cleared & (1 << i)
            ? '<i data-icon="star" class="earned" title="已通关"></i>'
            : '') +
          '</b><span>' +
          v.lines.join('<br>') +
          '</span><strong>' +
          (v.revives ? '可续关 ' + v.revives + ' 次' : '无续关') +
          ' · 得分 ×' +
          v.score +
          '</strong>' +
          (timed
            ? '<span class="fastest">' + (times[i] ? '最快 ' + raceTime(times[i]) : '暂无计时') + '</span>'
            : '') +
          '</button>'
      )
      .join('')
    this.show(
      'difficulty',
      close +
        '<button id="reselect" class="small">' +
        ico('left') +
        '选场景</button><h2>' +
        mapNames[a.config.map] +
        ' · 选择难度</h2><p class="muted">共 ' +
        stageCount +
        ' 关　·　4 次强化　·　首领　' +
        campaigns[a.config.map].enemies[3].name +
        '</p><div class="jumpDesc">' +
        ico(trick.icon) +
        '<b>跳板 · ' +
        trick.name +
        '</b>' +
        trick.tip +
        '<span>冷却 ' +
        springDelay +
        ' 秒</span></div><div class="levelDeck' +
        (timed ? ' timed' : '') +
        '">' +
        tiles +
        '</div><div class="viewPicker" role="group" aria-label="游戏视角">' +
        '<button data-perspective="0">' +
        ico('eye') +
        '第一人称</button>' +
        '<button data-perspective="1">' +
        ico('pilot') +
        '第三人称</button></div>' +
        '<div class="flex deployRow">' +
        button('deploy', '开始闯关', 'play', true) +
        button('deployFull', '全屏开玩', 'full') +
        '</div>' +
        '<p class="muted">' +
        (a.touch
          ? '左手移动，右手滑动瞄准'
          : a.config.lockMouse
            ? '进入战场会锁定鼠标，按 Esc 暂停并释放鼠标。'
            : '鼠标移到画面边缘可持续转向，按 Esc 暂停。') +
        '</p>'
    )
    for (let i = 0; i < 3; i++) $('difficulty' + i).onclick = () => this.setLevel(i)
    this.reflect()
    $('reselect').onclick = () => this.scenes()
    for (const btn of document.querySelectorAll('[data-perspective]'))
      btn.onclick = () => a.setView(Number(btn.dataset.perspective))
    $('deploy').onclick = () => a.start()
    $('deployFull').onclick = () => {
      // Request pointer lock first when enabled. Both APIs run within
      // the same user gesture, before a fullscreen request consumes it.
      a.start()
      this.full(true)
    }
    if (!this.portraits) this.portraits = []
    if (!this.portraits[a.config.map]) {
      this.portraits[a.config.map] = [1, 0, 3].map((id, i) => {
        const scene = new T.Scene(),
          cam = new T.PerspectiveCamera(40, 1, 0.03, 16)
        lights(scene)
        const actor = toy(id, true, a.config.map)
        scene.add(actor.object)
        cam.position.z = [
          [5.35, 5.63, 6.24],
          [5.23, 5.23, 6.39],
          [5.49, 5.28, 6.13],
          [5.48, 5.67, 6.41],
          [5.34, 5.37, 6.69],
        ][a.config.map][i]
        cam.position.y = [0.16, 0.439, 0.31][i]
        return { scene, cam, actor }
      })
    }
  }
  setLevel(i) {
    this.app.config.level = i
    for (let k = 0; k < 3; k++) $('difficulty' + k).setAttribute('aria-pressed', String(i === k))
    save(this.app.config)
    this.app.mixer.cue('click')
  }
  drawFaces(renderer, t) {
    const target = renderer.domElement,
      dpr = renderer.getPixelRatio(),
      length = Math.min(324, target.width, target.height)
    renderer.setViewport(0, 0, length / dpr, length / dpr)
    this.portraits[this.app.config.map].forEach(({ scene, cam, actor }, i) => {
      const el = $('face' + i)
      if (!el) return
      let selected = this.app.config.level === i
      actor.object.rotation.set(
        -0.029,
        0.24 - i * 0.218 + Math.sin(t * 1.85 + i) * 0.107,
        Math.sin(t * 2.42 + i) * 0.089,
        'YXZ'
      )
      actor.object.position.y = Math.sin(t * 2.54 + i) * 0.07
      actor.object.scale.setScalar(selected ? 1 : 0.936)
      actor.update(t + i)
      renderer.setClearColor([0x8bffda, 0x89e9ff, 0xffafab][i], 1)
      renderer.clear()
      renderer.render(scene, cam)
      el.getContext('2d').drawImage(
        target,
        0,
        target.height - length,
        length,
        length,
        0,
        0,
        el.width,
        el.height
      )
    })
    renderer.setViewport(0, 0, target.width / dpr, target.height / dpr)
  }
  options() {
    const a = this.app,
      c = a.config
    const choices = (label, key, names) =>
      '<div class="option"><span>' +
      label +
      '</span><div class="choices">' +
      names
        .map(
          (n, i) =>
            '<button data-val="' +
            i +
            '" data-opt="' +
            key +
            '" class="' +
            (i === +c[key] ? 'on' : '') +
            '">' +
            n +
            '</button>'
        )
        .join('') +
      '</div></div>'
    const range = (label, key, min = 0, max = 100, step = 1) =>
      '<label class="option"><span>' +
      label +
      '</span><input type="range" min="' +
      min +
      '" max="' +
      max +
      '" step="' +
      step +
      '" value="' +
      c[key] +
      '" data-slider="' +
      key +
      '"><output>' +
      c[key] +
      '%</output></label>'
    this.show(
      'options',
      close +
        '<h2>游戏设置</h2><div class="menuOptions">' +
        (a.state === 'menu'
          ? choices(
              '默认难度',
              'level',
              levels.map((d) => d.name)
            )
          : '<div class="muted">本局为' + a.game.diff.name + '难度，回到首页可切换</div>') +
        choices('游戏视角', 'view', ['第一人称', '第三人称']) +
        choices('画面质量', 'quality', ['流畅', '均衡', '高清']) +
        (a.touch ? '' : choices('鼠标模式', 'lockMouse', ['自由', '锁定'])) +
        range('瞄准灵敏度', 'sensitivity', 20, 220, 5) +
        range('音效音量', 'sfx') +
        range('音乐音量', 'music') +
        choices('镜头震动', 'shake', ['关闭', '开启']) +
        choices('伤害数字', 'numbers', ['关闭', '开启']) +
        '</div><div class="flex">' +
        button('resetPrefs', '恢复默认', 'reload') +
        button('okay', '完成', 'check', true) +
        '</div>'
    )
    for (let el of $('panelBody').querySelectorAll('[data-opt]'))
      el.onclick = () => {
        if (el.dataset.opt === 'view') a.setView(Number(el.dataset.val))
        else c[el.dataset.opt] = Number(el.dataset.val)
        for (let x of el.parentElement.children) x.classList.toggle('on', x === el)
        if (el.dataset.opt === 'quality') a.resize()
        save(c)
      }
    for (let el of $('panelBody').querySelectorAll('[data-slider]')) {
      el.oninput = () => {
        const key = el.dataset.slider
        c[key] = Number(el.value)
        el.nextElementSibling.textContent = c[key] + '%'
        if (key !== 'sensitivity') {
          c.muted = false
          a.mixer.unlock()
          this.reflect()
        }
        a.mixer.apply()
        save(c)
      }
      el.onchange = () => a.mixer.cue('click')
    }
    $('resetPrefs').onclick = () => {
      Object.assign(c, {
        ...defaults,
        best: c.best,
        skin: c.skin,
        map: c.map,
        level: a.state === 'menu' ? defaults.level : c.level,
      })
      a.mixer.apply()
      this.reflect()
      save(c)
      a.resize()
      this.options()
    }
  }
  guide() {
    const touch = this.app.touch
    const skillLine = (id) =>
      (id === 'sprint' ? '移速' : '射速') + ' +' + skills[id].percent + '% · ' + skills[id].duration + ' 秒'
    let keys = touch
      ? [
          ['左侧摇杆', '移动'],
          ['右侧滑动', '转动视角'],
          ['准星', '按住射击'],
          ['上箭头', '跳跃'],
          ['双箭头', '冲刺闪避'],
          ['加速', skillLine('sprint')],
          ['连射', skillLine('rapid')],
          ['闪电', '泡泡风暴'],
          ['相机', '切换第一 / 第三人称'],
          ['小地图', '轻触放大或缩小'],
          ['水枪', '切换武器'],
          ['环形箭头', '装填 · 黄区再点加速'],
        ]
      : [
          ['W A S D', '移动'],
          ['鼠标 / ↑↓←→', '转动视角'],
          ['左键 / J', '按住射击'],
          ['右键 / K', '按住瞄准'],
          ['空格', '跳跃'],
          ['SHIFT', '冲刺闪避'],
          ['1 2 3', '切枪，也可用滚轮'],
          ['R', '装填 · 黄区再按加速'],
          [skills.sprint.key, skillLine('sprint')],
          [skills.rapid.key, skillLine('rapid')],
          ['Q', '泡泡风暴'],
          ['V', '切换第一 / 第三人称'],
          ['Tab', '放大 / 缩小地图'],
          ['ESC / P', '暂停'],
          ['F', '切换全屏'],
          ['M', '静音'],
        ]
    const rows = keys
      .map(([k, name]) => '<div class="keyrow"><kbd>' + k + '</kbd>' + name + '</div>')
      .join('')
    this.show(
      'guide',
      close +
        '<h2>玩法说明</h2><div class="controls">' +
        rows +
        '</div><div class="note">每个场景独立闯 5 关，前 4 关各选一项强化。第 3 关选专属核心，第 5 关打首领。<br>加速与连射可叠加，冷却分别为 ' +
        skills.sprint.cooldown +
        ' 秒和 ' +
        skills.rapid.cooldown +
        ' 秒。连射补满弹匣，命中给大招充能。<br>指针进黄区再装填，立即装满并获得伤害 +30% 的金弹。错过会正常装填。<br>绿色补给站回血，紫门双向传送。黄色跳板有场景特效，充能期间照常起跳。<br>第 2 至 4 关可选做支线。清场前完成，各奖励 35 护盾和 750 分，护盾可以带到下一关。</div>' +
        button('okay', '知道了', 'check', true)
    )
  }
  fittingRoom() {
    const c = this.app.config
    const options = kits.map((kit, i) => {
      const active = c.skin === i
      const have = unlocked(c.records, i)
      const text = active ? '已装备' : have ? '已解锁' : '通关' + mapNames[i - 1] + '解锁'
      return (
        '<button class="colourChoice" data-kit="' +
        i +
        '" id="skin' +
        i +
        '" aria-label="' +
        kit.name +
        '，' +
        text +
        '" aria-pressed="' +
        (this.skinPreview === i) +
        '" title="' +
        text +
        '">' +
        '<i class="cloth" style="' +
        cloth(i) +
        '"></i>' +
        '<b>' +
        kit.name +
        '</b>' +
        (have ? '' : '<i class="tinyLock" data-icon="lock"></i>') +
        (active ? '<i class="worn" data-icon="check"></i>' : '') +
        (mastery(c.records, i) ? '<i class="master" data-icon="star"></i>' : '') +
        '</button>'
      )
    })
    const count = kits.filter((k, i) => unlocked(c.records, i)).length
    return (
      '<aside class="wardrobe"><div class="rackHeader"><h3>队员涂装</h3><span>' +
      count +
      ' / ' +
      kits.length +
      '</span></div>' +
      '<div class="fabric">' +
      options.join('') +
      '</div>' +
      '<div id="skinHelp"></div><button id="equip" class="small"></button></aside>'
    )
  }
  previewLook() {
    const c = this.app.config,
      n = this.skinPreview,
      can = unlocked(c.records, n),
      old = n === c.skin,
      ranked = mastery(c.records, n)
    if (this.onPilot && !this.mannequin) {
      this.mannequin = displayPilot()
      this.gallery.add(this.mannequin.root)
    }
    if (this.mannequin) this.mannequin.root.visible = this.onPilot
    this.galleryModels.forEach((model, i) => (model.visible = i === this.idx && !this.onPilot))
    const visible = this.onPilot ? this.mannequin.root : this.galleryModels[this.idx]
    paint(visible, n, ranked)
    const explain = !n
      ? '初始涂装，三把水枪各有配色'
      : !can
        ? '通关「' + mapNames[n - 1] + '」解锁'
        : ranked
          ? '三枚支线徽章已集齐，金边已点亮'
          : '支线徽章 ' + medalCount(c.records[n - 1].medals) + ' / 3　集齐可镶金边'
    $('skinHelp').textContent = explain
    $('equip').disabled = !can || old
    $('equip').innerHTML =
      icon(!can ? 'lock' : old ? 'check' : 'pilot') + (!can ? '仅预览' : old ? '已装备' : '装备涂装')
    $('outfitSwitch').innerHTML = icon(this.onPilot ? 'gun' : 'pilot') + (this.onPilot ? '看水枪' : '看队员')
    $('showgun').setAttribute('aria-label', this.onPilot ? '可拖动旋转的队员模型' : '可拖动旋转的水枪模型')
    for (const el of document.querySelectorAll('.colourChoice')) {
      el.setAttribute('aria-pressed', String(Number(el.dataset.kit) === n))
    }
  }
  selectKit(index) {
    const c = this.app.config
    if (!unlocked(c.records, index)) return
    c.skin = index
    save(c)
    this.app.mixer.cue('perk')
    notice('已装备「' + kits[index].name + '」')
  }
  showReward() {
    const c = this.app.config,
      index = this.app.game.map + 1
    const can = unlocked(c.records, index),
      gold = mastery(c.records, index),
      active = c.skin === index
    if (!can) return ''
    const status = this.app.newKit ? '解锁新涂装' : this.app.newGold && gold ? '挂件镶金' : '场景涂装'
    return (
      '<div class="giftLine"><i class="cloth" style="' +
      cloth(index) +
      '"></i><span>' +
      status +
      ' · ' +
      kits[index].name +
      '</span>' +
      (gold ? ico('star') : '') +
      '<button id="takeKit" class="small" ' +
      (active ? 'disabled' : '') +
      '>' +
      (active ? '已装备' : '立即装备') +
      '</button></div>'
    )
  }
  armory() {
    const a = this.app,
      i = this.idx,
      w = arsenal[i]
    if (!this.galleryModels.length) {
      this.galleryModels = arsenal.map((_, j) => displayGun(j))
      this.gallery.add(...this.galleryModels)
    }
    this.galleryModels.forEach((m, j) => (m.visible = j === i))
    const attr = ['威力', '射速', '射程']
      .map(
        (s, j) =>
          '<div>' +
          s +
          '<span><b style="width:' +
          w.stats[j] * 100 +
          '%;background:' +
          w.color +
          '"></b></span></div>'
      )
      .join('')
    this.show(
      'armory',
      close +
        '<h2>武器库</h2><div class="armoryRow"><div class="armory"><div class="gunview"><canvas id="showgun" width="1095" height="444" aria-label="可拖动旋转的水枪模型"></canvas><button class="small" id="outfitSwitch"></button><button class="round" id="prev" aria-label="上一把">' +
        ico('left') +
        '</button><button class="round next" id="next" aria-label="下一把">' +
        ico('right') +
        '</button></div><div class="flex gun-name"><h3>' +
        w.name +
        '</h3><span style="background:' +
        w.color +
        '">' +
        w.style +
        '</span></div><p>' +
        w.text +
        '</p><div class="gunattr">' +
        attr +
        '</div><p class="muted">弹匣 ' +
        w.mag +
        ' 发　·　装填 ' +
        w.reload.toFixed(1) +
        ' 秒　·　完美装填 ' +
        quickLoad.rounds[i] +
        ' 发金弹</p>' +
        button(
          'selectGun',
          a.config.weapon === i ? '当前首发' : '设为首发',
          a.config.weapon === i ? 'check' : 'gun',
          true
        ) +
        '</div>' +
        this.fittingRoom() +
        '</div>'
    )
    this.previewLook()
    this.spin = this.onPilot ? 0.536 : 1.197
    $('showgun').title = '左右拖动即可旋转模型'
    for (const button of document.querySelectorAll('.colourChoice')) {
      button.onclick = () => {
        this.skinPreview = Number(button.dataset.kit)
        this.previewLook()
      }
    }
    $('outfitSwitch').onclick = () => {
      this.onPilot = !this.onPilot
      this.spin = this.onPilot ? 0.536 : 1.197
      this.previewLook()
    }
    $('equip').onclick = () => {
      this.selectKit(this.skinPreview)
      const rack = document.querySelector('.wardrobe')
      const previous = document.querySelector('.worn')
      if (previous) {
        previous.parentElement.setAttribute(
          'aria-label',
          kits[Number(previous.parentElement.dataset.kit)].name + '，已解锁'
        )
        previous.remove()
      }
      const kit = $('skin' + this.skinPreview)
      kit.insertAdjacentHTML('beforeend', '<i class="worn" data-icon="check"></i>')
      kit.setAttribute('aria-label', kits[this.skinPreview].name + '，已装备')
      icons(rack)
      this.previewLook()
    }
    this.drag = false
    $('prev').onclick = () => {
      this.idx = (i + 2) % 3
      this.armory()
    }
    $('next').onclick = () => {
      this.idx = (i + 1) % 3
      this.armory()
    }
    $('selectGun').onclick = () => {
      a.config.weapon = i
      save(a.config)
      this.hide()
      notice('首发武器已设为' + w.name)
    }
    const target = $('showgun')
    target.onpointerdown = (e) => {
      target.setPointerCapture(e.pointerId)
      this.drag = true
      this.pointer = e.clientX
    }
    target.onpointermove = (e) => {
      if (this.drag) {
        this.spin += (e.clientX - this.pointer) * 0.018
        this.pointer = e.clientX
      }
    }
    target.onlostpointercapture = () => (this.drag = false)
  }
  drawPreview(renderer, t) {
    if (this.kind === 'scenes') {
      this.drawSceneCard(renderer)
      return
    }
    if (this.kind === 'difficulty') {
      this.drawFaces(renderer, t)
      return
    }
    if (this.kind !== 'armory') return
    const el = $('showgun'),
      ctx = el.getContext('2d'),
      m = this.onPilot ? this.mannequin.root : this.galleryModels[this.idx]
    let w = el.width,
      h = el.height
    const target = renderer.domElement,
      d = renderer.getPixelRatio(),
      k = Math.min(1, target.width / w, target.height / h)
    w = Math.floor(w * k)
    h = Math.floor(h * k)
    if (this.onPilot) {
      this.mannequin.update(t, this.idx)
      m.rotation.set(0.089, this.spin + Math.sin(t * 1.136) * 0.138, 0, 'YXZ')
    } else {
      m.rotation.set(0.24, this.spin + Math.sin(t * 1.28) * 0.11, 0.16, 'ZXY')
      m.position.y = Math.sin(t * 2.36) * 0.021
    }
    this.cam.aspect = w / h
    this.cam.updateProjectionMatrix()
    renderer.setViewport(0, 0, w / d, h / d)
    renderer.setClearColor(0xe0f9ff, 1)
    renderer.clear()
    renderer.render(this.gallery, this.cam)
    ctx.drawImage(target, 0, target.height - h, w, h, 0, 0, el.width, el.height)
    renderer.setViewport(0, 0, target.width / d, target.height / d)
  }
  perks(choosing = false) {
    const g = this.app.game
    if (!choosing && !g.loadout.length) return ''
    const slots = Array.from({ length: stageCount - 1 }, (_, i) => {
      const u = g.loadout[i]
      if (u) return '<span title="' + upgradeText(u, g.perks[u.id]) + '">' + ico(u.icon) + u.name + '</span>'
      const active = choosing && i === g.loadout.length
      if (!choosing) return ''
      return (
        '<span class="' +
        (active ? 'openSlot' : 'emptySlot') +
        '">' +
        (active ? '本次选择' : i === 2 ? '专属核心' : '第 ' + (i + 1) + ' 关') +
        '</span>'
      )
    })
    return (
      '<div class="kit"><b>本局强化 ' +
      g.loadout.length +
      ' / ' +
      (stageCount - 1) +
      '</b>' +
      slots.join('') +
      '</div>'
    )
  }
  pause() {
    const m = this.app.game
    this.show(
      'pause',
      '<h2>游戏暂停</h2><p class="muted">' +
        mapNames[this.app.config.map] +
        '　·　' +
        m.diff.name +
        '难度　·　第 ' +
        m.wave +
        ' 关</p><p class="muted">' +
        m.score +
        ' 分　·　' +
        raceTime(tenths(m)) +
        '　·　剩余 ' +
        m.revives +
        ' 次续关</p>' +
        (m.trial
          ? '<p class="runLine">' +
            ico(m.trial.icon) +
            ' ' +
            m.trial.name +
            '　·　' +
            trialText(m.trial) +
            '</p>'
          : '') +
        this.perks() +
        '<div class="btnstack">' +
        button('resume', '继续游戏', 'play', true) +
        button('pauseFull', '进入全屏', 'full') +
        '<div class="flex">' +
        button('set2', '设置', 'gear') +
        button('guide2', '玩法', 'pad') +
        '</div><div class="flex">' +
        button('retry', '重开', 'reload') +
        button('backHome', '首页', 'home') +
        '</div></div>'
    )
    this.reflect()
    $('pauseFull').onclick = () => this.full()
    $('resume').onclick = () => this.app.resume()
    $('set2').onclick = () => this.options()
    $('guide2').onclick = () => this.guide()
    $('retry').onclick = () => this.confirm(true)
    $('backHome').onclick = () => this.confirm(false)
  }
  confirm(retry) {
    this.show(
      retry ? 'retry' : 'confirm',
      close +
        '<h2>' +
        (retry ? '重新开始？' : '退出本局？') +
        '</h2><p class="muted">本局进度将结束，最高分会保留。</p><div class="flex">' +
        button('okay', '返回') +
        button('yes', retry ? '重开一局' : '回到首页', retry ? 'reload' : 'home', true) +
        '</div>'
    )
    $('yes').onclick = () => (retry ? this.app.start() : this.app.home())
  }
  upgrade() {
    const a = this.app,
      g = a.game
    this.show(
      'upgrade',
      '<h2>' +
        (g.wave === 3 ? '选择专属核心' : '选择一项强化') +
        '</h2><p class="muted">' +
        g.campaign.name +
        '　·　第 ' +
        g.wave +
        ' 关完成　·　生命 ' +
        g.player.hp +
        ' / ' +
        g.player.maxHp +
        '　·　满弹进入第 ' +
        g.nextStage +
        (g.nextStage === stageCount ? ' 关 · ' + g.campaign.enemies[3].name : ' 关') +
        '</p>' +
        (g.trial
          ? '<div class="runLine ' +
            (g.trial.done ? 'goldRun' : '') +
            '">' +
            ico(g.trial.done ? 'check' : g.trial.icon) +
            ' ' +
            g.trial.name +
            '　·　' +
            (g.trial.done
              ? '完成支线，获得 ' + bonusScore + ' 分和 ' + bonusShield + ' 护盾'
              : '本关支线未完成') +
            '</div>'
          : '') +
        this.perks(true) +
        '<div class="deck' +
        (g.wave === 3 ? ' cores' : '') +
        '">' +
        a.choices
          .map(
            (u, i) =>
              '<button id="pick' +
              i +
              '" class="perk">' +
              ico(u.icon) +
              '<b>' +
              u.name +
              (g.perks[u.id] ? ' <em>升至 ' + (g.perks[u.id] + 1) + ' 级</em>' : '') +
              '</b><span>' +
              upgradeText(u, (g.perks[u.id] || 0) + 1) +
              '</span><kbd>' +
              (i + 1) +
              '</kbd></button>'
          )
          .join('') +
        '</div>' +
        button('backHome', '回到首页', 'home')
    )
    a.choices.forEach((u, i) => ($('pick' + i).onclick = () => a.choose(i)))
    $('backHome').onclick = () => this.confirm(false)
  }
  result(won, record) {
    const a = this.app,
      m = a.game,
      clock = tenths(m),
      previous = a.timeAtStart,
      best = a.config.records[m.map].times[m.settings.level]
    const improved = won && best === clock && (!previous || clock < previous)
    const timeHint = !won
      ? '用时'
      : improved
        ? previous
          ? '快了 ' + ((previous - clock) / 10).toFixed(1) + ' 秒'
          : '首次计时'
        : '最快 ' + raceTime(best)
    const canRetry = !won && m.revives > 0
    let metrics = [
      [m.kills, '击败'],
      [m.maxCombo, '最高连击'],
      [(m.shots ? Math.round((m.hits * 100) / m.shots) : 0) + '%', '命中率'],
      [raceTime(clock), timeHint],
    ]
    this.show(
      'end',
      '<h2>' +
        (won ? m.campaign.victory : '水花散场！') +
        '</h2><div class="finalScore">' +
        ico('cup') +
        m.score.toLocaleString('en-US') +
        '</div><p class="muted">' +
        (record ? '刷新本场景最高分！　' : '') +
        m.campaign.name +
        '　·　' +
        m.diff.name +
        '难度　·　' +
        (won ? m.passed + ' 关全部通过' : '坚持到第 ' + m.wave + ' 关') +
        '　·　支线 ' +
        medalCount(m.medals) +
        ' / 3' +
        '</p><div class="stats' +
        (improved ? ' faster' : '') +
        '">' +
        metrics.map(([v, k]) => '<div><b>' + v + '</b><span>' + k + '</span></div>').join('') +
        '</div>' +
        this.perks() +
        (won ? this.showReward() : '') +
        (canRetry
          ? button('revive', '满血续关', 'heart', true) +
            '<p class="muted">剩余 ' +
            m.revives +
            ' 次 · 保留强化，从第 ' +
            m.wave +
            ' 关开头再战</p>'
          : '') +
        '<div class="flex">' +
        button('retry', '重玩本场景', 'reload', !won && !canRetry) +
        button('otherScene', '选择场景', 'map', won) +
        button('backHome', '回首页', 'home') +
        '</div>'
    )
    $('backHome').onclick = () => a.home()
    $('retry').onclick = () => a.start()
    $('otherScene').onclick = () => {
      a.home()
      this.scenes()
    }
    if (won) {
      const gift = $('takeKit')
      if (gift)
        gift.onclick = () => {
          this.selectKit(m.map + 1)
          gift.textContent = '已装备'
          gift.disabled = true
        }
      const ribbons = document.createElement('div')
      ribbons.className = 'celebrate'
      for (let i = 0; i < 54; i++) {
        const strip = document.createElement('i')
        strip.style.cssText =
          'left:' +
          ((i * 1.79 + 0.61) % 100) +
          '%;background:' +
          ['#ff5375', '#34fbde', '#ffe246', '#26a7ff', '#df78ff'][i % 5] +
          ';animation-delay:' +
          (i % 13) * 0.082 +
          's;animation-duration:' +
          (2.12 + (i % 9) * 0.16) +
          's'
        ribbons.append(strip)
      }
      $('dialog').prepend(ribbons)
      setTimeout(() => ribbons.remove(), 4900)
    }
    if (canRetry) $('revive').onclick = () => a.revive()
  }
}

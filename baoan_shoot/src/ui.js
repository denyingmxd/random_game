import { clamp } from './space.js'
import { jobRecord, briefing, renderExam } from './job-ui.js'
const names = ['轻松', '标准', '硬核'],
  qualities = ['流畅', '均衡', '精细']
const $ = (s) => document.querySelector(s)
const icon = (n) => `<svg aria-hidden="true" class="icon"><use href="#${n}"/></svg>`
const action = (cmd, txt, ico = '', main = false, more = '') =>
  `<button data-action="${cmd}" class="bar${main ? ' main' : ''}">${ico ? icon(ico) : ''}${txt}${more}</button>`
const groups = (key, items, n) =>
  `<div class="mode">${items.map((v, i) => `<button data-${key}="${i}" aria-pressed="${i === n}">${v}</button>`).join('')}</div>`
const close = `<button class="ic" data-action="close" aria-label="关闭" title="关闭 (Esc)">${icon('close')}</button>`
const page = (title, body) =>
  `<section role="dialog" aria-label="${title}"><div class="pane-top"><h3>${title}</h3>${close}</div>${body}</section>`
const tags = ['pulse', 'medal', 'target', 'keys', 'pulse', 'clock', 'pulse', 'target', 'medal']
const difficulty = [
  '敌人攻击较慢，脱战后可回满生命值',
  '适合熟悉射击游戏的玩家，脱战后最多恢复至 65%',
  '敌人的攻势更快，脱战后最多恢复至 36%',
]
const store = 'sz.baoan.afterrain.v1'
export const two = (i) => String(Math.floor(i)).padStart(2, '0')
export const stamp = (t, f = false) => two(t / 60) + ':' + two(t % 60) + (f ? '.' + two((t * 100) % 100) : '')
function cleanRecord(src) {
  const valid = (n) => (Number.isFinite(+n) && +n >= 0 ? +n : 0)
  return {
    scores: [0, 1, 2].map((i) => valid(src?.scores?.[i])),
    flights: [0, 1, 2].map((i) => Math.floor(valid(src?.flights?.[i]))),
    examBest: Math.min(3, Math.floor(valid(src?.examBest))),
    papers: Math.floor(valid(src?.papers)),
    race: valid(src?.race),
    pursuit: valid(src?.pursuit),
    rides: Math.floor(valid(src?.rides)),
    waves: [0, 1, 2].map((i) => Math.floor(valid(src?.waves?.[i]))),
    survival: [0, 1, 2].map((i) => valid(src?.survival?.[i])),
    hoops: Math.min(25, valid(src?.hoops)),
    stamps: (Number(src?.stamps) | 0) & 63,
  }
}
function defaults() {
  return {
    quality: 1,
    diff: 1,
    sens: 1,
    brightness: 1,
    volume: 0.64,
    mute: false,
    music: true,
    ambient: true,
    first: false,
    shake: true,
    rain: true,
    fps: false,
    lockMouse: true,
    traffic: true,
    map: 'baoan',
    campusRain: false,
    ...cleanRecord(null),
    campus: cleanRecord(null),
  }
}
export function preferences() {
  const d = defaults()
  try {
    const s = JSON.parse(localStorage.getItem(store))
    for (const k in d) if (typeof s?.[k] === typeof d[k] && typeof d[k] !== 'object') d[k] = s[k]
    if (d.map !== 'campus') d.map = 'baoan'
    Object.assign(d, cleanRecord(s))
    d.campus = cleanRecord(s?.campus)
    d.quality = clamp(d.quality | 0, 0, 2)
    d.diff = clamp(d.diff | 0, 0, 2)
    d.volume = clamp(d.volume, 0, 1)
    d.brightness = clamp(d.brightness, 0.65, 1.35)
    d.sens = clamp(d.sens, 0.2, 2.5)
  } catch {}
  return d
}
export class UI {
  constructor(g) {
    this.g = g
    this.el = $('#ui')
    this.home = $('#home')
    this.dialog = $('#dialog')
    this.sheet = $('#sheet')
    this.nav = $('#nav')
    this.toast = $('#toast')
    this.fps = $('#fps')
    this.mode = ''
    this.timer = 0
    this.el.addEventListener('click', (e) => {
      const b = e.target.closest('button')
      if (!b) {
        if (e.target === this.sheet) this.close()
        return
      }
      const { action: a, diff: d, quality: q, pick: i } = b.dataset
      const s = g.settings
      if (a !== 'mute') g.sound.unlock()
      if (b.dataset.map) {
        g.changeMap(b.dataset.map)
        return
      }
      if (b.dataset.exam) {
        g.examAction(b.dataset.exam)
        return
      }
      if (a === 'job' || b.dataset.challenge === 'job') {
        this.open('job')
        return
      }
      if (a === 'job-site' || a === 'job-route') {
        if (g.state === 'pause') {
          g.resume()
          g.navigateJob()
        } else g.start(true, false, a === 'job-site' ? 'site' : 'navigate')
        return
      }
      if (a === 'exit-exam') {
        g.back()
        return
      }
      if (a === 'leave-job') {
        g.leaveJob()
        return
      }
      if (a === 'records') {
        this.open('records')
        return
      }
      if (b.dataset.challenge && g.state === 'menu') {
        const id = b.dataset.challenge
        if (id === 'album') this.open('album')
        else g.start(true, false, id)
        return
      }
      if (a === 'album') {
        this.open('album')
        return
      }
      if (b.dataset.sight != null) {
        const n = Number(b.dataset.sight)
        this.close()
        if (g.state === 'menu') g.start(true)
        else if (g.state === 'pause' && g.sim.free) g.resume()
        if (g.state === 'play' && g.sim.free) g.tour.select(n)
        return
      }
      if (a === 'mission' || a === 'free' || a === 'endless') {
        g.start(a === 'free', a === 'endless')
        return
      }
      if (a === 'photo') {
        g.photo.enter()
        return
      }
      if (a === 'resume') {
        g.resume()
        return
      }
      if (a === 'retry') {
        g.retry()
        return
      }
      if (i != null) {
        g.choose(+i)
        return
      }
      if (a === 'menu') {
        g.menu()
        return
      }
      if (a === 'full') {
        g.fullscreen()
        return
      }
      if (a === 'mute') {
        s.mute = !s.mute
        g.sound.unlock()
        this.save()
      }
      if (a === 'close') this.close()
      if (a === 'settings' || a === 'help') this.open(a)
      if (d != null) {
        s.diff = +d
        this.save()
        this.hint(difficulty[d], 2300)
      }
      if (q != null && s.quality !== +q) {
        s.quality = +q
        g.quality()
        this.save()
      }
      if (a === 'restore') {
        const { campus, map } = s
        Object.assign(s, defaults(), cleanRecord(s), { campus, map })
        g.quality()
        this.open('settings')
        this.save()
      }
      g.sound.click()
    })
    this.el.addEventListener('input', (e) => {
      const k = e.target.dataset.opt
      if (!k) return
      const toggle = e.target.type === 'checkbox'
      g.settings[k] = toggle ? e.target.checked : +e.target.value / 100
      if (!toggle) e.target.nextElementSibling.textContent = e.target.value + '%'
      if (k === 'volume' && g.settings.volume > 0) g.settings.mute = false
      g.sound.unlock()
      this.save()
      g.invalidate()
    })
    document.addEventListener('fullscreenchange', () => this.refresh())
    this.refresh()
  }
  save() {
    this.g.sound.mix()
    try {
      localStorage.setItem(store, JSON.stringify(this.g.settings))
    } catch {}
    this.refresh()
  }
  refresh() {
    const s = this.g.settings,
      screen = !!document.fullscreenElement
    this.fps.hidden = !s.fps
    for (const [a, n, txt] of [
      ['full', screen ? 'shrink' : 'full', screen ? '退出全屏 (F)' : '全屏 (F)'],
      ['mute', s.mute ? 'muted' : 'sound', s.mute ? '开启声音' : '静音'],
    ]) {
      const b = this.nav.querySelector('[data-action="' + a + '"]')
      b.querySelector('use').setAttribute('href', '#' + n)
      b.title = txt
      b.setAttribute('aria-label', txt)
    }
    for (const item of this.el.querySelectorAll('[data-diff]')) {
      item.setAttribute('aria-pressed', +item.dataset.diff === s.diff)
      item.title = difficulty[item.dataset.diff]
    }
    for (const item of this.el.querySelectorAll('[data-quality]'))
      item.setAttribute('aria-pressed', +item.dataset.quality === s.quality)
    const { record, profile, tour } = this.g
    const campus = profile.id === 'campus',
      rainy = campus ? s.campusRain : s.rain
    this.home.dataset.map = profile.id
    for (const b of this.home.querySelectorAll('[data-map]'))
      b.setAttribute('aria-pressed', b.dataset.map === profile.id)
    $('.brand b').textContent = campus ? '深圳 · 香港中文大学（深圳）' : '深圳 · 宝安中心'
    $('.brand small').textContent = 'SHENZHEN   /   ' + (campus ? 'CUHK-SHENZHEN' : "BAO'AN")
    $('#missionName').textContent = profile.title
    $('#jobTitle').textContent = profile.job.title
    $('#jobIcon').setAttribute('href', campus ? '#book' : '#drone')
    $('#jobInfo').textContent = '支线 · ' + jobRecord(this.g)
    $('#jobInfo').parentElement.title = profile.job.tip
    $('#routeTag').textContent = campus ? '下园 · 上园' : '壹方城 · 欢乐港湾'
    $('#endlessInfo').textContent = record.waves[s.diff]
      ? '最高 第 ' + record.waves[s.diff] + ' 波 · ' + record.survival[s.diff] + ' 分'
      : '无尽波次 · 每三波首领'
    $('#freeInfo').textContent = '追缉 · 竞速 · ' + (campus ? '投篮' : '摩天轮')
    $('#stampTally').textContent = '街景图鉴  ' + tour.count + ' / ' + tour.sights.length
    const best = record.scores[s.diff]
    $('#best').textContent = '挑战与纪录'
    $('#best').parentElement.title = best
      ? names[s.diff] + '最高分  ' + best
      : '查看本地纪录，快速开始自由巡游活动'
    const weather = $('.weather')
    const key = profile.id + rainy
    if (weather.dataset.s !== key) {
      weather.dataset.s = key
      weather.innerHTML =
        (rainy ? icon('rain') + '小雨' : icon('sun') + (campus ? '晚霞' : '雨后')) +
        ' <i></i> ' +
        profile.time +
        ' <i></i> ' +
        profile.station
    }
  }
  hint(text, ms = 2230) {
    clearTimeout(this.timer)
    if (!text) {
      this.toast.hidden = true
      return
    }
    this.toast.textContent = text
    this.toast.hidden = false
    this.timer = setTimeout(() => (this.toast.hidden = true), ms)
  }
  records() {
    const g = this.g,
      { record: r, profile: m, tour, circuit } = g
    const campus = m.id === 'campus'
    const score = (n) => (n ? Math.floor(n).toLocaleString('zh-CN') + ' 分' : '—')
    const best = r.race ? stamp(r.race, true) : '还未完赛'
    const grade = circuit.times.findIndex((t) => t >= r.race)
    const medal = r.race ? ['金牌', '银牌', '铜牌'][grade] || '完赛' : ''
    const section = (item, ico, name, detail, result, won) =>
      '<button class="record-link" data-challenge="' +
      item +
      '">' +
      icon(ico) +
      '<span><b>' +
      name +
      '</b><small>' +
      detail +
      '</small></span><em class="' +
      (won ? 'earned' : '') +
      '">' +
      result +
      '</em>' +
      icon('arrow') +
      '</button>'
    const activities = [
      section(
        'job',
        campus ? 'book' : 'drone',
        m.job.title,
        campus ? '下园教学楼 B · 答对两题通过' : '新湖路东段 · ' + names[g.settings.diff],
        jobRecord(g),
        campus ? r.examBest >= 2 : r.flights[g.settings.diff]
      ),
      section(
        'race',
        'clock',
        campus ? '环校计时赛' : '环城计时赛',
        (circuit.length / 1000).toFixed(2) + ' 公里　·　' + circuit.times[0] + ' 秒内获金牌',
        medal + ' ' + best,
        r.race
      ),
      section(
        'pursuit',
        'pulse',
        '巡警追缉演练',
        '跟车锁定后按 Q，命中三次',
        r.pursuit ? stamp(r.pursuit, true) : '尚未完成',
        r.pursuit
      ),
      section(
        'local',
        campus ? 'target' : 'sun',
        campus ? '上园十球挑战' : '湾区之光摩天轮',
        campus ? '按住空格，在绿色区间松手' : '环视海岸线，按 G 进入摄影',
        campus ? r.hoops + ' / 25 分' : r.rides ? '已乘坐 ' + r.rides + ' 圈' : '尚未乘坐',
        campus ? r.hoops : r.rides
      ),
      section('album', 'camera', '街景图鉴', '选一个地标，跟随路标前往', tour.count + ' / 6 张', tour.count),
    ]
    return (
      '<div class="records">' +
      '<div class="record-heading"><strong>' +
      m.title +
      '</strong><span>行动与增援　/　最高纪录</span></div>' +
      '<table><thead><tr><th>难度</th><th>行动得分</th><th>增援波次</th><th>增援得分</th></tr></thead><tbody>' +
      names
        .map(
          (name, i) =>
            '<tr class="' +
            (i === g.settings.diff ? 'selected' : '') +
            '"><td>' +
            name +
            '</td><td>' +
            score(r.scores[i]) +
            '</td><td>' +
            (r.waves[i] ? '第 ' + r.waves[i] + ' 波' : '—') +
            '</td><td>' +
            score(r.survival[i]) +
            '</td></tr>'
        )
        .join('') +
      '</tbody></table><div class="record-heading"><strong>自由巡游</strong><span>点击下方项目直接出发</span></div>' +
      '<div class="record-shortcuts">' +
      activities.join('') +
      '</div></div>'
    )
  }
  open(mode) {
    this.mode = mode
    this.sheet.dataset.mode = mode
    this.hint('')
    const s = this.g.settings
    if (mode === 'settings') {
      const range = (label, k, min, max, step = 5) =>
        `<label class="opt"><span>${label}</span><em><input type="range" min="${min}" max="${max}" step="${step}" value="${Math.round(s[k] * 100)}" data-opt="${k}"><output>${Math.round(s[k] * 100)}%</output></em></label>`
      const toggle = (label, k) =>
        `<label class="opt">${label}<input type="checkbox" data-opt="${k}" ${s[k] ? 'checked' : ''}></label>`
      this.sheet.innerHTML = page(
        '游戏设置',
        `
      <div class="opt">画面质量 ${groups('quality', qualities, s.quality)}</div>
      ${range('画面亮度', 'brightness', 65, 135)}
      ${range('鼠标灵敏度', 'sens', 20, 250)}
      ${range('总音量', 'volume', 0, 100, 1)}
      ${toggle('背景音乐', 'music')}
      ${toggle('环境声', 'ambient')}
      ${toggle('当前地图下雨', s.map === 'campus' ? 'campusRain' : 'rain')}
      ${toggle('锁定鼠标转向', 'lockMouse')}
      ${toggle('自由巡游车流', 'traffic')}
      ${toggle('镜头震动', 'shake')}
      ${toggle('默认第一人称', 'first')}
      ${toggle('显示帧率', 'fps')}
      <div class="opt"><small class="note" style="margin:0">画质可切换路面反射和抗锯齿精度。</small><button class="text" data-action="restore">恢复默认</button></div>`
      )
    } else if (mode === 'job') {
      this.sheet.innerHTML = briefing(this.g, names[s.diff], close)
    } else if (mode === 'leave-exam') {
      this.sheet.innerHTML = page(
        '要离开考场吗？',
        '<p class="detail">这次答卷尚未提交，离开后不会计入成绩。</p><div class="tools">' +
          action('close', '继续答题', 'arrow', true) +
          action('leave-job', '离开考场') +
          '</div>'
      )
    } else if (mode === 'records') {
      this.sheet.innerHTML = page(this.g.profile.short + ' · 挑战与纪录', this.records())
    } else if (mode === 'album') {
      this.sheet.innerHTML = page(this.g.profile.short + ' · 街景图鉴', this.g.tour.album())
    } else {
      const keys = [
        ['移动与转向', 'W A S D', '鼠标'],
        ['冲刺 / 跳跃 / 蹲伏', 'Shift', '空格', 'C'],
        ['射击 / 瞄准', '左键', '右键'],
        ['换弹 / 切换武器', 'R', '1 2 3', '滚轮'],
        ['电磁脉冲 / 巡警支援与急救', 'Q', 'X'],
        ['切换人称 / 左右换肩', 'V', 'B'],
        ['上下车或乘坐接驳 / 手刹', 'E', '空格'],
        ['自由巡游 · 车内计时赛 / 取景导航', 'T', 'N'],
        ['开车 · 追缉演练 / 锁定后发射', 'X', 'Q'],
        ['巡游支线 · 导航或取消 / 开始', 'L', 'E'],
        ['考场 · 正确 / 错误 / 下一题', '1', '2', 'Enter'],
        ['自由巡游 · 专属活动导航 / 参加', 'Y', 'E'],
        ['巡游地图 · 标记 / 取消导航', '左键', '右键'],
        ['巡游步行 · 全图直达两端站点', 'M', '8 / 9'],
        ['摄影 · 对准地标 / 收入图鉴', 'Z', 'Enter'],
        ['街区地图 / 街景摄影 / 隐藏界面', 'M', 'G', 'H'],
        ['全屏 / 暂停并释放鼠标', 'F', 'Esc'],
        ['球场蓄力松开投篮 / 观景舱环视', '空格', 'V'],
      ]
      this.sheet.innerHTML = page(
        '操作指南',
        keys
          .map(
            ([label, ...ks]) =>
              `<div class="row"><span>${label}</span><div>${ks.map((k) => '<kbd>' + k + '</kbd>').join('')}</div></div>`
          )
          .join('') +
          `<p class="note">极限增援每三波出现首领，靠近战区里的发光补给可回复生命、刷新技能或加快射击。打开全图会暂停战斗。</p><p class="note">守点和回收信标时请下车进入光圈。红线亮起时横移，按 Q 击晕机械敌人并消除来弹。靠近被干扰的机械犬，按 E 接管。战斗中按 X 呼叫巡警。青色站牌可直接往返两个区域。</p><p class="note">方向键也能转向，按 J 射击、K 瞄准、Z 精细转向。驾驶时按 W 加速、S 刹车或倒车，滚轮调节车距。</p>`
      )
    }
    this.sheet.hidden = false
    this.sheet.querySelector('.ic').focus({ preventScroll: true })
  }
  close() {
    this.sheet.hidden = true
    this.mode = ''
    this.sheet.textContent = ''
  }
  render() {
    const { state, settings, sim } = this.g
    this.close()
    this.hint('')
    this.el.hidden = false
    this.home.hidden = state !== 'menu'
    this.dialog.hidden = state === 'menu' || state === 'play' || state === 'photo'
    this.nav.hidden = state !== 'menu' && state !== 'pause'
    this.dialog.dataset.kind = state
    this.dialog.innerHTML = ''
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    this.refresh()
    if (this.dialog.hidden) return
    if (state === 'exam') {
      this.dialog.innerHTML = renderExam(this.g)
      return
    }
    let body = '',
      t = sim.target?.name || this.g.space.district(sim.p).name
    const acc = sim.shots ? Math.round((sim.hits * 100) / sim.shots) : 0
    const stats = `<div class="stats">${[
      ['解除威胁', sim.kills],
      ['命中率', acc + '%'],
      ['用时', stamp(sim.time)],
      ['得分', sim.score],
    ]
      .map(([name, v]) => `<div class="stat">${name}<b>${v}</b></div>`)
      .join('')}</div>`
    const wave = sim.endless,
      record = this.g.record
    if (state === 'pause') {
      body = `<div class="overline">${sim.incident ? '支线 · ' + names[sim.difficulty] : wave ? '极限增援 · ' + names[sim.difficulty] + ' · 第 ' + wave.wave + ' 波' : sim.free ? '自由巡游' : names[sim.difficulty] + '  /  0' + (sim.stage + 1) + ' · ' + two(sim.targets.length)}　${t}</div>
       <h2>已暂停</h2>
       <div class="detail">${this.g.outings?.active ? this.g.profile.activity.name + '　·　回到游戏按 E 离开' : sim.free ? '探索' + this.g.profile.name + '　·　街景 ' + this.g.tour.count + ' / 6' : sim.title + '　' + (sim.objective?.text || '按 M 查看地图')}</div>
       <div class="actions">
       ${action('resume', '继续游戏', 'arrow', true)}
       ${action('photo', '街景摄影', 'pin', false, '<span class="tag">G</span>')}
       ${sim.free && !this.g.outings?.active ? action('album', '街景图鉴与导航', 'path') : ''}
       ${sim.free && !sim.racing && !this.g.outings?.active ? action('job-route', (this.g.tour.site === this.g.profile.job ? '取消导航' : '导航') + ' · ' + this.g.profile.job.name, 'pin', false, '<span class="tag">L</span>') : ''}
       ${sim.incident ? action('leave-job', '结束支线，继续巡游', 'path') : ''}
       ${action('help', '操作指南', 'keys')}
       ${action('menu', '返回主菜单', '', '', `<span class="tag">结束本局</span>`)}
       </div>`
    } else if (state === 'upgrade') {
      const summary = wave
        ? '第 ' + wave.wave + ' 波已守住　/　奖励 +' + sim.bonus + '　/　' + sim.score + ' 分'
        : '区域 0' + (sim.stage + 1) + ' 已清空　 /　' + t
      const signal = wave
        ? '下一波' +
          ((wave.wave + 1) % 3 === 0 ? '迎战首领' : '') +
          '　·　' +
          (wave.isBoss ? '技能、生命、弹匣全部恢复' : '恢复 20 生命，弹匣补满')
        : '下一站 · ' +
          sim.targets[sim.stage + 1].name +
          '　' +
          (sim.stage === 2 ? '横移躲避扇射，按 X 呼叫巡警' : '生命值和弹匣将自动补满')
      body = `<div class="overline">${summary}</div><h2>${wave && wave.wave > 3 ? '选择下一波战术' : '选择一项升级'}</h2>
       <p class="detail">${signal}</p>
       <div class="choices">${sim.choices
         .map(
           (v, i) => `<button class="choice" data-pick="${i}">
         <kbd>${i + 1}</kbd>${icon(tags[(wave ? (wave.wave - 1) % 3 : sim.stage) * 3 + i])}
         <strong>${v.name}</strong><p>${v.desc}</p></button>`
         )
         .join('')}</div>`
    } else if (sim.incident) {
      const won = state === 'won'
      body = `<div class="end">
        <div class="overline">影石 · 失控试飞　/　${names[sim.difficulty]}　/　游戏虚构任务</div>
        <h2>${won ? '任务完成' : '任务失败'}</h2>
        <p class="detail">${won ? '9 架故障无人机已全部摧毁，试飞队列已关闭。' : '已摧毁 ' + sim.kills + ' / ' + sim.total + ' 架。瞄准黄色中继机，让整组停机 3 秒。'}</p>
        ${stats}
        <p class="detail">中断编队　${sim.incident.breaks} / 3　　${names[sim.difficulty]}最高分　${record.flights[sim.difficulty] || '—'}</p>
        <div class="tools">
          ${won ? action('leave-job', '继续巡游', 'path', true) : action('retry', '重新挑战', 'arrow', true)}
          ${won ? action('retry', '再战一次') : action('leave-job', '继续巡游')}
          ${action('menu', '主菜单')}
        </div></div>`
    } else if (wave) {
      body = `<div class="end">
        <div class="overline">极限增援 · ${names[sim.difficulty]}　 /　${t}</div>
        <h2>坚守至第 ${wave.wave} 波</h2>
        <p class="detail">成功守住 ${wave.cleared} 波　·　${this.g.profile.short}最高第 ${record.waves[sim.difficulty]} 波</p>
        ${stats}
        <p class="detail">本难度最高分　${record.survival[sim.difficulty]}</p>
        <div class="tools">
         ${action('endless', '再战一局', 'arrow', true)}
         ${action('menu', '返回主菜单')}
        </div></div>`
    } else {
      const won = state === 'won'
      const info = won
        ? this.g.profile.title + '完成，' + this.g.profile.short + '的四个区域已解除警报。'
        : '可从本区域重新出发，保留此前选择的升级。'
      body = `<div class="end">
      <div class="overline">${names[sim.difficulty]}　 /　区域 0${sim.stage + 1} · ${t}</div>
      <h2>${won ? '行动完成' : '行动中止'}</h2><p class="detail">${info}</p>
      ${stats}
      <p class="detail">${won ? '本难度最高分　' + this.g.record.scores[sim.difficulty] : '提示 · 保持横向移动，按 Q 清除周围的来弹。'}</p>
      <div class="tools">
       ${won ? action('free', '自由巡游', 'path', true) : action('retry', '从此处重试', 'arrow', true)}
       ${won ? action('mission', '再来一次') : ''}
       ${action('menu', '返回主菜单')}
      </div></div>`
    }
    this.dialog.innerHTML = '<div class="overlay">' + body + '</div>'
  }
}

import {ferryAction,ferryPrompt}from './water-trip.js'
import {installScreen} from './openair.js'
import {driverLight,phase} from './junctions.js'
import { RouteMarkers } from './route-markers.js'
import { Beacons } from './beacons.js'
import { nearPort } from './ports.js'
import { icon } from './icons.js'
import { layout, prefs, timeIcons, starts } from './panels.js'
import {bicycle}from './cycling.js'
import { Pilot, modes } from './pilot.js'
import { Controls } from './controls.js'
import { Ambience } from './ambience.js'
import { StreetLife } from './life.js'
import { Dressing } from './dressing.js'
import { Contact } from './contact.js'
import { Fleet } from './vehicles.js'
import { Cockpit } from './cockpit.js'
import { rideHud, rideAction, findTrain, walkIn } from './rail-hud.js'
import { busAction, boardBus } from './bus-hud.js'
import { MetroRide } from './metro-ride.js'
import { MetroScene } from './metro-scene.js'
import { MapPanel } from './map-panel.js'
import { destinations } from './journeys.js'
import { guide } from './navigation.js'
import { periods } from './render.js'
import {
  PI,
  TAU,
  level,
  angle,
  max,
  min,
  distance,
  hypot,
  clamp,
  sin,
  cos,
  abs,
  round,
  meters,
  mix,
} from './geo.js'
const $ = (q) => document.querySelector(q)
const $$ = (q) => document.querySelectorAll(q)
const storeKey = 'wh-city-ramble.1'
const display = (q, yes) => ($(q).hidden = !yes)
const text = (q, value) => {
  let n = $(q)
  if (n.textContent !== String(value)) n.textContent = value
}
const saveBlob = (blob, name) => {
  let a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 2500)
}
const homeViews = [
  [231, 53, -986, -877, 51, -313, 57, 1],
  [-1171, 41, -526, -298, 37, 14, 57, 0],
  [-609, 19, -997, -132, 29, -2174, 61, 1],
  [523, 65, 265, 675, 62, 325, 53, 0],
]
export function options() {
  const base = {
    assist: true,
    signals: true,
    rain: false,
    time: 0,
    quality: matchMedia('(pointer:coarse)').matches ? 0 : 1,
    life: true,
    labels: true,
    touch: matchMedia('(pointer:coarse)').matches,
    sound: true,
    stars: [],
    last: null,
  }
  try {
    const val = JSON.parse(localStorage.getItem(storeKey))
    if (val) {
      for (const opt of ['touch', 'life', 'sound', 'labels', 'rain', 'assist', 'signals'])
        if (typeof val[opt] === 'boolean') base[opt] = val[opt]
      if ([0, 1, 2, 3].includes(val.time)) base.time = val.time
      if ([0, 1, 2].includes(val.quality)) base.quality = val.quality
      if (Array.isArray(val.stars))
        base.stars = val.stars
          .filter(
            (t) =>
              typeof t?.name === 'string' &&
              t.dest &&
              Number.isFinite(t.x) &&
              Number.isFinite(t.z) &&
              modes[t.mode],
          )
          .slice(0, 60)
      let p = val.last
      if (p && [p.x, p.y, p.z, p.yaw].every(Number.isFinite) && modes[p.mode]) base.last = p
    }
  } catch {}
  return base
}
export class Explorer {
  constructor(r, g, o) {
    this.g = g
    this.r = r
    this.options = o
    this.state = 'home'
    this.origin = 0
    this.hide = false
    this.active = false
    this.previous = 'home'
    this.debugStop = false
    this.dirty = true
    this.paused = false
    this.clock = this.lastHud = this.lastSnd = this.lastSave = this.lastGeo = 0
    this.timeOffset = Number.NEGATIVE_INFINITY
    this.tween = 0
    this.qMark = null
    $('#ui').innerHTML = layout(o.last)
    this.u = new Pilot(g, (s) => this.toast(s))
    this.fleet = new Fleet(r)
    this.life = new StreetLife(r, g)
    this.cockpit = new Cockpit(r)
    this.contact = new Contact(r)
    this.dressing = new Dressing(r, g)
    this.sites = destinations(g)
    this.audio = new Ambience(o)
    this.map = new MapPanel(this)
    installScreen(r,this.map.views,this.map.thumbs)
    this.labels = new Beacons(this)
    this.markers = new RouteMarkers(r)
    this.controls = new Controls(this)
    this.fpsStats = { frames: 0, seconds: 0, fps: 0 }
    this.renderSettings()
    this.chooseOrigin(0)
    this.go('home')
    this.frame = (now) => this.tick(now)
    this.gpuLost = false
    // Chrome may evict a context under memory pressure. Three.js rebuilds its
    // resources on restore. Invalidate the application-level cached passes too.
    r.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      this.gpuLost = true
      this.controls.reset()
      this.save()
      this.audio.update(this.u, this.g, false)
      const box = $('#load')
      box.hidden = false
      text('#load p', '正在恢复三维画面，位置已保留')
    })
    r.canvas.addEventListener('webglcontextrestored', () => {
      r.preset(this.options.quality)
      r.u.reflectActive.value = r.u.roadMirror.value = 0
      r.shx = Infinity
      this.cockpit.last = null
      this.lastFrame = 0
      this.gpuLost = false
      this.dirty = true
      $('#load').hidden = true
    })
    window.addEventListener('pagehide', () => this.save())
  }
  markDirty() {
    this.dirty = true
  }
  toast(s, d = 3100) {
    if (!s) return
    if (this.options.touch) {
      const hints = [
        '左侧摇杆移动 · 拖动画面环看 · 右侧跳跃',
        '摇杆前后加减速，左右转向 · 右侧刹车',
        '摇杆前后行船，左右转舵 · 右侧停船',
        '左侧摇杆飞行 · 右侧箭头升降',
        '摇杆推前起飞 · 右侧箭头升降',
      ]
      for (let i = 0; i < modes.length; i++)
        if (s.includes(modes[i].hint)) s = s.replace(modes[i].hint, hints[i])
      s = s
        .replace(bicycle.hint,'摇杆前后加减速，左右转向 · 点步行下车')
        .replace('按 WASD 接管', '推摇杆接管')
        .replace('按 E 返回地面', '点下方按钮返回地面')
        .replace('按 E 下车游览', '点下方按钮下车')
        .replace('按 3 登船', '点「游船」登船')
        .replace('按 1 上岸', '点「步行」上岸')
        .replace('按 R 回到路上', '点「步行」下车')
        .replace('按 V 切换上层前排视角', '点视角切换到上层前排')
        .replace('按 V 切换甲板视角', '点视角切换到甲板')
        .replace('按 E 下船', '点下方按钮下船')
    }
    const t = $('.toast')
    t.hidden = false
    t.textContent = s
    clearTimeout(this.toastTimer)
    this.toastTimer = setTimeout(() => (t.hidden = true), d)
  }
  renderSettings() {
    const o = this.options
    this.u.assist = o.assist
    this.u.obeyLights=o.signals
    $('#prefs').innerHTML = prefs(o)
    $('.labelToggle').ariaPressed = String(o.labels)
    $('#ui').classList.toggle('touch', o.touch)
    for (let b of $$('.actions .audio')) {
      b.innerHTML = icon(o.sound ? 'sound' : 'mute')
      b.title = (o.sound ? '关闭' : '打开') + '环境声 N'
      b.ariaPressed = String(o.sound)
    }
    for (let b of $$('.maximise')) b.innerHTML = icon(document.fullscreenElement ? 'shrink' : 'full')
    $('.actions .time').innerHTML =
      icon(o.rain ? 'rain' : timeIcons[o.time], 18) +
      (o.rain ? ['细雨', '暮雨', '夜雨', '晨雨'][o.time] : periods[o.time].name)
    display('#continue', !!o.last)
    if (o.last) text('#continue span', o.last.label || modes[o.last.mode].name)
  }
  resize() {
    this.r.resize()
    if (this.state === 'map') {
      this.map.a.resize()
      this.map.redraw()
    }
    this.dirty = true
  }
  save() {
    if (this.active && this.state !== 'home') {
      const p = this.u,
        q = (p.ride||p.bus) ? this.map.originHere().dest : p.lookout?.return || p
      this.options.last = {
        x: q.x,
        y: q.y,
        z: q.z,
        yaw: q.yaw,
        bridge: q.bridge ?? -1,
        mode: p.bus?0:p.mode,
        bike:!!p.bike,
        label: p.bus ? p.bus.current.name+' · 公交站' : p.ride ? p.ride.current.name+' · 站外' : this.locationName() + ' · ' + p.config.name,
      }
    }
    try {
      localStorage.setItem(storeKey, JSON.stringify(this.options))
      return true
    } catch {
      return false
    }
  }
  tabChange() {
    this.paused = document.hidden
    if (document.hidden || !document.hasFocus()) this.save()
    if (document.hidden) this.audio.update(this.u, this.g, false)
    this.lastFrame = 0
    this.dirty = true
  }
  closeToast() {
    clearTimeout(this.toastTimer)
    $('.toast').hidden = true
  }
  go(next) {
    this.closeToast()
    const prev = this.state
    this.state = next
    this.controls.reset()
    display('#hud', next === 'playing' && !this.hide)
    display('#atlas', next === 'map' || (next === 'about' && this.parent === 'map'))
    display('#settings', next === 'settings' || (next === 'about' && this.parent === 'settings'))
    display('#about', next === 'about')
    display(
      '#home',
      next === 'home' || ((next === 'settings' || next === 'about') && this.previous === 'home'),
    )
    if (next === 'home') {
      this.active = false
      this.renderSettings()
    }
    if (next !== 'playing') this.audio.update(this.u, this.g, false)
    document.activeElement?.blur()
    this.lastFrame = 0
    this.dirty = true
    this.lastHud = this.lastGeo = -100
    this.lastSnd = -1
  }
  prepare() {
    if (this.state === 'home') this.seed()
  }
  play() {
    let initial = !this.active
    this.hide = false
    this.active = true
    this.go('playing')
    if (initial) this.r.period(this.options.time, true)
    this.audio.unlock()
    this.modeChanged()
  }
  chooseOrigin(i) {
    this.origin = i
    this.homeAge = 0
    const v = homeViews[i]
    this.r.period(this.forcedTime ?? v[7], true)
    this.r.u.reflectActive.value = 0
    $$('.origin').forEach((e, n) => {
      e.classList.toggle('active', n === i)
      e.ariaPressed = String(n === i)
    })
    text('.place-caption span', starts[i][2])
    this.seed()
    this.dirty = true
  }
  seed() {
    const p = this.u,
      i = this.origin
    p.view = 0
    if (i === 0) {
      const a = homeViews[0]
      p.moveTo(3, a[0], a[2], angle(a[3] - a[0], a[5] - a[2]), 106)
      p.aim = 0.18
    } else if (i === 1) p.reset(1, this.g.bridges[0].place(330, 5.18))
    else if (i === 2) p.moveTo(2, -263, -1045, 0.512)
    else {
      p.reset(0, this.sites[0].dest)
      p.aim = -0.186
    }
  }
  start(saved = false) {
    this.map.a.setPin(null)
    this.u.view = 0
    let p = this.u
    if (saved && this.options.last) {
      const v = this.options.last
      if (
        v.mode < 2 &&
        this.g.inside(v.x, v.z) &&
        this.g.surface(v.x, v.z, v.bridge, v.y).bridge === v.bridge &&
        !this.g.surface(v.x, v.z, v.bridge, v.y).wet
      )
        p.reset(v.mode, v)
      else p.moveTo(v.mode, v.x, v.z, v.yaw, v.y)
      if(v.bike&&p.mode===0)p.mount(true,true)
    } else this.seed()
    this.play()
    this.toast((saved ? '欢迎回来 · ' : '') + p.config.hint, 3700)
  }
  leave() {
    this.save()
    this.map.a.setPin(null)
    this.active = false
    this.previous = 'home'
    this.go('home')
    this.chooseOrigin(this.origin)
  }
  modeChanged() {
    let p = this.u
    $('#hud').classList.toggle('aboard',!!(p.ride||p.bus))
    $('#hud').classList.toggle('busRide',!!p.bus)
    display('#trainHud',!!(p.ride||p.bus))
    $('#hud').classList.toggle('inside', p.view === 1 && p.mode > 0)
    $$('#travelmodes button').forEach((b, i) => {
      const chosen=p.bike?i===5:p.mode===i
      b.classList.toggle('active', chosen)
      b.ariaPressed=String(chosen)
    })
    $('#lift').hidden = $('#sink').hidden = p.mode < 3
    $('#bell').hidden=!p.bike
    text('#brake', p.mode === 0&&!p.bike ? '跳跃' : p.mode > 2 ? '悬停' : '刹车')
    display('.altitude', p.mode >= 3 || !!p.lookout)
    display('#instrument', p.mode !== 0 || !!p.lookout||!!p.bike)
    this.r.u.reflectActive.value = 0
    this.lastHud = this.lastGeo = -100
    if(!p.ride)this.railScene?.reset()
    this.map.a.last = null
    this.dirty = true
    this.lastMark = 0
    this.hud(true)
  }
  walkToMetro(q){ walkIn(this,q) }
  beginBus(plan,index=0){boardBus(this,plan,index)}
  beginRail(plan) {
    if (!plan?.legs?.length) return
    this.map.a.setPin(null)
    this.map.a.plan=null
    new MetroRide(this.u,plan)
    this.play()
  }
  openMap(tab) {
    this.prepare()
    this.previous = this.state
    this.go('map')
    this.map.open(tab, this.previous === 'playing' && tab === 'poi' && this.u.mode === 0)
  }
  back() {
    let s = this.state
    if (s === 'playing') {
      if (this.hide) {
        this.hide = false
        display('#hud', true)
        return
      }
      if (this.u.lookout) {
        this.u.observe()
        this.modeChanged()
        return
      }
      this.previous = s
      this.go('settings')
      this.renderSettings()
    } else if (s === 'map' || s === 'settings') {
      this.go(this.previous)
      if (this.previous === 'playing') {
        this.hide = false
        display('#hud', true)
        this.hud(true)
      }
    } else if (s === 'about') this.go(this.parent)
  }
  setPeriod(t) {
    this.options.time = t
    if (!this.active) this.forcedTime = t
    this.r.period(t, this.state !== 'playing')
    this.r.u.reflectActive.value = 0
    this.renderSettings()
    this.save()
    this.dirty = true
  }
  command(str) {
    const parts = str.split(':'),
      key = parts[0],
      arg = parts[1],
      n = +arg
    let o = this.options,
      p = this.u,
      s = this.state,
      a = this.map.a
    if (key === 'back') {
      this.back()
      return
    }
    if (key === 'full') {
      let vis = document.fullscreenElement
      try {
        ;(vis
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen({ navigationUI: 'hide' })
        ).catch(() => this.toast('可按 F11 进入浏览器全屏'))
      } catch {
        this.toast('当前设备未提供网页全屏')
      }
      return
    }
    if (key === 'about') {
      this.parent = s
      this.go('about')
      return
    }
    if (s === 'about') {
      if (key === 'data' || key === 'fabric') {
        const x = atob($(key === 'fabric' ? '#fabric' : '#db').textContent.trim()),
          u = new Uint8Array(x.length)
        for (let i = 0; i < x.length; i++) u[i] = x.charCodeAt(i)
        saveBlob(
          new Blob([u], { type: 'application/gzip' }),
          key === 'fabric' ? 'fabric.json.gz' : 'wuhan.json.gz',
        )
      }
      return
    }
    if (key === 'sound' || key === 'toggle') {
      const option = key === 'sound' ? 'sound' : arg
      o[option] = !o[option]
      if (option === 'sound' && o.sound) this.audio.unlock()
      if (option === 'assist' && s === 'playing') {
        this.toast(o.assist ? '转向辅助已开 · 保持油门，路口自行转向' : '转向辅助已关')
      }
      if (option === 'rain') {
        this.r.u.rain.value = o.rain ? 1 : 0
        this.r.u.roadMirror.value = this.r.u.reflectActive.value = 0
        if (s === 'playing') this.toast(o.rain ? '江城细雨' : '雨停了', 1450)
      }
      this.renderSettings()
      this.save()
      this.dirty = true
      return
    }
    if (key === 'settings') {
      if (s === 'settings') {
        this.back()
        return
      }
      if (s === 'playing' || s === 'home') {
        this.previous = s
        this.go('settings')
        this.renderSettings()
      }
      return
    }
    if (s === 'settings') {
      if (key === 'home') this.leave()
      if (key === 'period') this.setPeriod(n)
      if (key === 'quality') {
        o.quality = n
        this.r.preset(n)
        this.renderSettings()
        this.save()
        this.dirty = true
      }
      return
    }
    if (key === 'bookmark') {
      if(s==='playing'||(s==='map'&&this.map.tab==='view'))this.map.personal.capture()
      return
    }
    if (key === 'gallery') {
      if (s === 'map') {
        if (this.map.tab === 'view') this.back()
        else this.map.handle('maptab', 'view')
      } else this.openMap('view')
      return
    }
    if(key==='buses'){
      if(s==='map'){
        if(this.map.tab==='bus')this.back()
        else this.map.handle('maptab','bus')
      }else this.openMap('bus')
      return
    }
    if(key==='metro'){
      if(s==='map'){
        if(this.map.tab==='rail')this.back()
        else this.map.handle('maptab','rail')
      }else this.openMap('rail')
      return
    }
    if (key === 'map' || key === 'tours') {
      if (s === 'map') this.back()
      else this.openMap(key === 'map' ? 'poi' : 'tour')
      return
    }
    if (s === 'map') {
      this.map.handle(key, arg)
      return
    }
    if (s === 'home') {
      if (key === 'start' || key === 'resume') this.start(key === 'resume')
      if (key === 'origin') this.chooseOrigin(n)
      return
    }
    if (key === 'labels') {
      o.labels = !o.labels
      this.renderSettings()
      this.save()
      this.toast(o.labels ? '已显示地标名 · 点击可在地图中查看' : '已隐藏地标名', 1490)
      return
    }
    if (key === 'local' && this.map.dir.all[n]) {
      const target = this.map.dir.all[n]
      this.openMap('poi')
      this.map.select(target)
      return
    }
    if (key === 'identify' && this.sites[n]) {
      this.openMap('poi')
      this.map.select(this.sites[n])
      return
    }
    if(key==='bell'&&p.bike){
      p.bike.ring=2.64
      this.audio.bell()
      this.toast('叮铃 · 前方行人请留意',890)
      return
    }
    if(key==='cycle'){
      if(p.bus)busAction(this,'travel','0')
      if(p.ride)rideAction(this,'travel','0')
      p.mount()
      this.map.reroute()
      this.modeChanged()
      return
    }
    if(p.bus&&busAction(this,key,arg))return
    if(p.ride&&rideAction(this,key,arg))return
    if(key==='observe'&&ferryAction(this))return
    if (key === 'travel') {
      p.connect=null
      p.change(n)
      this.map.reroute()
      this.modeChanged()
    }
    if (key === 'observe' && p.mode === 0) {
      const jetty = nearPort(this.g, p.x, p.z, 25)?.port
      if (p.transfer() || p.observe()) this.modeChanged()
      else if(findTrain(this)){
        const near=findTrain(this)
        if(near.ticket?.bus)this.beginBus(near.ticket,near.ticket.boardIndex||0)
        else if(near.bus){this.map.busSite=near.site;this.openMap('bus')}
        else if(near.ticket)this.beginRail(near.ticket)
        else{this.map.railSite=near.site;this.openMap('rail')}
      }
      else if (jetty?.partner != null) {
        const t = this.tours.find((t) => t.liner?.from === jetty.i)
        a.setPin(null)
        p.route(t)
        this.modeChanged()
      }
      return
    }
    if (key === 'observe' && p.mode === 2 && p.liner && !p.tour) {
      const dest = this.g.ports[p.liner.to]
      p.reset(0, { ...dest.point(0, dest.L), y: dest.height(dest.L) + 0.05, yaw: dest.yaw + PI })
      this.modeChanged()
      this.toast('上岸 · ' + dest.name)
    }
    if (key === 'observe' && this.canWalkOn()) {
      const dest = p.stopLeg ? p.stopAt : a.waypoint
      const last = p.stopLeg
      p.change(0)
      const leg = last || this.map.nav.find(p, dest, true)
      a.setPin(dest, leg)
      const q = leg?.path.at(8) || dest.dest
      p.yaw = p.focus = p.face = angle(q.x - p.x, q.z - p.z)
      this.modeChanged()
      this.toast((leg ? '继续步行 · ' : '靠近目标 · ') + dest.name+(leg?' · 按 J 自动走':''))
      return
    }
    if (key === 'observe' && p.mode === 1 && p.stopAt) {
      const dest = p.stopAt
      p.moveTo(0, dest.dest.x, dest.dest.z, dest.dest.yaw)
      if (dest.aim != null) {
        p.aim = dest.aim
        p.grace = 10
      }
      this.modeChanged()
      this.toast('下车游览 · ' + dest.name)
    }
    if (p.lookout?.cinema){
      if(key==='park'){
        p.lookout.paused=!p.lookout.paused
        this.toast(p.lookout.paused?'暂停放映 · J 继续':'继续放映',1280)
        return
      }
      if(key==='nextStop'){p.lookout.seconds=(Math.floor(p.lookout.seconds/6.4)+1)*6.4+.001;return}
    }
    if (key === 'nextStop') this.visitNext()
    if (key === 'center') p.reorient()
    if (key === 'reset') {
      const m = p.mode
      if (p.lookout) p.observe()
      else if (m === 1) p.moveTo(1, p.x, p.z, p.yaw)
      else if (m === 2) {
        const b = this.g.dock(p.x, p.z, true, 19)
        p.moveTo(2, b.x, b.z, b.yaw)
      } else {
        p.cancel(true)
        p.speed = p.cruise = 0
        p.reorient()
      }
      this.modeChanged()
      this.map.reroute()
      this.toast(m === 1 ? '已回到道路' : m === 2 ? '已回到岸边水域' : '镜头已回正')
    }
    if (key === 'lens') {
      if(p.ride||p.bus||p.lookout){
        this.toast('这里可按 K 直接拍照')
        return
      }
      p.toggleLens()
      this.modeChanged()
      this.toast(p.lens?'取景 · 滚轮变焦 · K 拍照 · O 退出':'已返回漫游视角')
      return
    }
    if (key === 'view') {
      if(p.lens){
        p.toggleLens()
        this.modeChanged()
        this.toast('已返回漫游视角')
        return
      }
      if (p.lookout) {
        this.toast('按 E 返回地面后可切换视角')
        return
      }
      p.view = (p.view + 1) % 3
      p.reorient()
      this.modeChanged()
      this.toast(
        p.coach && p.view === 1
          ? '观光巴士上层 · 拖动环看'
          : p.liner && p.view === 1
            ? '上层甲板 · 拖动环看'
            : ['第三人称', '第一人称', '高位俯视'][p.view],
        1550,
      )
    }
    if (key === 'pace' && p.tour) {
      p.rate = p.rate === 4 ? 1 : p.rate * 2
      this.hud(true)
    }
    if(key==='park'&&!p.tour&&a.waypoint){
      this.map.planner.follow()
      return
    }
    if (key === 'park' && p.tour) {
      if (p.parked && p.tour.atStop) {
        p.tour.atStop = null
        p.reorient()
      }
      p.parked = !p.parked
      this.hud(true)
    }
    if (key === 'stop') {
      p.connect=p.sailPass=null
      if (!p.cancel()) {
        a.setPin(null)
        this.toast('已取消标记')
      }
      this.hud(true)
    }
    if (key === 'time') {
      this.setPeriod((o.time + 1) % 4)
      this.toast(
        o.rain ? ['江城细雨', '暮色微雨', '两江夜雨', '东湖晨雨'][o.time] : periods[o.time].desc,
        1690,
      )
    }
    if (key === 'hide') {
      this.hide = !this.hide
      this.closeToast()
      display('#hud', !this.hide)
      if (!this.hide) this.hud(true)
    }
    if (key === 'photo') this.camera()
    this.dirty = true
  }
  camera() {
    const stamp = new Date().toISOString().slice(0, 19).replaceAll(':', '-')
    const label = '武汉漫游-' + this.locationName() + '-' + stamp + '.png'
    this.draw(0, true)
    this.r.canvas.toBlob((blob) => {
      if (blob) {
        saveBlob(blob, label)
        this.toast('风景照片已生成', 1542)
      } else this.toast('无法生成照片')
    }, 'image/png')
  }
  nextStop() {
    const p = this.u,
      t = p.tour
    if (!t?.stops?.length) return null
    if (t.atStop && abs(t.atStop.s - p.progress) > 1) t.atStop = null
    const here = (p.progress * t.itinerary.len) / t.len
    return t.stops.find((v) => v.at > here + 12 && (!t.atStop || v.at > t.atStop.item.at + 1))
  }
  visitNext() {
    const p = this.u,
      t = p.tour,
      next = this.nextStop()
    if (!next) {
      if (t?.guided) this.toast('前方即将抵达目的地')
      return
    }
    // Stop before the closest point, so a storefront is visible beyond
    // the bonnet. Prefer a sightline clear of intervening buildings.
    const v = next.v,
      target = this.g.collision(v.x, v.z, 0.1)
    const lookY = level(v.x, v.z) + clamp((target?.h || 11) * 0.41, 4.8, 36)
    let best = -Infinity,
      chosen = p.progress
    const focus = (next.at * t.len) / t.itinerary.len
    const minS = p.progress
    for (let offset of [27, 46, 13, 64, 6, 89, 115, 0, -15]) {
      const s = max(minS, focus - offset)
      if (s > t.len - 1.3) continue
      const pos = t.at(s),
        dist = distance(pos, v)
      if (dist < 3.2) continue
      let score = -abs(offset - 30) * 0.18
      for (let j = 1; j < 17; j++) {
        const k = j / 17,
          x = mix(pos.x, v.x, k),
          z = mix(pos.z, v.z, k),
          y = mix(pos.y + 3.3, lookY, k)
        const wall = this.g.collision(x, z, 0.15, y)
        if ((wall && wall !== target) || y < level(x, z)) {
          score -= 100
          break
        }
      }
      if (pos.y < level(pos.x, pos.z) - 1.2) score -= 180
      if (score > best) {
        best = score
        chosen = s
      }
    }
    p.parked = true
    p.seek(chosen / t.len)
    p.focus = angle(v.x - p.x, v.z - p.z)
    p.aim = clamp(
      Math.atan2(p.y + (p.view === 1 ? 1.28 : 4.32) - lookY, max(14, distance(v, p))) +
        (p.view === 1 ? 0.185 : 0),
      -0.49,
      0.28,
    )
    p.grace = 180
    t.atStop = { s: p.progress, item: next }
    this.toast(next.side + ' · ' + v.name + '　按 J 继续行驶', 2500)
    this.hud(true)
  }
  takeControl(trip = this.u.tour) {
    if (!trip || this.u.bus) return
    this.u.cancel()
    if (!trip.guided) return
    this.map.a.setPin(trip.destination, trip.itinerary, trip)
    this.modeChanged()
    this.toast(trip.bike?'已接管骑行 · 继续沿蓝色箭头骑行':trip.onFoot?'自由步行 · 继续沿蓝色箭头走':'已接管驾驶 · 继续沿蓝色箭头行驶')
  }
  canWalkOn() {
    const p = this.u,
      a = this.map.a
    if (p.mode !== 1 || p.tour) return false
    if (p.stopLeg) return true
    return !!(
      a.waypoint &&
      a.autoRoad &&
      !a.autoRoad.walk &&
      distance(p, a.autoRoad.finish) < 24 &&
      distance(p, a.waypoint.dest) > 18
    )
  }
  locationName() {
    if(this.u.bus)return this.u.bus.line.name+'-'+this.u.bus.current.name
    if(this.u.ride)return this.u.ride.line.label+'-'+this.u.ride.current.name
    const p = this.u
    if(p.lookout?.cinema)return p.lookout.paused?'梅操 · 暂停放映':'梅操 · 江城留影'
    if(p.lookout?.balloon)return '东湖彩旦 · '+(p.y>=154.4?'高空观景':'缓缓升空')
    if (p.lookout) return p.lookout.name + '观景台'
    if (p.bridge >= 0) return this.g.bridges[p.bridge]?.name
    if(p.mode<2 && p.y < 3.28) {
      const below=this.g.surface(p.x,p.z,p.bridge,p.y,p.mode)
      if(below.way?.tube) return below.way.name || '地下通道'
    }
    const dock = nearPort(this.g, p.x, p.z, 38)
    if (dock && p.mode < 3) return dock.port.name
    if (p.liner) return p.tour ? p.liner.name : this.g.ports[p.liner.to].name
    if (p.mode === 2) return this.g.landmarkName(p.x, p.z)
    let close = 110,
      spot = null
    for (let q of this.sites) {
      let d = min(distance(q, p), distance(q.dest, p))
      if (d < close) {
        spot = q
        close = d
      }
    }
    if (p.mode === 1) {
      const n = this.g.nearest(p.x, p.z, {
        maxKind: 5,
        named: true,
        radius: 22,
        valid: (r) => !(r.rule & 4) || p.y < level(p.x, p.z) - 0.3,
      })
      if (n) return n.r.name
    }
    if (!spot && p.mode === 0) {
      for (const v of this.map.dir.around(p.x, p.z, 66)) {
        const d = distance(v, p) + (v.rank < 55 ? 19 : 0)
        if (d < close && v.cat !== '公交') {
          spot = v
          close = d
        }
      }
    }
    return spot ? spot.name : this.g.landmarkName(p.x, p.z)
  }
  streetInfo(){
    const p=this.u
    if(p.mode!==1){display('#streetInfo',false);return}
    const near=p.tour?.roadAt?p.tour.roadAt(p.progress):this.g.nearest(p.x,p.z,{maxKind:5,radius:26,valid:r=>!(r.rule&1)&&(!r.tube||p.y<3)})?.r
    const limit=near?.maxspeed
    const control=driverLight(this.g,p)
    display('#streetInfo',!!limit||!!control)
    display('#signSpeed',!!limit)
    display('#signalPreview',!!control)
    if(limit){
      text('#signSpeed',limit)
      $('#signSpeed').classList.toggle('over',abs(p.speed)*3.6>limit+.5)
    }
    if(control){
      const s=phase(p.lightTime,control.mark.phase),el=$('#signalPreview')
      const waiting=control.distance<1.1&&s.state!=='go'&&p.speed<.37
      el.dataset.state=s.state
      el.title=(control.mark.osm?'地图标注':control.mark.survey?'资料核对':'推定路口')+' · 游戏灯色'+(control.mark.road?' · '+control.mark.road:'')
      text('#signalMeters',waiting?'等灯':Math.max(0,round(control.distance))+' m')
      text('#signalSeconds',s.seconds+' s')
    }
  }
  hud(force = false) {
    let p = this.u,
      g = this.g,
      a = this.map.a
    if (this.state !== 'playing') return
    const sec = this.clock
    if (!force && sec - this.lastHud < 0.092) return
    this.lastHud = sec
    if(p.ride||p.bus){
      rideHud(this,force)
      if(sec-this.lastSave>8.5){this.lastSave=sec;this.save()}
      return
    }
    const t = p.tour
    if (!this.hide) {
      a.updateMini(p, force)
      this.streetInfo()
      let speed = round(abs(p.speed) * 3.6)
      text('#speed', speed)
      text('#alt',round(p.lookout?.balloon?p.y-4.45:p.y))
      $('.gauge i').style.width = min(100, (abs(p.speed) / p.config.fast) * 100) + '%'
      const next = this.nextStop()
      display('#alongStop', !!next)
      if (next) {
        const left = max(0, (next.at * t.len) / t.itinerary.len - p.progress)
        text('#stopLabel', '沿途 · 前方 ' + meters(left) + ' · ' + next.side)
        text('#stopTitle', next.v.name)
      }
      display('.tracking', !!(a.waypoint || t))
      if (t || a.waypoint) {
        display('.routeicon', !t)
        display('#pace', !!t)
        display('#pauseTrip', !!t)
        const canFollow=!t&&a.autoRoad&&!p.lookout&&p.mode<2
        display('#followPin', !!canFollow)
        if(canFollow)text('#followPin',p.bike?'自动骑行':p.mode===0||this.canWalkOn()?'自动步行':'自动驾驶')
        display('#progress', !!t)
        if (t) {
          const bar = $('#progress'),
            pause = $('#pauseTrip')
          if (!p.scrubbing) bar.value = round((p.progress / t.len) * 10000)
          bar.style.setProperty('--amount', bar.value / 100 + '%')
          if (pause.ariaPressed !== String(p.parked)) {
            pause.ariaPressed = String(p.parked)
            pause.innerHTML = icon(p.parked ? 'play' : 'pause', 15)
            pause.ariaLabel = p.parked ? '继续观光' : '暂停观光'
            pause.title = pause.ariaLabel + ' J'
          }
          text('#pace', p.rate + '×')
        }
        const target = t || a.waypoint
        let remain = t ? t.len - p.progress : distance(target, p)
        display('#guide', !t || !!t.guided)
        if (!t || t.guided) {
          const info = t ? guide(t.itinerary, p, t.itinerary.finish) : guide(a.autoRoad, p, a.waypoint.dest)
          if (!t && info.near > (p.mode === 0 ? 45 : 85) && this.clock - this.lastMark > 4.2) {
            this.lastMark = this.clock
            this.map.reroute()
          }
          if (!t) remain = info.remain
          text('#guide', t?.atStop ? '停车看景 · ' + t.atStop.item.v.name : info.hint)
          $('.routeicon svg').style.transform = 'rotate(' + info.angle + 'rad)'
        }
        text(
          '#routeTitle',
          (t?.liner?(t.liner.lake?'游船 · ':'轮渡 · '):t?.bike?'骑行 · ':t?.onFoot?'步行 · ':t?.taxi ? '开往 · ' : t ? '观光 · ' : '') + target.name + '　' + meters(remain),
        )
      }
      display('#event', false)
      const sailing=ferryPrompt(p),tower = p.viewpoint(),
        lift = p.lift(),
        train=findTrain(this),
        onBank = p.mode === 0 && nearPort(g, p.x, p.z, 23)
      if(sailing){
        display('#event',true)
        $('#event').innerHTML='<kbd>E</kbd> <span></span>'
        text('#event span',sailing)
      }else if (lift) {
        display('#event', true)
        $('#event').innerHTML = '<kbd>E</kbd> ' + lift.a.town + '桥头 · ' + (lift.top ? '下桥' : '上桥')
      } else if (this.canWalkOn()) {
        display('#event', true)
        const d = p.stopLeg ? meters(p.stopLeg.len + p.stopLeg.fromGap + p.stopLeg.toGap) : ''
        $('#event').innerHTML = '<kbd>E</kbd> 下车步行 ' + d
      } else if (p.stopAt) {
        display('#event', true)
        $('#event').innerHTML = '<kbd>E</kbd> 下车游览'
      } else if (p.mode === 0 && (tower || p.lookout)) {
        display('#event', true)
        $('#event').innerHTML = '<kbd>E</kbd> ' + (p.lookout?.cinema?'起身离座':p.lookout?.photo?'返回红墙':p.lookout?'返回地面':tower.cinema?'入座观影':tower.photo?'花窗取景':'登上' + tower.name)
      }else if(train){
        display('#event',true)
        $('#event').innerHTML='<kbd>E</kbd> <span></span>'
        text('#event span',train.name)
      } else if (onBank?.port?.partner != null) {
        display('#event', true)
        $('#event').innerHTML = '<kbd>E</kbd> 搭'+(onBank.port.type===0?'游船':'轮渡')+'去' + g.ports[onBank.port.partner].name
      } else if (p.liner && !t) {
        display('#event', true)
        $('#event').innerHTML = '<kbd>E</kbd> 下船 · ' + g.ports[p.liner.to].name
      } else if (onBank) {
        display('#event', true)
        $('#event').innerHTML = '<kbd>3</kbd> 登船 · ' + onBank.port.name
      } else if (!t && p.mode === 2 && (g.shore(p.x, p.z, 42) < 32 || nearPort(g, p.x, p.z, 54))) {
        display('#event', true)
        $('#event').innerHTML = '<kbd>1</kbd> 上岸'
      }
      $('#event').dataset.act =
        sailing||p.liner && !t
          ? 'observe'
          : p.mode === 2
            ? 'travel:0'
            : onBank && onBank.port.partner == null && !tower && !lift && !train
              ? 'travel:2'
              : 'observe'
      if (this.options.touch) {
        const kbd = $('#event kbd')
        if (kbd) kbd.hidden = true
      }
      text(
        '#hint',
        p.lookout?.cinema?'J 暂停 / 继续 · Y 下一张 · 滚轮变焦 · E 离座':p.lookout
          ? '拖动环看 · 滚轮变焦 · E 返回地面'
          : t
            ? t.guided
              ? 'Y 看景 · J 播放 / 暂停 · X 倍速 · WASD 接管'
              : '拖动环看 · J 暂停 · X 倍速 · WASD 接管'
            : p.bike
              ? (p.bike.push?'推行中 · ':'')+'W 蹬车 · A / D 转向 · Q 铃 · 空格 刹车 · Shift 加速'
              : p.mode >= 3
              ? 'WASD 飞行 · E 升 Q 降 · Shift 加速 · V 视角'
              : p.mode === 1
                ? 'W / S 加减速 · A / D 转向 · Z 辅助' + (p.assist ? '开' : '关') + ' · V 视角'
                : 'WASD 移动 · 拖动环看 · Shift 加速 · V 视角',
      )
      if (force || sec - this.lastGeo > 0.34) {
        this.lastGeo = sec
        let district = g.region(p.x, p.z)
        if (p.bridge >= 0) district = '武汉 · 跨江'
        else if (p.mode === 2) district = '武汉 · 水上'
        else if (p.mode > 2) district += ' · 空中'
        if(p.bike)district+=p.bike.push?' · 推行':' · 骑行'
        text('#district', district)
        text('#road', this.locationName())
      }
    }
    if (a.waypoint && distance(a.waypoint.dest, p) < (p.mode > 2 ? 60 : 17)) {
      this.toast('已到达 · ' + a.waypoint.name)
      a.setPin(null)
    }
    if (sec - this.lastSave > 8.5) {
      this.lastSave = sec
      this.save()
    }
  }
  draw(dt = 0, still = false) {
    const { r, g, u, options: o } = this
    if(this.active && u.ride){
      if(!this.railScene)this.railScene=new MetroScene(r)
      this.fleet.root.visible=false
      this.markers.update(null,this.map.a)
      if(u.ride.at.grade>=-6){
        this.dressing.update(u)
        this.life.update(dt,u,o.life)
        this.contact.update(u,this.life,false)
      }
      this.railScene.render(u,dt)
      return
    }
    let p = u,
      water = true
    if (!this.active) {
      this.homeAge += dt
      let [x, y, z, tx, ty, tz, fov] = homeViews[this.origin]
      let shift = sin(this.homeAge * 0.069)
      x += shift * [28, 1.5, 21, 8][this.origin]
      z += shift * [24, 1.2, 44, 9][this.origin]
      p = { x, z, y, mode: 3, yaw: angle(tx - x, tz - z), speed: 0 }
      if (innerWidth / innerHeight < 1.14 && this.origin === 0) {
        tx -= 148
        tz -= 91
      }
      r.look(p, { x: tx, y: ty, z: tz }, fov)
      this.fleet.root.visible = false
    } else {
      r.look(...u.camera())
      this.labels.update()
      this.fleet.update(dt, u)
      if(u.lens)this.fleet.root.visible=false
      water = u.mode === 2 || u.mode > 2 || u.bridge >= 0 || g.wet(u.x, u.z) || this.waterNear(p)
    }
    this.markers.update(this.active && !this.hide && !still ? p : null, this.map.a)
    this.dressing.update(p)
    this.life.update(dt, p, o.life)
    this.contact.update(p, this.life, this.active)
    if (still) r.u.reflectActive.value = 0
    r.render(dt, p, water)
    if (this.active&&!p.lens) this.cockpit.render(r, p)
  }
  waterNear(p) {
    const v = this.qMark
    if (!v || distance(v, p) > 71) {
      this.qMark = { x: p.x, z: p.z, near: this.g.wg.query(p.x, p.z, 346).some((a) => a.big) }
    }
    return this.qMark.near
  }
  launch() {
    this.draw(0.012, true)
    this.dirty = false
    $('#load').hidden = true
    $('#ui').hidden = false
    this.lastFrame = 0
    requestAnimationFrame(this.frame)
  }
  tick(now) {
    requestAnimationFrame(this.frame)
    if (this.paused || this.debugStop || this.gpuLost) return
    let playing = this.state === 'playing',
      home = this.state === 'home'
    if (!this.dirty && ((!playing && !home) || (home && now - this.lastFrame < 75))) return
    let raw = this.lastFrame ? (now - this.lastFrame) * 0.001 : 0.0166
    if (playing && raw < 0.0106 && !this.dirty) return
    this.lastFrame = now
    let dt = min(0.117, max(0.001, raw))
    this.clock += dt
    if (playing) {
      const input = this.controls.values()
      let steps = Math.ceil(dt * 75),
        d = dt / steps
      const before = this.u.tour
      for (let j = 0; j < steps; j++) this.u.update(d, input)
      if(before?.guided&&!this.u.tour&&!this.u.stopAt){
        if(before.mode===0&&this.u.progress>=before.len-.01){
          const gap=distance(before.destination.dest||before.destination,this.u)
          if(!ferryPrompt(this.u)&&gap>=17){
            this.map.a.setPin(before.destination)
            this.toast('自动路线结束，距'+before.destination.name+'还有 '+meters(gap)+' · 请按箭头自行前往',3750)
          }
        }else this.takeControl(before)
      }
      this.hud()
      if (this.clock - this.lastSnd > 0.109) {
        this.lastSnd = this.clock
        this.audio.update(this.u, this.g, true)
      }
      this.fpsStats.frames++
      this.fpsStats.seconds += raw
      if (this.fpsStats.seconds > 1) {
        this.fpsStats.fps = round(this.fpsStats.frames / this.fpsStats.seconds)
        this.fpsStats.frames = 0
        this.fpsStats.seconds = 0
      }
    }
    if (home || playing || this.dirty) this.draw(playing || home ? dt : 0.013)
    this.dirty = false
  }
}

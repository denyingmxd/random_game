import { T, V, P, group, loadTextures } from './kit.js'
import { Renderer } from './renderer.js'
import { City } from './city.js'
import { Campus } from './campus.js'
import { Services } from './services.js'
import { sectors } from './sectors.js'
import { RoadGuide } from './gps.js'
import { Pursuit } from './pursuit.js'
import { TrainingCar } from './training-car.js'
import { Tour } from './tour.js'
import { Outings } from './outings.js'
import { Court } from './court.js'
import { Traffic } from './traffic.js'
import { Space, clamp, aimAt, delta, distance } from './space.js'
import { Sim } from './sim.js'
import { inJobArea } from './maps.js'
import { Exam } from './exam.js'
import { beginFlight } from './sim-flight.js'
import { travel } from './sim-mission.js'
import { Circuit } from './circuit.js'
import { Sound } from './audio.js'
import { Controls, Camera } from './input.js'
import { UI, preferences } from './ui.js'
import { Photo } from './photo.js'
import { Hud } from './hud.js'
import { Effects } from './fx.js'

const $ = (id) => document.getElementById(id)
function errorPage(e) {
  console.error(e?.stack || e)
  $('load').hidden = false
  const p = $('loading')
  p.innerText = '街区加载失败，请用支持 WebGL 2 的 Chrome 打开游戏，检查硬件加速设置后重试。'
  const b = document.createElement('button')
  b.textContent = '重新加载'
  b.className = 'bar main'
  b.style.marginTop = '1.3rem'
  b.onclick = () => location.reload()
  p.after(b)
}
class Game {
  constructor(media) {
    this.settings = preferences()
    this.state = 'menu'
    this.t = 24
    this.mt = 0
    this.elapsed = 0
    this.frames = 0
    this.last = 0
    this.dirty = true
    this.sound = new Sound(this, media)
    const r = (this.r = new Renderer($('view'), this.settings))
    r.environment()
    this.worlds = new Map()
    this.attach(this.settings.map)
    this.ui = new UI(this)
    this.input = new Controls(this, $('view'))
    this.camera = new Camera(this)
    window.addEventListener('pagehide', () => this.saveWave())
    this.hud = new Hud(this)
    this.fx = new Effects(this)
    this.traffic = new Traffic(this.r.scene)
    this.training = new TrainingCar(this.r.scene)
    this.photo = new Photo(this)
    this.outings = new Outings(this)
    this.debug()
    this.resize = () => {
      if (!innerHeight || !innerWidth) return
      r.resize()
      this.hud.resize()
      this.dirty = true
    }
    window.addEventListener('resize', this.resize)
    document.addEventListener('visibilitychange', () => {
      this.last = 0
      this.dirty = true
    })
    $('view').addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      if (this.state === 'play') this.pause()
      this.lost = true
      this.ui.hint('显卡连接暂时中断，正在恢复', 12000)
    })
    $('view').addEventListener('webglcontextrestored', () => {
      this.lost = false
      this.r.setup(this.city.street)
      this.dirty = true
      this.ui.hint('已恢复画面')
    })
    this.hud.resize()
    this.ui.render()
    for (let i = 0; i < 18; i++) this.fx.dolls(0.04, this.t, true)
    this.frame(0.016)
    $('load').hidden = true
    if (!(__DEV__ && window.__static)) requestAnimationFrame((ms) => this.loop(ms))
  }
  get record() {
    return this.settings.map === 'campus' ? this.settings.campus : this.settings
  }
  get jobNearby() {
    const s = this.sim,
      job = this.profile.job
    if (!s.free || s.car || s.racing || this.outings?.active || !inJobArea(job, s.p)) return false
    // When a player has parked right at the job, let them choose a car door
    // by stepping towards it, or follow an active job marker to start instead.
    return (
      !s.nearCar ||
      this.tour.site === job ||
      distance(s.p, job) > job.radius ||
      distance(s.p, job) < distance(s.p, s.nearCar) - 0.7
    )
  }
  standAtJob() {
    const s = this.sim,
      job = this.profile.job
    Object.assign(s.p, s.findSpot(job.x, job.z, 0.45), { y: 0, yaw: job.yaw, pitch: job.pitch })
    s.nearest()
  }
  navigateJob() {
    if (!this.sim.free || this.sim.racing || this.outings.active) return
    const job = this.profile.job
    this.tour.select(this.tour.site === job ? -1 : job)
    if (this.hud.big) this.toggleMap()
  }
  beginJob() {
    if (this.state !== 'play' || !this.jobNearby) return
    this.circuit.reset()
    this.pursuit.reset()
    this.tour.cancel()
    this.ui.hint('')
    if (this.profile.job.id === 'exam') {
      this.takeExam()
    } else {
      this.traffic.stop()
      if (beginFlight(this.sim)) this.ready()
    }
  }
  takeExam() {
    this.exam = new Exam(this.exam)
    this.mode('exam')
    this.sound.click(true)
  }
  examAction(which) {
    if (this.state !== 'exam' || this.ui.mode) return
    const a = this.exam
    if (which === 'again' && a.finished) return this.takeExam()
    if (which === 'yes' || which === 'no') {
      if (!a.answer(which === 'yes')) return
      this.sound.click(a.question.answer === a.question.truth)
    } else if (which === 'next') {
      if (!a.next()) return
      if (a.finished) {
        this.record.papers++
        this.record.examBest = Math.max(a.score, this.record.examBest)
        this.ui.save()
      }
      this.sound.click(!a.finished || a.passed)
    } else return
    this.ui.render()
  }
  leaveJob() {
    if (this.state === 'exam') {
      this.input.sync()
      this.mode('play')
    } else if (this.sim.incident) {
      // A free-roam return creates no campaign checkpoint or upgrade.
      const parked = this.sim.cars
      this.resetRound(true)
      this.sim.cars.forEach((car, i) => Object.assign(car, parked[i]))
      this.standAtJob()
      this.ready()
    }
  }
  get destination() {
    return this.pursuit.target || this.circuit.target || this.sim.waypoint || this.tour.waypoint
  }
  get route() {
    if (this.sim.car) return this.gps.points
    return this.sim.free ? this.tour.route : this.sim.route
  }
  attach(id) {
    const r = this.r
    this.outings?.stop(true)
    this.fx?.clear()
    if (this.world) r.scene.remove(this.world.root)
    // Cache only static scenery. Players, opponents, mission state, controls
    // and cameras never migrate between cities.
    let world = this.worlds.get(id)
    if (!world) {
      const root = group(),
        space = new Space(id)
      const city = id === 'campus' ? new Campus(root, space) : new City(root, space)
      const services = new Services(root, space)
      const court = id === 'campus' ? new Court(root, space.profile.activity) : null
      sectors(root)
      world = { root, city, space, services, court }
      this.worlds.set(id, world)
    }
    this.world = world
    this.city = world.city
    this.space = world.space
    this.profile = this.space.profile
    this.settings.map = this.space.mapId
    r.scene.add(world.root)
    r.climate(this.space.mapId)
    r.auto = 1
    // Don't bake the menu character and the old map's cars into the reflections.
    const hide = r.scene.children.filter((o) => o.visible && !o.isLight && o !== r.clouds && o !== world.root)
    for (const o of hide) o.visible = false
    try {
      r.setup(this.city.street)
    } finally {
      for (const o of hide) o.visible = true
    }
    this.resetRound(true)
    this.hero = {
      ...this.sim.p,
      x: 6.28,
      z: this.profile.cars[0].z + 4.2,
      yaw: -0.94,
      pitch: -0.296,
      first: false,
    }
    this.mt = 0
  }
  resetRound(free, endless = false) {
    this.traffic?.stop()
    this.outings?.stop(true)
    this.cabin = false
    this.sim = new Sim(this.space, this.settings.diff, free, endless)
    if (this.sim.endless) this.sim.endless.bestWave = this.record.waves[this.settings.diff]
    this.circuit = new Circuit(this.sim)
    this.pursuit = new Pursuit(this.sim)
    this.tour = new Tour(this)
    this.gps = new RoadGuide(this)
  }
  changeMap(id) {
    if (this.loading || this.state !== 'menu' || !['baoan', 'campus'].includes(id) || id === this.settings.map)
      return
    this.loading = true
    $('loading').textContent = id === 'campus' ? '正在前往香港中文大学（深圳）' : '正在前往宝安中心'
    $('load').hidden = false
    this.ui.hint('')
    this.sound.click(true)
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        try {
          this.attach(id)
          this.input.sync()
          this.camera.reset()
          this.hud.reset()
          this.ui.save()
          this.ui.render()
          this.last = 0
          for (let i = 0; i < 15; i++) this.fx.dolls(0.047, this.t, true)
          this.frame(0.016)
          this.loading = false
          $('load').hidden = true
        } catch (e) {
          errorPage(e)
        }
      })
    )
  }
  invalidate() {
    this.dirty = true
  }
  mode(next) {
    this.state = next
    this.dirty = true
    this.last = 0
    this.elapsed = 0
    this.frames = 0
    if (next !== 'play') {
      this.input.release()
      this.hud.c.hidden = true
    } else {
      this.input.reset()
      this.hud.c.hidden = !this.hud.visible
    }
    this.ui.render()
    this.sound.mix()
    if (next === 'play') this.input.lock()
  }
  ready() {
    this.input.sync()
    this.camera.reset()
    this.camera.tick(0.016)
    this.fx.clear()
    this.hud.reset()
    this.mode('play')
    this.sound.click(true)
  }
  start(free = false, endless = false, activity = '') {
    if (this.loading) return
    this.sound.unlock()
    this.resetRound(free, endless)
    const s = this.sim
    if (free && activity === 'site') this.standAtJob()
    else if (free && activity === 'local') {
      const { x, z } = this.profile.activity
      Object.assign(s.p, { x, z, y: 0, yaw: this.profile.id === 'campus' ? -Math.PI / 2 : Math.PI, pitch: 0.1 })
    } else if (free && (activity === 'race' || activity === 'pursuit')) {
      const car = s.cars[0]
      Object.assign(s.p, { x: car.x, z: car.z + 1.91, yaw: car.yaw })
      s.interact()
    }
    this.ready()
    if (!free) return
    if (activity === 'navigate') {
      this.navigateJob()
      const first = this.tour.route[1] || this.tour.waypoint
      if (first) s.p.yaw = aimAt(s.p, first)
      this.input.sync()
      this.camera.reset()
      this.camera.tick(0.016)
    }
    if (activity === 'local') this.outings.start()
    if (activity === 'race') this.circuit.toggle()
    if (activity === 'pursuit') this.pursuit.toggle()
  }
  retry() {
    if (this.sim.endless) return this.start(false, true)
    if (this.sim.retry()) this.ready()
  }
  choose(i) {
    if (this.sim.upgrade(i)) {
      this.hud.big = false
      this.input.reset()
      this.mode('play')
      this.sound.click(true)
    }
  }
  pause() {
    if (this.state === 'play') {
      this.hud.big = false
      this.mode('pause')
    }
  }
  resume() {
    if (this.state !== 'pause') return
    this.sound.unlock()
    this.mode('play')
    this.sound.click(true)
  }
  saveWave() {
    const s = this.sim
    if (!s.endless) return
    const i = s.difficulty,
      r = this.record
    const high = Math.max(s.endless.bestWave, r.waves[i])
    if (r.waves[i] < high || r.survival[i] < s.score) {
      r.waves[i] = high
      r.survival[i] = Math.max(r.survival[i], s.score)
      this.ui.save()
    }
  }
  menu() {
    this.saveWave()
    this.resetRound(true)
    this.fx.clear()
    this.mode('menu')
    this.sound.click()
  }
  finish() {
    this.saveWave()
    if (this.sim.phase === 'won') {
      const s = this.record,
        i = this.sim.difficulty
      const best = this.sim.incident ? s.flights : s.scores
      best[i] = Math.max(this.sim.score, best[i])
      this.ui.save()
    }
    this.mode(this.sim.phase)
    this.sound.click(this.sim.phase !== 'lost')
  }
  fullscreen() {
    const fail = () => this.ui.hint('浏览器暂时未允许全屏，也可按 F11')
    try {
      const task = document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
      task?.catch(fail)
    } catch {
      fail()
    }
  }
  back() {
    if (this.ui.mode) {
      this.ui.close()
      return
    }
    if (this.state === 'exam') {
      if (this.exam.finished) this.leaveJob()
      else this.ui.open('leave-exam')
      return
    }
    if (this.state === 'play' && this.hud.big) this.toggleMap()
    else if (this.state === 'play') this.pause()
  }
  hotkey(k, target) {
    if (this.ui.mode || this.loading) return false
    if (this.state === 'exam') {
      if (k === 'Digit1' || k === 'Numpad1') this.examAction('yes')
      else if (k === 'Digit2' || k === 'Numpad2') this.examAction('no')
      else if ((k === 'Enter' || k === 'NumpadEnter') && !target.closest('button')) {
        if (this.exam.finished) this.leaveJob()
        else this.examAction('next')
      } else return false
      return true
    }
    if (this.state === 'upgrade' && /^Digit[123]$/.test(k)) {
      this.choose(+k.slice(-1) - 1)
      return true
    }
    if (this.state !== 'play') {
      if (k === 'Enter' && !target.closest('button')) {
        if (this.state === 'pause') this.resume()
        else if (this.state === 'menu') this.start(false)
        else if (this.state === 'lost') this.retry()
        return true
      }
      if (k === 'KeyP' && this.state === 'pause') {
        this.resume()
        return true
      }
      return false
    }
    if (this.outings?.active) {
      if (k === 'KeyV') {
        this.outings.cameraAuto()
        return true
      }
      if (
        ![
          'KeyP',
          'KeyG',
          'KeyH',
          'KeyE',
          'KeyJ',
          'Space',
          'ArrowLeft',
          'ArrowRight',
          'ArrowUp',
          'ArrowDown',
        ].includes(k)
      )
        return true
    }
    if (k === 'KeyL' && this.sim.free && !this.sim.racing) {
      this.navigateJob()
      return true
    }
    if (this.hud.big && !['KeyM', 'Tab', 'KeyP', 'KeyH'].includes(k)) {
      if (this.sim.free && !this.sim.racing && /^Digit[89]$/.test(k)) {
        this.express(Number(k.slice(-1)) - 8)
      } else if (this.sim.free && !this.sim.racing && /^Digit[0-7]$/.test(k)) {
        this.tour.select(Number(k.slice(-1)) - 1)
        this.toggleMap()
      } else if (k === 'KeyN' && this.sim.free && !this.sim.racing) {
        this.tour.next()
        this.hud.update(0)
      }
      return true
    }
    switch (k) {
      case 'KeyP':
        this.pause()
        break
      case 'KeyG':
        this.photo.enter()
        break
      case 'KeyH':
        this.hud.visible = !this.hud.visible
        this.hud.c.hidden = !this.hud.visible
        this.hud.big = false
        this.ui.hint('')
        break
      case 'KeyV':
        if (this.sim.car) {
          this.cabin = !this.cabin
          this.input.sync()
          this.camera.length = 99
          this.ui.hint(this.cabin ? '驾驶舱视角' : '跟车视角', 890)
        } else {
          const v = (this.settings.first = !this.settings.first)
          this.camera.length = 99
          this.ui.save()
          this.ui.hint(v ? '第一人称' : '第三人称', 890)
        }
        break
      case 'KeyB':
        this.camera.left *= -1
        break
      case 'KeyM':
      case 'Tab':
        this.toggleMap()
        break
      case 'KeyX':
        if (!this.sim.free) return false
        if (this.circuit.running) {
          this.ui.hint('先按 T 退出计时赛')
          break
        }
        if (this.circuit.finished) this.circuit.reset()
        if (this.pursuit.toggle()) {
          this.tour.cancel()
          this.traffic.stop()
          this.sound.click(true)
        }
        break
      case 'KeyT':
        if (this.pursuit.running) {
          this.ui.hint('先按 X 退出巡警追缉')
          break
        }
        if (this.pursuit.finished) this.pursuit.reset()
        if (this.sim.free && this.circuit.toggle()) this.tour.cancel()
        break
      case 'KeyY':
        if (this.sim.free) this.tour.select(this.tour.site === this.profile.activity ? -1 : 6)
        break
      case 'KeyN':
        if (this.sim.free) this.tour.next()
        break
      default:
        return false
    }
    return true
  }
  express(index) {
    const s = this.sim,
      stop = s.stops[index]
    if (this.state !== 'play' || !this.hud.big || !s.free || s.racing || !stop || this.outings.active) return
    if (s.car) {
      this.ui.hint('停稳下车后可直达接驳站')
      return
    }
    if (!travel(s, stop)) return
    // Keep an active photo or custom waypoint across a transfer.
    this.tour.update(0)
    const v = this.tour.route[1] || this.tour.waypoint
    if (v && distance(s.p, v) > 1.5) s.p.yaw = aimAt(s.p, v)
    this.input.sync()
    this.camera.reset()
    this.ui.hint('')
    this.toggleMap()
  }
  toggleMap() {
    this.hud.visible = true
    this.hud.c.hidden = false
    this.hud.big = !this.hud.big
    this.input.reset()
    if (this.hud.big) {
      this.hud.cursor = null
      this.ui.hint('')
    }
    this.gps.update(0)
    this.dirty = true
    this.frames = this.elapsed = this.last = 0
    this.sound.mix()
    this.hud.update(0)
  }
  quality() {
    this.r.auto = 1
    this.resize()
  }
  step(dt) {
    if (this.hud.big) return
    const { sim, circuit, input, camera } = this
    const cmd = input.sample(dt)
    // Give the classroom a quiet entrance, even if fire was held on approach.
    sim.p.atDesk =
      sim.free && this.profile.job.id === 'exam' && !sim.car && distance(sim.p, this.profile.job) < 8.1
    if (sim.p.atDesk) {
      cmd.aim = cmd.fire = cmd.emp = cmd.support = cmd.reload = false
      cmd.swap = -1
      sim.p.reload = 0
    }
    if (cmd.enter && this.jobNearby) {
      this.beginJob()
      return
    }
    this.traffic.update(this, dt)
    if (this.outings.advance(dt, cmd)) {
      this.sound.update(dt)
      return
    }
    camera.apply(cmd, dt)
    const pulse = cmd.emp && this.pursuit.running
    if (pulse) cmd.emp = false
    sim.step(dt, cmd)
    if (sim.free) {
      this.tour.update(dt)
      const chase = this.pursuit,
        record = this.record,
        running = chase.running
      chase.step(dt, pulse)
      if (running && chase.won && (!record.pursuit || record.pursuit > chase.time)) {
        record.pursuit = chase.time
        this.ui.save()
      }
      const { index, finished } = circuit
      circuit.step(dt)
      if (index < circuit.index) this.sound.click(true)
      if (!finished && circuit.finished) {
        if (!this.record.race || this.record.race > circuit.time) {
          this.record.race = circuit.time
          this.ui.save()
        }
      }
    }
    if (sim.events.some((e) => e.type === 'travel')) {
      input.sync()
      camera.reset()
      this.fx.clear()
      this.hud.big = false
    }
    this.gps.update(dt)
    camera.tick(dt)
    this.fx.dolls(dt, this.t)
    for (const ev of sim.events) {
      if (ev.type === 'msg') {
        if (this.hud.visible) this.ui.hint(ev.text)
      } else {
        this.sound.cue(ev)
        this.fx.fire(ev)
        this.hud.cue(ev)
      }
    }
    sim.events.length = 0
    this.fx.step(dt, this.t)
    this.sound.update(dt)
    if (sim.phase !== 'play') this.finish()
  }
  opening(dt) {
    const { camera } = this.r
    this.mt += dt
    const m = this.mt * 0.152
    const drift = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.sin(m)
    const w = clamp(1.77 / camera.aspect, 0.8, 1.68)
    const campus = this.space.mapId === 'campus'
    if (this.ui.mode === 'job') {
      // Frame the actual destination to the right of the briefing panel.
      const job = this.profile.job,
        face = campus ? -1 : 1
      const across = Math.min(1, camera.aspect / 1.38)
      camera.position.set(
        job.x - face * (campus ? 7 : 11) + drift * 1.3,
        campus ? 2.05 : 2.34,
        job.z + face * (campus ? 10.6 : 16.6)
      )
      camera.lookAt(job.x - face * across * (campus ? 7.45 : 9.13), campus ? 4.2 : 5.35, job.z - face * 4.6)
      camera.fov = 55 + clamp((w - 1) * 16, 0, 18)
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      this.fx.dolls(dt, this.t, true)
      return
    }
    camera.position.set(
      6 + 0.24 * drift,
      1.263 + 0.05 * Math.cos(m),
      this.profile.cars[0].z + 6.4 + 0.25 * drift
    )
    camera.lookAt(6 - ((campus ? 30 : 24) + drift) / w, campus ? 10.3 : 7.4, campus ? 48 : -22)
    camera.fov = 54 + clamp((w - 1) * 21, 0, 13)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    this.hero.yaw = -1.015 + 0.061 * drift
    this.fx.dolls(dt, this.t, true)
  }
  frame(dt) {
    const run = this.state === 'play'
    if (run && this.hud.big) {
      this.hud.update(0)
      this.dirty = false
      return
    }
    if (this.state === 'menu' || run) this.t += dt
    if (run) this.step(dt)
    else if (this.state === 'menu') this.opening(dt)
    else if (this.state === 'photo') this.photo.update(dt)
    this.city.update(this.t, this.r.camera.position)
    this.world.services.update(this.t)
    for (const car of this.fx.cars) car.chooseDetail(this.r.camera.position)
    this.traffic.display(this)
    this.training.update(this.pursuit, this.t, this.r.camera.position)
    if (this.state === 'menu') this.fx.rope.commit()
    const low = this.sim.p.hp < 26 && run ? 0.18 + 0.14 * Math.sin(this.t * 4) : 0
    this.r.draw(this.t, Math.min(1, this.fx.damage + low))
    if (this.state === 'play') this.hud.update(dt)
    this.dirty = false
  }
  loop(ms) {
    requestAnimationFrame((time) => this.loop(time))
    if (document.hidden || this.lost || this.loading) return
    const run = this.state === 'play',
      home = this.state === 'menu'
    if (run && this.hud.big && !this.dirty) return
    if (!this.dirty && !run && !home && !(this.state === 'photo' && this.photo.held.size)) return
    if (home && !this.dirty && ms - this.last < 32) return
    const dt = this.last ? Math.max(0.0001, (ms - this.last) * 0.001) : 1 / 60
    this.last = ms
    this.frame(Math.min(dt, 0.103))
    this.elapsed += dt
    this.frames++
    if (this.elapsed > 1.2) {
      const fps = this.frames / this.elapsed
      if (this.settings.fps) this.ui.fps.innerText = Math.round(fps) + ' FPS'
      if (run && this.settings.quality !== 2 && this.frames >= 2) {
        const a = this.r.auto
        const floor = this.settings.quality === 0 ? 0.52 : 0.66
        if (fps < 32 && a > floor) this.r.auto = Math.max(floor, a - (fps < 19 ? 0.186 : 0.125))
        else if (fps > 56 && a < 1) this.r.auto = Math.min(1, a + 0.046875)
        if (a !== this.r.auto) this.resize()
      }
      this.elapsed = this.frames = 0
    }
  }
  debug() {
    if (!__DEV__) return
    const game = this
    window.demo = {
      g: game,
      r: this.r,
      s: this.r.scene,
      get space() {
        return game.space
      },
      get city() {
        return game.city
      },
      get sim() {
        return game.sim
      },
      get cars() {
        return game.fx.cars
      },
      get agent() {
        return game.fx.agent
      },
      render(pos, tar, f = 62) {
        const { r, fx, sim, t } = game
        if (pos) {
          r.camera.position.set(...pos)
          r.camera.lookAt(...tar)
          r.camera.fov = f
          r.camera.updateProjectionMatrix()
          r.camera.updateMatrixWorld()
        }
        game.ui.el.hidden = true
        game.hud.c.hidden = true
        if (window.demo.pose) fx.agent.update(window.demo.pose, 0.05, t)
        else fx.agent.update({ hidden: true }, 0, t)
        game.city.update(t, r.camera.position)
        for (const car of fx.cars) car.chooseDetail(r.camera.position)
        game.traffic.display(game)
        r.draw(t)
        return { ...r.gl.info.render, obstacles: game.space.walls.length }
      },
      advance(n = 1, dt = 1 / 60) {
        for (let i = 1; i < n && game.state === 'play'; i++) {
          game.t += dt
          game.step(dt)
        }
        game.frame(dt)
        return game.state
      },
    }
  }
}
async function boot() {
  const media = JSON.parse($('media').textContent)
  $('media').remove()
  for (const img of document.querySelectorAll('[data-postcard]')) {
    const key = img.dataset.postcard + 'Card'
    if (media[key]) img.src = media[key]
    delete media[key]
  }
  await loadTextures(media)
  $('loading').innerText = '正在布置街区和接驳线路'
  await new Promise((resolve) => requestAnimationFrame(resolve))
  new Game(media)
}
boot().catch(errorPage)

import { T, clamp, damp, rand } from './art.js'
import { paint, mastery, unlocked } from './paint.js'
import { createIsland } from './island.js'
import { selectLayout, current } from './layout.js'
import { createSnow } from './snow.js'
import { createValley } from './valley.js'
import { createOrbit } from './orbit.js'
import { campaigns, updateRecord } from './campaigns.js'
import { createCandy } from './candy.js'
import { drawLogo, titleStage, titleBubbles, titleSurf } from './title.js'
import { viewModel } from './weapons.js'
import { Match, skills, skillState } from './match.js'
import { Effects } from './effects.js'
import { Hud } from './hud.js'
import { mapMetrics } from './atlas.js'
import { Mixer } from './sound.js'
import { $, load, save, notice, Panels } from './interface.js'

const view = $('view')
const neutral = () => ({ forward: 0, side: 0, fire: false, zoom: false })
class Game {
  constructor() {
    this.state = 'menu'
    this.config = load()
    this.mixer = new Mixer(this.config)
    this.touch = matchMedia('(pointer:coarse)').matches
    this.ctx = $('overlay').getContext('2d')
    this.renderer = new T.WebGLRenderer({
      canvas: view,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    const renderer = this.renderer
    renderer.autoClear = false
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.needsUpdate = true
    renderer.info.autoReset = false
    this.camera = new T.PerspectiveCamera(62, 1, 0.055, 240)
    this.worlds = []
    this.setMap(this.config.map)
    this.viewModel = viewModel()
    this.fx = new Effects(this.scene)
    this.hud = new Hud(this.ctx)
    this.ui = new Panels(this)
    this.px = 0
    this.py = 0
    this.t = 0
    this.last = 0
    this.accumulator = 0
    this.lock = false
    this.pending = false
    this.lockId = 0
    this.swallow = 0
    this.shake = 0
    this.kick = 0
    this.fov = 64
    this.recordAtStart = this.config.records[this.config.map].best
    this.frameDirty = true
    this.skillKeys = {}
    for (const id of Object.keys(skills))
      this.skillKeys[id] = $('touch').querySelector('[data-key=' + id + ']')
    this.resetInput()
    this.resize()
    this.bind()
    this.home()
    drawLogo($('logo'))
    document.fonts.load('45px Lilita').then(() => drawLogo($('logo')))
    this.animate = (ts) => this.frame(ts)
    requestAnimationFrame(this.animate)
  }
  worldFor(index) {
    if (this.worlds[index]) return this.worlds[index]
    const previous = current.index
    const scene = new T.Scene()
    try {
      selectLayout(index)
      const island = [createIsland, createCandy, createOrbit, createValley, createSnow][index](scene)
      island.props.visible = island.details.visible = false
      return (this.worlds[index] = { scene, island })
    } finally {
      selectLayout(previous)
    }
  }
  setMap(index) {
    if (this.state !== 'menu' || !Number.isInteger(index) || !campaigns[index]) return
    const world = this.worldFor(index)
    this.config.map = index
    selectLayout(index)
    if (!world.title) world.title = titleStage(index)
    this.title = world.title
    this.scene = world.scene
    this.island = world.island
    this.island.props.visible = this.island.details.visible = this.state !== 'menu'
    if (this.fx) this.scene.add(this.fx.root)
    this.renderer.shadowMap.needsUpdate = true
  }
  resize() {
    this.width = innerWidth
    this.height = innerHeight
    this.frameDirty = true
    const { width, height, config, renderer, camera, ctx } = this
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    const pixels = [921600, 2211840, 4096000][config.quality]
    const scale = [
      Math.min(1, devicePixelRatio * 0.78),
      Math.min(1.5, devicePixelRatio),
      Math.min(2, Math.max(1.36, devicePixelRatio)),
    ][config.quality]
    const r = Math.min(scale, Math.sqrt(pixels / (width * height)))
    renderer.setPixelRatio(r)
    renderer.setSize(width, height, false)
    const dpr = Math.min(2, devicePixelRatio)
    ctx.canvas.width = Math.round(width * dpr)
    ctx.canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.touchMapArea()
  }
  resetInput() {
    this.keys = new Set()
    this.input = neutral()
    this.stickId = this.lookId = null
    this.shooting = false
    this.zooming = false
    this.touchLookX = this.touchLookY = 0
    this.edgeX = 0
    this.edgeY = 0
    $('stick').style.transform = ''
    $('stick').firstElementChild.style.transform = ''
  }
  grab() {
    if (
      !this.config.lockMouse ||
      this.touch ||
      document.pointerLockElement === view ||
      !view.requestPointerLock ||
      this.pending
    )
      return
    const id = ++this.lockId
    this.pending = true
    // Chrome can send a synthetic re-centering movement just before the
    // pointerlockchange event, especially when fullscreen has just changed.
    this.swallow = performance.now() + 900
    const fail = () => {
      if (id !== this.lockId) return
      this.pending = false
      this.swallow = 0
      if (this.state === 'playing' && !this.lock) notice('单击画面锁定鼠标，也可用方向键瞄准', 2250)
    }
    try {
      const req = view.requestPointerLock()
      req
        ?.then(() => {
          if (id === this.lockId) this.pending = false
        })
        .catch(fail)
      setTimeout(() => {
        if (this.pending && id === this.lockId && !document.pointerLockElement) fail()
      }, 700)
    } catch {
      fail()
    }
  }
  release() {
    this.lockId++
    this.pending = false
    this.resetInput()
    if (document.pointerLockElement === view) document.exitPointerLock()
    this.lock = false
    view.style.cursor = ''
    $('touch').hidden = true
  }
  home() {
    this.saveScore()
    this.state = 'menu'
    this.game = null
    this.island.props.visible = this.island.details.visible = false
    this.release()
    this.ui.hide()
    this.ui.reflect()
    this.mixer.mode(false)
    this.fx.reset()
    this.hud.reset()
    this.renderer.shadowMap.needsUpdate = true
    $('home').hidden = $('top').hidden = false
    $('notice').hidden = true
  }
  saveScore() {
    if (!this.game) return
    const changed = updateRecord(this.config.records, this.game)
    if (changed || this.game.score > this.config.best) {
      this.config.best = Math.max(this.config.best, this.game.score)
      save(this.config)
    }
  }
  start() {
    this.saveScore()
    this.recordAtStart = this.config.records[this.config.map].best
    const { skin, records, map } = this.config
    this.timeAtStart = records[map].times[this.config.level]
    this.newKit = !unlocked(records, map + 1)
    this.newGold = !mastery(records, map + 1)
    paint(this.viewModel.scene, skin, mastery(records, skin))
    paint(this.fx.pilot.root, skin, mastery(records, skin))
    this.hud.reset()
    this.viewModel.reset()
    this.fx.reset()
    this.shake = this.kick = 0
    this.fov = 64
    this.game = new Match(this.config, (kind, e) => this.onEvent(kind, e))
    this.game.player.gun = this.game.player.next = this.config.weapon
    this.play()
  }
  play() {
    this.state = 'playing'
    this.resetInput()
    this.ui.hide()
    this.island.props.visible = this.island.details.visible = true
    this.renderer.shadowMap.needsUpdate = true
    $('home').hidden = $('top').hidden = true
    $('touch').hidden = !this.touch
    $('notice').hidden = true
    this.mixer.unlock()
    this.mixer.mode(true)
    this.last = performance.now()
    this.accumulator = 0
    this.touchMapArea()
    this.syncTouch()
    // Wait for Chrome's grant. A denied request must never hide a free pointer.
    view.style.cursor = this.lock ? 'none' : 'crosshair'
    this.grab()
  }
  pause() {
    if (this.state !== 'playing') return
    this.state = 'paused'
    this.release()
    this.mixer.mode(true, true)
    this.ui.pause()
    this.saveScore()
  }
  resume() {
    if (this.state === 'paused') this.play()
  }
  choose(i) {
    if (this.state !== 'upgrade' || !this.choices[i] || this.ui.kind !== 'upgrade') return
    this.game.upgrade(this.choices[i])
    this.play()
  }
  revive() {
    if (this.state !== 'lost' || this.game.revives < 1) return
    this.hud.reset()
    this.fx.reset()
    this.viewModel.reset()
    this.shake = this.kick = 0
    this.fov = 64
    this.game.retryWave()
    this.play()
  }
  finish(state) {
    this.state = state
    this.frameDirty = true
    this.release()
    this.saveScore()
    this.mixer.mode(true, true)
    if (state === 'upgrade') {
      this.choices = this.game.choices()
      this.ui.upgrade()
    } else this.ui.result(state === 'won', this.game.score > this.recordAtStart)
  }
  onEvent(kind, e) {
    this.fx.handle(kind, e, this.game)
    this.hud.handle(kind, e, this.game)
    this.mixer.cue(kind, e)
    if (kind === 'shoot') {
      this.viewModel.shoot(e.amount)
      this.shake = Math.max(this.shake, e.amount * 0.052)
      this.kick = Math.max(this.kick, e.amount * 0.169)
    } else if (kind === 'hurt') this.shake = 0.025
    else if (kind === 'slam') this.shake = 0.03
    else if (kind === 'explode') this.shake = Math.max(this.shake, 0.011)
    else if (kind === 'result') this.finish(e.state)
  }
  aim(dx, dy) {
    if (this.state !== 'playing') return
    const p = this.game.player,
      k = (((this.touch ? 0.0044 : 0.00218) * this.config.sensitivity) / 100) * (this.input.zoom ? 0.59 : 1)
    const ax = clamp(dx * k, -1.45, 1.45),
      ay = clamp(dy * k, -1.15, 1.15)
    p.yaw -= ax
    p.pitch = clamp(p.pitch - ay, -1.32, 1.29)
    this.viewModel.aim(ax, ay)
  }
  readMove() {
    if (this.touch) return
    let held = (key) => +this.keys.has(key)
    const i = this.input
    i.forward = held('KeyW') - held('KeyS')
    i.side = held('KeyD') - held('KeyA')
    i.fire = this.shooting || this.keys.has('KeyJ') || this.keys.has('ControlLeft')
    i.zoom = this.zooming || this.keys.has('KeyK')
  }
  setView(value) {
    if (this.game) this.game.setPerspective(value ? 1 : 0)
    else this.config.view = value ? 1 : 0
    this.frameDirty = true
    this.ui.reflect()
    save(this.config)
    if (this.state === 'playing') {
      this.hud.switchView(this.config.view)
      this.mixer.cue('click')
    }
  }
  toggleMap() {
    this.hud.bigMap = !this.hud.bigMap
    this.touchMapArea()
    this.mixer.cue('click')
    this.syncTouch()
  }
  touchMapArea() {
    const el = $('touch').style
    const s = Math.min(this.height / 810, this.width / 1350),
      W = this.width / s
    const { x, y, width, h, footer } = mapMetrics(W, true, this.hud.bigMap)
    for (const [key, units] of Object.entries({
      beside: W - x + 24,
      edge: W - x - width - 8,
      top: y - 8,
      wide: width + 16,
      tall: h + footer + 8,
    }))
      el.setProperty('--' + key, s * units + 'px')
  }
  syncTouch() {
    if (!this.touch || !this.game) return
    const pl = this.game.player
    const layer = $('touch')
    layer.querySelector('[data-key=power]').classList.toggle('ready', pl.energy >= 100)
    for (const [id, button] of Object.entries(this.skillKeys)) {
      if (!button) continue
      const { active, ready, left, progress } = skillState(pl, id)
      const txt = ready ? skills[id].short : active ? active.toFixed(1) : Math.ceil(left) + 's'
      if (button.dataset.text !== txt) button.dataset.text = txt
      const state = active ? 'active' : ready ? 'ready' : 'recharging'
      if (button.dataset.state !== state) button.dataset.state = state
      const value = Math.round(progress * 100) + '%'
      if (button.dataset.progress !== value) {
        button.dataset.progress = value
        button.style.setProperty('--charge', value)
      }
    }
  }
  action(kind) {
    if (this.state !== 'playing') return
    const g = this.game,
      p = g.player
    if (kind === 'jump') p.jumpBuffer = 0.169
    else if (kind === 'dash') {
      this.readMove()
      g.dash(this.input)
    } else if (kind === 'power') g.ultimate()
    else if (kind === 'sprint' || kind === 'rapid') {
      if (!g.useSkill(kind)) this.hud.waitSkill(kind)
    } else if (kind === 'view') this.setView(1 - this.config.view)
    else if (kind === 'minimap') this.toggleMap()
    else if (kind === 'reload') g.tapReload()
    else if (kind === 'swap') g.swap((p.gun + 1) % 3)
    else if (kind === 'pause') this.pause()
  }
  keyboard(e) {
    const code = e.code,
      ui = this.ui
    if (e.metaKey || e.altKey || (e.ctrlKey && code !== 'ControlLeft')) return
    if (e.target instanceof HTMLInputElement && code !== 'Escape') return
    if (code === 'F11' || code === 'F12') return
    if (e.repeat && this.state !== 'playing') return
    if (!e.repeat && code === 'KeyF') {
      ui.full()
      return
    }
    if (!e.repeat && code === 'KeyM') {
      ui.toggleSound()
      return
    }
    if (!e.repeat && code === 'KeyV' && this.state === 'menu' && (!ui.kind || ui.kind === 'difficulty')) {
      e.preventDefault()
      this.setView(1 - this.config.view)
      this.mixer.cue('click')
      return
    }
    if (this.state === 'playing') {
      e.preventDefault()
      if (e.repeat) return
      this.keys.add(code)
      if (code === 'KeyP' || code === 'Escape') {
        this.pause()
        return
      }
      if (/^Digit[123]$/.test(code)) this.game.swap(+code.slice(-1) - 1)
      if (code === 'KeyR') this.action('reload')
      if (code === 'Space') this.action('jump')
      if (code === 'KeyQ') this.action('power')
      if (code === 'KeyV') this.action('view')
      if (code === 'Tab') this.action('minimap')
      if (code === 'Key' + skills.sprint.key) this.action('sprint')
      if (code === 'Key' + skills.rapid.key) this.action('rapid')
      if (code === 'ShiftLeft' || code === 'ShiftRight') this.action('dash')
      return
    }
    if (code === 'Escape') {
      if (ui.dismissible()) ui.back()
      return
    }
    if (ui.kind === 'scenes' && /^Digit[12345]$/.test(code)) {
      e.preventDefault()
      ui.chooseScene(+code.slice(-1) - 1)
      return
    }
    if (ui.kind === 'difficulty' && /^Digit[123]$/.test(code)) {
      ui.setLevel(+code.slice(-1) - 1)
      return
    }
    if (ui.kind === 'upgrade' && /^Digit[123]$/.test(code)) {
      this.choose(+code.slice(-1) - 1)
      return
    }
    if (ui.kind === 'armory' && code === 'ArrowRight') $('next').click()
    if (ui.kind === 'armory' && code === 'ArrowLeft') $('prev').click()
    if ((code === 'Enter' || code === 'Space') && !(document.activeElement instanceof HTMLButtonElement)) {
      if (this.state === 'menu' && !ui.kind) {
        e.preventDefault()
        ui.scenes()
      } else if (ui.kind === 'scenes') {
        e.preventDefault()
        ui.chooseScene(this.config.map)
      } else if (ui.kind === 'difficulty') {
        e.preventDefault()
        this.start()
      } else if (ui.kind === 'pause') {
        e.preventDefault()
        this.resume()
      }
    }
    if (code === 'KeyP' && ui.kind === 'pause') {
      e.preventDefault()
      this.resume()
    }
  }
  bind() {
    addEventListener('resize', () => this.resize())
    addEventListener('blur', () => {
      if (this.state === 'playing') this.pause()
    })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause()
      this.mixer.apply()
      this.last = performance.now()
    })
    document.addEventListener('keydown', (e) => this.keyboard(e))
    document.addEventListener('keyup', (e) => this.keys.delete(e.code))
    document.addEventListener('pointerlockchange', () => {
      const was = this.lock,
        now = document.pointerLockElement === view
      this.pending = false
      this.lock = now
      if (now) {
        if (this.state !== 'playing') {
          document.exitPointerLock()
          return
        }
        this.edgeX = this.edgeY = 0
        view.style.cursor = 'none'
        this.swallow = performance.now() + 55
        $('notice').hidden = true
      } else if (was && this.state === 'playing') this.pause()
    })
    document.addEventListener('pointerlockerror', () => {
      this.pending = false
      this.swallow = 0
      if (this.state === 'playing' && !this.lock) view.style.cursor = 'crosshair'
    })
    document.addEventListener('fullscreenchange', () => {
      const externalExit = !document.fullscreenElement && !this.ui.exitingScreen
      this.ui.exitingScreen = false
      this.resize()
      if (this.state === 'playing') {
        this.swallow = performance.now() + 165
        if (externalExit) this.pause()
      }
    })
    document.addEventListener('contextmenu', (e) => e.preventDefault())
    addEventListener('mousemove', (e) => {
      if (this.state === 'menu') {
        this.px = (2 * e.clientX) / this.width - 1
        this.py = 1 - (2 * e.clientY) / this.height
        return
      }
      if (this.state !== 'playing' || this.touch || this.pending || performance.now() < this.swallow) return
      if (!this.lock) {
        const edge = (pos, len) => (pos < 32 ? -(1 - pos / 32) : pos > len - 32 ? 1 - (len - pos) / 32 : 0)
        this.edgeX = edge(e.clientX, this.width)
        this.edgeY = edge(e.clientY, this.height)
      }
      const warp =
        Math.abs(e.movementX) > 420 &&
        Math.abs(e.movementY) > 335 &&
        e.clientX + e.movementX === 0 &&
        e.clientY + e.movementY === 0
      if ((this.lock || e.target === view) && !warp) this.aim(e.movementX, e.movementY)
    })
    view.addEventListener('mouseleave', () => {
      this.edgeX = this.edgeY = 0
    })
    view.addEventListener('mousedown', (e) => {
      if (this.state !== 'playing' || this.touch) return
      e.preventDefault()
      if (!this.lock) this.grab()
      if (e.button === 0) {
        this.shooting = true
        this.game.fire()
      }
      if (e.button === 2) this.zooming = true
    })
    addEventListener('mouseup', (e) => {
      if (e.button === 0) this.shooting = false
      if (e.button === 2) this.zooming = false
    })
    addEventListener(
      'wheel',
      (e) => {
        if (this.state !== 'playing') return
        e.preventDefault()
        this.game.swap((this.game.player.gun + (e.deltaY > 0 ? 1 : 2)) % 3)
      },
      { passive: false }
    )
    view.addEventListener('webglcontextlost', (e) => {
      e.preventDefault()
      this.pause()
      notice('显卡连接中断，正在恢复…', 6000)
    })
    view.addEventListener('webglcontextrestored', () => {
      this.renderer.shadowMap.needsUpdate = true
      this.resize()
      notice('画面已恢复')
    })
    this.bindTouch()
  }
  bindTouch() {
    const stick = $('stick'),
      layer = $('touch')
    const adjust = (e) => {
      const rect = stick.getBoundingClientRect(),
        dx = (e.clientX - rect.left) / rect.width - 0.5,
        dy = (e.clientY - rect.top) / rect.height - 0.5
      let n = Math.max(0.342, Math.hypot(dx, dy))
      this.input.side = dx / n
      this.input.forward = -dy / n
      stick.firstElementChild.style.transform = 'translate(' + (dx / n) * 69 + '%,' + (dy / n) * 69 + '%)'
    }
    for (let button of layer.querySelectorAll('button')) {
      const kind = button.dataset.key
      button.onpointerdown = (e) => {
        e.stopPropagation()
        e.preventDefault()
        if (this.state !== 'playing') return
        button.setPointerCapture(e.pointerId)
        if (kind === 'shoot') {
          this.input.fire = true
          this.game.fire()
          this.lookId = e.pointerId
          this.touchLookX = e.clientX
          this.touchLookY = e.clientY
        } else this.action(kind)
      }
      button.onlostpointercapture = () => {
        if (kind === 'shoot') this.input.fire = false
      }
    }
    view.addEventListener('pointerdown', (e) => {
      if (this.state !== 'playing' || e.pointerType !== 'touch') return
      if (!this.touch) {
        this.touch = true
        layer.hidden = false
      }
      view.setPointerCapture(e.pointerId)
      if (e.clientX < this.width * 0.4 && this.stickId === null) {
        this.stickId = e.pointerId
        stick.style.transform = ''
        const rect = stick.getBoundingClientRect()
        stick.style.transform =
          'translate(' +
          (e.clientX - rect.left - rect.width / 2) +
          'px,' +
          (e.clientY - rect.top - rect.height / 2) +
          'px)'
        adjust(e)
      } else if (this.lookId === null) {
        this.lookId = e.pointerId
        this.touchLookX = e.clientX
        this.touchLookY = e.clientY
      }
    })
    addEventListener('pointermove', (e) => {
      if (!this.touch || this.state !== 'playing') return
      if (e.pointerId === this.stickId) adjust(e)
      else if (e.pointerId === this.lookId) {
        this.aim(e.clientX - this.touchLookX, e.clientY - this.touchLookY)
        this.touchLookX = e.clientX
        this.touchLookY = e.clientY
      }
    })
    const end = (e) => {
      if (e.pointerId === this.stickId) {
        this.stickId = null
        this.input.forward = this.input.side = 0
        stick.style.transform = ''
        stick.firstElementChild.style.transform = ''
      }
      if (e.pointerId === this.lookId) this.lookId = null
    }
    addEventListener('pointercancel', end)
    addEventListener('pointerup', end)
  }
  step(dt) {
    this.readMove()
    const p = this.game.player
    const keys = this.keys
    const axis = (l, r) => +keys.has(r) - keys.has(l)
    const k = 2.16 * dt * (p.zoom ? 0.413 : 1)
    p.yaw -= k * (axis('ArrowLeft', 'ArrowRight') + this.edgeX)
    p.pitch = clamp(p.pitch + k * 0.676 * (axis('ArrowDown', 'ArrowUp') - this.edgeY), -1.32, 1.29)
    this.hud.update(dt)
    this.game.step(dt, this.input)
    if (p.energy >= 100 && !this.hud.hasEnergy) this.mixer.cue('ready')
    this.hud.hasEnergy = p.energy >= 100
    if (this.touch) this.syncTouch()
  }
  drawHome(dt) {
    const { camera, renderer, title, scene, t, px, py, ctx, width, height } = this
    camera.position.set(2.9 + px * 0.27, 1.88 + Math.sin(t * 0.57) * 0.08, 6.77)
    camera.rotation.set(0.177 + py * 0.018, 0.126 - px * 0.019, 0, 'YXZ')
    camera.fov = 62
    camera.updateProjectionMatrix()
    title.update(t, camera.aspect, px, py)
    this.island.update(t)
    this.ui.drawPreview(renderer, t)
    renderer.clear()
    renderer.render(scene, camera)
    renderer.clearDepth()
    renderer.render(title.scene, title.cam)
    ctx.clearRect(0, 0, width, height)
    titleSurf(ctx, width, height, t, this.config.map)
    titleBubbles(ctx, width, height, t)
  }
  drawPlay(dt) {
    const { camera, renderer, scene, t, ctx, width, height, game, hud, viewModel } = this
    const p = game.player,
      zoom = p.zoom && p.reload <= 0
    this.shake = damp(this.shake, 0, 10.1, dt)
    this.kick = damp(this.kick, 0, 21, dt)
    const third = this.config.view,
      pose = game.camera(),
      hit = game.target(pose)
    const strength = this.config.shake ? (third ? 0.53 : 1) : 0
    const shake = strength * this.shake
    this.fov = damp(
      this.fov,
      zoom ? (third ? 48 : 45) : p.dash > 0 ? 76 : game.sprinting ? 70 : p.boost > 0 ? 69 : 64,
      15,
      dt
    )
    camera.fov = this.fov
    camera.updateProjectionMatrix()
    camera.position.copy(pose.position)
    const tilt = strength * 0.002
    camera.rotation.set(
      Math.asin(clamp(pose.dir.y, -1, 1)) + strength * this.kick + rand(-shake, shake),
      Math.atan2(-pose.dir.x, -pose.dir.z) + rand(-shake, shake),
      -tilt * (p.vx * Math.cos(p.yaw) - p.vz * Math.sin(p.yaw)),
      'YXZ'
    )
    camera.updateMatrixWorld()
    this.island.update(t)
    this.fx.sync(game, t, dt, camera, pose, hit)
    renderer.clear()
    renderer.render(scene, camera)
    const weaponView = third ? clamp((1.93 - pose.distance) / 0.98, 0, 1) : 1
    viewModel.update(game, t, dt, camera.aspect, weaponView)
    if (weaponView > 0) {
      renderer.clearDepth()
      renderer.render(viewModel.scene, viewModel.cam)
    }
    ctx.clearRect(0, 0, width, height)
    hud.draw(game, camera, width, height, t, this.touch, this.lock || !this.config.lockMouse, hit)
  }
  frame(ts) {
    const dt = clamp((ts - this.last) / 1000, 0, 0.1)
    const play = this.state === 'playing'
    if ((!play && this.state !== 'menu' && !this.frameDirty) || (this.state === 'menu' && dt < 0.021)) {
      requestAnimationFrame(this.animate)
      return
    }
    this.frameDirty = false
    this.last = ts
    if (this.state === 'menu' || play) this.t += dt
    this.renderer.info.reset()
    if (this.state === 'menu') this.drawHome(dt)
    else {
      if (play) {
        this.accumulator += dt
        while (this.accumulator >= 1 / 120 && this.state === 'playing') {
          this.step(1 / 120)
          this.accumulator -= 1 / 120
        }
      }
      this.drawPlay(play ? dt : 0)
    }
    if (!$('load').hidden) $('load').hidden = true
    requestAnimationFrame(this.animate)
  }
}
try {
  const app = new Game()
  addEventListener(
    'pagehide',
    (e) => {
      app.saveScore()
      if (e.persisted) return
      if (document.pointerLockElement) document.exitPointerLock()
      app.mixer.ctx?.close().catch(() => {})
      app.renderer.dispose()
    },
    { once: true }
  )
  if (typeof __TEST_BUILD__ !== 'undefined' && __TEST_BUILD__) window.__island = app
} catch (err) {
  console.error(err)
  $('load').innerHTML = '<b>无法启动 3D 场景</b><span>请用支持 WebGL 2 的 Chrome 并开启图形加速。</span>'
}

import { V } from './kit.js'
import { clamp } from './space.js'
// Real game camera, frozen simulation. No external image, canvas upload or
// screen capture: a photo is a render of the 3D scene without its HUD.
export class Photo {
  constructor(g) {
    this.g = g
    const pane = (this.pane = document.createElement('div'))
    pane.id = 'photo'
    pane.hidden = true
    pane.innerHTML = `
    <div class="photo-title"><svg class="logo"><use href="#mark"/></svg><b>街景摄影</b><span id="area"></span></div>
    <button class="ic photo-close" data-cmd="resume" aria-label="继续游戏" title="继续游戏 (G)"><svg><use href="#close"/></svg></button>
    <div class="focusbox" hidden></div>
    <div class="collect-strip" hidden>
      <div><b id="lookout"></b><span id="direction"></span></div>
      <button class="ic" data-cmd="align" title="自动构图 (Z)" aria-label="自动构图"><svg><use href="#target"/></svg><span>Z</span></button>
      <button class="bar main" data-cmd="collect">收录到图鉴</button>
    </div>
    <div class="photo-row">
     <div class="mode">${['原色', '琥珀', '冷调', '黑白'].map((n, i) => `<button data-look="${i}" aria-pressed="${i === 0}">${n}</button>`).join('')}</div>
     <label>景深<input type="range" min="0" max="100" step="2" value="0" aria-label="景深"></label>
     <button class="bar main" data-cmd="snap"><span class="iris"></span>保存照片</button>
    </div>
    <p class="photo-note">拖动转向　单击对焦　滚轮变焦　WASD 移动　Q / E 升降　R 复位　H 隐藏界面　G 继续游戏</p>`
    document.body.appendChild(pane)
    const c = g.r.gl.domElement
    this.held = new Set()
    this.drag = null
    this.look = 0
    this.blur = 0
    this.fx = 0.5
    this.fy = 0.5
    this.btn = pane.querySelector('.focusbox')
    pane.addEventListener('click', (e) => {
      const b = e.target.closest('button')
      if (!b) return
      if (b.dataset.look != null) {
        this.look = +b.dataset.look
        for (const chip of pane.querySelectorAll('[data-look]')) chip.setAttribute('aria-pressed', chip === b)
        g.invalidate()
      }
      if (b.dataset.cmd === 'snap') this.save()
      if (b.dataset.cmd === 'align' && this.site) g.tour.align(this, this.site)
      if (b.dataset.cmd === 'collect') g.tour.collect(this)
      if (b.dataset.cmd === 'resume') this.leave(true)
    })
    pane.querySelector('input').addEventListener('input', (e) => {
      this.blur = e.target.value / 100
      g.invalidate()
    })
    window.addEventListener('blur', () => {
      this.held.clear()
      this.drag = null
    })
    c.addEventListener('pointerdown', (e) => {
      if (g.state !== 'photo' || e.button !== 0) return
      this.drag = { x: e.clientX, y: e.clientY, pitch: this.pitch, yaw: this.yaw }
      c.setPointerCapture(e.pointerId)
      e.preventDefault()
    })
    c.addEventListener('pointermove', (e) => {
      if (g.state !== 'photo' || !this.drag) return
      const d = this.drag,
        f = this.fov * 0.000043
      this.yaw = d.yaw - (e.clientX - d.x) * f
      this.pitch = clamp(d.pitch + (e.clientY - d.y) * f, -1.515, 1.515)
      g.invalidate()
    })
    c.addEventListener('pointerup', (e) => {
      if (g.state !== 'photo' || !this.drag) return
      const d = this.drag
      this.drag = null
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) {
        this.fx = e.clientX / innerWidth
        this.fy = 1 - e.clientY / innerHeight
        this.btn.hidden = false
        this.btn.style.left = e.clientX + 'px'
        this.btn.style.top = e.clientY + 'px'
        if (this.blur === 0) {
          this.blur = 0.36
          pane.querySelector('input').value = 36
        }
        clearTimeout(this.hide)
        this.hide = setTimeout(() => (this.btn.hidden = true), 930)
        g.invalidate()
      }
    })
    c.addEventListener('pointercancel', () => (this.drag = null))
    c.addEventListener(
      'wheel',
      (e) => {
        if (g.state !== 'photo') return
        this.fov = clamp(this.fov + Math.sign(e.deltaY) * 3, 16, 89)
        e.preventDefault()
        g.invalidate()
      },
      { passive: false }
    )
    window.addEventListener(
      'keydown',
      (e) => {
        if (g.state !== 'photo' || e.metaKey || e.altKey || e.ctrlKey) return
        if (e.code === 'Escape') {
          if (!e.repeat) this.leave(false)
        } else if (e.code === 'KeyG') {
          if (!e.repeat) this.leave(true)
        } else if (e.code === 'KeyH') {
          if (!e.repeat) pane.classList.toggle('clean')
        } else if (e.code === 'Enter' && this.site && !e.target.closest('button')) {
          if (!e.repeat) g.tour.collect(this)
        } else if (e.code === 'KeyZ' && this.site) {
          if (!e.repeat) g.tour.align(this, this.site)
        } else if (e.code === 'KeyR') {
          this.reset()
        } else if (e.code === 'KeyF') {
          if (!e.repeat) g.fullscreen()
        } else if (e.code === 'Space' && e.target === document.body) {
          if (!e.repeat) this.save()
        } else if (/^(Key[QEWASD]|Shift|Arrow)/.test(e.code)) this.held.add(e.code)
        else return
        e.preventDefault()
        e.stopImmediatePropagation()
      },
      true
    )
    window.addEventListener('keyup', (e) => this.held.delete(e.code))
  }
  enter() {
    const g = this.g,
      { camera: c } = g.r
    if (!['pause', 'play'].includes(g.state)) return
    this.home = { pos: c.position.clone(), angles: c.rotation.clone(), fov: c.fov }
    this.auto = g.r.auto
    this.reset()
    this.held.clear()
    this.drag = null
    this.pane.classList.remove('clean')
    this.pane.hidden = false
    this.pane.querySelector('#area').textContent = g.space.district(g.sim.p).name
    this.inRide = !!g.outings?.active
    const help = this.pane.querySelector('.photo-note')
    this.fullHelp ||= help.textContent
    help.textContent = this.inRide
      ? '拖动转向　单击对焦　滚轮变焦　R 复位　H 隐藏界面　G 继续游戏'
      : this.fullHelp
    this.site = this.inRide ? null : g.tour.close
    this.pane.querySelector('.collect-strip').hidden = !this.site
    if (this.site) this.pane.querySelector('#lookout').textContent = this.site.name
    document.body.classList.add('taking-photo')
    this.btn.hidden = true
    this.reveal = []
    for (const part of [
      g.fx.agent.first,
      g.fx.agent.third,
      g.fx.feet,
      g.fx.body,
      g.fx.agent.light,
      g.fx.pad,
      g.fx.signals.root,
    ]) {
      this.reveal.push([part, part.visible])
      part.visible = false
    }
    if (g.fx.cockpit?.root.visible) {
      this.reveal.push([g.fx.cockpit.root, true])
      g.fx.cockpit.root.visible = false
      for (const car of g.fx.cars) {
        for (const part of [car.chassis, ...car.wheels.map((w) => w.pivot)]) {
          this.reveal.push([part, part.visible])
          part.visible = true
        }
      }
    }
    g.mode('photo')
    g.r.lens = this
    g.r.auto = 1
    g.resize()
  }
  reset() {
    const { angles: a, pos, fov } = this.home
    this.pitch = a.x
    this.yaw = -a.y
    this.fov = clamp(fov, 18, 87)
    this.pos = pos.clone()
    this.fx = 0.5
    this.fy = 0.5
    if (this.g.sim.car && this.g.cabin) {
      this.pos.y = 2.9
      this.pitch = -0.15
      this.yaw = this.g.sim.car.yaw
    }
    this.g.invalidate()
  }
  leave(run) {
    if (this.g.state !== 'photo') return
    const { g } = this,
      c = g.r.camera
    this.pane.hidden = true
    document.body.classList.remove('taking-photo')
    this.held.clear()
    this.drag = null
    c.position.copy(this.home.pos)
    c.rotation.copy(this.home.angles)
    c.fov = this.home.fov
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    for (const [part, visible] of this.reveal) part.visible = visible
    g.r.lens = null
    g.r.auto = this.auto
    g.resize()
    g.mode('pause')
    if (run) g.resume()
  }
  update(dt) {
    const { g, pos } = this,
      c = g.r.camera
    if (this.held.size) {
      const k = (key) => +this.held.has(key)
      const pace = dt * (k('ShiftLeft') ? 17 : 6)
      this.pitch = clamp(this.pitch + (k('ArrowUp') - k('ArrowDown')) * dt, -1.515, 1.515)
      this.yaw += (k('ArrowRight') - k('ArrowLeft')) * dt * 1.55
      const u = k('KeyW') - k('KeyS'),
        v = k('KeyD') - k('KeyA')
      const a = Math.sin(this.yaw),
        b = Math.cos(this.yaw)
      const dir = V(u * a + v * b, k('KeyQ') - k('KeyE'), v * a - u * b).normalize()
      if (!this.inRide) {
        const max = g.space.ray(pos, dir, pace + 0.16, 0.06)
        const candidate = pos.clone().addScaledVector(dir, clamp(max - 0.068, 0, pace))
        const offset = candidate.sub(this.home.pos)
        if (offset.length() > 36) offset.setLength(36)
        pos.copy(this.home.pos).add(offset)
        pos.y = clamp(pos.y, 0.32, 27)
        const { bounds } = g.space
        pos.x = clamp(pos.x, bounds.minX, bounds.maxX)
        pos.z = clamp(pos.z, bounds.minZ, bounds.maxZ)
      }
    }
    c.position.copy(pos)
    c.rotation.set(this.pitch, -this.yaw, 0, 'YXZ')
    c.fov = this.fov
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    if (this.site) {
      const { hint } = g.tour.orientation(this, this.site)
      const ok = g.tour.done(this.site)
      const direction = this.pane.querySelector('#direction')
      const message = hint ? hint + '　 Z 自动构图' : ok ? '已收录 · 可重拍' : '已对准 · 回车收录'
      if (direction.textContent !== message) direction.textContent = message
      const button = this.pane.querySelector('[data-cmd=collect]')
      const label = ok ? '更新图鉴' : '收录到图鉴'
      if (button.textContent !== label) button.textContent = label
      button.classList.toggle('ready', !hint)
    }
  }
  save() {
    const g = this.g
    if (g.state !== 'photo' || this.busy) return
    this.busy = true
    const btn = this.pane.querySelector('[data-cmd=snap]')
    const done = () => {
      btn.style.filter = ''
      this.busy = false
    }
    try {
      this.update(0)
      g.city.update(g.t, g.r.camera.position)
      g.r.draw(g.t)
      const view = g.r.gl.domElement
      btn.style.filter = 'brightness(2)'
      view.toBlob((blob) => {
        try {
          if (!blob) throw Error('No photo')
          const url = URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = '湾区夜巡-' + g.space.district(g.sim.p).name + '-' + Date.now() + '.png'
          a.click()
          setTimeout(() => URL.revokeObjectURL(url), 20000)
          g.sound.click(true)
        } catch {
          g.ui.hint('照片生成失败，请重试')
        }
        setTimeout(done, 220)
      }, 'image/png')
    } catch {
      done()
      g.ui.hint('浏览器没有允许保存照片')
    }
  }
}

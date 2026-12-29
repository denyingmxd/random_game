import { clamp, hypot, abs } from './geo.js'
const $ = (s) => document.querySelector(s)
const hot = {
  KeyI: 'gallery',
  KeyO: 'lens',
  KeyU: 'bookmark',
  KeyY: 'nextStop',
  KeyZ: 'toggle:assist',
  KeyJ: 'park',
  KeyB: 'toggle:rain',
  KeyX: 'pace',
  KeyL: 'labels',
  KeyM: 'map',
  KeyH: 'settings',
  KeyT: 'time',
  KeyF: 'full',
  KeyN: 'sound',
  KeyP: 'hide',
  KeyK: 'photo',
  KeyV: 'view',
  KeyG: 'tours',
  KeyR: 'reset',
  KeyE: 'observe',
  Escape: 'back',
  Enter: 'start',
  KeyC: 'center',
  Digit6: 'metro',
  Numpad6: 'metro',
  Digit8: 'cycle',
  Numpad8: 'cycle',
  Digit7: 'buses',
  Numpad7: 'buses',
  Digit1: 'travel:0',
  Digit2: 'travel:1',
  Digit3: 'travel:2',
  Digit4: 'travel:3',
  Digit5: 'travel:4',
  Numpad1: 'travel:0',
  Numpad2: 'travel:1',
  Numpad3: 'travel:2',
  Numpad4: 'travel:3',
  Numpad5: 'travel:4',
}
const motion = [
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyQ',
  'KeyE',
  'ShiftLeft',
  'ShiftRight',
  'Space',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
]
export class Controls {
  constructor(app) {
    this.app = app
    this.keys = new Set()
    this.hold = new Map()
    this.dx = 0
    this.dy = 0
    this.out = { forward: 0, side: 0, lx: 0, ly: 0, rise: 0, shift: false, brake: false }
    addEventListener('keydown', (e) => {
      if (e.metaKey || e.altKey || e.ctrlKey || e.isComposing) return
      if (e.target.matches('input[type=range]') && e.code.startsWith('Arrow')) return
      if (e.target.matches('input:not([type=range])') && e.code !== 'Escape') return
      const key = e.code
      if (e.key === 'Tab') return
      if (e.target.matches('button') && (key === 'Enter' || key === 'Space') && app.state !== 'playing')
        return
      if (hot[key] || motion.includes(key)) e.preventDefault()
      if (e.repeat) return
      app.audio.unlock()
      if(key==='KeyQ'&&app.state==='playing'&&app.u.bike){
        app.command('bell')
        return
      }
      if (hot[key]) app.command(hot[key])
      if (app.state === 'playing' && motion.includes(key)) {
        this.keys.add(key)
        if (
          app.u.tour &&
          (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].includes(key) ||
            (app.u.mode > 2 && (key === 'KeyE' || key === 'KeyQ')))
        )
          app.takeControl()
      }
    })
    addEventListener('keyup', (e) => this.keys.delete(e.code))
    addEventListener('blur', () => {
      this.reset()
      app.tabChange()
    })
    document.addEventListener('visibilitychange', () => {
      this.reset()
      app.tabChange()
    })
    window.addEventListener('resize', () => app.resize())
    document.addEventListener('fullscreenchange', () => {
      app.renderSettings()
      app.resize()
    })
    $('#ui').addEventListener('click', (e) => {
      const t = e.target.closest('[data-act]')
      if (!t) return
      e.preventDefault()
      app.audio.unlock()
      t.blur()
      app.command(t.dataset.act)
    })
    for (const s of document.querySelectorAll('.scrim'))
      s.addEventListener('click', (e) => {
        if (e.target === s) app.command('back')
      })
    const bar = $('#progress')
    bar.onpointerdown = () => {
      app.u.scrubbing = true
    }
    bar.oninput = () => {
      if (!app.u.tour) return
      app.u.seek(+bar.value / 10000)
      app.r.u.reflectActive.value = 0
      app.r.u.roadMirror.value = 0
      app.hud(true)
      app.markDirty()
    }
    const drop = () => {
      app.u.scrubbing = false
      bar.blur()
    }
    bar.onpointerup = bar.onpointercancel = bar.onlostpointercapture = bar.onblur = drop
    let look = null
    const c = $('#world')
    c.oncontextmenu = (e) => e.preventDefault()
    c.onpointerdown = (e) => {
      if (app.state !== 'playing' || look) return
      c.setPointerCapture(e.pointerId)
      c.classList.add('moving')
      look = { x: e.clientX, y: e.clientY, id: e.pointerId }
      app.audio.unlock()
    }
    c.onpointermove = (e) => {
      if (!look || look.id !== e.pointerId || app.state !== 'playing') return
      const a = e.pointerType === 'touch' ? 0.0065 : 0.00465
      app.u.rotate((e.clientX - look.x) * a, (e.clientY - look.y) * a)
      look.x = e.clientX
      look.y = e.clientY
      app.markDirty()
    }
    c.onlostpointercapture =
      c.onpointerup =
      c.onpointercancel =
        (e) => {
          if (look?.id === e.pointerId) {
            look = null
            c.classList.remove('moving')
          }
        }
    c.onwheel = (e) => {
      e.preventDefault()
      if (app.state === 'playing') {
        app.u.wheel(clamp(e.deltaY, -210, 210))
        app.markDirty()
      }
    }
    c.ondblclick = () => {
      if (app.hide) app.command('hide')
      else app.u.reorient()
    }
    const js = $('#joystick'),
      dot = js.querySelector('i')
    let id = null
    const move = (e) => {
      const box = js.getBoundingClientRect(),
        r = box.width * 0.32
      let x = (e.clientX - box.left - box.width / 2) / r,
        y = (e.clientY - box.top - box.height / 2) / r
      const f = Math.max(1, hypot(x, y))
      x /= f
      y /= f
      this.dx = abs(x) < 0.14 ? 0 : x
      this.dy = abs(y) < 0.12 ? 0 : -y
      dot.style.transform = 'translate(' + x * r + 'px,' + y * r + 'px)'
    }
    js.onpointerdown = (e) => {
      js.setPointerCapture(e.pointerId)
      id = e.pointerId
      move(e)
    }
    js.onpointermove = (e) => {
      if (e.pointerId === id) move(e)
    }
    js.onpointerup =
      js.onpointercancel =
      js.onlostpointercapture =
        (e) => {
          if (e.pointerId === id) {
            id = null
            this.dx = this.dy = 0
            dot.style.transform = 'none'
          }
        }
    for (let b of document.querySelectorAll('[data-hold]')) {
      b.onpointerdown = (e) => {
        b.setPointerCapture(e.pointerId)
        b.classList.add('holding')
        this.hold.set(e.pointerId, b.dataset.hold)
        app.audio.unlock()
      }
      b.onpointerup =
        b.onpointercancel =
        b.onlostpointercapture =
          (e) => {
            this.hold.delete(e.pointerId)
            b.classList.remove('holding')
          }
    }
  }
  reset() {
    this.app.u.scrubbing = false
    this.keys.clear()
    this.hold.clear()
    this.dx = this.dy = 0
    $('#joystick i').style.transform = 'none'
    for (let b of document.querySelectorAll('.holding')) b.classList.remove('holding')
  }
  values() {
    let h = this.keys,
      flags = [...this.hold.values()],
      has = (n) => flags.includes(n),
      m = this.out
    m.forward = clamp(this.dy + h.has('KeyW') - h.has('KeyS'), -1, 1)
    m.side = clamp(this.dx + h.has('KeyD') - h.has('KeyA'), -1, 1)
    m.lx = h.has('ArrowRight') - h.has('ArrowLeft')
    m.ly = h.has('ArrowDown') - h.has('ArrowUp')
    m.rise = (h.has('KeyE') || has('rise')) - (h.has('KeyQ') || has('sink'))
    m.shift = h.has('ShiftLeft') || h.has('ShiftRight') || has('boost')
    m.brake = h.has('Space') || has('brake')
    return m
  }
}

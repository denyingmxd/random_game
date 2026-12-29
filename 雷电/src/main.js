import { W, H, initial, nextStage, offer, armor, STEP, STAGES, clamp, drillRun } from './data.js'
import { Battle } from './combat.js'
import { Sky } from './render.js'
import { loadArt } from './art.js'
import { Feedback } from './audio.js'
import { options, storeRun, readRun, remember, wonFlight } from './save.js'
import { HUD, $ } from './ui.js'

async function boot() {
  const art = await loadArt(),
    ui = new HUD(art, options),
    sound = new Feedback(options)
  const canvas = $('#world'),
    sky = new Sky(canvas, art, sound, options)
  let checkpoint = readRun(),
    g = null,
    stored = true,
    pick = 0,
    back = 'home',
    last = null,
    carry = 0,
    move = null,
    point = null,
    touchSlow = false,
    originalBest = 0
  let held = new Set(),
    practice = null,
    duel = false,
    manualExit = false
  const reset = () => {
    held.clear()
    move = null
    point = null
    touchSlow = false
    last = null
    carry = 0
  }
  function fit() {
    let w = innerWidth,
      h = innerHeight,
      root = document.documentElement
    const tiny = w / h < 1.22
    root.style.setProperty('--deck', Math.min(w / 1280, h / 720))
    root.style.setProperty('--portrait', Math.min((w - 32) / 432, h / 635))
    root.style.setProperty('--cab', Math.min(w / 1280, h / H))
    root.classList.toggle('compact', tiny)
    root.classList.toggle('vertical', w / h < 1.12)
    if (g && !ui.game.hidden) {
      sky.resize()
      sky.draw(g)
    }
  }
  function save(value) {
    checkpoint = value
    const ok = storeRun(value)
    if (stored && !ok) ui.toast('浏览器未允许存档，进度仅在本页保留')
    stored = ok
  }
  function record() {
    if (!g || practice) return
    const { mode, score } = g.run
    if (score > options.best[mode]) {
      options.best[mode] = score
      remember()
    }
  }
  function home() {
    record()
    reset()
    g = null
    practice = null
    sky.fx.clear()
    ui.hangar(checkpoint)
    fit()
  }
  function build(run) {
    reset()
    g = new Battle(run, sky.fxEvent)
    if (practice) {
      g.training = duel ? '首领练习' : '单关练习'
      if (duel) {
        g.index = g.script.length
        g.elapsed = g.spec.time
        g.distance = g.spec.time * 70
      }
    }
    ui.play(g)
    sky.prepare(run.stage)
    sky.draw(g)
  }
  function practiceStage(n) {
    if (!Number.isInteger(n) || !STAGES[n]) return
    practice = drillRun(options.jet, options.mode, n, duel)
    build(practice)
    sound.cue('ult')
  }
  function launch(run) {
    save({ kind: 'stage', run })
    build(run)
    sound.cue('ult')
  }
  function fresh() {
    reset()
    record()
    originalBest = options.best[options.mode]
    launch(initial(options.jet, options.mode))
  }
  function retry() {
    if (practice) {
      build(practice)
      sound.cue('ult')
      return
    }
    if (checkpoint?.kind !== 'stage') return
    let c = checkpoint.run
    record()
    // 不保留失败尝试的分数。补足装甲和基础雷暴，保留改装，避免残血卡关。
    launch({ ...c, hp: armor(c), bombs: Math.max(c.bombs, 2), retries: c.retries + 1 })
  }
  function resumeCheckpoint() {
    if (!checkpoint) return
    const c = checkpoint
    options.jet = c.run.jet
    options.mode = c.run.mode
    remember()
    originalBest = options.best[c.run.mode]
    if (c.kind === 'stage') {
      launch(c.run)
      return
    }
    build(c.run)
    pick = c.choice ?? 0
    if (![0, 1, 2].includes(pick)) pick = 0
    ui.upgrade(c.run, c.report, pick)
  }
  function pause() {
    if (ui.state === 'fly' && g.status === 'fight') {
      reset()
      record()
      ui.paused(g, stored)
    }
  }
  function resume() {
    if (ui.state !== 'pause') return
    reset()
    ui.view('fly')
  }
  function end() {
    reset()
    const won = g.status === 'clear',
      r = g.run,
      q = g.origin
    record()
    if (practice) {
      sound.cue(won ? 'ult' : 'defeat')
      ui.result(g, won, false)
      return
    }
    if (!won) {
      sound.cue('defeat')
      ui.result(g, false, r.score > originalBest)
      return
    }
    sound.cue('ult')
    if (r.stage === STAGES.length - 1) {
      wonFlight(r)
      save(null)
      ui.result(g, true, r.score > originalBest)
    } else {
      pick = 0
      let report = {
        kills: g.kills,
        hits: r.hit - q.hit,
        graze: r.graze - q.graze,
        seconds: Math.round(g.elapsed),
        points: r.score - q.score,
        chain: g.maxChain,
        parts: r.parts - q.parts,
      }
      save({ kind: 'upgrade', run: { ...r }, report, choice: pick })
      ui.upgrade(r, report, pick)
    }
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) {
        manualExit = true
        await document.exitFullscreen()
      } else await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
    } catch {
      manualExit = false
      ui.toast('全屏不可用，可按 F11 进入浏览器全屏')
    }
  }
  function openHelp() {
    if (ui.state === 'fly') {
      pause()
      if (ui.state !== 'pause') return
    }
    if (ui.state === 'home' || ui.state === 'pause') {
      back = ui.state
      ui.help()
    }
  }
  function dismiss() {
    if (ui.state === 'retry' || (ui.state === 'help' && back === 'pause')) {
      ui.paused(g, stored)
    } else if (['reset', 'help', 'practice', 'records'].includes(ui.state)) {
      ui.view('home')
    }
  }
  function act(name, id) {
    sound.unlock()
    const state = ui.state
    if (name !== 'bomb' && name !== 'audio' && name !== 'focus') sound.cue('click')
    switch (name) {
      case 'jet':
      case 'mode':
        if (state === 'home' && [0, 1, 2].includes(id)) {
          options[name] = id
          remember()
          ui.select()
        }
        break
      case 'records':
        if (state === 'home') ui.records()
        break
      case 'practice':
        if (state === 'home' || practice) {
          if (practice) home()
          ui.practice(duel)
        }
        break
      case 'drilltype':
        if (state === 'practice') {
          duel = !!id
          ui.switchPractice(duel)
        }
        break
      case 'train':
        if (state === 'practice') practiceStage(id)
        break
      case 'start':
        if (state === 'home') {
          if (checkpoint) ui.confirm(false)
          else fresh()
        }
        break
      case 'fresh':
        if (state === 'reset' || (state === 'win' && !practice)) fresh()
        break
      case 'continue':
        if (state === 'home') resumeCheckpoint()
        break
      case 'help':
        openHelp()
        break
      case 'dismiss':
        dismiss()
        break
      case 'audio':
        options.muted = !options.muted
        sound.unlock()
        sound.apply()
        sound.cue('click')
        remember()
        ui.icons()
        break
      case 'full':
        fullscreen()
        break
      case 'home':
        home()
        break
      case 'pause':
        pause()
        break
      case 'resume':
        resume()
        break
      case 'retry':
        if (state === 'pause') ui.confirm(true)
        break
      case 'again':
        if (state === 'lose' || state === 'retry' || (state === 'win' && practice)) retry()
        break
      case 'shake':
        options.shake = !options.shake
        remember()
        ui.paused(g, stored)
        break
      case 'mod':
        if (state === 'upgrade' && [0, 1, 2].includes(id)) {
          pick = id
          save({ ...checkpoint, choice: id })
          for (let el of ui.modal.querySelectorAll('[data-act="mod"]')) {
            const selected = +el.dataset.id === id
            el.classList.toggle('active', selected)
            el.setAttribute('aria-pressed', String(selected))
          }
        }
        break
      case 'next':
        if (state === 'upgrade') {
          let run = checkpoint.run
          launch(nextStage(run, offer(run.stage, run.mods)[pick]))
        }
        break
      case 'bomb':
        if (state === 'fly') g.trigger()
        break
      case 'focus':
        if (state === 'fly') touchSlow = !touchSlow
        break
    }
  }
  // 拖动时第二根手指不会产生普通 click，雷暴与低速按钮在按下时响应。
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' || ui.state !== 'fly') return
    let el = e.target.closest('button[data-act="focus"],button[data-act="bomb"]')
    if (!el || el.closest('[hidden],[inert]')) return
    e.preventDefault()
    act(el.dataset.act)
  })
  document.addEventListener('click', (e) => {
    let el = e.target.closest('button[data-act]')
    if (!el || el.closest('[hidden],[inert]')) return
    if (e.pointerType === 'touch' && ['focus', 'bomb'].includes(el.dataset.act)) return
    if (e.detail > 0) el.blur()
    act(el.dataset.act, Number(el.dataset.id))
  })
  const dir = new Set([
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'ArrowLeft',
    'ArrowRight',
    'ArrowUp',
    'ArrowDown',
    'ShiftLeft',
    'ShiftRight',
  ])
  const is = (a, b) => Number(held.has(a) || held.has(b))
  function controls() {
    return {
      x: is('KeyD', 'ArrowRight') - is('KeyA', 'ArrowLeft'),
      y: is('KeyS', 'ArrowDown') - is('KeyW', 'ArrowUp'),
      focus: touchSlow || !!is('ShiftLeft', 'ShiftRight'),
      to: point,
    }
  }
  window.addEventListener('keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey || e.isComposing) return
    let k = e.code,
      s = ui.state
    if (s === 'fly' && dir.has(k)) {
      e.preventDefault()
      held.add(k)
      if (!k.startsWith('Shift')) {
        point = null
        move = null
      }
      return
    }
    if (e.repeat) {
      if (k === 'Enter' || k === 'Space') e.preventDefault()
      return
    }
    if (k === 'KeyF') {
      act('full')
      return
    }
    if (k === 'KeyM') {
      act('audio')
      return
    }
    if (k === 'KeyH') {
      act(s === 'help' ? 'dismiss' : 'help')
      return
    }
    if (k === 'Escape' || k === 'KeyP') {
      if (s === 'fly') act('pause')
      else if (s === 'pause') act('resume')
      else if (k === 'Escape' && ['reset', 'retry', 'help', 'practice', 'records'].includes(s))
        act('dismiss')
      return
    }
    if (k === 'Space' && s === 'fly') {
      e.preventDefault()
      act('bomb')
      return
    }
    if (k === 'Enter' || k === 'NumpadEnter' || k === 'Space') {
      if (e.target.closest('button') && s !== 'fly') return
      e.preventDefault()
      const cmd = {
        home: checkpoint ? 'continue' : 'start',
        pause: 'resume',
        upgrade: 'next',
        help: 'dismiss',
        lose: 'again',
        win: 'home',
        reset: 'dismiss',
        retry: 'dismiss',
      }[s]
      if (cmd && k !== 'Space') act(cmd)
      return
    }
    if (s === 'practice' && /^Digit[1-5]$/.test(k)) {
      act('train', +k.slice(-1) - 1)
      return
    }
    if (/^Digit[1-3]$/.test(k)) {
      if (s === 'home') act('jet', +k.slice(-1) - 1)
      if (s === 'upgrade') act('mod', +k.slice(-1) - 1)
    } else if (s === 'home' && (k === 'ArrowRight' || k === 'ArrowLeft')) {
      act('jet', (options.jet + (k === 'ArrowRight' ? 1 : 2)) % 3)
    }
  })
  window.addEventListener('keyup', (e) => held.delete(e.code))
  function pos(e) {
    const r = canvas.getBoundingClientRect()
    return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height }
  }
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  canvas.addEventListener('pointerdown', (e) => {
    if (ui.state !== 'fly' || !g || g.status !== 'fight') return
    if (e.button === 2) {
      e.preventDefault()
      act('bomb')
      return
    }
    if (e.button !== 0 || move) return
    e.preventDefault()
    sound.unlock()
    canvas.setPointerCapture(e.pointerId)
    let pt = pos(e),
      touch = e.pointerType === 'touch'
    move = { id: e.pointerId, touch, ...pt }
    point = touch ? { x: g.p.x, y: g.p.y } : pt
  })
  canvas.addEventListener('pointermove', (e) => {
    if (move && move.id === e.pointerId && ui.state === 'fly') {
      let pt = pos(e)
      if (move.touch) {
        point.x = clamp(point.x + (pt.x - move.x) * 1.29, 25, W - 25)
        point.y = clamp(point.y + (pt.y - move.y) * 1.29, 50, H - 33)
      } else point = pt
      move.x = pt.x
      move.y = pt.y
    }
  })
  const release = (e) => {
    if (move?.id === e.pointerId) {
      if (move.touch || e.type === 'pointercancel') point = null
      move = null
    }
  }
  for (let name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(name, release)
  window.addEventListener('resize', fit)
  // 移动端地址栏伸缩和独立窗口快速调整大小时，视口与画布可能分两次完成布局。
  window.visualViewport?.addEventListener('resize', fit)
  const resizeWatch = new ResizeObserver(() => fit())
  resizeWatch.observe(document.getElementById('root'))
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && !manualExit) pause()
    manualExit = false
    ui.icons()
    fit()
  })
  document.addEventListener('visibilitychange', () => {
    sound.apply()
    if (document.hidden) pause()
    reset()
  })
  window.addEventListener('blur', () => {
    pause()
    reset()
  })
  window.addEventListener('pagehide', record)
  let hudTime = 0
  function frame(stamp) {
    if (ui.state === 'fly') {
      let dt = last == null ? 0 : clamp((stamp - last) / 1000, 0, 0.1)
      last = stamp
      carry += dt
      const keys = controls()
      while (carry + 1e-10 >= STEP) {
        g.advance(STEP, keys)
        carry -= STEP
      }
      sky.fx.step(dt)
      sky.draw(g)
      hudTime += dt
      let finished = g.status === 'lost' || g.status === 'clear'
      if (hudTime > 1 / 35 || finished) {
        ui.update(g)
        hudTime = 0
      }
      if (finished) end()
    } else last = null
    requestAnimationFrame(frame)
  }
  home()
  if (__QA__) {
    window.__flightQA = {
      get battle() {
        return g
      },
      act,
      ui,
      build,
      sky,
      options,
      launch,
      initial,
      art,
      controls,
      sound,
      get checkpoint() {
        return checkpoint
      },
    }
  }
  requestAnimationFrame(frame)
}
boot().catch((err) => {
  console.error(err)
  const el = document.getElementById('loading')
  el.hidden = false
  el.innerHTML = '<span>载入失败</span><b>请用新版 Chrome 打开完整的 index.html</b>'
})

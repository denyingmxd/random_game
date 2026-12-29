import { T, group, Kit, canvas, canvasTexture, shadow, glow } from './kit.js'
import { random, clamp, TAU, distance, smooth } from './space.js'
import { ShootingContest } from './court-physics.js'

// The playable hoop uses the actual dimensions and coordinates of court A.
const rimX = 88 - 14.8 + 1.791,
  rimZ = -132
function leather() {
  const ctx = canvas(768, 384),
    r = random(918)
  ctx.fillStyle = '#c85419'
  ctx.fillRect(0, 0, 768, 384)
  for (let y = 0; y < 390; y += 3.5)
    for (let x = 0; x < 768; x += 3.5) {
      const i = x + r(-0.45, 0.45),
        j = y + r(-0.45, 0.45)
      ctx.fillStyle = r() > 0.5 ? '#9c360b' : '#b54112'
      ctx.fillRect(i, j, 2.1, 2)
      ctx.fillStyle = '#ed8840'
      ctx.fillRect(i, j, 1.8, 0.9)
    }
  ctx.fillStyle = '#e675305a'
  ctx.fillRect(0, 0, 768, 384)
  for (const [width, color] of [
    [8, '#652708'],
    [5.3, '#211914'],
  ]) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    for (let i = 0; i <= 4; i++) {
      ctx.moveTo(i * 192, 0)
      ctx.lineTo(i * 192, 384)
    }
    for (let j = 0; j < 2; j++) {
      for (let x = 0; x <= 768; x++) {
        const a = (x * TAU) / 384
        const v = 192 + (j ? 1 : -1) * (69 + 33 * Math.cos(a))
        if (x === 0) ctx.moveTo(x, v)
        else ctx.lineTo(x, v)
      }
    }
    ctx.stroke()
  }
  ctx.textAlign = 'center'
  ctx.fillStyle = '#41200e'
  ctx.font = 'italic 900 24px Arial'
  ctx.fillText('BAY', 288, 192)
  ctx.font = 'bold 9px Arial'
  ctx.fillText('N I G H T    0 7', 288, 207)
  return canvasTexture(ctx)
}
function gloves(parent) {
  const k = new Kit()
  for (const s of [-1, 1]) {
    k.local(0.105 * s, -0.058, 0.059, -0.31 * s, (q) => {
      q.soft(0.019 * s, -0.033, 0.068, 0.089, 0.094, 0.144, 0.04, 0x242c34, 'cloth')
      q.soft(0.048 * s, -0.123, 0.173, 0.096, 0.092, 0.265, 0.025, 0x2a3e51, 'cloth', -0.19 * s, 0.67)
      q.soft(0.033 * s, -0.085, 0.122, 0.097, 0.095, 0.046, 0.012, 0x171b21, 'solid', -0.23 * s, 0.62)
      q.box(0.025 * s, -0.054, 0.169, 0.053, 0.009, 0.025, 0x51616d, 'solid', -0.17 * s, 0.63)
      for (let i = 0; i < 4; i++) {
        const z = -0.053 + i * 0.026,
          dx = 0.027 * s
        q.rod([dx, -0.038, z + 0.04], [dx + 0.011 * s, 0.029, z + 0.009], 0.014, 0x181f28, 'cloth', 7, 0.016)
        q.rod(
          [dx + 0.011 * s, 0.029, z + 0.009],
          [dx - 0.008 * s, 0.081 - 0.007 * i, z - 0.006],
          0.012,
          0x363d44,
          'solid',
          7,
          0.014
        )
        q.ell(dx - 0.011 * s, 0.079 - 0.007 * i, z - 0.006, 0.013, 0.016, 0.013, 0x191d25, 'cloth')
        q.ell(dx + 0.01 * s, 0.035, z + 0.01, 0.016, 0.015, 0.015, 0x11151d, 'cloth')
      }
      q.rod([0.024 * s, -0.053, 0.086], [-0.019 * s, 0.03, 0.063], 0.019, 0x242d39, 'cloth', 7, 0.024)
      q.rod([-0.019 * s, 0.03, 0.063], [-0.054 * s, 0.063, 0.062], 0.016, 0x171d23, 'cloth', 7, 0.019)
    })
  }
  return k.build(parent)
}

export class Court {
  constructor(scene, point) {
    this.point = point
    this.active = false
    this.root = group(scene)
    this.root.userData.noProbe = true
    this.root.visible = false
    this.ball = new T.Mesh(
      new T.SphereGeometry(0.119, 42, 25),
      new T.MeshPhongMaterial({
        map: leather(),
        shininess: 17,
        specular: 0x472718,
      })
    )
    this.root.add(this.ball)
    this.hand = gloves(this.root)
    this.floor = shadow(this.root, 0.46, 0.46, 0.72)
    this.halo = glow(this.root, rimX, 2.98, rimZ, 0xffc660, 2.75, 0)
    this.q = new ShootingContest()
    this.shake = 0
  }
  near(p) {
    return p.y < 1.4 && distance(this.point, p) < this.point.radius
  }
  begin() {
    this.root.visible = this.active = true
    this.q.restart()
    this.shake = 0
    this.angle = 0
    this.pitch = 0
    this.lock = true
    this.snap = true
    return true
  }
  end() {
    this.active = this.root.visible = false
  }
  advance(g, dt, cmd) {
    const { input } = g,
      q = this.q
    const pressed = cmd.fire || input.down.has('Space') || cmd.jump
    if (!pressed) this.lock = false
    if (q.state === 'done') {
      if (pressed && !this.lock) {
        this.begin()
        g.sound.click(true)
      }
    } else
      q.advance(dt, !this.lock && pressed, (type) => {
        g.sound.cue({ type: 'court', event: type })
        if (type === 'release') this.shake = 0.038
        if (type === 'finish') {
          this.lock = true
          if (q.score > g.record.hoops) {
            g.record.hoops = q.score
            g.ui.save()
          }
        }
      })
    this.place(g.r.camera, dt)
  }
  place(c, dt) {
    const q = this.q,
      b = q.ball,
      flight = q.state !== 'ready'
    const d = q.d + 0.812
    const zoom = flight ? Math.sin(Math.min(q.elapsed * 0.85, 1) * Math.PI) : 0
    const desired = Math.atan2(q.dx, q.dz)
    if (this.snap) {
      this.angle = desired
      this.pitch = Math.atan2(1.26, d)
      this.snap = false
    }
    this.angle = smooth(this.angle, desired, dt * 17)
    this.pitch = smooth(this.pitch, Math.atan2(1.26, d) + zoom * 0.157, dt * 14)
    c.position.set(rimX + d * Math.sin(this.angle), 1.757 + this.shake, rimZ + d * Math.cos(this.angle))
    c.rotation.set(this.pitch, this.angle, 0, 'YXZ')
    c.fov = 55.6 - zoom * 5.45
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
    const hold = 1.67 + Math.sin(q.tick * 3.7) * 0.007 + q.power * 0.261
    if (flight) this.ball.position.set(rimX + b.x, b.y, rimZ + b.z)
    else this.ball.position.set(rimX + q.d * Math.sin(this.angle), hold, rimZ + q.d * Math.cos(this.angle))
    this.ball.rotation.set(q.turn, 1.29 + this.angle, 0, 'YXZ')
    this.floor.position.set(this.ball.position.x, 0.05, this.ball.position.z)
    this.floor.material.opacity = clamp(0.81 - 0.12 * this.ball.position.y, 0.13, 0.8)
    const kick = flight ? Math.min(1, q.elapsed * 4.2) : 0
    this.hand.visible = kick < 1
    const s = q.d - 0.26 * kick
    this.hand.rotation.set(-0.87 * kick, this.angle, 0, 'YXZ')
    this.hand.position.set(
      rimX + s * Math.sin(this.angle),
      flight ? 1.93 + Math.sin(kick * Math.PI) * 0.074 - 0.79 * kick * kick : hold,
      rimZ + s * Math.cos(this.angle)
    )
    this.shake *= Math.exp(-dt * 13)
    this.halo.material.opacity = 1.42 * q.net
  }
  hud(h) {
    const { q } = this,
      top = 44,
      x = h.w * 0.5,
      y = h.h * 0.5,
      g = h.g
    const cream = '#ffd388',
      white = '#f6fcff',
      mint = '#68f4d8',
      ice = '#cbe1f5',
      muted = '#496079',
      night = '#061322eb'
    h.gradient(22, 21, 286, 82, night)
    h.rect(22, 22, 3, 78, cream)
    h.text('上园球场   /   十球挑战', 37, 41, 15, cream)
    h.text(
      '第 ' + Math.min(q.count, q.index + 1) + ' 球　·　' + q.d.toFixed(1) + ' m　·　' + q.value + ' 分球',
      37,
      73,
      17,
      white
    )
    h.fig(String(q.score).padStart(2, '0'), h.w - 33, top, 40, cream, 'right', 'italic 800')
    h.text('当前得分', h.w - 94, top + 5, 14, white, 650, 'right')
    h.text('最高分  ' + g.record.hoops, h.w - 34, top + 36, 14, ice, 650, 'right')
    for (let j = 0; j < 10; j++) {
      const u = x + (j - 4.5) * 26,
        a = q.results[j]
      h.dot(u, 42, 8, a ? mint : a === 0 ? '#f46252' : night, j === q.index ? cream : muted, 1.7)
      if (a !== undefined) h.fig('' + a, u, 42.3, 11, '#081221', 'center')
    }
    h.key('E', h.w - 113, h.h - 38)
    h.text('回到球场', h.w - 92, h.h - 38, 14)
    if (q.state === 'done') {
      h.rect(0, 0, h.w, h.h, '#040c18a5')
      h.rect(x - 209, y - 122, 418, 256, night)
      h.rect(x - 209, y - 122, 418, 3, cream)
      h.text('十球挑战完成', x, y - 82, 21, cream, 760, 'center')
      h.fig(q.score + '  /  25', x, y - 26, 50, white, 'center', 'italic 800')
      h.text(
        q.hits + ' 球命中　·　最高连进 ' + q.longest + ' 球　·　本机最高 ' + g.record.hoops,
        x,
        y + 23,
        15,
        ice,
        570,
        'center'
      )
      h.text('空格  再来一局　　　 E  离开', x, y + 89, 16, mint, 650, 'center')
      return
    }
    if (q.label) {
      h.text(q.label, x, y - 148, 26, q.hit ? mint : cream, 800, 'center')
      if (q.streak > 1) h.text('连续命中 ' + q.streak + ' 球', x, y - 118, 15, white, 650, 'center')
    }
    const barY = h.h - 89,
      w = clamp(h.w * 0.234, 246, 348),
      left = h.w >= 881 ? 58 : x - w / 2
    h.rect(left - 25, barY - 19, w + 50, 83, '#081621d9')
    h.rect(left, barY, w, 13, muted)
    h.rect(left, barY, q.power * w, 13, '#8acbf0')
    h.rect(left + w * (q.goal - q.band), barY - 1, w * q.band * 2, 15, mint)
    h.rect(left + w * q.power - 2.4, barY - 6, 4.8, 25, white)
    const hint = flightText(q)
    h.text(hint, left + w / 2, barY + 40, 14.2, white, 650, 'center')
  }
}
function flightText(q) {
  return q.state === 'flight'
    ? '本轮命中 ' + q.hits + ' 球　·　最高连进 ' + q.longest + ' 球'
    : q.charging
      ? '指针进入绿色区域时松开！'
      : '按住空格或左键蓄力，在绿色区域松开'
}

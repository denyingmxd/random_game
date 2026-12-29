import { canvas, P } from './kit.js'
import { delta, distance, aimAt, TAU, clamp } from './space.js'
const cache = new WeakMap()
const white = '#f4f9ff',
  ice = '#cee9ff',
  gold = '#ffca6d',
  cyan = '#7bdcff',
  aqua = '#4ff5ce',
  critical = '#ff6257',
  photo = '#d7acff'
const path = (s) => new Path2D(s)
const player = path('M0 -9L6 6L0 3L-6 6Z')
const camera = path('M-9 -5H-5L-3 -8H3L5 -5H9V6H-9Z M-4 0A4 4 0 1 0 4 0A4 4 0 1 0 -4 0Z')
const shuttle = path('M-7 -8Q0 -10 7 -8V6H6V9H3V6H-3V9H-6V6H-7Z M-5 -5H5V0H-5Z M-5 2H-2V4H-5Z M2 2H5V4H2Z')
const auto = path(
  'M-10 5V-2H-8L-5 -7H5L8 -2H10V5H9V8H6V5H-6V8H-9V5Z M-5 -2H5L4 -5H-4Z M-7 0H-4V2H-7Z M4 0H7V2H4Z'
)
const shield = path('M0 -9L8 -6V1Q6 7 0 10Q-6 7 -8 1V-6Z M-5 -3L0 -5L5 -3L5 0L0 -2L-5 0Z')
const marker = path('M0 -9L9 0L0 9L-9 0Z M0 -5L-5 0L0 5L5 0Z')

// One north-up, metre-accurate base shared by the HUD and the car's screen.
// Terrain, entrances and obstacles come from the same collision set as walking.
export function roadBase(space) {
  if (cache.has(space)) return cache.get(space)
  const b = space.bounds,
    w = b.maxX - b.minX,
    h = b.maxZ - b.minZ
  const c = canvas(w * 3, h * 3)
  c.scale(3, 3)
  c.translate(-b.minX, -b.minZ)
  const fill = (x, z, w, h, color) => {
    c.fillStyle = color
    c.fillRect(x, z, w, h)
  }
  const line = (x, z, X, Z, color, thick) => {
    c.beginPath()
    c.moveTo(x, z)
    c.lineTo(X, Z)
    c.strokeStyle = color
    c.lineWidth = thick
    c.stroke()
  }
  const disc = (x, y, r, color) => {
    c.beginPath()
    c.arc(x, y, r, 0, TAU)
    c.fillStyle = color
    c.fill()
  }
  const campus = space.mapId === 'campus'
  fill(b.minX, b.minZ, w, h, campus ? '#183637' : '#1a2e40')
  if (campus) {
    fill(-159, -239, 318, 145, '#243846')
    fill(-159, -1, 318, 197, '#243846')
    fill(-55, 53, 110, 50, '#25554d')
    fill(-5, 70, 10, 36, '#49565b')
    fill(-48, 86, 96, 4, '#4b6061')
    fill(-7.2, -105, 14.4, 104, '#376565')
    fill(-142, 11, 70, 86, '#243543')
    c.beginPath()
    c.roundRect(-141, 13, 68, 84, 29)
    c.fillStyle = '#865149'
    c.fill()
    for (let i = 1; i < 4; i++) {
      c.beginPath()
      c.roundRect(-141 + i * 1.64, 13 + i * 1.64, 68 - i * 3.28, 84 - i * 3.28, 29 - i * 1.64)
      c.strokeStyle = '#f3b8a994'
      c.lineWidth = 0.48
      c.stroke()
    }
    fill(-130, 24, 46, 62, '#386457')
    line(-130, 55, -84, 55, '#97b7b5', 0.71)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++) {
        fill(75 + i * 22, -183 + j * 36, 18, 32, '#43708c')
        fill(76 + i * 22, -182 + j * 36, 16, 30, '#295c7e')
        line(75 + i * 22, -167 + j * 36, 93 + i * 22, -167 + j * 36, '#7394ad', 0.76)
      }
  } else {
    fill(-67, 38, 138, 59, '#1b4141')
    fill(-26, 113, 49, 53, '#1b4141')
    fill(-157, 171, 314, 93, '#223b49')
    fill(-157, 258, 314, 12, '#185269')
    for (let k = -145; k <= 149; k += 16) line(k, 263, k + 6, 263, '#377692', 0.9)
    disc(13, 216, 19, '#235469')
    disc(13, 216, 12, '#24485c')
    disc(73, 229, 17.4, '#615348')
    disc(73, 229, 15.4, '#233549')
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12
      const x = 73 + 16.5 * Math.cos(a),
        z = 229 + 16.5 * Math.sin(a)
      line(73, 229, x, z, '#867267', 0.77)
      disc(x, z, 1.23, '#bd9661')
    }
    fill(-6, -29, 12, 33, '#344958')
    line(-1, 98, -1, 162, '#789391', 5)
  }
  c.lineCap = 'square'
  for (const [v, col] of [
    [0, '#698498'],
    [-1.55, '#38516a'],
  ])
    for (const r of space.profile.roads) line(r.x1, r.z1, r.x2, r.z2, col, r.w + v)
  c.setLineDash([4.5, 3.4])
  for (const r of space.profile.roads) line(r.x1, r.z1, r.x2, r.z2, '#9eb6be90', 0.63)
  c.setLineDash([])
  const palette = {
    water: '#18647d',
    pool: '#30617c',
    tree: '#24594a',
    hill: '#255449',
    garden: '#376c52',
    gate: '#71788a',
    mall: '#59647b',
    block: '#48586c',
    desk: '#55656d',
    shelf: '#5b6a73',
    rail: '#528087',
    stand: '#916b5c',
    sign: '#73808d',
    auto: '#68788b',
    bus: '#556787',
    planter: '#385d50',
    glass: '#739ba6',
    barrier: '#556f80',
    metro: '#537483',
    bridge: '#5d777c',
    kiosk: '#95674b',
    shuttle: '#31998c',
    patrol: '#366e90',
    pier: '#7295aa',
    seat: '#6b8085',
    art: '#6692a2',
    beam: '#a77756',
  }
  for (const o of space.walls) {
    if (o.base > 1.77 || !palette[o.kind]) continue
    if (o.kind === 'tree') {
      disc(o.x, o.z, 1.78, palette.tree)
      continue
    }
    c.save()
    c.translate(o.x, o.z)
    c.rotate(-o.a)
    const w = Math.max(1, o.w),
      h = Math.max(1, o.d)
    fill(-w / 2, -h / 2, w, h, palette[o.kind])
    if (w * h > 51 && !['water', 'hill', 'pool'].includes(o.kind)) {
      c.strokeStyle = '#b4d3df56'
      c.lineWidth = 0.73
      c.strokeRect(-w / 2, -h / 2, w, h)
    }
    c.restore()
  }
  if (campus) {
    // The deck is traversable, as is the colonnade below the library facade.
    line(0, -10, 0, -80, '#b6a782', 8.7)
    for (let i = 0; i < 8; i++)
      for (let z of [-10 - i * 2.26, -80 + i * 2.26]) line(-4.3, z, 4.3, z, '#725c4a', 0.87)
    line(0, 18, 0, 53, '#36455a', 9.8)
  }
  for (let x = -200; x < 201; x += 40) line(x, b.minZ, x, b.maxZ, '#c2ebff10', 0.45)
  for (let z = -240; z < 270; z += 40) line(b.minX, z, b.maxX, z, '#c2ebff10', 0.45)
  cache.set(space, c.canvas)
  return c.canvas
}
function keyPanel(h, px, py, pw, ph) {
  const { profile: m, sim: s, circuit: r, tour } = h.g
  const c = h.x
  c.save()
  c.translate(px, py)
  const small = ph < 459
  h.rect(0, 0, pw, ph, '#0a1829e8')
  h.rect(0, 0, pw, 2, gold)
  h.fig('SZ   /   ' + m.code + '      ' + m.time, 18, 24, 12, gold)
  h.text(
    m.short + ' · ' + (s.free ? '巡游地图' : s.incident ? '支线地图' : '行动地图'),
    18,
    53,
    21.2,
    white,
    750
  )
  const chase = h.g.pursuit
  const legend = chase.running
    ? [
        [player, '你的位置', white],
        [auto, '模拟靶车', '#ff8856'],
        [marker, '集合点', gold],
        [shield, '巡警', '#78afff'],
        [null, '预测路线', '#ff8856'],
        [null, '锁定范围', aqua],
      ]
    : s.incident
      ? [
          [player, '你的位置', white],
          [shield, '巡警', '#78afff'],
          [null, '故障机', critical],
          [null, '中继机', gold],
          [null, '受干扰', cyan],
          [marker, '试飞区', gold],
        ]
      : s.endless
        ? [
            [player, '你的位置', white],
            [shield, '巡警', '#78afff'],
            [null, '飞行单位', critical],
            [player, '地面单位', critical],
            [marker, '守卫区', aqua],
            [null, '物资', gold],
          ]
        : [
            [player, '你的位置', white],
            [auto, '可驾驶', cyan],
            [shuttle, '接驳站', aqua],
            [shield, '巡警', '#78afff'],
            ...(s.free
              ? [
                  [camera, '取景点', photo],
                  [marker, '导航', gold],
                ]
              : [
                  [null, '敌人', critical],
                  [marker, '目标', gold],
                ]),
          ]
  for (const [i, [ico, name, col]] of legend.entries()) {
    const x = 25 + (i % 2) * pw * 0.482,
      y = 94 + Math.floor(i / 2) * (small ? 23 : 29)
    if (ico) h.icon(ico, x, y, col, 0.84, 0, true)
    else h.dot(x, y, 4.3, col)
    h.text(name, x + 16, y, 13.4, ice, 600)
  }
  const mid = small ? 161 : 178
  h.line(15, mid, pw - 15, mid, '#879db444')
  if (s.incident) {
    h.text('影石 · 失控试飞', 18, mid + 25, 16.5, gold)
    h.text('第 ' + s.wave + ' / 3 批　·　已摧毁 ' + s.kills + ' / ' + s.total, 18, mid + 56, 14.3, white)
    for (const [i, l] of [
      '击落黄色中继机',
      '可让整组停机 3 秒',
      '每批开始时 Q 充能',
      'X 呼叫支援并恢复生命',
    ].entries()) {
      h.text(l, 18, mid + 96 + 27 * i, 13.7, ice)
    }
    if (ph > 440) h.text('暂停菜单可返回巡游', 18, ph - 51, 13.5, gold)
  } else if (s.endless) {
    h.text('极限增援  /  第 ' + s.endless.wave + ' 波', 18, mid + 24, 16, gold)
    h.text(s.target.name, 18, mid + 53, 14, ice)
    for (const [i, [label, col]] of [
      ['急救　恢复 45 点生命', aqua],
      ['充能　刷新 Q 和 X', cyan],
      ['极速　强化射击 8 秒', gold],
    ].entries()) {
      h.dot(23, mid + 92 + 31 * i, 5.6, col)
      h.text(label, 38, mid + 92 + 31 * i, 14, col)
    }
    if (ph > 440) h.text('每三波迎战一名首领', 18, mid + 204, 13.7, ice)
  } else if (chase.running) {
    h.text('巡警联训  ·  模拟追缉', 18, mid + 28, 16, gold)
    h.text('已命中　' + chase.hits + ' / ' + chase.goal, 18, mid + 63, 15.4, white)
    for (const [i, l] of [
      '驾车穿过金色的集结点',
      '跟上橙色路线中的靶车',
      '保持在正前方 30 米内',
      '信号锁定时按 Q',
      '模拟靶车可以穿过',
    ].entries()) {
      h.text(l, 18, mid + 97 + i * 24, 13.7, ice)
    }
    if (ph > 435) h.text('按 X 可退出演练', 18, ph - 51, 13, gold)
  } else if (r.running) {
    h.text('计时挑战', 18, mid + 26, 16, gold, 700)
    h.text('下一站 · ' + r.target.name.split(' · ')[0], 18, mid + 59, 14, white)
    for (const [i, l] of ['金牌', '银牌', '铜牌'].entries())
      h.text(l + '   ' + r.times[i] + ' 秒', 18, mid + 98 + i * 28, 15, ice)
    h.text('沿金色虚线依次通过路标', 18, mid + 199, 13, ice)
  } else if (s.free) {
    h.text('地图导航　·　图鉴 ' + tour.count + ' / 6', 18, mid + 23, 15, gold)
    const fast = !s.car && ph >= 449
    const foot = ph > 495 ? 116 : 89
    const line = clamp((ph - mid - foot) / (fast ? 10 : 8), 19, 36)
    for (const [i, a] of [...tour.sights, m.activity, m.job].entries()) {
      const y = mid + 53 + i * line,
        on = a === tour.site
      h.plan.rows.push({
        left: px + 7,
        right: px + pw - 7,
        y: py + y,
        height: line,
        index: i === 7 ? m.job : i,
      })
      const over =
        h.cursor &&
        Math.abs(h.cursor.y - py - y) < line * 0.5 &&
        Math.abs(h.cursor.x - px - pw * 0.5) < pw * 0.5
      if (on || over) h.rect(10, y - line * 0.446, pw - 20, line * 0.892, over ? '#7fe1ff2e' : '#ffc46926')
      h.key(i === 7 ? 'L' : '' + (1 + i), 31, y)
      h.text(i === 7 ? a.title : a.name, 55, y, 14, on ? gold : i === 7 ? aqua : white)
      h.text(
        i === 7 ? '!' : i === 6 ? '★' : tour.done(a) ? '✓' : on ? '◆' : '',
        pw - 26,
        y,
        15,
        i === 7 || (i < 6 && tour.done(a)) ? aqua : gold,
        700,
        'center'
      )
    }
    if (fast) {
      const base = mid + 53 + 8 * line + 8
      h.line(15, base - line * 0.5 - 4, pw - 15, base - line * 0.5 - 4, '#70efdb40')
      for (const [i, v] of s.stops.entries()) {
        const y = base + i * line
        const over =
          h.cursor &&
          Math.abs(h.cursor.y - py - y) < line * 0.5 &&
          Math.abs(h.cursor.x - px - pw * 0.5) < pw * 0.5
        h.plan.rows.push({ left: px + 7, right: px + pw - 7, y: py + y, height: line, express: i })
        h.rect(10, y - line * 0.44, pw - 20, line * 0.88, over ? '#40ffd54d' : '#40ffcd13')
        h.key(String(8 + i), 31, y)
        h.text('直达' + v.name, 55, y, 14, aqua, 650)
        h.icon(shuttle, pw - 26, y, aqua, 0.74)
      }
    }
    if (ph > 495) h.text(s.car ? '下车后可使用站点直达' : '点地图或按数字　0 取消', 18, ph - 50, 13, ice)
    else if (!s.car && !fast && ph > 413) h.text('按 8 或 9 直达接驳站', 18, ph - 48, 13, aqua)
  } else {
    h.text(m.title + ' · 任务路线', 18, mid + 26, 15, gold, 700)
    const line = clamp((ph - mid - 117) / 4, 30, 55)
    for (const [i, target] of s.targets.entries()) {
      const y = mid + 60 + i * line,
        on = i === s.stage,
        col = i === s.stage ? gold : i < s.stage ? aqua : '#8ba6bc'
      if (i < s.targets.length - 1) h.line(27, y, 27, y + line, '#49617a', 1.5)
      h.dot(27, y, 5.7, on ? gold : '#142e45', col, 1.6)
      h.text(target.name, 47, y, 14.5, on ? gold : ice, on ? 750 : 550)
      h.text(i < s.stage ? '✓' : ['清剿', '防守', '回收', '首领'][i], pw - 15, y, 12.5, col, 700, 'right')
    }
    if (ph > 390) h.text('靠近青色站牌后按 E 乘车', 18, ph - 50, 13, ice)
  }
  h.text('M  收起地图，继续游戏', 18, ph - 21, 13.2, white)
  c.restore()
}
export function drawMap(h, big) {
  const g = h.g,
    { space, input, sim: s, profile: m, circuit: r, tour } = g
  const bounds = m.bounds,
    p = s.p,
    c = h.x
  const mw = bounds.maxX - bounds.minX,
    mh = bounds.maxZ - bounds.minZ
  const radius = h.w < 920 ? 65 : 80
  const side = big && h.w >= 735 && h.h > 451
  const panelWidth = side ? clamp(h.w * 0.211, 219, 281) : 0
  const k = big ? Math.min((h.h - 95) / mh, (h.w - 80 - panelWidth) / mw) : radius / (s.car ? 72 : 53)
  const w = mw * k,
    d = mh * k
  const cx = big ? h.w / 2 - (side ? (panelWidth + 18) / 2 : 0) : radius + 32,
    cy = big ? h.h / 2 : h.h - radius - 64
  const centre = big ? { x: (bounds.minX + bounds.maxX) / 2, z: (bounds.minZ + bounds.maxZ) / 2 } : p
  const rot = big ? 0 : input.yaw,
    a = Math.cos(rot),
    b = Math.sin(rot)
  const to = (v) => [
    (a * (v.x - centre.x) + b * (v.z - centre.z)) * k,
    (-b * (v.x - centre.x) + a * (v.z - centre.z)) * k,
  ]
  const drawLine = (points, col, width, pattern = []) => {
    if (!points?.length) return
    c.beginPath()
    for (const point of points) c.lineTo(...to(point))
    c.strokeStyle = col
    c.lineWidth = width
    c.setLineDash(pattern)
    c.stroke()
    c.setLineDash([])
  }
  c.save()
  h.drop(false)
  if (big) {
    h.plan = { cx, cy, k, centre, w, d, rows: [], active: s.free && !s.racing }
    if (h.plan.active && g.input.locked && !h.cursor) h.cursor = { x: cx, y: cy, initial: true }
    h.rect(0, 0, h.w, h.h, '#020b17eb')
    if (side) keyPanel(h, cx + w / 2 + 18, cy - d / 2, panelWidth, d)
    h.text(m.name, cx - w / 2, cy - d / 2 - 22, 17, white, 720)
    h.text(
      h.plan.active && w > 365 ? '左键标记　右键取消' : 'M   收起',
      cx + w / 2,
      cy - d / 2 - 22,
      13,
      ice,
      700,
      'right'
    )
    h.text('当前位置   /   ' + space.district(p).name, cx - w / 2, cy + d / 2 + 22, 14, ice)
    h.fig('N  ↑', cx + w / 2, cy + d / 2 + 22, 13, gold, 'right')
  }
  c.translate(cx, cy)
  if (big) {
    h.rect(-w / 2 - 1, -d / 2 - 1, w + 2, d + 2, '#7291aa')
    c.beginPath()
    c.rect(-w / 2, -d / 2, w, d)
    c.clip()
  } else {
    h.dot(0, 0, radius + 5, '#031223c2', '#d1e7fb92')
    h.dot(0, 0, radius + 1, '#162739', '#d6e6f6cc')
    h.dot(0, 0, radius)
    c.clip()
  }
  c.save()
  c.rotate(-rot)
  c.scale(k, k)
  c.translate(-centre.x, -centre.z)
  c.drawImage(roadBase(space), bounds.minX, bounds.minZ, mw, mh)
  c.restore()
  if (!big) {
    h.line(0, -radius, 0, radius, '#cee5ff1c')
    h.line(-radius, 0, radius, 0, '#cee5ff1c')
    h.dot(0, 0, s.p.empRadius * k, null, p.emp ? '#a4bcdf38' : '#7decff6d')
  } else {
    if (!s.racing && !s.endless && !s.incident) drawLine(s.stops, '#69efdd93', 1.4, [3, 6])
    if (!s.free && !s.endless) drawLine(s.targets, '#ffd77a7c', 1.42, [4, 6])
  }
  const chase = g.pursuit
  if (chase.running) {
    drawLine(chase.preview, '#ff8951', 2.45, [5, 4])
    const [x, y] = to(chase.visible)
    if (chase.started) h.dot(x, y, k * chase.range, '#7fffe014', '#7bfadd93', 1.4)
    h.icon(auto, x, y, '#ff8951', 1, chase.visible.yaw - rot, true)
  }
  if (r.running) drawLine([p, ...r.points.slice(r.index)], gold, 2.2, [5, 4])
  else if (g.route?.length > 1) {
    drawLine(g.route, '#08121ed9', 4.2)
    drawLine(g.route, gold, 2.2, [6, 3])
    if (s.car && g.gps.parking && g.gps.walk && !chase.started) {
      const where = g.gps.parking
      drawLine([where, g.destination], ice, 1.52, [2, 4])
      const [x, y] = to(where)
      h.dot(x, y, 8.7, '#204577', white, 1)
      h.fig('P', x, y + 0.4, 11.9, white, 'center')
    }
  }
  if (big) {
    h.drop(true)
    const occupied = [],
      size = 11.05 + clamp(k, 1, 1.5)
    const reserve = (q, r) => {
      if (!q) return
      const [x, y] = to(q)
      occupied.push({ x, y, u: r, v: r })
    }
    reserve(p, 11)
    reserve(g.destination, 15)
    if (s.car) reserve(g.gps.parking, 8)
    for (const car of s.cars) if (!s.endless && !s.incident) reserve(car, 8)
    for (const ally of s.allies) if (!ally.dead) reserve(ally, 6)
    for (const q of s.enemies) if (!q.dead) reserve(q, 6)
    if (!s.endless && !s.incident && !s.racing)
      for (const q of s.stops) {
        reserve(q, 12)
        if (m.id === 'campus') {
          const [x, y] = to(q)
          occupied.push({ x: x + (q.z > 0 ? 36 : -37), y, u: 20, v: 8 })
        }
      }
    if (s.free && !s.racing) for (const a of [...tour.sights, m.activity, m.job]) reserve(a, 10.5)
    else if (!s.endless && !s.free) for (const a of s.targets) reserve(a, 10.5)
    const candidates = [
      [0, 0],
      [0, -19],
      [0, 19],
      [-17, -21],
      [17, 21],
      [0, -28],
      [0, 28],
      [32, 0],
      [-32, 0],
    ]
    for (const label of m.labels) {
      const [tx, ty] = to(label),
        u = (label.name.length * size) / 2 + 1.6,
        v = 8.1
      for (const [dx, dy] of candidates) {
        const x = clamp(tx + dx, -w / 2 + u + 1, w / 2 - u - 1)
        const y = clamp(ty + dy, -d / 2 + v + 1, d / 2 - v - 1)
        if (occupied.some((q) => Math.abs(q.x - x) < q.u + u && Math.abs(q.y - y) < q.v + v)) continue
        h.text(label.name, x, y, size, ice, 610, 'center')
        occupied.push({ x, y, u, v })
        break
      }
    }
    h.drop(false)
  }
  if (s.endless) {
    h.dot(...to(s.target), s.endless.radius * k, '#61d7be15', aqua, 1.65)
    for (const item of s.pickups) {
      const [x, y] = to(item)
      const [col, txt] =
        item.kind === 'health' ? [aqua, '+'] : item.kind === 'pulse' ? [cyan, '↯'] : [gold, '»']
      h.dot(x, y, 6.8, '#021e36', col, 1.28)
      h.fig(txt, x, y, 11.8, col, 'center')
    }
  }
  if (!s.endless && !s.free && big)
    for (const [i, b] of s.targets.entries()) {
      const [x, y] = to(b),
        color = i === s.stage ? gold : i < s.stage ? aqua : '#aac0d6'
      h.dot(x, y, 9.4, '#041426', color, 1.45)
      h.fig(s.incident ? '!' : i < s.stage ? '✓' : i + 1, x, y + 0.5, 12, color, 'center')
    }
  if (s.free && !s.racing)
    for (const q of tour.sights) {
      const [x, y] = to(q)
      const tint = tour.done(q) ? aqua : q === tour.site ? gold : photo
      if (big) {
        h.dot(x, y, 9.2, '#171931', tint, 1.3)
        h.fig(q.index + 1, x, y + 0.3, 12, tint, 'center')
      } else h.icon(camera, x, y, tint, 0.84, 0, true)
    }
  if (s.free && !s.racing) {
    const [jx, jz] = to(m.job)
    h.dot(jx, jz, big ? 10 : 8, '#022a2b', aqua, 1.65)
    h.fig(big ? 'L' : '!', jx, jz + 0.5, big ? 13 : 12, aqua, 'center', 850)
    const [x, z] = to(m.activity)
    h.dot(x, z, big ? 10 : 7.8, '#2e2016', gold, 1.4)
    if (big) h.fig('7', x, z + 0.4, 12, gold, 'center')
    else h.text('★', x, z, 11, gold, 600, 'center')
  }
  if (!s.racing && !s.endless && !s.incident)
    for (const [i, q] of s.stops.entries()) {
      const [x, y] = to(q)
      h.dot(x, y, big ? 11 : 9, '#092438', aqua)
      h.icon(shuttle, x, y, aqua, big ? 0.81 : 0.68)
      if (big && m.id === 'campus') {
        // Lower stop sits close to the track's postcard. Put its name south-east.
        const low = q.z > 0
        h.text(q.name, low ? x + 16 : x - 17, low ? y + 1 : y, 12.3, aqua, 650, low ? 'left' : 'right')
      }
    }
  if (!s.endless && !s.incident)
    for (const q of s.cars) if (q !== s.car) h.icon(auto, ...to(q), cyan, big ? 0.86 : 0.7, 0, true)
  for (const q of s.allies)
    if (!q.dead) h.icon(shield, ...to(q), q.support ? aqua : '#86b5ff', q.support ? 0.74 : 0.57, 0, true)
  if (s.companion) h.icon(shield, ...to(s.companion), aqua, 0.89, 0, true)
  for (const q of s.enemies)
    if (!q.dead) {
      const [x, y] = to(q),
        tint = q.stun ? cyan : q.relay ? gold : critical
      if (q.ground) h.icon(player, x, y, tint, q === s.boss ? 1 : 0.68, q.yaw - rot, true)
      else h.dot(x, y, q === s.boss ? 6 : 4, tint, '#3c131d', 1.25)
      if (q.charge) h.dot(x, y, 7, null, critical)
    }
  if (s.active) for (const item of s.markers) h.dot(...to(item), item.radius * k, '#ffcd6628', gold, 1.37)
  const goal = g.destination
  if (goal) {
    let [x, y] = to(goal),
      length = Math.hypot(x, y)
    if (!big && length > radius - 10) {
      x *= (radius - 10) / length
      y *= (radius - 10) / length
    }
    if (big) h.dot(x, y, 14.6, null, chase.started ? '#ff8b6e' : gold, 2.3)
    else h.icon(marker, x, y, gold, 1, 0, true)
  }
  const [px, py] = to(p)
  c.save()
  c.translate(px, py)
  c.beginPath()
  c.moveTo(0, 0)
  c.arc(0, 0, big ? 31 : 44, input.yaw - rot - P - 0.64, input.yaw - rot - P + 0.64)
  c.closePath()
  c.fillStyle = '#d1f7ff2f'
  c.fill()
  if (h.pulse > 0) h.ring(0, 0, k * p.empRadius * (1 - h.pulse * h.pulse * 2.08), 0, TAU, cyan, 1.5)
  h.icon(player, 0, 0, white, 1.32, (s.car ? s.car.yaw : input.yaw) - rot, true)
  c.restore()
  c.restore()
  if (big && h.plan.active && h.cursor) {
    const { x, y } = h.cursor
    if (!h.cursor.initial && Math.abs(x - cx) <= w * 0.5 && Math.abs(y - cy) <= d * 0.5) {
      const q = { x: centre.x + (x - cx) / k, z: centre.z + (y - cy) / k }
      const near = [...tour.sights, m.activity, m.job, ...s.stops].find((v) => distance(v, q) < 7.5)
      const label = (near?.name || space.district(q).name) + '   ' + Math.ceil(distance(q, p)) + ' m'
      const tx = clamp(x, cx - w * 0.5 + 80, cx + w * 0.5 - 80)
      const ty = y < cy - d * 0.5 + 44 ? y + 31 : y - 32
      h.rect(tx - 78, ty - 14, 156, 28, '#081623f5')
      h.text(label, tx, ty, 13.6, near ? gold : white, 620, 'center')
    }
    if (g.input.locked) {
      h.dot(x, y, 8.8, '#0716276b', white, 1.5)
      h.dot(x, y, 2, gold)
      for (const i of [-1, 1]) {
        h.line(x + i * 5, y, x + i * 13, y, white, 1.5)
        h.line(x, y + i * 5, x, y + i * 13, white, 1.5)
      }
    }
  }
  if (!big) {
    const angle = -rot - P,
      nx = cx + (radius + 1) * Math.cos(angle),
      ny = cy + (radius + 1) * Math.sin(angle)
    h.dot(nx, ny, 8.5, '#142335')
    h.fig('N', nx, ny + 0.5, 11, gold, 'center')
    h.text(space.district(p).road, cx, cy + radius + 25, 14, white, 700, 'center')
    h.key('M', cx + radius - 2, cy + radius - 4)
  }
}

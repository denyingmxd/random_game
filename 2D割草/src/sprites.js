// 小精灵逐件绘制，再按步态帧缓存。坐标原点在角色的碰撞中心。
const { PI, sin, cos } = Math
const dk = '#422433',
  cream = '#fff6d7',
  gold = '#ffbf2c',
  white = '#fffefa',
  ink = '#301b32',
  sky = '#b9f3ff'
const paths = new Map()
function brush(c) {
  function fill(body, border = dk, width = 2.35, p) {
    if (body) {
      c.fillStyle = body
      p ? c.fill(p) : c.fill()
    }
    if (border && width) {
      c.strokeStyle = border
      c.lineWidth = width
      p ? c.stroke(p) : c.stroke()
    }
  }
  function path(d, body, border, width) {
    if (!paths.has(d)) paths.set(d, new Path2D(d))
    fill(body, border, width, paths.get(d))
  }
  function oval(x, y, w, h, body, border, width, angle = 0) {
    c.beginPath()
    c.ellipse(x, y, w, h, angle, 0, PI * 2)
    fill(body, border, width)
  }
  function line(d, border = dk, width = 2) {
    path(d, null, border, width)
  }
  function light(x, y, w, h, angle = -0.4, col = '#ffffffaa') {
    oval(x, y, w, h, col, null, 0, angle)
  }
  function pair(draw) {
    c.save()
    draw(1)
    c.restore()
    c.save()
    c.scale(-1, 1)
    draw(-1)
    c.restore()
  }
  function point(x, y, r, color = gold) {
    c.save()
    c.translate(x, y)
    c.scale(r / 10, r / 10)
    path('M0 -11 3 -4 11 -3 5 2 7 10 0 6 -7 10 -5 2 -11 -3 -3 -4Z', color, dk, 1.9)
    path('M0 -8 0 1 -7 -2 -2 -2Z', '#fff4ac', null)
    c.restore()
  }
  return { c, path, oval, pair, light, line, point }
}
function hero(b, role, t) {
  const { c, path, oval, pair, light, line, point } = b
  const blade = role === 'blade',
    bow = role === 'bow',
    mage = role === 'orb'
  const phase = t * PI * 2,
    step = sin(phase),
    bounce = Math.abs(step)
  const fur = blade ? '#ea6930' : bow ? '#fff9e4' : '#91a0d7'
  const shade = blade ? '#b63c28' : bow ? '#eee2ce' : '#6775b3'
  const robe = blade ? '#854136' : bow ? '#569434' : '#7854b6'
  const coat = blade ? '#ee3b29' : bow ? '#9dd747' : '#9c66df'
  const trim = blade ? '#a82623' : bow ? '#2d652c' : '#513683'
  if (blade) {
    c.save()
    c.translate(-13, 5)
    c.rotate(step * 0.16)
    path('M7 15Q-18 26 -27 9Q-33 -7 -18 -10Q-12 -11 -12 -3Q-11 8 5 5Z', shade)
    path('M-26 -3Q-21 4 -11 2L-8 6Q-21 11 -27 2Z M-17 16Q-9 15 -5 8L1 10Q-1 17 -10 19Z', '#ffae55', null)
    c.restore()
  } else if (mage) {
    c.save()
    c.translate(-12, 6)
    c.rotate(step * 0.2)
    line('M8 14Q-19 20 -21 0Q-21 -11 -13 -8', dk, 10)
    line('M8 14Q-19 20 -21 0Q-21 -11 -13 -8', shade, 5)
    c.restore()
  } else oval(-17, 12, 9, 9, cream)
  pair((s) => {
    c.translate(0, s * step * 3.7)
    oval(10 + s * step * 3, 18, 7.3, 6.1, '#68352b', ink, 2.6, -s * step * 0.3)
    light(11, 16, 3, 1.4, 0, '#e29549')
  })
  c.translate(0, -bounce * 2.25)
  c.save()
  c.rotate(step * 0.09)
  path('M-4 -9Q-20 -6 -30 15L-20 13L-17 19L12 12L14 -5Z', trim)
  path('M-5 -3Q-20 -4 -38 -14L-34 -4L-40 0Q-16 8 -4 2Z', coat)
  line('M-30 -6Q-24 -3 -16 -3', blade ? '#ff9d4e' : bow ? '#deed85' : '#cbb1fc', 2.2)
  c.restore()
  path('M-11 -7Q-16 1 -17 15Q-3 22 17 15Q15 1 9 -7Z', robe)
  path('M-12 -1L-5 9L1 1L8 9L13 0', coat, trim, 1.3)
  path('M-15 7L12 6L14 11L-16 13Z', '#4c2a30', dk, 1.3)
  path('M-2 6L5 6L5 12L-2 12Z', gold, dk, 1.25)
  if (mage) line('M-15 14Q0 20 15 14', gold, 2)
  pair((s) => {
    c.translate(0, step * s * 2)
    oval(16, 5, 6, 6, blade ? gold : coat, dk, 2, 0.3)
    oval(17, 10, 5.5, 5.8, blade ? '#703331' : fur, dk, 2, -0.2)
  })
  path('M-17 -7Q-19 2 0 4Q19 3 18 -7L0 -12Z', coat, dk, 2)
  if (!blade) point(1, 1, 5.8)
  c.translate(1, -13)
  if (bow) {
    c.save()
    c.rotate(step * 0.055)
    pair((s) => {
      c.save()
      c.rotate(s * 0.07 * step)
      oval(10, -20, 6.9, 16.9, fur, dk, 2.5, 0.28)
      oval(11, -21, 3.5, 11, '#f2938e', null, 0, 0.28)
      c.restore()
    })
    c.restore()
    oval(0, -2, 24, 19.5, '#569e37', dk, 2.5)
    oval(0, 1, 20.4, 15.9, fur, dk, 1.9)
    path('M-22 -2Q-21 -26 1 -23Q20 -22 24 -1L17 -8Q8 -9 0 -3Q-6 -8 -15 -9Z', '#8ec937', dk, 2.1)
    path('M-12 -16Q-26 -15 -27 -27Q-16 -28 -12 -16Q-14 -27 -7 -30Q-2 -24 -12 -16Z', '#b3e953', dk, 1.9)
    line('M-12 -16 -21 -23', '#54831c', 1.5)
    line('M-3 -17Q4 -19 12 -15', '#d9f762', 2.5)
  } else {
    pair(() => {
      path('M6 -12Q13 -23 21 -22Q25 -12 19 -3Z', fur)
      path('M11 -13L19 -19L19 -8Z', blade ? '#783633' : '#fe9ca7', null)
    })
    path('M0 -17Q19 -17 21 -1L25 4L20 6L22 9Q12 17 0 16Q-12 17 -22 9L-20 6L-25 4L-21 -1Q-20 -17 0 -17Z', fur)
    pair(() => {
      path('M3 8Q7 1 20 1L17 4L22 5Q18 14 6 13L1 10Z', cream, null)
      if (blade) {
        path('M4 1Q6 -8 13 -6Q23 -3 14 4L10 11Q9 3 4 1Z', '#a83923', null)
        oval(10, -8, 5.2, 2.8, cream, null, 0, -0.38)
      } else {
        path('M18 -1L11 1L18 3Z M16 5L10 5L16 8Z', shade, null)
      }
    })
    oval(1, 8, 10, 6.8, cream, null)
    if (mage) {
      c.save()
      c.translate(-2, -12)
      c.rotate(step * 0.03)
      path('M-22 2Q-14 -28 -1 -28Q9 -30 19 -24L33 -18L28 -10L22 -17L14 3Z', '#59349b')
      path('M-16 -8Q-6 -25 4 -25L18 -23L9 -20L5 -13Z', '#8c59c4', null)
      path('M-22 1L-18 -7Q-2 -13 15 -9L19 -1Z', gold, dk, 1.9)
      path('M-29 6Q-30 0 -10 -4Q15 -9 28 0Q33 6 20 7Q5 0 -10 5Q-23 10 -29 6Z', '#8550bc')
      line('M-23 4Q-14 -2 4 -2', '#cc92fc', 1.8)
      point(-6, -6, 7.7)
      c.restore()
    }
  }
  pair(() => {
    oval(9.6, 1.4, 3.55, 5.35, ink, null, 0, 0.09)
    oval(9.7, 3.5, 2.1, 1.8, bow ? '#27b294' : mage ? '#7877fe' : '#b65f2e', null)
    oval(8.8, -0.4, 1.52, 1.9, white, null)
    oval(15.8, 6.7, 3, 1.5, '#f3907e', null)
    if (!bow) line('M5 -3 13 -5', ink, 2.5)
  })
  oval(1, 5.7, 2.5, 1.65, blade ? ink : '#cf6665', null)
  line('M1 7Q0 11 -3 9M1 7Q2 11 5 9', ink, 1.65)
}
function eyes(b, x = 8, y = -1, w = 3.1, h = 4, angry = true) {
  const { pair, oval, line } = b
  pair(() => {
    oval(x, y, w, h, ink, null)
    oval(x - 0.8, y - 1.2, w * 0.37, h * 0.31, white, null)
    if (angry) line('M3 -4 11 -7', ink, 2.45)
  })
}
function crown(b) {
  const { path, oval } = b
  path('M-11 1L-15 -12L-6 -7L0 -16L6 -7L15 -12L11 1Z', '#ffd338', ink, 2)
  path('M-11 -2H11V2H-11Z', '#ffa729', ink, 1.6)
  oval(0, -6, 2.9, 3.2, '#ff415e', dk, 1)
}
function mob(b, kind, t) {
  const { c, path, oval, pair, light, line, point } = b
  const f = sin(t * PI * 2),
    hop = Math.abs(f)
  const special = kind === 'scarab' || kind === 'queen' || kind === 'fungus' || kind === 'treant'
  if (['apple', 'sunny', 'acorn', 'berry'].includes(kind)) {
    c.translate(0, -hop * 3.5)
    c.rotate(f * 0.13)
    pair((s) => oval(8, 12 + s * f * 3, 6.5, 4.6, '#673932', ink, 2.1))
    if (kind === 'sunny') {
      c.save()
      c.translate(0, -1)
      for (let i = 0; i < 10; i++) {
        c.rotate(PI / 5)
        oval(0, -16, 5.6, 8.6, '#ffbd1f', dk, 2)
      }
      c.restore()
      oval(0, 0, 16.2, 15.2, '#f68f36', dk, 2.3)
    } else if (kind === 'acorn') {
      path('M-18 -5Q-16 12 1 17Q18 12 18 -7Z', '#d58643', ink, 2.35)
      path('M-21 -6Q-18 -17 -4 -17L-3 -23L2 -23L3 -17Q17 -17 21 -7L17 -3Q3 -7 -19 -3Z', '#854a31', ink, 2.2)
      line('M-11 -8L-5 -14M-1 -8L5 -14M9 -8L12 -11', '#efb35f', 2.2)
    } else {
      const apple = kind === 'apple'
      path(
        'M1 -12Q18 -19 19 -2Q19 12 9 15L1 14L-7 16Q-18 15 -19 -3Q-17 -19 1 -12Z',
        apple ? '#fb4d3e' : '#7c94fc',
        ink,
        2.5
      )
      path('M0 -11Q-1 -22 12 -22Q12 -14 0 -11L-4 -19Z', apple ? '#75d650' : '#69f2d0', ink, 2)
      light(-10, -7, 5.3, 3, -0.4)
    }
    c.translate(1, 3)
    eyes(b, 7, 0, 2.8, 4.2)
    path('M-5 5Q-1 9 5 5Q5 12 0 12Q-4 11 -5 5Z', '#fc9470', dk, 1.75)
  } else if (kind === 'bud') {
    c.translate(0, -hop * 3)
    c.scale(1 - hop * 0.07, 1 + hop * 0.09)
    oval(-9, 12, 8, 5, '#60952a')
    oval(10, 12, 7, 4, '#60952a')
    path('M-20 5Q-18 -13 -3 -15Q13 -17 19 -1Q25 14 12 16Q-17 22 -20 5Z', '#74b92f')
    oval(-1, -1, 17, 12, '#a8de3c', null)
    light(-9, -7, 5.4, 2.3, -0.45, '#efff95')
    c.save()
    c.translate(-3, -14)
    c.rotate(f * 0.22)
    path('M0 2Q-12 3 -13 -8Q-3 -9 0 0Q4 -13 14 -10Q11 1 0 2Z', '#3ca446', dk, 2)
    c.restore()
    c.translate(2, 1)
    eyes(b, 7, 0, 2.9, 4)
    line('M-3 7Q0 4 3 7', ink, 1.9)
  } else if (kind === 'bee' || kind === 'queen' || kind === 'friend') {
    const friendly = kind === 'friend'
    c.translate(0, 2 * f - 3)
    pair(() => {
      c.save()
      c.translate(8, -6)
      c.rotate(f * 0.45)
      oval(9, -8, 8, 14, '#e1fbff', ink, 2, 0.85)
      oval(5, -5, 3.7, 6, '#a1dff2', null, 0, 0.87)
      c.restore()
    })
    if (!friendly) path('M-17 0L-27 6L-16 11Z', cream)
    oval(-1, 1, 20, 15, '#ffa429')
    path('M-9 -13Q-16 -1 -8 14M-16 -9Q-22 1 -14 11', null, '#533041', 4.8)
    oval(6, 0, 14.6, 14.7, '#ffdc48', dk, 2)
    light(2, -9, 5, 2.5)
    c.save()
    c.translate(6, 1)
    eyes(b, 6, 0, 2.8, 4, !friendly)
    if (friendly) line('M-3 6Q0 10 3 6', ink, 1.7)
    else path('M-5 6H3L1 11 -1 8 -3 11Z', cream, ink, 1.35)
    c.restore()
    if (special) {
      c.translate(3, -14)
      c.rotate(0.15)
      crown(b)
    }
  } else if (kind === 'beetle' || kind === 'scarab') {
    pair((s) => {
      for (let i = -1; i <= 1; i++) oval(i * 6 + 12, 10 + f * s * i * 2, 5, 6, '#573056', ink, 2, 0.4)
    })
    c.translate(0, -hop * 1.5)
    oval(-2, -1, 19, 16, '#56347e')
    path('M-21 -3Q-18 -22 0 -17Q13 -12 10 0Q-7 7 -21 -3Z', '#975bce')
    line('M-14 -7Q-11 -11 -5 -12', '#e1a7fb', 3)
    oval(5, 2, 15, 12, '#472847', ink, 2)
    c.translate(5, 2)
    pair(() => {
      path('M3 1L12 -3Q11 6 4 5Z', '#ffdd69', null)
      path('M2 11Q10 8 12 2Q19 12 7 16L6 13Z', '#fff4d8', ink, 1.8)
    })
    path('M-6 -3Q-2 -13 -6 -23L0 -18L6 -24Q5 -11 7 -6L0 -1Z', special ? gold : '#9558c2', ink, 2)
    if (special) {
      c.translate(-11, -17)
      c.rotate(-0.3)
      c.scale(0.69, 0.69)
      crown(b)
    }
  } else if (kind === 'cap' || kind === 'fungus') {
    pair((s) => oval(7 + s * f, 14 - s * f * 2, 6, 4, '#943050'))
    c.translate(0, -hop * 2.3)
    oval(0, 4, 15, 12, '#ffe7b1')
    eyes(b, 7, 4, 2.8, 3.8)
    oval(1, 10, 4.1, 3.9, '#953948', dk, 2)
    path(
      'M-21 -2Q-18 -21 -1 -22Q15 -22 21 -5Q23 1 15 2Q0 1 -14 3Q-22 4 -21 -2Z',
      special ? '#ad54ba' : '#e8493d'
    )
    oval(-9, -12, 6.4, 4.3, cream, null, 0, -0.65)
    oval(9, -8, 4.2, 5.1, '#fff2c6', null, 0, -0.6)
    light(-1, -17, 4.2, 1.9, -0.18)
    if (special) {
      c.save()
      c.translate(0, -21)
      c.scale(0.82, 0.82)
      crown(b)
      c.restore()
      pair(() => oval(16, 9, 4, 5, '#9e4b9a', ink, 1.6))
    }
  } else if (kind === 'boar') {
    pair((s) => oval(10 + f * s * 3, 12, 6, 5.8, '#713937'))
    c.translate(0, -hop * 2.2)
    path(
      'M-19 5L-23 -4L-18 -5L-22 -12L-12 -11L-13 -18L-4 -15L1 -22L9 -15L16 -18L15 -10Q27 9 10 14Q-18 22 -19 5Z',
      '#a65837'
    )
    oval(2, 2, 16, 13, '#da8547', dk, 1.5)
    path('M-11 -13L-3 -6L2 -14L6 -9L10 -13', '#aa472e', dk, 2)
    c.translate(2, 1)
    eyes(b, 8, -1)
    pair(() => path('M9 9L16 3Q19 14 9 14Z', cream, dk, 1.8))
    oval(1, 7, 8, 5.7, '#fcab8d', dk, 2)
    pair(() => oval(3, 7, 1.45, 2, ink, null))
  } else if (kind === 'moth') {
    c.translate(0, f * 3)
    pair(() => {
      c.save()
      c.scale(0.84 + f * 0.16, 1)
      path('M3 -3Q9 -20 26 -19Q28 -4 17 1Q26 9 15 17L7 12L3 15Z', '#6ad3db')
      path('M7 -4Q14 -15 22 -14L19 -5L9 0Z', '#7763c4', null)
      oval(13, 7, 3.9, 4.2, cream, dk, 1.3)
      c.restore()
    })
    oval(0, 3, 8, 13, '#664678')
    oval(0, -2, 11, 10, '#524083')
    pair(() => {
      oval(5, -1, 2.15, 3.6, '#70f9fb', null)
      line('M4 -11 9 -17', '#482647', 2)
      oval(10, -17, 2.6, 2.6, gold, ink, 1.1)
    })
  } else if (kind === 'treant') {
    c.translate(0, -hop * 1.5)
    pair((s) => {
      c.save()
      c.translate(0, f * 2.2 * s)
      path('M13 7L23 -7L22 -16L26 -11L30 -16L30 -7L28 -1L24 0L17 11Z', '#995137', dk, 1.6)
      oval(24, 3, 6.1, 6.2, '#82432e', ink, 1.5)
      oval(24, 1, 5, 4.3, '#b87135', null)
      c.restore()
      path('M4 10L14 6L21 17L14 15L12 21L3 18Z', '#92512d', ink, 1.6)
    })
    path('M-15 14L-13 -16L14 -14L16 13L8 17L1 14L-7 17Z', '#9c5932', ink, 1.8)
    line('M-12 -7L-10 8L-12 13M-6 10L-6 14M9 5L12 13', '#d08b47', 1.6)
    path(
      'M-17 -6Q-26 -12 -18 -18Q-20 -27 -8 -25Q-2 -31 5 -26Q15 -29 18 -19Q25 -12 18 -6Q12 -2 8 -8Q3 -4 0 -9Q-7 -4 -11 -8Z',
      '#438347',
      ink,
      1.8
    )
    path(
      'M-20 -16Q-14 -25 -8 -21Q-1 -29 6 -23Q14 -26 19 -16L11 -19L8 -14L3 -18L-4 -15L-8 -18Z',
      '#92c838',
      null
    )
    pair(() => {
      oval(16, -12, 3.2, 3.2, '#ff6355', ink, 1.2)
      path('M2 -3L11 -6L8 1L4 1Z', '#ffbf29', ink, 1.6)
    })
    path('M-9 3L-4 6L-1 4L2 6L9 3Q6 13 0 12Q-6 13 -9 3Z', '#311827', ink, 1)
    path('M-5 6L-3 9L-1 6 M2 6L4 9L6 6', '#ffe9a9', null)
    c.translate(1, -22)
    c.scale(0.8, 0.8)
    crown(b)
  }
}
function extra(b, id) {
  const { path, oval, line, point, light } = b
  if (id === 'gold') {
    oval(0, 0, 9, 10, gold, '#804325', 1.9)
    oval(0.3, 0.2, 6.6, 7.4, '#f59c18', '#ffef65', 1.4)
    path('M0 -5L3 0L0 5L-3 0Z', '#ffed69', '#a46328', 0.9)
    light(-4, -6, 3.5, 1.2, -0.77)
  } else if (id === 'food') {
    path('M-5 -8H5V-1Q14 6 7 12H-7Q-14 6 -5 -1Z', '#fff9dc')
    path('M-7 4Q-4 2 0 4T7 4Q10 10 5 11H-5Q-10 10 -7 4Z', '#ea5746', null)
    path('M-6 -11H6V-6H-6Z', '#aa6439')
    line('M0 4V10M-3 7H3', white, 2)
  } else if (id === 'star') point(0, 0, 14)
  else if (id === 'bladeHand') {
    path('M1 -3H37L48 2L37 7H1Z', '#e9faff', ink, 2.3)
    path('M8 2H44L37 6H8Z', '#97bad0', null)
    path('M1 -10H6L10 2L6 14H1L3 3Z', gold, ink, 2.1)
    oval(6, 2, 3.7, 3.7, '#e84624', ink, 1.35)
    oval(-3, 3, 6, 6, '#743c2d', ink, 2.1)
  } else if (id === 'bowHand') {
    path('M-1 -26Q28 -1 -1 26L-10 0Z', null, dk, 1.75)
    path('M-5 -28Q20 -19 15 0Q20 19 -5 28L1 21Q19 7 7 0Q19 -7 1 -21Z', '#be7338', dk, 2.25)
    line('M-7 0H23', '#ffecae', 3)
    path('M18 -5L30 0L18 5L21 0Z', '#a2ed6d', ink, 1.8)
    oval(8, 5, 5, 6, cream, ink, 1.65)
  } else if (id === 'orbHand') {
    path('M-18 2L25 -3L27 2L-18 8Z', '#ae693f')
    oval(1, 4, 6, 5, '#b4baf0')
    path('M33 -12Q12 -7 21 10Q5 1 16 -10Q22 -16 33 -12Z', gold, ink, 2)
    point(29, 0, 10)
  }
}
const cache = new Map()
function frame(id, index, flash) {
  const player = id === 'blade' || id === 'bow' || id === 'orb'
  const key = id + index + (flash ? 'lit' : '')
  let entry = cache.get(key)
  if (!entry) {
    const elite = ['scarab', 'queen', 'fungus', 'treant'].includes(id)
    const dim = player ? 112 : elite || id.endsWith('Hand') ? 100 : 64
    const zoom = elite ? 4 : player ? 3 : 2
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = dim * zoom
    const out = canvas.getContext('2d')
    out.translate(canvas.width / 2, canvas.height / 2)
    out.scale(zoom, zoom)
    out.lineCap = 'round'
    out.lineJoin = 'round'
    const paint = brush(out)
    if (player) hero(paint, id, index / 8)
    else if (['gold', 'food', 'star'].includes(id) || id.endsWith('Hand')) extra(paint, id)
    else mob(paint, id, index / 8)
    if (flash) {
      out.resetTransform()
      out.globalCompositeOperation = 'source-atop'
      out.fillStyle = elite ? '#fff7e16f' : '#fff7e1a6'
      out.fillRect(0, 0, canvas.width, canvas.height)
    }
    entry = { canvas, dim, id, elite }
    cache.set(key, entry)
  }
  return entry
}
export function sprite(c, id, x, y, size = 1, face = 1, t = 0, flash = false, angle = 0) {
  const index = ((Math.floor(t * 8) % 8) + 8) % 8
  const entry = frame(id, index, flash)
  const d = entry.dim * size
  if (face === 1 && !angle) {
    c.drawImage(entry.canvas, x - d / 2, y - d / 2, d, d)
    return
  }
  c.save()
  c.translate(x, y)
  if (angle) c.rotate(angle)
  if (face < 0) c.scale(-1, 1)
  c.drawImage(entry.canvas, -d / 2, -d / 2, d, d)
  c.restore()
}
// 只预绘本关会用到的帧，每个空闲片段最多用 3 毫秒。首领离场后释放大画布。
let pending
export function prepare(b) {
  const kinds = new Set(b.schedule.map((e) => e.kind))
  for (const [key, s] of cache) if (s.elite && !kinds.has(s.id)) cache.delete(key)
  if (!window.requestIdleCallback) return
  if (pending) cancelIdleCallback(pending)
  const stack = []
  for (let i = 0; i < 8; i++) {
    stack.push([b.role, i, false])
    if (b.S.bees) stack.push(['friend', i, false])
    for (const kind of kinds) stack.push([kind, i, false], [kind, i, true])
  }
  let n = 0
  function part(idle) {
    const t0 = performance.now()
    while (n < stack.length && (idle.timeRemaining() > 0.8 || idle.didTimeout) && performance.now() - t0 < 3)
      frame(...stack[n++])
    pending = n < stack.length ? requestIdleCallback(part, { timeout: 170 }) : null
  }
  pending = requestIdleCallback(part, { timeout: 230 })
}

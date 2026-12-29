import { W, H, TAU, PICK } from './data.js'
export const fonts = '"Microsoft YaHei UI","PingFang SC","Noto Sans CJK SC",system-ui,sans-serif'
export const { PI, sin, cos, min, max, abs, random } = Math
export function canvas(w, h, fn) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  g.imageSmoothingQuality = 'high'
  if (fn) fn(g, w, h)
  return c
}
export function disk(g, x, y, r, c, stroke = 0) {
  g.beginPath()
  g.arc(x, y, r, 0, TAU)
  if (stroke) {
    g.strokeStyle = c
    g.lineWidth = stroke
    g.stroke()
  } else {
    g.fillStyle = c
    g.fill()
  }
}
export function poly(g, coords, fill, line, width = 1) {
  g.beginPath()
  g.moveTo(coords[0], coords[1])
  for (let i = 2; i < coords.length; i += 2) g.lineTo(coords[i], coords[i + 1])
  g.closePath()
  if (fill) {
    g.fillStyle = fill
    g.fill()
  }
  if (line) {
    g.strokeStyle = line
    g.lineWidth = width
    g.stroke()
  }
}
export function line(g, x1, y1, x2, y2, c, w = 1) {
  g.beginPath()
  g.moveTo(x1, y1)
  g.lineTo(x2, y2)
  g.strokeStyle = c
  g.lineWidth = w
  g.stroke()
}
export function gradient(g, x, y, r, ...stops) {
  let f = g.createRadialGradient(x, y, 0, x, y, r)
  stops.forEach((color, i) => f.addColorStop(i / (stops.length - 1), color))
  return f
}
export function paint(g, img, x, y, w, h = (w * img.height) / img.width) {
  g.drawImage(img, x - w / 2, y - h / 2, w, h)
}
export function label(g, text, x, y, size, c = '#fff', align = 'center', outline = 3) {
  g.font = '900 ' + size + 'px ' + fonts
  g.textAlign = align
  g.textBaseline = 'middle'
  if (outline) {
    g.lineJoin = 'round'
    g.strokeStyle = '#041128d9'
    g.lineWidth = outline
    g.strokeText(text, x, y)
  }
  g.fillStyle = c
  g.fillText(text, x, y)
}
function cut(image, [sx, sy, w, h, flip]) {
  return canvas(w, h, (g) => {
    if (flip) {
      g.translate(w, h)
      g.rotate(PI)
    }
    g.drawImage(image, sx, sy, w, h, 0, 0, w, h)
  })
}
function silhouette(image, color) {
  return canvas(image.width, image.height, (g, w, h) => {
    g.drawImage(image, 0, 0)
    g.globalCompositeOperation = 'source-in'
    g.fillStyle = color
    g.fillRect(0, 0, w, h)
  })
}
const sourceFrames = [
  [11, 13, 395, 395],
  [452, 13, 350, 395],
  [845, 15, 396, 380],
  [77, 468, 266, 290],
  [431, 506, 393, 230],
  [839, 481, 409, 265],
  [1, 896, 417, 263, 1],
  [427, 828, 400, 390],
  [867, 805, 354, 444],
]
const chiefFrames = [
  [9, 8, 748, 480],
  [778, 7, 748, 493],
  [7, 512, 754, 504],
  [769, 516, 766, 503],
]
function ship(image) {
  return { image, flash: silhouette(image, '#ffffff'), shade: silhouette(image, '#031829') }
}
export function showCards(root, art) {
  for (let el of root.querySelectorAll('canvas[data-sprite]')) {
    const im = art.ships[+el.dataset.sprite].image
    let ctx = el.getContext('2d')
    ctx.clearRect(0, 0, el.width, el.height)
    const w = min(el.width, (el.height * im.width) / im.height)
    ctx.imageSmoothingQuality = 'high'
    paint(ctx, im, el.width / 2, el.height / 2, w)
  }
}
function pearl(style) {
  return canvas(64, 64, (g) => {
    g.translate(32, 32)
    g.scale(2, 2)
    let base = ['#ff113c', '#ff21ac', '#ff4a00'][style],
      edge = ['#780320', '#61043f', '#811b07'][style],
      mid = ['#ff955b', '#ff7ee4', '#ffdf57'][style]
    disk(g, 0, 0, 16, gradient(g, 0, 0, 16, base + 'e5', base + '91', base + '00'))
    if (style === 2) g.scale(0.87, 1.34)
    disk(g, 0, 0, 8.45, edge)
    disk(g, 0, 0, 7.55, '#fff1c9')
    disk(g, 0, 0, 6.3, base)
    disk(g, 0, 0, 4.15, mid)
    disk(g, 0, 0, 2.9, '#fffde5')
    disk(g, -2, -2, 1.65, '#fff')
  })
}
function bolt(k) {
  const color = ['#25dcff', '#758dff', '#26ff95', '#ff9b22', '#ffdf55'][k]
  return canvas(72, 204, (g) => {
    g.scale(2, 2)
    g.translate(18, 15)
    let v = [32, 84, 32, 43, 24][k],
      a = [5, 6.5, 5.4, 5, 4.2][k]
    let f = g.createLinearGradient(0, 0, 0, v)
    f.addColorStop(0, color)
    f.addColorStop(1, color + '00')
    disk(g, 0, 0, 15, gradient(g, 0, 0, 15, color, color + '77', color + '00'))
    if (k === 3) {
      poly(g, [-4, 6, -7, 12, 0, 10, 7, 12, 4, 6, 3, -5, 0, -10, -3, -5], '#eaf4ff', '#172036', 1.5)
      poly(g, [-3, -4, 0, -10, 3, -4], '#ff774a')
      poly(g, [-4, 11, 0, 40, 4, 11], f)
      poly(g, [-2, 11, 0, 27, 2, 11], '#fff9ac')
    } else {
      poly(g, [0, -9, a, -2, a * 0.55, v * 0.56, 0, v, -a * 0.55, v * 0.56, -a, -2], f)
      poly(
        g,
        [0, -7, a * 0.49, -1, a * 0.28, v * 0.38, 0, v * 0.75, -a * 0.28, v * 0.38, -a * 0.49, -1],
        '#f0ffff'
      )
      if (k === 1) line(g, 0, -4, 0, 68, '#c2fdff', 1.6)
    }
  })
}
function power(id) {
  const item = PICK[id],
    c = item.color
  return canvas(118, 118, (g) => {
    g.scale(2, 2)
    g.translate(29.5, 29.5)
    disk(g, 0, 0, 29, gradient(g, 0, 0, 29, c + 'cc', c + '88', c + '00'))
    const f = g.createLinearGradient(0, -16, 0, 16)
    f.addColorStop(0, '#fff')
    f.addColorStop(0.34, c)
    f.addColorStop(1, c)
    const pts = [-18, -10, -10, -18, 10, -18, 18, -10, 18, 10, 10, 18, -10, 18, -18, 10]
    poly(g, pts, f, '#031324', 3)
    poly(g, pts, null, 'white', 1.65)
    poly(g, [-14, -8, -8, -14, 8, -14, 14, -8, 14, 8, 8, 14, -8, 14, -14, 8], '#072344')
    label(g, item.label, 0, -0.5, id === 'h' ? 29 : 22, c, 'center', 0)
  })
}
function glow(c) {
  return canvas(144, 144, (g) =>
    disk(g, 72, 72, 72, gradient(g, 72, 72, 72, c, c + '90', c + '33', c + '0a', c + '00'))
  )
}
function fire(i) {
  return canvas(128, 128, (g) => {
    g.translate(64, 64)
    let r = 49 - i * 3
    disk(g, 0, 0, 64, gradient(g, 0, 0, 64, '#fffaad', '#ff7510cc', '#ff2c0000'))
    for (let j = 0; j < 9; j++) {
      let t = (j / 9) * TAU
      disk(
        g,
        cos(t) * r * 0.54,
        sin(t) * r * 0.54,
        r * (0.38 + 0.12 * cos(j * 7 + i)),
        i < 2 ? '#ff590d' : '#e54508'
      )
    }
    disk(g, 0, 0, r * 0.74, '#ffae0d')
    for (let j = 0; j < 7; j++) {
      let t = (j / 7) * TAU + i
      disk(g, cos(t) * r * 0.38, sin(t) * r * 0.38, r * (0.32 + 0.13 * sin(j * 4 + i)), '#ffde55')
    }
    disk(g, 0, 0, r * 0.48, '#fff9d1')
  })
}
function cloud() {
  return canvas(512, 220, (g) => {
    for (let j = 0; j < 45; j++) {
      let x = 84 + random() * 336,
        y = 112 + random() * 49 - 27,
        r = 20 + random() * 57
      disk(g, x, y, r, gradient(g, x, y, r, '#fffefbb3', '#edfaff8c', '#c7eaff00'))
    }
  })
}
export async function loadArt() {
  let urls = JSON.parse(document.querySelector('#media').textContent),
    img = {}
  await Promise.all(
    Object.entries(urls).map(async ([key, url]) => {
      const a = new Image()
      a.src = url
      await a.decode()
      img[key] = a
    })
  )
  document.querySelector('#media').remove()
  document.documentElement.style.setProperty('--cover', 'url("' + urls.cover + '")')
  document.documentElement.style.setProperty('--dawn', 'url("' + urls.dawn + '")')
  return {
    img,
    urls,
    ships: [
      ...sourceFrames.map((f) => ship(cut(img.fleet, f))),
      ...chiefFrames.map((f) => ship(cut(img.armada, f))),
      ship(img.phoenix),
    ],
    scenery: [
      [18, 0, 592, 626],
      [855, 0, 168, 626],
      [46, 703, 412, 514],
      [501, 629, 753, 625],
    ].map((f) => ship(cut(img.convoy, f))),
    pearl: [0, 1, 2].map(pearl),
    bolt: [0, 1, 2, 3, 4].map(bolt),
    power: Object.fromEntries(Object.keys(PICK).map((k) => [k, power(k)])),
    glow: ['#50dbff', '#ff8233', '#ff3255', '#93ffbf', '#ffd24c', '#9c84ff'].map(glow),
    fire: [0, 1, 2, 3].map(fire),
    cloud: [cloud(), cloud(), cloud()],
  }
}
// 两段略微交错的地景叠放，渐变接缝只在离屏画布合成一次。
export function mapTile(art, n) {
  const im = art.img['land' + n]
  return canvas(1024, 1536, (g, w, h) => {
    g.drawImage(im, 0, 0, w, h)
    let alpha = g.createLinearGradient(0, h - 174, 0, h)
    alpha.addColorStop(0, '#fff')
    alpha.addColorStop(1, '#ffffff00')
    g.globalCompositeOperation = 'destination-in'
    g.fillStyle = alpha
    g.fillRect(0, 0, w, h)
  })
}

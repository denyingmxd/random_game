import { Vector3 } from 'three'
import { meters, abs, hypot, max, min, distance, level } from './geo.js'

// Landmark buttons are a screen-space overlay. They do not alter the photo or
// the geometry and a click opens the same destination on the offline map.
const tall = { 高楼: 92, 老街: 9, 桥梁: 11, 车站: 58, 建筑: 29, 楼阁: 23, 码头: 10, 东湖: 13, 校园: 13 }
const keyplaces =
  /黄鹤楼|晴川阁|武汉长江大桥|江汉关|电视塔|绿地中心|武汉中心|古琴台|楚天台|长江二桥|鹦鹉洲|汉口站|武汉站|武昌站/
export class Beacons {
  constructor(app) {
    this.app = app
    this.root = document.querySelector('#beacons')
    this.nodes = app.sites.map((site, i) => {
      const { x, z, tower, kind, name, bridge } = site
      const solid = app.g.collision(x, z, 0.5)
      let y = bridge
        ? bridge.height(bridge.focus) + 12
        : tower
          ? tower.y + 2
          : max((solid?.top || 0) + 1, level(x, z) + (tall[kind] || 11))
      const el = document.createElement('button')
      el.dataset.act = 'identify:' + i
      el.append(document.createTextNode(name))
      const badge = document.createElement('span')
      el.append(badge)
      el.title = '在地图中查看' + name
      el.hidden = true
      this.root.appendChild(el)
      return { el, badge, site, world: new Vector3(x, y, z), key: keyplaces.test(name), i, seen: false }
    })
    this.v = new Vector3()
    this.local = Array.from({ length: 34 }, () => {
      const el = document.createElement('button')
      const title = document.createTextNode('')
      const badge = document.createElement('span')
      el.append(title, badge)
      el.className = 'localbadge'
      el.hidden = true
      this.root.appendChild(el)
      return { el, badge, title, world: new Vector3(), local: true, site: null, seen: false }
    })
  }
  refresh(p, air) {
    const mark = this.last
    if (mark && distance(p, mark) < (air ? 180 : 48) && mark.mode === p.mode && air === mark.air) return
    this.last = { x: p.x, z: p.z, air, mode: p.mode }
    const g = this.app.g,
      dir = this.app.map.dir
    const candidates = dir
      .around(p.x, p.z, air ? 1560 : p.mode === 1 ? 665 : 398)
      .filter(
        (v) =>
          v.name.length <= 15 &&
          v.rank >= (air ? 76 : p.mode === 1 ? 50 : 32) &&
          v.cat !== '公交' &&
          !this.app.sites.some((s) => distance(v, s) < 38),
      )
      .map((v) => ({ v, val: distance(v, p) - (air ? 6 : 2.8) * v.rank }))
      .sort((a, b) => a.val - b.val)
    let i = 0,
      seen = new Set()
    for (let t of candidates) {
      const v = t.v
      if (seen.has(v.name)) continue
      const n = this.local[i++]
      seen.add(v.name)
      n.title.data = v.name
      n.el.title = '在地图中查看' + v.name
      n.el.dataset.act = 'local:' + v.uid
      n.site = v
      const high = g.collision(v.x, v.z, 0.1)?.top
      n.world.set(v.x, max((high || 0) + 2, level(v.x, v.z) + (v.kind === '地铁口' ? 5.2 : 9)), v.z)
      if (i === this.local.length) break
    }
    while (i < this.local.length) {
      const n = this.local[i++]
      n.el.hidden = true
      n.seen = false
      n.site = null
    }
  }
  obscured(node, p) {
    // Check nearby hills and buildings, and fade hidden labels out when walking.
    const a = this.app.r.camera.position,
      g = this.app.g,
      b = node.world
    let d = distance(a, b)
    const n = min(36, Math.ceil(d / 13))
    for (let j = 1; j < n; j++) {
      let f = j / n,
        y = a.y + (b.y - a.y) * f
      if (y > 310) continue
      let x = a.x + (b.x - a.x) * f,
        z = a.z + (b.z - a.z) * f
      const s = g.collision(x, z, 0.07, y)
      if (y < level(x, z) - 0.1 || (s && hypot(s.cx - b.x, s.cz - b.z) > 13)) return true
    }
    return false
  }
  update() {
    const app = this.app,
      p = app.u,
      cam = app.r.camera
    const show = !p.lookout?.cinema && app.options.labels && app.state === 'playing' && !app.hide
    this.root.hidden = !show
    if (!show) return
    const w = innerWidth,
      h = innerHeight,
      small = w < 700 || h < 530,
      air = p.mode > 2 || !!p.lookout
    let candidates = [],
      limit = small ? 2 : air ? 6 : 5
    this.refresh(p, air)
    const group = this.nodes.concat(this.local)
    for (const u of group) {
      if (!u.site) continue
      const d = distance(p, u.site)
      if (
        d < (u.site.bridge ? 132 : u.local ? 22 : 52) ||
        d > (air ? min(6700, 3820 + p.y * 3.6) : p.mode === 2 ? 3100 : p.mode === 1 ? 960 : 680)
      )
        continue
      if (d > 1800 && !u.key && !u.site.bridge) continue
      const v = this.v.copy(u.world).project(cam)
      if (v.z >= 1 || v.z < 0) continue
      const x = (v.x + 1) * w * 0.5,
        y = (1 - v.y) * h * 0.5
      let width = u.site.name.length * (small ? 11 : 13) + (small ? 25 : 68)
      if (
        x < 0.5 * width + 12 ||
        x > w - 0.5 * width - 12 ||
        y < (small ? 102 : 145) ||
        y > h - (small ? 70 : 151)
      )
        continue
      if (abs(x - w * 0.5) < (small ? 47 : 65) && y > h * 0.455 && y < h * 0.767) continue
      if ((x < 218 || x > w - 192) && (y < 160 || y > h * 0.63)) continue
      if (
        p.view === 1 &&
        p.mode > 0 &&
        (y > h * 0.63 || (p.mode === 1 && x > w * 0.515 && x < w * 0.801 && y < h * 0.325))
      )
        continue
      if (!air && this.obscured(u, p)) continue
      const score =
        d * (u.key ? 0.46 : u.site.bridge ? 0.73 : u.local ? 1.6 : 1) +
        (u.local ? 98 : 0) * (u.seen ? 0.9 : 1) +
        abs(x - w * 0.5) * 0.52
      candidates.push({ u, x, y, width, d, score })
    }
    candidates.sort((a, b) => a.score - b.score)
    const used = []
    for (let v of candidates) {
      let k = used.some((q) => abs(q.x - v.x) < (q.width + v.width) * 0.5 + 23 && abs(q.y - v.y) < 66)
      if (k) continue
      used.push(v)
      const u = v.u,
        el = u.el
      const label = meters(v.d)
      if (u.badge.textContent !== label) u.badge.textContent = label
      el.style.transform =
        'translate3d(' + v.x.toFixed(1) + 'px,' + v.y.toFixed(1) + 'px,0) translate(-50%,-100%)'
      if (used.length >= limit) break
    }
    for (let u of group) {
      const visible = used.some((q) => q.u === u)
      if (visible !== u.seen) {
        u.el.hidden = !visible
        u.seen = visible
      }
    }
  }
}

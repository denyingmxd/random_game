import { drawBorder,dropAt } from './grounds.js'
import { categoryColor } from './directory.js'
import {
  PI,
  TAU,
  abs,
  hypot,
  sin,
  cos,
  max,
  min,
  clamp,
  angle,
  delta,
  distance,
  mix,
  round,
  meters,
  bbox,
} from './geo.js'
const styles = {
  sea: '#86cbd5',
  land: '#e9e4d5',
  green: '#b2ceab',
  foot: '#f9f5eb',
  road: '#fffdf6',
  main: '#fffdf5',
  fast: '#e8b974',
  edge: '#c3ac89',
  building: '#d4cebd',
  old: '#d8c3aa',
  water: '#186376',
  line: '#117482',
  ink: '#173c47',
}
const theme = {
  sea: '#17536a',
  land: '#78908a',
  green: '#598267',
  foot: '#c6d1c2',
  road: '#e7f0df',
  main: '#feeac1',
  fast: '#ffc56a',
  edge: '#153642',
  building: '#677a77',
  old: '#62746f',
  water: '#94e2eb',
  ink: '#173c47',
}
const ctx = (w, h) => {
  let c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d', { alpha: false })
}
const line = (c, p, k = 0) => {
  c.moveTo(p[k], p[k + 1])
  for (let i = k + 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1])
}
const polygon = (p) => {
  const a = new Path2D()
  for (let r of p) {
    line(a, r)
    a.closePath()
  }
  return a
}
function disc(c, x, y, d, color) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, d, 0, TAU)
  c.fill()
}
function stroke(c, col, w) {
  c.strokeStyle = col
  c.lineWidth = w
  c.stroke()
}
function label(c, text, x, y, sz, color, outline = '#fbf7eedd', weight = 600) {
  c.font = weight + ' ' + sz + 'px "Microsoft YaHei UI","PingFang SC",sans-serif'
  c.lineJoin = 'round'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  if (outline) {
    c.lineWidth = sz >= 20 ? 5 : 3.6
    c.strokeStyle = outline
    c.strokeText(text, x, y)
  }
  c.fillStyle = color
  c.fillText(text, x, y)
}
function routeLine(c, f, a, path, color = '#126b7b', pos = 0, scale = 0) {
  const points = path.p
  let i0 = 0,
    i1 = points.length - 2
  const limit = scale ? 207 / scale : Infinity
  // Mini-map: crop long, finely sampled rides to a local length interval.
  if (pos > 0 && isFinite(limit) && points.length > 520) {
    const seek = (s) => {
      let i = 0,
        j = path.ds.length - 1
      while (i + 1 < j) {
        const k = (i + j) >> 1
        if (path.ds[k] < s) i = k
        else j = k
      }
      return i
    }
    i0 = max(0, seek(pos - limit) - 2) * 2
    i1 = min(i1, (seek(pos + limit) + 3) * 2)
  }
  let x0,
    y0,
    covered = pos > 2
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const finish = () => {
    stroke(c, covered ? '#f4e6d1b5' : '#fffdf2', a ? 6 : 4)
    stroke(c, covered ? '#8a8880' : color, a ? 3.3 : 2.5)
  }
  c.beginPath()
  for (let i = i0; i <= i1; i += 2) {
    const [x, y] = f(points[i], points[i + 1])
    if (i === i0) c.moveTo(x, y)
    else if (covered && path.ds[i / 2] >= pos) {
      const h = path.at(pos),
        q = f(h.x, h.z)
      c.lineTo(...q)
      finish()
      covered = false
      c.beginPath()
      c.moveTo(...q)
      c.lineTo(x, y)
    } else {
      if (i !== i1 && (x - x0) ** 2 + (y - y0) ** 2 < 0.34) continue
      c.lineTo(x, y)
    }
    x0 = x
    y0 = y
  }
  finish()
}
function pin(c, x, y, hi = false, boat = false) {
  c.save()
  c.translate(x, y)
  c.beginPath()
  c.moveTo(0, 1)
  c.bezierCurveTo(-3, -3, -10, -9, -10, -15)
  c.arc(0, -15, 10, PI, TAU)
  c.bezierCurveTo(10, -9, 3, -3, 0, 1)
  c.closePath()
  c.shadowColor = '#102a3c4a'
  c.shadowBlur = 4
  c.shadowOffsetY = 2
  c.fillStyle = hi ? '#df643b' : boat ? '#097e96' : styles.ink
  c.fill()
  c.shadowColor = 'transparent'
  stroke(c, '#fff8e7', 1.8)
  disc(c, 0, -15, 3.56, '#fff9e7')
  c.restore()
}
function player(c, x, y, yaw, look, mini = false) {
  c.save()
  c.translate(x, y)
  c.rotate(look)
  let d = mini ? 58 : 63
  const grad = c.createRadialGradient(0, 0, 3, 0, 0, d)
  grad.addColorStop(0, '#ffe78782')
  grad.addColorStop(1, '#ffdf6700')
  c.fillStyle = grad
  c.beginPath()
  c.moveTo(0, 0)
  c.arc(0, 0, d, -2.25, -0.88)
  c.fill()
  c.rotate(yaw - look)
  c.beginPath()
  c.moveTo(0, -13)
  c.lineTo(9, 9)
  c.lineTo(0, 5)
  c.lineTo(-9, 9)
  c.closePath()
  c.lineJoin = 'round'
  stroke(c, mini ? '#0c2632' : '#fffef1', 4)
  c.fillStyle = mini ? '#ffdd89' : '#dc4326'
  c.fill()
  c.restore()
}
const town = [
  ['汉口', -2900, -5420],
  ['汉阳', -4980, 1600],
  ['武昌', 2920, 874],
]
const waters = [
  ['长 江', -2363, 3529, 0.49],
  ['长 江', 1885, -4502, 0.56],
  ['汉 江', -5667, -2654, 1.69],
  ['东 湖', 8982, -922, 0],
  ['沙 湖', 3868, -2150, 0],
  ['南 湖', 6266, 6375, 0],
  ['野芷湖', 4382, 9095, 0],
  ['墨水湖', -6580, 879, 0],
  ['月 湖', -3488, -1090, 0],
]
const mainNames = new Set([
  '黄鹤楼',
  '江汉关',
  '晴川阁',
  '汉口站',
  '武汉站',
  '武昌站',
  '湖北省博物馆',
  '磨山楚天台',
  '武汉大学牌坊',
  '武汉长江大桥',
  '武汉长江二桥',
  '古德寺',
  '归元禅寺',
  '光谷广场',
  '汉口江滩',
  '武汉中心',
  '杨泗港长江大桥',
  '白沙洲长江大桥',
  '二七长江大桥',
])
export class Atlas {
  constructor(g, sites) {
    this.g = g
    this.sites = sites
    this.selected = null
    const [a, b, x, z] = g.bounds
    this.w = x - a
    this.h = z - b
    this.bx = a
    this.bz = b
    this.center = { x: (x + a) / 2, z: (z + b) / 2 }
    this.ground = g.data.land.map((p) => ({ box: bbox(p[0]), p: polygon(p) }))
    this.parking=g.parking.map(v=>({box:v,p:polygon(v.rings)}))
    this.plants = g.data.green
      .filter((v) => v[0] !== 6)
      .map((v) => ({ box: bbox(v[1][0]), p: polygon(v[1]) }))
    this.bikeLanes=g.routes.concat(g.slowBridges).filter(r=>(r.cycle&1)&&!(r.cycle&4)&&r.k<8&&!r.tube)
    this.waypoint = null
    this.tourPath = null
    this.mini = document.querySelector('#mini')
    this.big = document.querySelector('#chart')
    this.visible = []
    this.zoom = 1
    this.last = null
    this.mapBase = null
    this.rad = 0
    this.autoRoad = null
  }
  makeBase() {
    if (this.mapBase) return
    let s = 2720 / this.w,
      c = ctx(2720, Math.ceil(s * this.h))
    c.scale(s, s)
    c.translate(-this.bx, -this.bz)
    this.drawWorld(c, this.center.x, this.center.z, this.w / 2, this.h / 2, s, false, true)
    this.mapBase = c.canvas
  }
  drawWorld(c, x, z, dx, dz, s, dark = false, all = false) {
    const g = this.g,
      t = dark ? theme : styles,
      [ax, az, bx, bz] = g.bounds
    c.fillStyle = t.sea
    c.fillRect(ax - 2, az - 2, bx - ax + 4, bz - az + 4)
    const hit = (a) => a.x <= x + dx && a.z <= z + dz && a.X >= x - dx && a.Z >= z - dz
    for (const [arr, color] of [
      [this.ground, t.land],
      [this.plants, t.green],
      [this.parking, dark?'#596b70':'#d5d6d2'],
    ]) {
      c.fillStyle = color
      for (let a of arr) if (hit(a.box)) c.fill(a.p, 'evenodd')
    }
    if (s > 0.206 && !all) {
      c.fillStyle = t.building
      c.beginPath()
      for (let b of g.bg.query(x, z, max(dx, dz))) {
        if (!hit(b)) continue
        line(c, b.p, b.start)
        c.closePath()
      }
      c.fill('nonzero')
    }
    let ways = all ? g.routes : [...new Set(g.rg.query(x, z, max(dx, dz)).map((a) => a.r))]
    c.lineCap = 'round'
    c.lineJoin = 'round'
    let grouped = Array.from({ length: 10 }, () => [])
    for (let r of ways) if (!(r.f & 8) && r.k !== 8 && hit(r.path.box)) grouped[r.bridge ? 9 : r.k].push(r)
    for (let j of [7, 6, 5, 4, 3, 2, 1, 0, 9]) {
      if (all && j > 4 && j < 8) continue
      if (j === 7 && s < 0.17) continue
      const w = [17, 15, 11, 8.3, 6, 4, 5, 2, 2, 19][j],
        width = max([1.8, 1.5, 1.14, 0.86, 0.56, 0.51, 0.73, 0.5, 1, 2.9][j] / s, w)
      c.beginPath()
      for (let r of grouped[j]) line(c, r.path.p)
      if (j < 3 || j === 9) stroke(c, t.edge, width + 1.12 / s)
      stroke(
        c,
        j === 9
          ? dark
            ? '#ffb45e'
            : '#dc8543'
          : j === 0
            ? t.fast
            : j < 3
              ? t.main
              : j < 6
                ? t.road
                : t.foot,
        width,
      )
    }
  }
  drawBikes(c,x,z,dx,dz,s,dark=false){
    if(s<.054)return
    c.save()
    c.lineCap='round'
    c.lineJoin='round'
    c.beginPath()
    for(const r of this.bikeLanes){
      const a=r.path.box
      if(a.x>x+dx||a.z>z+dz||a.X<x-dx||a.Z<z-dz||r.path.len*s<1.8)continue
      line(c,r.path.p)
    }
    stroke(c,dark?'#102b39bd':'#eaf9e9df',4/s)
    stroke(c,dark?'#54cdb0':'#37a079',1.9/s)
    c.restore()
  }
  drawDismounts(c,f,route){
    if(!route?.bike)return
    c.save()
    c.lineCap='round'
    c.beginPath()
    for(let i=1;i<route.steps.length;i++)if(route.steps[i].push){
      const a=route.steps[i-1].n,b=route.steps[i].n
      c.moveTo(...f(a.x,a.z))
      c.lineTo(...f(b.x,b.z))
    }
    stroke(c,'#e58932',3.1)
    c.restore()
  }
  drawMetro(c, f, scale) {
    if (!(this.metro||this.railView) || !this.dir) return
    const onRoute=this.plan?.rail
    c.save()
    c.lineCap = c.lineJoin = 'round'
    if(onRoute)c.globalAlpha=.36
    const paths = []
    for (const [ref, col, stops, parts] of this.g.data.subway) {
      let lines = new Path2D()
      for (const path of parts) {
        lines.moveTo(...f(path[0], path[1]))
        for (let i = 2; i < path.length; i += 2) lines.lineTo(...f(path[i], path[i + 1]))
      }
      paths.push([lines, col])
    }
    const width = clamp(2.2 + scale * 4, 2.4, 6.2)
    for (const [l] of paths) {
      c.lineWidth = width + 2.1
      c.strokeStyle = '#fffef0ce'
      c.stroke(l)
    }
    for (const [l, col] of paths) {
      c.lineWidth = width
      c.strokeStyle = col
      c.stroke(l)
    }
    for (const v of this.dir.metro) {
      const [x, y] = f(v.x, v.z)
      if (x < -6 || y < -6 || x > this.width + 6 || y > this.height + 6) continue
      let d = v.note?.includes('/') ? 4.95 : 3.7
      disc(c, x, y, d, '#163d5b')
      disc(c, x, y, d - 1.45, '#fffdeb')
    }
    c.restore()
  }
  drawRail(c,f,q,full=true){
    const link=(a,b)=>{
      if(!a||!b||distance(a,b)<3)return
      c.save()
      c.setLineDash([4,4]);c.beginPath()
      c.moveTo(...f(a.x,a.z));c.lineTo(...f(b.x,b.z))
      stroke(c,'#fffef6',4.1);stroke(c,'#174259',2.1)
      c.restore()
    }
    c.save()
    c.lineCap='round';c.lineJoin='round'
    if(full){
      for(const side of ['entry','exit']){
        const e=q[side],a=side==='entry'?q.from:e.site,b=side==='entry'?e.site:q.to
        if(e.leg){
          routeLine(c,f,true,e.leg.path,'#248262')
          link(a,e.leg.start);link(b,e.leg.finish)
        }else link(a,b)
      }
      link(q.entry.site,q.steps[0].from)
      link(q.steps.at(-1).to,q.exit.site)
    }
    for(const e of q.steps){
      if(e.change){
        if(full&&e.walk?.leg){
          routeLine(c,f,true,e.walk.leg.path,'#248262')
          link(e.from,e.walk.leg.start);link(e.to,e.walk.leg.finish)
        }else link(e.from,e.to)
        continue
      }
      const a=e.path.p
      c.beginPath();c.moveTo(...f(a[0],a[1]))
      for(let i=2;i<a.length;i+=2)c.lineTo(...f(a[i],a[i+1]))
      stroke(c,'#122f40c4',full?10:7.3)
      stroke(c,'#fffdec',full?8.7:5.4)
      stroke(c,e.line.color,full?5.21:3.65)
      const step=92/this.scale
      if(full)for(let s=step*.5;s<e.len-step*.27;s+=step){
        const v=e.path.at(s)
        c.save();c.translate(...f(v.x,v.z));c.rotate(v.yaw)
        c.beginPath();c.moveTo(-3.4,2.4);c.lineTo(0,-2.6);c.lineTo(3.4,2.4)
        stroke(c,'#17314980',3.8);stroke(c,'white',2.1);c.restore()
      }
      for(const v of [e.from,...e.edges.map(r=>r.to)]){
        const [x,z]=f(v.x,v.z)
        disc(c,x,z,full?5.13:4.9,'#1c4455');disc(c,x,z,full?3.71:3.36,'#ffffef')
      }
    }
    c.restore()
  }
  drawPlan(c, f) {
    let q = this.plan
    if(q?.bus&&this.busPreview){
      routeLine(c,f,true,this.busPreview,'#65828d')
      const leg=q.legs[0]
      for(let i=0;i<leg.from.i;i++){
        const v=leg.line.calls[i], [x,z]=f(v.x,v.z)
        disc(c,x,z,4.15,'#36536a');disc(c,x,z,2.36,'#dddedd')
      }
    }
    if(q?.rail||q?.bus)return this.drawRail(c,f,q)
    if (!q) return
    const link = (a, b) => {
      if (distance(a, b) < 3) return
      c.save()
      c.setLineDash([3, 5])
      c.beginPath()
      c.moveTo(...f(a.x, a.z))
      c.lineTo(...f(b.x, b.z))
      stroke(c, '#35596b', 2.1)
      c.restore()
    }
    if(q.sail){
      const {line,before,after}=q
      const path=(u,v)=>link(u,v)
      for(const l of line.lines){
        routeLine(c,f,true,l.trip.path,'#0877ad')
        path(l.entry,l.trip.at(0));path(l.trip.at(l.trip.len),l.exit)
      }
      for(const [leg,from,to]of [[before,q.from,line.entry],[after,line.exit,q.to]]){
        if(!leg?.route){path(from,to);continue}
        const r=leg.route
        routeLine(c,f,true,r.path,'#148268')
        path(r.start,from);path(r.finish,to)
      }
      for(const v of q.along){
        const [x,z]=f(v.v.x,v.v.z)
        disc(c,x,z,7.2,'#183347')
        disc(c,x,z,5.84,'#fff9e7')
        disc(c,x,z,3.4,'#0377ac')
      }
      return
    }
    const { route, from, to, last } = q
    routeLine(c,f,true,route.path,route.bike?'#0f73bb':q.walk?'#148268':'#1267ba')
    this.drawDismounts(c,f,route)
    if (last) {
      routeLine(c, f, true, last.path, '#148268')
      link(route.finish, last.start)
      link(last.finish, to)
    } else link(route.finish, to)
    link(from, route.start)
    // Mark the direction of travel at even screen intervals.
    let d = 1 / this.scale
    for (let j = 48 * d; j < route.len - 24 * d; j += 108 * d) {
      let p = route.path.at(j)
      c.save()
      c.translate(...f(p.x, p.z))
      c.rotate(p.yaw)
      c.beginPath()
      c.moveTo(-3, 2.5)
      c.lineTo(0, -2.5)
      c.lineTo(3, 2.5)
      stroke(c, q.walk ? '#08705e' : '#145a99', 3.4)
      stroke(c, '#ffffff', 1.75)
      c.restore()
    }
    if (last) {
      const [x, y] = f(route.finish.x, route.finish.z)
      disc(c, x, y, 8.7, '#fff')
      disc(c, x, y, 7.2, '#1469a8')
      label(c, 'P', x, y, 10, '#fff', null, 700)
    }
  }
  planMarkers(c, f, claimed) {
    if (!this.plan) return
    for (const [v, glyph, col] of [
      [this.plan.from, '起', '#0e775f'],
      [(this.plan.rail||this.plan.bus)&&this.plan.from===this.plan.to?null:this.plan.to, '终', '#b94a26'],
      [this.planPoint, '·', '#273850'],
    ]) {
      if (!v) continue
      const [x, y] = f(v.x, v.z)
      disc(c, x, y, 12.4, '#fffdf5')
      disc(c, x, y, 10.35, col)
      label(c, glyph, x, y, 11.7, '#fff', null, 700)
      const title = v.name.slice(0, 21),
        sx = clamp(x, 36 + title.length * 5, this.width - 36 - title.length * 5)
      const y2 = y < 84 ? y + 24 : y - 24
      label(c, title, sx, y2, 13, col, '#fffefa', 700)
      claimed.push([sx - title.length * 7 - 6, y2, title.length * 14 + 12], [x - 14, y, 28])
    }
  }
  setPin(target, nav = null, previousTrip = null) {
    this.previousTrip = previousTrip
    this.waypoint = target
    this.autoRoad = nav
  }
  drawRoute(c, f, p, full, scale = 0) {
    const dest = this.waypoint,
      t = p.tour,
      path = t?.path || this.autoRoad?.path
    if (path) {
      const at = t && p.progress && p.tour !== this.tourPath ? (p.progress * path.len) / t.len : 0
      routeLine(c, f, full, path, t&&!t.bike ? '#247e86' : '#0376a7', at, scale)
      if(!t)this.drawDismounts(c,f,this.autoRoad)
      if (!t && dest) {
        c.save()
        c.setLineDash([3, 5])
        c.beginPath()
        c.moveTo(...f(path.p.at(-2), path.p.at(-1)))
        c.lineTo(...f(dest.x, dest.z))
        stroke(c, '#284c53', 2)
        c.restore()
      }
    } else if (dest) {
      c.save()
      c.setLineDash([5, 5])
      c.beginPath()
      c.moveTo(...f(p.x, p.z))
      c.lineTo(...f(dest.x, dest.z))
      stroke(c, full ? '#a64231' : '#ffcf77', 2.5)
      c.restore()
    }
    if (dest) pin(c, ...f(dest.x, dest.z), true)
  }
  updateMini(p, force = false) {
    let s =
      p.mode === 0
        ? 0.5
        : p.mode === 1
          ? 0.213
          : p.mode === 2
            ? 0.125
            : clamp(18 / (p.y + 45), 0.022, 0.076)
    if (p.lookout) s = 0.072
    if (p.ride) s = .069
    if (p.bike) s = .33
    s = round(s * 90) / 90
    const last = this.last
    const w = 184,
      dpr = 1.5,
      side = w * dpr
    if (!last || abs(last.s / s - 1) > 0.22 || max(abs(last.x - p.x), abs(last.z - p.z)) * s > 51) {
      const cache = last?.cache || ctx(466, 466)
      cache.setTransform(1, 0, 0, 1, 0, 0)
      cache.fillStyle = '#183a47'
      cache.fillRect(0, 0, 466, 466)
      cache.translate(233, 233)
      cache.scale(s * dpr, s * dpr)
      cache.translate(-p.x, -p.z)
      if (s < 0.058) {
        this.makeBase()
        cache.drawImage(this.mapBase, this.bx, this.bz, this.w, this.h)
        cache.fillStyle = '#152e4175'
        cache.fillRect(this.bx, this.bz, this.w, this.h)
      } else this.drawWorld(cache, p.x, p.z, 161 / s, 161 / s, s, true)
      if(p.bike)this.drawBikes(cache,p.x,p.z,161/s,161/s,s,true)
      this.last = { x: p.x, z: p.z, s, cache }
    } else s = last.s
    if (this.mini.width !== side) {
      this.mini.width = this.mini.height = side
    }
    const c = this.mini.getContext('2d')
    const f = (x, z) => [(x - p.x) * s + w / 2, (z - p.z) * s + w / 2]
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    c.drawImage(
      this.last.cache.canvas,
      ...f(this.last.x - 233 / (s * dpr), this.last.z - 233 / (s * dpr)),
      466 / dpr,
      466 / dpr,
    )
    for (let a of this.sites) {
      const [x, y] = f(a.x, a.z)
      if (hypot(x - w / 2, y - w / 2) > 86) continue
      disc(c, x, y, 4.8, '#174051')
      disc(c, x, y, 3.1, a.bridge ? '#fff5eb' : '#ffd27e')
    }
    if (this.dir && s > 0.091) {
      const list = this.dir
        .around(p.x, p.z, 84 / s)
        .filter((v) => v.rank >= 59 || v.kind === '地铁口')
        .sort((a, b) => b.rank - a.rank)
      let used = []
      for (let v of list) {
        const [x, z] = f(v.x, v.z)
        if (hypot(x - 92, z - 92) < 12 || used.some((a) => hypot(a[0] - x, a[1] - z) < 12)) continue
        disc(c, x, z, 3.6, '#fffdec')
        disc(c, x, z, 2.36, categoryColor[v.cat] || '#1e6075')
        used.push([x, z])
        if (used.length >= 13) break
      }
    }
    if(p.ride||p.bus)this.drawRail(c,f,(p.ride||p.bus).plan,false)
    else this.drawRoute(c, f, p, false, s)
    if (this.waypoint) {
      const q = this.waypoint,
        dir = angle(q.x - p.x, q.z - p.z)
      if (distance(q, p) * s > 79) {
        c.save()
        c.translate(w / 2, w / 2)
        c.rotate(dir)
        c.beginPath()
        c.moveTo(0, -87)
        c.lineTo(-6, -76)
        c.lineTo(6, -76)
        c.closePath()
        stroke(c, '#fff5dc', 2)
        c.fillStyle = '#e45a37'
        c.fill()
        c.restore()
      }
    }
    player(c, w / 2, w / 2, p.yaw, p.focus, true)
    c.save()
    const v = c.createRadialGradient(92, 92, 65, 92, 92, 94)
    v.addColorStop(0, '#0b263000')
    v.addColorStop(1, '#0b263070')
    c.fillStyle = v
    c.fillRect(0, 0, w, w)
    c.restore()
    label(c, '北', 92, 15, 13, '#fffcee', '#173a42')
  }
  resize() {
    let a = this.big.getBoundingClientRect()
    this.width = a.width
    this.height = a.height
    this.ratio = min(2, max(1, window.devicePixelRatio))
    this.big.width = round(a.width * this.ratio)
    this.big.height = round(a.height * this.ratio)
    this.allFit = min(max(80, a.width - 70) / this.w, max(100, a.height - 92) / this.h)
    this.scale = this.allFit * this.zoom
  }
  frame(p, around = false) {
    this.makeBase()
    this.resize()
    this.x = around ? p.x : this.center.x
    this.z = around ? p.z : this.center.z
    this.zoom = around ? 7 : 1
    this.scale = this.allFit * this.zoom
    this.render(p)
  }
  focus(x, z, k) {
    this.x = x
    this.z = z
    if (k) this.zoom = k
    this.scale = this.allFit * this.zoom
  }
  pan(dx, dy) {
    this.x = clamp(this.x - dx / this.scale, this.bx, this.bx + this.w)
    this.z = clamp(this.z - dy / this.scale, this.bz, this.bz + this.h)
  }
  fromPx(x, y) {
    return { x: (x - this.width / 2) / this.scale + this.x, z: (y - this.height / 2) / this.scale + this.z }
  }
  at(x, y) {
    if(this.plan?.bus){
      const p=this.fromPx(x,y)
      let best=null,d=14
      for(const l of this.plan.legs)for(const v of l.line.calls){
        const gap=distance(v,p)*this.scale
        if(gap<d){best=v.site;d=gap}
      }
      if(best)return best
    }
    if(this.railView||this.metro){
      const p=this.fromPx(x,y)
      let best=null,d=13
      for(const v of this.rail.nodes){
        const gap=min(distance(v,p),distance(v.stop,p))*this.scale
        if(gap<d){best=v.stop.site;d=gap}
      }
      if(best)return best
    }
    const near = this.visible
      .slice()
      .reverse()
      .find(
        (q) =>
          (x - q.x) ** 2 + (y - q.y) ** 2 < 18 ** 2 ||
          (x > q.x + 4 && x < q.x + q.text && abs(y - q.y) < 12),
      )
    if (near) return near.site
    let a = this.fromPx(x, y)
    if (!this.g.inside(a.x, a.z, 8)) return null
    return dropAt(this.g,a)
  }
  zoomTo(x, y, f) {
    const a = this.fromPx(x, y)
    this.zoom = clamp(this.zoom * f, 1, 115)
    this.scale = this.allFit * this.zoom
    let b = this.fromPx(x, y)
    this.x += a.x - b.x
    this.z += a.z - b.z
    this.pan(0, 0)
  }
  render(p, fast = false) {
    const w = this.width,
      h = this.height,
      z = this.z,
      x = this.x,
      s = this.scale,
      r = this.ratio,
      c = this.big.getContext('2d')
    const f = (xx, zz) => [(xx - x) * s + w / 2, (zz - z) * s + h / 2]
    c.setTransform(r, 0, 0, r, 0, 0)
    c.fillStyle = '#9cc4c4'
    c.fillRect(0, 0, w, h)
    c.save()
    c.translate(w / 2, h / 2)
    c.scale(s, s)
    c.translate(-x, -z)
    if (s <= 0.123 || fast) c.drawImage(this.mapBase, this.bx, this.bz, this.w, this.h)
    else this.drawWorld(c, x, z, w / (2 * s) + 3, h / (2 * s) + 3, s)
    if(this.bikeView||p.tour?.bike)this.drawBikes(c,x,z,w/(2*s),h/(2*s),s)
    c.strokeStyle = '#40616588'
    c.lineWidth = 1.4 / s
    c.strokeRect(this.bx, this.bz, this.w, this.h)
    c.restore()
    if (s > 0.093 && !fast) {
      for (const [i, name, x, z, size] of this.g.data.lakes || []) {
        if (size * s * s < 5600 || waters.some((v) => v[0].replaceAll(' ', '') === name)) continue
        const [u, v] = f(x, z)
        if (u < -30 || v < -20 || u > w + 30 || v > h + 20) continue
        label(c, name, u, v, 13, styles.water, '#aadce0aa', 500)
      }
    }
    for (let [text, a, b, t] of waters) {
      let [u, v] = f(a, b)
      c.save()
      c.translate(u, v)
      if (t > 0) c.rotate(t - PI / 2)
      label(c, text, 0, 0, t === 0 ? 15 : 17, styles.water, '#aadce0aa', 500)
      c.restore()
    }
    const zone=this.zone||this.selected?.estate||this.selected?.group
    if(zone&&!this.plan)drawBorder(c,f,zone)
    if (this.metro||this.railView) this.drawMetro(c, f, s)
    if (this.zoom < 10 && !this.metro && !this.railView && !this.plan) {
      for (let [text, a, b] of town) {
        let [u, v] = f(a, b)
        label(c, text.split('').join(' '), u, v, w < 600 ? 18 : 27, '#1c4d56c9', '#fcf8e8ae', 700)
      }
    }
    if (this.plan) this.drawPlan(c, f)
    else if (!this.planning) this.drawRoute(c, f, p, true)
    let visible = (this.visible = []),
      claimed = [
        [0, 32, Math.min(260, w * 0.43)],
        [w - 242, 32, 242],
        [0, h - 32, 124],
        [w - 280, h - 15, 280],
      ]
    this.planMarkers(c, f, claimed)
    if (this.selected) {
      const [ux, uz] = f(this.selected.x, this.selected.z)
      claimed.push([ux - 5, uz - 10, this.selected.name.length * 14 + 25])
    }
    const shown = new Set()
    const place = (site, selected, priority = false) => {
      if (!selected && (shown.has(site) || this.selected === site)) return
      shown.add(site)
      const [u, v] = f(site.x, site.z)
      if (u < -8 || v < -8 || u > w + 6 || v > h + 9) return
      let name = (this.metro||this.railView) && site.kind === '地铁站' ? site.name.replace(/地铁站$/, '') : site.name
      if(zone&&!selected&&name.startsWith(zone.parent.name+'·'))name=name.slice(zone.parent.name.length+1)
      if (!selected && name.length > 16) name = name.slice(0, 15) + '…'
      const wide = name.length * (selected ? 14 : 12.25) + 13
      const big = mainNames.has(name)
      if (!selected && !priority && this.zoom < 2.4 && !big) return
      if (!selected && (u < 2 || v < 8 || u + wide > w || v > h - 13)) return
      if (!selected && claimed.some(([a, b, k]) => u < a + k + 4 && u + wide + 7 > a && abs(v - b) < 22)) {
        if (site.cat === '地标') disc(c, u, v, 3, '#427177')
        return
      }
      claimed.push([u, v, wide])
      visible.push({ site, x: u, y: selected ? v - 12 : v, text: wide })
      let tone = site.bridge ? '#a7552a' : categoryColor[site.cat] || '#173f48'
      if (selected) {
        pin(c, u, v, true)
        tone = '#91351d'
      } else {
        if(site.kind==='出入口'&&zone){
          disc(c,u,v,7.8,'#fffdf6');disc(c,u,v,6.6,'#0d7759')
          label(c,'门',u,v+.7,9.5,'white',null,700)
          tone='#086451'
        }else if (site.kind === '地铁站') {
          disc(c, u, v, 7.6, '#fcfaf1')
          disc(c, u, v, 6.5, '#215789')
          label(c, 'M', u, v + 0.25, 8.7, '#fff', null, 700)
        } else {
          disc(c, u, v, 5.1, '#fffbf0')
          disc(c, u, v, 3.25, site.bridge ? '#d16b36' : categoryColor[site.cat] || '#286470')
        }
      }
      label(
        c,
        name,
        u + wide / 2 + 4,
        v - (selected ? 13 : 0),
        selected ? 14 : 12.1,
        tone,
        '#fffdf3',
        selected ? 700 : 600,
      )
    }
    if(this.plan?.rail||this.plan?.bus){
      for(const e of this.plan.legs)for(const v of [e.from,e.to])place(v.stop.site,false,true)
      for(const e of this.plan.legs)for(const item of e.edges)place(item.to.stop.site,false,true)
    }else if (this.plan) {
      for (const v of this.plan.along) place(v.v, false, true)
    }
    if(zone&&!this.plan)for(const {site} of zone.gates)place(site,false,true)
    if (this.matches) for (const q of this.matches) place(q, false, true)
    if (this.metro||this.railView) for (const v of this.dir.metro) place(v, false, true)
    if (this.cat && this.cat !== '全部' && this.cat !== '地标') {
      let list = this.cat === '道路' ? this.dir.all : this.dir.local
      for (const v of list) if (v.cat === this.cat && visible.length < 104) place(v, false, true)
    }
    if (this.names) for (let q of this.sites) if (q !== this.selected) place(q, false)
    if (this.dir && this.names && !fast && s > 0.071 && this.cat !== '地标') {
      const threshold = s > 0.81 ? 30 : s > 0.43 ? 39 : s > 0.29 ? 51 : s > 0.181 ? 59 : s > 0.12 ? 75 : 81
      const local = this.dir.around(x, z, hypot(w, h) / (2 * s))
      const candidates = local.filter(
        (v) => v.rank >= threshold && (!this.cat || this.cat === '全部' || v.cat === this.cat),
      )
      candidates.sort((a, b) => b.rank - a.rank)
      const limit = clamp((w * h) / 6100, 18, 132)
      for (const v of candidates) {
        if (visible.length > limit) break
        place(v, false)
      }
    }
    if (this.selected) place(this.selected, true)
    const [u, v] = f(p.x, p.z)
    if (p.ride || !this.plan || distance(p, this.plan.from) * s > 21) player(c, u, v, p.yaw, p.focus)
    if (this.plan && !this.plan.rail && !this.plan.bus && !fast) {
      const used = new Set()
      for (const l of this.plan.legs.slice().sort((a, b) => b.len - a.len)) {
        if (l.len * s < 88 || !l.road.name || used.has(l.title)) continue
        let p = this.plan.route.path.at(l.from + l.len * 0.5)
        const [x, z] = f(p.x, p.z)
        if (x < 62 || x > w - 62 || z < 60 || z > h - 50) continue
        const off = [-14, 17, -29, 32].find(
          (off) => !claimed.some(([a, b, k]) => abs(z + off - b) < 21 && x + 42 > a && x - 42 < a + k),
        )
        if (off === undefined) continue
        claimed.push([x - 42, z + off, 84])
        used.add(l.title)
        label(c, l.title, x, z + off, 12, '#10558e', '#fffef5', 700)
      }
    }
    if (s > 0.146 && !fast) {
      let used = new Set()
      for (let a of this.g.rg.query(x, z, max(w, h) / (2 * s))) {
        let q = a.r,
          n = q.name
        if (!n || used.has(n) || q.bridge || q.k > (s < 0.3 ? 3 : 6) || q.path.len * s < n.length * 15)
          continue
        let margin = (n.length * 6.8) / s
        let b = q.path.at(clamp(q.path.nearest(x, z).s, margin, q.path.len - margin)),
          [i, j] = f(b.x, b.z)
        if (
          i < 50 ||
          i > w - 50 ||
          j < 55 ||
          j > h - 76 ||
          claimed.some(([a, v, k]) => abs(v - j) < 35 && i + 53 > a && i - 53 < a + k)
        )
          continue
        claimed.push([i - 38, j, 76])
        used.add(n)
        c.save()
        c.translate(i, j)
        let dir = Math.atan2(b.dz, b.dx)
        if (abs(dir) > PI / 2) dir += PI
        c.rotate(dir)
        label(c, n, 0, 0, 11, '#736c61', '#faf7ee', 500)
        c.restore()
      }
    }
    let dist = [10, 25, 50, 100, 200, 500, 1000, 2000, 5000, 10000].find((q) => q * s > 46) || 10000
    const sx = 19,
      sy = h - 30
    c.beginPath()
    c.moveTo(sx, sy - 5)
    c.lineTo(sx, sy)
    c.lineTo(sx + dist * s, sy)
    c.lineTo(sx + dist * s, sy - 5)
    stroke(c, '#eff2e6', 4)
    stroke(c, styles.ink, 1.55)
    label(c, dist >= 1000 ? dist / 1000 + ' km' : dist + ' m', sx + dist * s * 0.5, sy - 12, 11, styles.ink)
  }
}

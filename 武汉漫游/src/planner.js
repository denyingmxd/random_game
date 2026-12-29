import { angle, meters, distance, min, max, abs, clamp } from './geo.js'
import {waterways,planSail,samples,startSail}from './water-trip.js'
import {waterDetails,waterSuggestions} from './water-panel.js'
import {scenicWalk,rideAlong}from './cycling.js'
import { busDetails } from './bus-panel.js'
import { details as railDetails } from './rail-panel.js'
import { roadTrip } from './roadtrip.js'
import { esc } from './panels.js'
import { icon } from './icons.js'
import { landing, onRoad } from './pilot.js'
const $ = (q) => document.querySelector(q)
const choices = [
  ['武汉大学牌坊', '黄鹤楼'],
  ['汉口站', '江汉关'],
  ['晴川阁', '古琴台'],
  ['黄鹤楼', '晴川阁'],
  ['武汉大学牌坊', '南湖湖畔'],
]
const landmarks =
  /武商梦时代|宝通禅寺|武商亚贸广场|长春观|无影塔|武汉大学老牌坊|洪山宝塔|古琴台|首义公园|武汉美术馆|红楼|晴川阁|黄鹤楼|汉口水塔|协和医院|江汉关|龟山电视塔|归元禅寺|群光广场|武汉国际广场|武汉天地/
const ptName = (v) => v?.name || '我的位置'
const pName = (r, w) =>
  r.name ||
  (r.rule & 32
    ? '台阶'
    : r.rule & 16
      ? '过街天桥'
      : r.f & 4
        ? '匝道'
        : w
          ? '步道'
          : r.k === 5
            ? '支路'
            : '连接道')
function stages(route) {
  let result = [],
    ds = route.path.ds
  for (let i = 1; i < route.steps.length; i++) {
    const r = route.steps[i].r,
      title = (route.bike&&route.steps[i].push?'推行 · ':'')+pName(r, route.walk),
      from = ds[i - 1],
      to = ds[i]
    let q = result.at(-1)
    if (!q || q.title !== title) {
      q = { title, from, road: r }
      result.push(q)
    }
    if (r.rule & 128) q.inferred = true
    q.to = to
    q.len = q.to - q.from
  }
  // A short, unnamed junction continues the preceding leg.
  for (let i = 1; i < result.length - 1; i++) {
    const q = result[i],
      a = result[i - 1],
      b = result[i + 1]
    if (!route.bike&&!q.road.name && q.len < 44 && !(q.road.rule & 48)) {
      a.len += q.len
      a.to = q.to
      result.splice(i--, 1)
      if (a.title === b.title) {
        a.to = b.to
        a.len += b.len
        result.splice(i + 1, 1)
      }
    }
  }
  for (const q of result) {
    const d = q.from,
      delta = route.walk ? 8 : 16
    const p = route.path.at(d),
      a = route.path.at(d - delta),
      b = route.path.at(d + delta)
    let turn = angle(b.x - p.x, b.z - p.z) - angle(p.x - a.x, p.z - a.z)
    turn = Math.atan2(Math.sin(turn), Math.cos(turn))
    q.turn =
      d < 1 ? '出发' : abs(turn) < 0.49 ? '直行' : abs(turn) > 2.56 ? '掉头' : turn > 0 ? '右转' : '左转'
  }
  return result
}
function nearby(dir, route) {
  let pts = [],
    already = new Set(),
    path = route.path,
    samples = Math.ceil(path.len / 175)
  for (let i = 0; i <= samples; i++) {
    let p = path.at(i * 175)
    for (const v of dir.around(p.x, p.z, 257)) {
      if (
        already.has(v) ||
        (v.rank < 74 && !landmarks.test(v.name)) ||
        v.name.length > 15 ||
        v.cat === '公交'
      )
        continue
      already.add(v)
      let a = path.nearest(v.x, v.z)
      if (a.s < 125 || a.s > path.len - 100 || a.d > 215) continue
      const s = path.at(a.s)
      let side = (v.z - s.z) * s.dx - (v.x - s.x) * s.dz > 0 ? '右侧' : '左侧'
      pts.push({
        v,
        at: a.s,
        off: a.d,
        side,
        score: (landmarks.test(v.name) ? 260 : 0) + v.rank * 1.8 - a.d * 0.38,
      })
    }
  }
  let top = []
  for (const q of pts.sort((a, b) => b.score - a.score)) {
    if (
      top.some(
        (a) =>
          a.v.name === q.v.name ||
          abs(a.at - q.at) <
            (landmarks.test(q.v.name) && landmarks.test(a.v.name) ? 72 : a.side === q.side ? 300 : 101),
      )
    )
      continue
    top.push(q)
    if (top.length >= 12) break
  }
  return top.sort((a, b) => a.at - b.at)
}
export function planRoute(g, nav, dir, from, to, walk) {
  if (!from || !to) return null
  const a = dir.resolve(from),
    b = dir.resolve(to)
  if (distance(a.dest || a, b.dest || b) < 3) return { error: '起点和终点在一起，换一个地方试试。' }
  const bike=walk==='bike'
  const walkPlan=walk&&scenicWalk(g,nav,a,b,walk)
  const ride=walk?walkPlan.ride:roadTrip(g,nav,a,b)
  const route=walk?walkPlan.route:ride?.itinerary||nav.find(a,b,false)
  if (!route)
    return {
      error: bike?'没有找到连续的骑行路线，请改选附近道路。':walk ? '没有找到连续的步行路线，请改选附近道路。' : '没有连通的车道，试试步行或路边地点。',
    }
  if(!walk&&!ride&&route.len<14&&distance(a.dest||a,b.dest||b)<300)
    return {error:'两处靠近同一个停车点，请切换到步行查看小路。'}
  const end = ride?.at(ride.len) || route.finish
  let gap = distance(b.dest || b, end),
    last = null
  if (!walk && gap > 30 && b.mode !== 2) {
    last = nav.find(end, b, true)
    if (
      last &&
      (last.fromGap > max(85, 0.6 * gap) ||
        last.toGap > max(85, 0.6 * gap) ||
        last.len > max(4.2 * gap, 850))
    )
      last = null
  }
  return { route, ride, from: a, to: b, walk, legs: stages(route), along: nearby(dir, route), gap, last }
}
export class Planner {
  constructor(panel) {
    this.panel = panel
    this.to = this.from = null
    this.walk = this.metro = this.bus = this.simple = this.water = false
    this.pickSailing=-1
    this.edit = 'to'
    this.result = null
  }
  input(s = '') {
    this.panel.search = $('#search').value = s
    this.panel.area = this.panel.category = '全部'
    this.panel.near = false
  }
  current() {
    const u = this.panel.p
    if(u.ride||u.bus)return this.panel.originHere()
    return { name: '我的位置', mode: 0, x: u.x, z: u.z, dest: { x: u.x, z: u.z, yaw: u.yaw }, here: true }
  }
  open(v = null, side = 'to', metro=false,bus=false) {
    const p = this.panel
    p.tab = 'plan'
    this.from = p.originHere() || this.current()
    if (this.from !== v && this.from.name !== '我的位置') this.from = { ...this.from, here: true }
    if (!v && p.a.waypoint) v = p.a.waypoint
    this.to = null
    this.walk = !metro&&!bus&&p.p.bike?'bike':false
    this.bus=bus
    this.water=false
    this.pickSailing=-1
    this.metro=metro
    this.simple=false
    if (v) this[side] = v
    this.edit = this.to ? null : 'to'
    this.refresh()
  }
  pick(v) {
    if (!v) return
    if (v.mode === 2) {
      this.panel.app.toast('驾车和步行请选岸上地点')
      return
    }
    const k = this.edit || 'to'
    this.pickSailing=-1
    this[k] = this.panel.dir.resolve(v)
    this.edit = this.to && !this.from ? 'from' : !this.to ? 'to' : null
    this.refresh()
  }
  refresh() {
    const p = this.panel
    this.input()
    p.clear()
    this.result = p.a.plan = null
    if (!this.edit && this.from && this.to) {
      if(this.water&&!this.waters)this.waters=waterways(p.g,p.tours,p.poi)
      const q = this.water?planSail(p.g,p.nav,p.dir,this.waters,this.from,this.to,this.pickSailing):this.bus?p.buses.plan(this.from,this.to,this.simple):this.metro?p.rail.plan(this.from,this.to,this.simple):planRoute(p.g, p.nav, p.dir, this.from, this.to, this.walk)
      this.result = q
      if (q?.route) {
        p.a.plan = q
        this.frame()
      }
    }
    p.list()
    p.redraw()
  }
  frame() {
    const a = this.panel.a,
      q = this.result
    if (!q?.route) return
    const b = q.route.path.box
    const x = min(q.from.x, q.to.x, b.x),
      X = max(q.from.x, q.to.x, b.X)
    const z = min(q.from.z, q.to.z, b.z),
      Z = max(q.from.z, q.to.z, b.Z)
    const k = min((a.width - 100) / max(X - x, 225), (a.height - 156) / max(Z - z, 225))
    a.focus((x + X) * 0.5, (z + Z) * 0.5, clamp(k / a.allFit, 1, 95))
    a.planPoint = null
  }
  header() {
    const edit = this.edit
    $('#planner').innerHTML = `<div class="terminals">
      <div>${['from', 'to'].map((k) => `<button data-act="terminal:${k}" class="endpoint ${k} ${edit === k ? 'editing' : ''}"><b>${k === 'from' ? '起' : '终'}</b><span>${esc(this[k]?.name || (k === 'from' ? '选择起点' : '选择终点'))}${this[k]?.here && this[k].name !== '我的位置' ? ' · 当前' : ''}</span>${icon('search', 13)}</button>`).join('')}</div>
      <button data-act="swap" class="swap" title="互换起终点" aria-label="互换起终点">⇅</button></div>
      <div class="waychoice"><button class="${!this.walk&&!this.metro&&!this.bus&&!this.water ? 'selected' : ''}" data-act="journey:drive">${icon('car', 15)} 驾车</button><button class="${this.walk===true ? 'selected' : ''}" data-act="journey:walk">${icon('walk', 15)} 步行</button><button class="${this.walk==='bike'?'selected':''}" data-act="journey:bike">${icon('bike',15)} 骑行</button><button class="${this.metro?'selected':''}" data-act="journey:metro">${icon('metro',15)} 地铁</button><button class="${this.bus?'selected':''}" data-act="journey:bus">${icon('bus',15)} 公交</button><button class="${this.water?'selected':''}" data-act="journey:water">${icon('ship',15)} 乘船</button></div>`
    $('#search').placeholder = edit === 'from' ? '搜索起点，或点选地图' : '搜索终点，或点选地图'
  }
  suggestions() {
    let edit = this.edit
    return `<div class="sample"><button class="myplace" data-act="here">${icon('locate', 15)} 用我的位置作${edit === 'from' ? '起' : '终'}点</button>
     ${this.from && this.to ? '<button data-act="showtrip">返回路线</button>' : ''}</div>
    ${this.water?waterSuggestions():'<div class="listtitle">试试这些路线</div>'}
    ${this.water?'':choices.map(([a, b], i) => `<button class="shortcut" data-act="sample:${i}">${icon('route', 16)}${a.replace('武汉大学牌坊', '武大牌坊')} → ${b}</button>`).join('')}
    <div class="listtitle">${edit === 'from' ? '选择起点' : '选择终点'}</div>`
  }
  details() {
    const q = this.result
    if(this.water)return waterDetails(q)
    if(this.bus)return busDetails(q,this.simple)
    if (!q || q.error) return `<div class="empty">${esc(q?.error || '选择起点和终点')}</div>`
    if(q.rail)return railDetails(q,this.simple)
    const { route, walk, ride, along, legs, from, to, gap, last } = q
    const bike=route.bike
    const notes=bike?[route.track>4?'自行车道约 '+meters(route.track):'沿支路和步道骑行',route.push>1?'推行约 '+meters(route.push):'',!ride?'请手动骑行':''].filter(Boolean).join('，'):''
    const roadDistance = ride?.len || route.len
    const ending = walk ? '步行至目的地' : to.access?.name || '附近道路'
    const tail = last
      ? '再步行约 ' + meters(last.len + last.toGap + last.fromGap)
      : gap > (walk?17:35)
        ? '终点距落脚点约 ' + meters(gap)
        : '抵达目的地附近'
    const startGap = distance(from.dest || from, route.start)
    return `<div class="routebox">
      <div class="routeheading"><strong>${meters(roadDistance)}</strong><small>${bike?'骑行':walk ? '步行' : '驾车'} · ${tail}</small></div>
      <div class="routeactions">
      ${ride ? `<button class="gold" data-act="begin:auto">${icon('play', 14)} ${bike?'自动骑行':walk?'自动步行':'自动驾驶'}</button>` : ''}
      <button data-act="begin:guide" class="${ride ? '' : 'gold'}">${icon('compass', 16)}${bike?'自己骑车':walk ? '步行导航' : '自己开车'}</button>
      <button data-act="showtrip" title="路线全览" aria-label="路线全览">${icon('map', 15)}</button></div>
      <p>${!walk && from.access ? esc(from.access.name) + '出发 · ' : ''}${bike?notes:walk ? (ride?'沿步道与街边前行':'此段仅支持手动步行，请留意台阶与障碍物') : '行至' + esc(ending)}${startGap > 25 ? '。从附近道路出发，距起点 ' + meters(startGap) : ''}${!walk && !ride ? '。此段仅支持手动驾驶' : ''}</p>
      ${route.connector>32?'<p>含约 '+meters(route.connector)+' 游戏内步行接驳，穿过经通行检查的空地。</p>':''}
      ${last ? '<p>到停车点按 E 下车，沿蓝线步行或按 J 自动走。</p>' : gap > (walk?17:35) ? '<p>虚线仅指示方向。到达路网尽头后，请自行前往落脚点。</p>' : ''}
    </div>
    ${
      along.length
        ? `<div class="listtitle">沿途地点 <small>点选定位${ride ? ' · 自动漫游时按 Y 看景' : ''}</small></div>
      <div class="passby">${along.map((v, i) => `<button data-act="byway:${i}">${esc(v.v.name)}</button>`).join('')}</div>`
        : ''
    }
    <div class="listtitle">分段路线 <small>${legs.length} 段</small></div>
    <div class="legs">${legs.map((v, i) => `<button data-act="leg:${i}"><b>${v.turn}</b><span>${esc(v.title)}${v.inferred ? ' · 推定' : ''}</span><em>${meters(v.len)}</em></button>`).join('')}
     ${last ? `<button data-act="leg:walk"><b>步行</b><span>${esc(to.name)}</span><em>${meters(last.len)}</em></button>` : ''}</div>`
  }
  // Follow an existing pin without opening the map again. Rejoin the exact
  // path on a short manual detour, preserving its transfer or parking leg.
  follow() {
    const {a,app,g,p:u,nav,dir}=this.panel
    if(!a.waypoint||u.tour||u.bus||u.ride||u.lookout||u.mode>1)return
    if(app.canWalkOn()){
      app.command('observe')
      if(u.mode!==0||!a.waypoint)return
    }
    const target=a.waypoint,route=a.autoRoad,previous=a.previousTrip
    const walk=u.mode===0,bike=!!u.bike
    const use=(trip,s=0)=>{
      if(!trip)return false
      const at=trip.at(s)
      if(distance(at,u)>(walk?32:55)||Math.abs(at.y-u.y)>(walk?3.4:4.6))return false
      const {connect,sailPass,rate}=u
      const travelled=bike?u.bike.distance:0
      a.setPin(null)
      u.route({...trip,guided:true,destination:target,atStop:null},s)
      if(u.bike)u.bike.distance=travelled
      u.rate=rate||1
      u.sailPass=sailPass
      u.connect=connect
      app.modeChanged()
      app.toast((bike?'自动骑行':walk?'自动步行':'自动驾驶')+' · '+target.name+'　WASD 接管')
      return true
    }
    const rejoin=trip=>{
      if(!trip?.path||trip.mode!==u.mode||!!trip.bike!==bike)return false
      const here=trip.path.nearest(u.x,u.z)
      return here.s<trip.len-1&&here.d<(walk?6:11)&&use(trip,here.s)
    }
    if(rejoin(previous))return
    if(walk&&route?.walk&&!!route.bike===bike&&route.steps?.length>1){
      const near=route.path.nearest(u.x,u.z)
      if(near.d<32){
        const ride=rideAlong(g,route,target.name,'',!bike)
        if(rejoin(ride)||(near.s<18&&use(ride)))return
      }
    }
    const from=(!walk&&this.panel.originHere())||this.current()
    const q=planRoute(g,nav,dir,from,target,bike?'bike':walk)
    if(q?.ride&&use({...q.ride,walkLeg:q.last,stops:q.along}))return
    app.toast(q?.error||'请先沿箭头靠近可通行的道路，再按 J 自动前进。')
  }
  begin(auto) {
    const p = this.panel,
      a = p.a,
      u = p.p,
      q = this.result
    if (!q?.route) return
    const { route, ride, walk, to } = q
    a.plan = a.planPoint = null
    a.setPin(null)
    p.app.play()
    if (auto && ride) {
      u.route({ ...ride, guided: true, walkLeg: q.last, stops: q.along, destination:to })
    } else {
      const start = route.start,
        b = route.path.at(min(9, route.len))
      const h = angle(b.x - start.x, b.z - start.z)
      const pos = walk
        ? landing(p.g, start.x, start.z, h)
        : ride
          ? ride.at(0)
          : onRoad(p.g, start.x, start.z, h)
      u.reset(walk ? 0 : 1, pos)
      if(route.bike)u.mount(true,true)
      a.setPin(to, route, ride?{...ride,walkLeg:q.last,stops:q.along}:null)
      p.app.toast(route.bike?'自己骑车 · 跟随蓝色路线':walk ? '开始步行 · 跟随蓝色路线' : '自行驾驶 · 跟随蓝色路线')
    }
    p.app.modeChanged()
  }
  handle(act, arg) {
    const p = this.panel,
      a = p.a
    if (act === 'terminal') {
      this.edit = arg
      this.refresh()
      $('#search').focus()
    } else if (act === 'here') this.pick(this.current())
    else if (act === 'swap') {
      if (!this.to) {
        this.edit = 'to'
        this.refresh()
        return
      }
      this.pickSailing=-1
      ;[this.to, this.from] = [this.from, this.to]
      this.edit = null
      this.refresh()
    } else if (act === 'journey') {
      this.walk = arg==='bike'?'bike':arg === 'walk'
      this.metro=arg==='metro'
      this.bus=arg==='bus'
      this.water=arg==='water'
      this.pickSailing=-1
      this.simple=false
      if (this.to && this.from) this.edit = null
      this.refresh()
    } else if(act==='voyage'){
      const [f,b]=samples[+arg]
      this.water=true
      this.bus=this.metro=this.walk=false
      this.from=p.poi.find(q=>q.name===f)
      this.to=p.poi.find(q=>q.name===b)
      this.edit=null
      this.pickSailing=-1
      this.refresh()
    } else if(act==='crossing'){
      this.pickSailing=+arg
      this.refresh()
    } else if(act==='portLeg'){
      const q=this.result,idx=+arg
      const path=idx===-1?q.before?.route?.path:idx===99?q.after?.route?.path:q.line.lines[idx]?.trip.path
      if(path){
        const b=path.box
        const k=min((a.width-99)/max(b.X-b.x,140),(a.height-144)/max(b.Z-b.z,140))
        a.focus(b.cx,b.cz,clamp(k/a.allFit,1,99))
        p.redraw()
      }
    } else if(act==='begin'&&this.result?.sail){
      startSail(p.app,this.result,arg==='access')
    } else if (act === 'sample') {
      const [f, b] = choices[+arg]
      this.from = p.poi.find((q) => q.name === f)
      this.to = p.poi.find((q) => q.name === b)
      if(this.walk!=='bike')this.walk = !this.metro && !this.bus && +arg === 3
      this.edit = null
      this.refresh()
    } else if(act==='railPref'){
      this.simple=arg==='few'
      this.refresh()
    } else if(act==='railLeg'){
      const leg=this.result?.steps[+arg]
      if(leg?.path){
        const b=leg.path.box
        const k=min((a.width-95)/max(b.X-b.x,176),(a.height-133)/max(b.Z-b.z,176))
        a.focus(b.cx,b.cz,clamp(k/a.allFit,1,99))
        p.redraw()
      }
    } else if (act === 'begin' && (this.result?.rail||this.result?.bus)) {
      if(arg==='access')p.app.walkToMetro(this.result)
      else if(this.result.bus)p.app.beginBus(this.result)
      else p.app.beginRail(this.result)
    } else if (act === 'begin') this.begin(arg === 'auto')
    else if (act === 'leg' || act === 'byway') {
      const q = this.result
      if (!q?.route) return
      const u = act === 'byway' ? q.along[+arg] : null
      const l = arg === 'walk' ? null : q.legs[+arg]
      const loc = u ? u.v : l ? q.route.path.at(l.from) : q.route.finish
      const title = u
        ? u.v.name + ' · ' + u.side + ' ' + meters(u.off)
        : l
          ? l.turn + ' · ' + l.title
          : '下车步行'
      a.focus(loc.x, loc.z, clamp((u?.off > 128 ? 0.57 : 0.91) / a.allFit, 5, 94))
      a.planPoint = { ...loc, name: title }
      p.redraw()
      $('#sitelist')
        .querySelectorAll('[data-act^=leg],[data-act^=byway]')
        .forEach((b) => b.classList.toggle('highlight', b.dataset.act === act + ':' + arg))
    } else if (act === 'showtrip') {
      if (this.edit) {
        this.edit = null
        this.refresh()
      } else {
        this.frame()
        p.list(false)
        p.redraw()
      }
    } else return false
    return true
  }
}

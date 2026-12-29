import { Path, project, distance, hypot, min, max, abs, angle, clamp, level, PI } from './geo.js'
import {meiWay} from './meiyuan.js'
import {courtLinks}from './square.js'
import {bikeCost,dismount}from './cycling.js'
// A search index over the embedded road data. Sharing a rendered crossing
// does not imply an intersection. Edges join only at map nodes.
const code = (x, z) => x * 2 * 100000 + z * 2
class Frontier {
  constructor() {
    this.q = []
  }
  get count() {
    return this.q.length
  }
  push(v) {
    const q = this.q
    let i = q.length
    while (i) {
      let p = (i - 1) >> 1
      if (q[p].cost <= v.cost) break
      q[i] = q[p]
      i = p
    }
    q[i] = v
  }
  pop() {
    const q = this.q,
      v = q[0],
      u = q.pop()
    if (q.length) {
      let i = 0
      for (let k = 1; k < q.length; k = i * 2 + 1) {
        if (k + 1 < q.length && q[k + 1].cost < q[k].cost) k++
        if (q[k].cost >= u.cost) break
        q[i] = q[k]
        i = k
      }
      q[i] = u
    }
    return v
  }
}
export function reachable(r, walk) {
  // The closed pedestrian outlines here repeat the edges of staircases.
  // Use the adjacent stair centreline in both directions.
  if(walk&&(meiWay(r.sid)||r.sid>=1444795211&&r.sid<=1444795217||r.sid===1444795208))return false
  if(walk&&(r.bridge||r.rule&8192))return ![0,1,2,4,6,7,10,11,12].includes(r.bridge?.i??6)
  if(walk==='bike'&&r.k<8&&(r.cycle&3)&&!(r.cycle&4)&&!r.tube)return true
  return r.k < (walk ? 8 : 6) && !(r.rule & (walk ? 2 : 1))
}
// Route at a single intersection depends on the incoming way for turn bans.
// Keep across-street dead ends and gate nodes as legal goals, never shortcuts.
function allowed(u, r, end, walk) {
  if (!u.prev || distance(u.n, u.prev.n) < 0.01 || distance(u.n, end) < 0.01) return true
  if (u.n.gate & (walk ? 2 : 1)) return false
  if (walk || !u.n.limits) return true
  for (const [a, b, key] of u.n.limits) {
    if (a !== u.r.sid) continue
    if (key.startsWith('only_')) {
      if (r.sid !== b) return false
      continue
    }
    if (r.sid !== b) continue
    if (key === 'no_u_turn' && a === b) {
      if ((u.n.x - u.prev.n.x) * (end.x - u.n.x) + (u.n.z - u.prev.n.z) * (end.z - u.n.z) >= 0) continue
    }
    return false
  }
  return true
}
const motorWeight = [1, 1.026, 1.09, 1.17, 1.33, 1.94]
function weight(r, walk,rev=false) {
  if(walk==='bike')return bikeCost(r,rev)
  if (walk) return r.rule & 32 ? 1.32 : r.k === 0 ? 2.65 : r.k < 4 ? 1.21 : r.k < 6 ? 1.095 : 1
  return motorWeight[r.k] + (r.rule & 256 ? 0.88 : 0)
}
// OSM includes both the stair entrances and pedestrian traces on several
// bridges. A midspan trace is not an at-grade junction. Reproject onto
// the playable deck, retaining the on-land access nodes and modelled steps.
function footDecks(g) {
  const result = [...g.slowBridges]
  for (const [id, sid, raw] of g.data.walkways || []) {
    if(id!==0)continue
    const b = g.bridges[id],
      p = raw.map((t) => t * 0.5)
    const first = b.nearest(p[0], p[1]),
      last = b.nearest(p.at(-2), p.at(-1))
    const sign = Math.sign(first.off + last.off),
      off = sign * (b.w * 0.5 - 1.45)
    const reverse = first.s > last.s
    const a = reverse ? last : first,
      c = reverse ? first : last
    if (!sign || a.s > 35 || b.len - c.s > 35 || a.d > 95 || c.d > 95) continue
    const points = [],
      count = Math.ceil(b.len / 7)
    for (let i = 0; i <= count; i++) {
      const s = (i * b.len) / count
      if (sid === 1568044479 && Math.abs(s - b.accessS) < 3) continue
      const q = b.at(s, off)
      points.push(q)
    }
    if (sid === 1568044479)
      points.splice(
        points.findIndex((q) => q.s > b.accessS),
        0,
        b.stair.top,
      )
    if (reverse) points.reverse()
    const line = p.slice(0, 2)
    if (sid === 1568044478) line.push(p[2], p[3])
    for (const q of points) line.push(q.x, q.z)
    line.push(...p.slice(-2))
    result.push({ k: 7, f: 10, rule: 1025, cycle:9, sid, path: new Path(line), deck: b, name: b.name + '慢行道' })
  }
  return result
}
export class Navigator {
  constructor(g) {
    this.g = g
  }
  init() {
    const db = (this.db = new Map())
    function node(x, z) {
      const id = code(x, z)
      let n = db.get(id)
      if (!n) db.set(id, (n = { x, z, id, edges: [], gate: 0, limits: null, reach: 0 }))
      return n
    }
    let anchor = null
    const sidewalks = footDecks(this.g)
    this.court=[]
    for(const points of courtLinks){
      const r={k:6,f:0,sid:0,rule:129,cycle:4,name:'汉林广场',path:new Path(points),w:3}
      sidewalks.push(r)
      for(let i=2;i<points.length;i+=2){
        this.court.push({x:points[i-2],z:points[i-1],X:points[i],Z:points[i+1],r})
      }
    }
    for (const r of this.g.routes.concat(sidewalks)) {
      if (r.k >= 8) continue
      const p = r.path.p
      let a = node(p[0], p[1])
      if (r.bridge && !anchor) anchor = a
      for (let k = 2; k < p.length; k += 2) {
        const b = node(p[k], p[k + 1])
        if (a === b) continue
        let d = distance(a, b)
        a.edges.push({ n: b, r, d, rev: false })
        b.edges.push({ n: a, r, d, rev: true })
        a = b
      }
    }
    for (const [x, z, mask] of this.g.data.gates || []) {
      const n = db.get(code(x / 2, z / 2))
      if (n) n.gate |= mask
    }
    for (const [x, z, a, b, k] of this.g.data.turns || []) {
      const n = db.get(code(x / 2, z / 2))
      if (n && k) (n.limits ||= []).push([a, b, k])
    }
    // Mark which endpoints can reach or leave the main graph. This avoids
    // snapping exclusively to a disconnected courtyard or an isolated trail.
    if (anchor)
      for (const bit of [1, 2, 4]) {
        const walk = bit === 4
        const origin = walk
          ? [...db.values()].find(
              (v) =>
                !(v.gate & 2) &&
                v.edges.length >= 3 &&
                v.edges.some((e) => e.r.name === '珞狮路' && reachable(e.r, true)),
            )
          : anchor
        if (!origin) continue
        const stack = [origin]
        origin.reach |= bit
        while (stack.length) {
          const cur = stack.pop()
          if (cur.gate & (walk ? 2 : 1)) continue
          for (const { n, r, rev } of cur.edges) {
            if (n.reach & bit || !reachable(r, walk) || (!walk && r.f & 1 && rev === (bit === 1))) continue
            n.reach |= bit
            stack.push(n)
          }
        }
      }
  }
  snap(x, z, walk, skip = null, tail = false, height=null) {
    if (!this.db) this.init()
    let choices = [],
      seen = new Set(),
      main = 0
    for (const radius of [62, 186, 490, 1080, 2250]) {
      const candidates=this.g.rg.query(x,z,radius)
      if(walk&&abs(x-6000)<radius+88&&abs(z-1600)<radius+88)candidates.push(...this.court)
      for (const a of candidates) {
        const r = a.r
        if (seen.has(a) || skip?.has(r) || !reachable(r, walk) || r.f & 8) continue
        const q = project(x, z, a.x, a.z, a.X, a.Z)
        if (q.d > radius || (this.g.wet(q.x, q.z) && !(r.f & 18))) continue
        if (walk&&r.profile&&r.k>=6){
          const s=a.start+q.v*a.l
          const floor=q.d<3.2&&height!=null?height:level(q.x,q.z)+.16
          if(abs(r.roadY(s,q.x,q.z)-floor)>1.24)continue
        }
        seen.add(a)
        const n1 = this.db.get(code(a.x, a.z)),
          n2 = this.db.get(code(a.X, a.Z))
        const connected = walk ? !!((n1.reach | n2.reach) & 4) : tail ? !!(n1.reach & 1) : !!(n2.reach & 2)
        if (connected) main++
        // At-grade arrivals are more useful than stopping on an overpass.
        const d =
          q.d +
          (walk && r.k === 0 ? 52 : !walk && r.k === 0 ? 11 : 0) +
          (r.rule & 12 ? 102 : r.rule & 512 ? 9 : 0) +
          (r.f & 4 ? 5 : 0)
        choices.push({ q, a, d, connected })
      }
      if (main >= 4 || (main > 0 && choices.length >= 9)) break
    }
    choices.sort((a, b) => a.d - b.d)
    const top = choices.slice(0, 16)
    for (const q of choices.filter((c) => c.connected).slice(0, 8)) if (!top.includes(q)) top.push(q)
    return top
  }
  find(a, b, walk = false, skip = null) {
    if (!this.db) this.init()
    a = walk ? a.dest || a : a.access || a.dest || a
    b = walk ? b.dest || b : b.access || b.dest || b
    const starts = this.snap(a.x, a.z, walk, skip, false,a.y),
      ends = this.snap(b.x, b.z, walk, skip, true,b.y)
    if (!starts.length || !ends.length) return null
    const q = new Frontier(),
      best = new Map(),
      targets = new Map()
    const add = (n, v, prev, r, rev) => {
      const token = !walk && n.limits ? n.id + '/' + r.sid : n.id
      if (best.has(token) && best.get(token).v <= v) return
      const item = { n, v, prev, r, rev, cost: v + distance(n, b), token }
      best.set(token, item)
      q.push(item)
    }
    const point = (s, key, tail = false) => {
      const { q: p, a: seg } = s,
        rev = key === 0
      const x = rev ? seg.x : seg.X,
        z = rev ? seg.z : seg.Z
      if (!walk && seg.r.f & 1 && rev !== tail && hypot(p.x - x, p.z - z) > 0.025) return null
      return this.db.get(code(x, z))
    }
    const approach = walk==='bike'?9.4:walk ? 4.5 : 7.5
    for (const s of starts)
      for (const i of [0, 1]) {
        const n = point(s, i)
        if (n)
          add(
            n,
            distance(n, s.q) * weight(s.a.r, walk, i===0) + s.d * approach,
            { n: s.q, r: s.a.r, prev: null },
            s.a.r, i===0,
          )
      }
    let winner,
      low = Infinity
    for (const e of ends) {
      for (const i of [0, 1]) {
        const n = point(e, i, true)
        if (!n) continue
        let v = e.d * approach + distance(e.q, n) * weight(e.a.r, walk,i===1)
        let list = targets.get(n.id)
        if (!list) targets.set(n.id, (list = []))
        list.push({ v, e, rev:i===1 })
      }
      for (let s of starts) {
        if (e.a !== s.a || (!walk && s.a.r.f & 1 && s.q.v > e.q.v)) continue
        let v = s.d * approach + distance(s.q, e.q) * weight(e.a.r, walk, s.q.v>e.q.v) + e.d * approach
        if (v < low && distance(s.q, e.q) > 0.08) {
          low = v
          winner = { n: e.q, r: s.a.r, rev:s.q.v>e.q.v, prev: { n: s.q, r: s.a.r, prev: null } }
        }
      }
    }
    while (q.count) {
      const u = q.pop()
      if (u.cost > low) break
      if (best.get(u.token) !== u) continue
      const goals = targets.get(u.n.id)
      if (goals)
        for (const t of goals) {
          if (u.v + t.v >= low || !allowed(u, t.e.a.r, t.e.q, walk)) continue
          if (u.prev && !u.prev.prev && distance(u.prev.n, t.e.q) < 0.1) continue
          low = u.v + t.v
          winner = { n: t.e.q, r: t.e.a.r, rev:t.rev, prev: u }
        }
      for (const k of u.n.edges) {
        const { n, r, d, rev } = k
        if (skip?.has(r) || !reachable(r, walk) || (!walk && rev && r.f & 1) || !allowed(u, r, n, walk))
          continue
        let extra = 0
        if (!walk && u.prev && !(r.f & 8) && !(u.r.f & 8)) {
          const dx = u.n.x - u.prev.n.x,
            dz = u.n.z - u.prev.n.z
          const alignment = (dx * (n.x - u.n.x) + dz * (n.z - u.n.z)) / (hypot(dx, dz) * d || 1)
          if (alignment < -0.63) extra = 145
          else if (alignment < 0.25) extra = 13
          if (r.k === 5 && u.r.k < 5) extra += 275
          if (r.rule & 256 && !(u.r.rule & 256)) extra += 45
        }
        add(n, u.v + d * weight(r, walk,rev) + extra, u, r,rev)
      }
    }
    if (!winner) return null
    const steps = []
    for (let w = winner; w; w = w.prev) {
      if (steps.length && distance(steps.at(-1).n, w.n) < 0.04) {
        // A target exactly on a junction inherits the edge used to enter it.
        steps.at(-1).r = w.r
        if(walk==='bike')steps.at(-1).push=dismount(w.r,w.rev)
        continue
      }
      steps.push(walk==='bike'?{n:w.n,r:w.r,push:dismount(w.r,w.rev)}:{ n: w.n, r: w.r })
    }
    steps.reverse()
    if (steps.length < 2) return null
    const path = new Path(steps.flatMap((t) => [t.n.x, t.n.z]))
    const start = steps[0].n,
      finish = steps.at(-1).n
    const bike=walk==='bike'
    let push=0,track=0
    if(bike)for(let i=1;i<steps.length;i++){
      const ds=path.ds[i]-path.ds[i-1]
      if(steps[i].push)push+=ds
      else if(steps[i].r.cycle&1)track+=ds
    }
    return {
      path,
      steps,
      walk:!!walk,
      bike,push,track,
      len: path.len,
      start,
      finish,
      fromGap: distance(a, start),
      toGap: distance(b, finish),
    }
  }
}
export function track(path, x, z) {
  let a = path.nearest(x, z)
  let v = path.at(a.s + min(25, max(3, a.d)))
  return { near: a.d, remain: path.len - a.s, point: v, dir: angle(v.x - x, v.z - z) }
}

// Hints are derived from bends in the playable network. Junctions may be made
// of several very short OSM segments, so sample a road-width on both sides
// and issue only one prompt per corner.
function prepareTurns(route) {
  const { steps, path, walk } = route,
    marks = []
  const reach = walk ? 7 : 18,
    sep = walk ? 10 : 32
  for (let i = 1; i < steps.length - 1; i++) {
    const s = path.ds[i],
      n = steps[i].n
    const prev = path.at(s - reach),
      next = path.at(s + reach)
    const a = angle(n.x - prev.x, n.z - prev.z),
      b = angle(next.x - n.x, next.z - n.z)
    const d = Math.atan2(Math.sin(b - a), Math.cos(b - a))
    let v = abs(d)
    if (v < 0.58 || path.len - s < 2.3 || s < 1.3) continue
    let r = steps[i + 1].r,
      name = r.name || ''
    for (let j = i + 2; !name && j < steps.length && path.ds[j] - s < 54; j++) name = steps[j].r.name || ''
    const mark = { s, d, v, name }
    let last = marks.at(-1)
    if (last && s - last.s < sep && d * last.d > 0) {
      if (v > last.v) marks[marks.length - 1] = mark
    } else marks.push(mark)
  }
  return marks
}
export function guide(route, p, dest) {
  const heading = p.mode === 0 ? p.focus : p.yaw
  const direction = (q) => angle(q.x - p.x, q.z - p.z) - heading
  if (!route) return { angle: direction(dest), hint: '目标方向', remain: distance(dest, p) }
  const { path, finish, walk } = route
  if (!route.turns) route.turns = prepareTurns(route)
  const loc = path.nearest(p.x, p.z),
    left = path.len - loc.s
  const near = loc.d,
    remain = left + near + distance(finish, dest)
  let q = path.at(loc.s + min(46, max(walk ? 6 : 20, near * 0.54)))
  if (left < (walk ? 8 : 18) && distance(p, dest) < near + distance(finish, dest) + 23) {
    return {
      angle: direction(dest),
      hint: route.bike?'即将抵达':walk ? '步行到终点' : distance(finish, dest) > 38 ? '停车后步行' : '即将到达',
      remain: distance(dest, p),
      near,
    }
  }
  if (near > (walk ? 16 : 27))
    return { angle: direction(q), hint: loc.s < 3 ? '前往路线起点' : '回到标记路线', remain, near }
  const turn = route.turns.find((a) => a.s > loc.s + 1.2)
  const dist = turn ? turn.s - loc.s : Infinity
  if (turn && dist < (walk ? 170 : 490)) {
    const action = turn.v > 2.54 ? '掉头' : turn.d > 0 ? '右转' : '左转'
    const cue = dist > (walk ? 5.5 : 16) ? Math.round(dist / 5) * 5 + ' m 后' : '前方'
    const road = turn.name && turn.name.length <= 10 ? ' · ' + turn.name : ''
    if (dist < (walk ? 10 : 27)) q = path.at(turn.s + (walk ? 12 : 32))
    return { angle: direction(q), hint: cue + action + road, remain, near }
  }
  return {
    angle: direction(q),
    hint: Math.cos(direction(q)) < -0.56 ? '调整方向' : p.bike?.push?'下车推行':route.bike?'沿路线骑行':'沿路线前行',
    remain,
    near,
  }
}

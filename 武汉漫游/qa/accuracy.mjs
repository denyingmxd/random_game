// Independent from the in-browser planner UI. The optional JSON trace is
// consumed by tools/audit_alignment.py against the original PBF.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { loadWorld } from '../tools/world.mjs'
import { Geo, distance } from '../src/geo.js'
import { Directory } from '../src/directory.js'
import { destinations } from '../src/journeys.js'
import { Navigator } from '../src/navigation.js'
import { Pilot, landing } from '../src/pilot.js'
import { roadTrip } from '../src/roadtrip.js'
const data = loadWorld(),
  g = new Geo(data),
  nav = new Navigator(g),
  pilot = new Pilot(g),
  sites = destinations(g),
  dir = new Directory(g, sites)
const fetchPlace = (s) => {
  const a = dir.search(s)[0]
  assert.ok(a, s)
  return dir.resolve(a)
}
const start = fetchPlace('武大'),
  end = fetchPlace('黄鹤楼'),
  lake = fetchPlace('武昌南湖')
assert.equal(start.name, '武汉大学牌坊')
assert.equal(lake.name, '南湖湖畔')
for (const [q, k] of [
  ['南湖花园', '南湖街道(南湖花园片区)'],
  ['南湖东站', '南湖东站'],
  ['南湖绿道', '南湖绿道'],
  ['民大双子塔', '中南民族大学图书馆'],
  ['武理南湖图书馆', '武汉理工大学南湖校区图书馆'],
  ['南湖大道', '南湖大道'],
  ['武大老牌坊', '武汉大学老牌坊'],
]) {
  assert.equal(fetchPlace(q).name, k, q)
}
function walk(r) {
  assert.ok(r)
  let a = r.path.at(0)
  pilot.reset(0, landing(g, a.x, a.z, a.yaw))
  for (let d = 0.58; d < r.len; d += 0.58) {
    const q = r.path.at(d)
    const moved = pilot.slide(q.x - pilot.x, q.z - pilot.z)
    assert.ok(moved && distance(q, pilot) < 0.55, 'walk blocked at ' + [d, q.x, q.z].map(Math.round))
  }
  return +r.len.toFixed(1)
}
const routes = []
for (const [a, b] of [
  ['武大', '黄鹤楼'],
  ['黄鹤楼', '武大'],
  ['黄鹤楼', '晴川阁'],
  ['晴川阁', '黄鹤楼'],
  ['晴川阁', '古琴台'],
  ['汉口站', '江汉关'],
  ['武大', '南湖'],
  ['南湖花园', '幸福湾'],
  ['南湖', '南湖东岸'],
]) {
  const p = fetchPlace(a),
    q = fetchPlace(b),
    r = roadTrip(g, nav, p, q)
  assert.ok(r, a + ' -> ' + b)
  const f = r.at(r.len),
    tail = distance(f, q.dest) > 30 ? nav.find(f, q, true) : null
  routes.push({
    from: a,
    to: b,
    car: +r.len.toFixed(1),
    tail: tail ? walk(tail) : 0,
    walk: walk(nav.find(p, q, true)),
  })
}
console.log('Game paths in metres', JSON.stringify(routes))
const trip = roadTrip(g, nav, start, end),
  it = trip.itinerary,
  path = trip.path
function tally(items, f) {
  let o = {}
  for (const q of items) {
    let t = f(q)
    o[t] = (o[t] || 0) + 1
  }
  return o
}
const membership = (b) =>
  b.cx >= path.box.x - 150 &&
  b.cx <= path.box.X + 150 &&
  b.cz >= path.box.z - 150 &&
  b.cz <= path.box.Z + 150 &&
  path.nearest(b.cx, b.cz).d <= 150
const buildings = g.build.filter(membership)
console.log(
  'All rendered footprint sources',
  tally(g.build, (v) => v.sourceType),
  'height methods',
  tally(g.build, (v) => v.heightType),
)
console.log(
  'Within 150 m of the game drive, by bounding-box centre',
  buildings.length,
  tally(buildings, (v) => v.sourceType),
  tally(buildings, (v) => v.heightType),
  'architectural details',
  buildings.filter((v) => v.site).length,
)
console.log(
  'Directory excluding the two scene-only boarding points',
  dir.all.length,
  tally(dir.all, (v) => v.cat),
)
console.log(
  'Subway and exits',
  tally(
    dir.all.filter((v) => v.cat === '地铁'),
    (v) => v.kind,
  ),
)
const L = data.lakes.find((v) => v[1] === '南湖')
const ring = data.water[L[0]][0],
  xs = ring.filter((q, i) => i % 2 === 0),
  zs = ring.filter((q, i) => i % 2 === 1)
console.log(
  'Nanhu coordinates in game grid',
  [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)],
  'area m²',
  L[4],
)
assert.ok(Math.max(...zs) < g.bounds[3])
assert.equal(g.waterName(6093, 7380), '南湖')
const trace = { stamp: data.stamp, projection: data.projection, points: [], centres: [], drive: trip.len }
let inferred = 0,
  unknown = 0
for (let i = 1; i < it.steps.length; i++) {
  const n = it.steps[i],
    p = it.steps[i - 1].n,
    len = distance(n.n, p)
  if (n.r.rule & 128) inferred += len
  if (!n.r.sid) unknown += len
  trace.centres.push([n.r.sid, p.x, p.z, n.n.x, n.n.z])
}
for (let s = 0; s <= trip.len; s += 5) {
  const q = trip.at(s)
  trace.points.push([q.x, q.z])
}
console.log(
  'Link count',
  it.steps.length - 1,
  'centreline metres',
  it.len.toFixed(1),
  'inferred name metres',
  inferred.toFixed(1),
  'no way id metres',
  unknown.toFixed(1),
)
assert.ok(unknown < 1)
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(trace))
if (process.argv[3]) {
  const v1 = JSON.parse(gunzipSync(fs.readFileSync(process.argv[3])))
  const old = []
  for (let i = 0; i < v1.blocks.length; i++) {
    const p = v1.blocks[i].slice(2),
      x = p.filter((a, i) => i % 2 === 0),
      z = p.filter((a, i) => i % 2 === 1)
    const b = { cx: (Math.min(...x) + Math.max(...x)) * 0.25, cz: (Math.min(...z) + Math.max(...z)) * 0.25 }
    if (membership(b)) old.push(i < v1.native ? 'osm' : 'filler')
  }
  console.log(
    'Old raw footprints in same corridor before any in-game exclusions',
    old.length,
    tally(old, (v) => v),
  )
}

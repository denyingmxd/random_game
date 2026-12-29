// No browser or installed npm dependencies are required for these model tests.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { loadWorld } from '../tools/world.mjs'
import { Geo, Path, level, distance } from '../src/geo.js'
import { Pilot, lane, safeWater } from '../src/pilot.js'
import { Navigator, guide } from '../src/navigation.js'
import { roadTrip, busTrips } from '../src/roadtrip.js'
import { destinations, journeys, driveBridge } from '../src/journeys.js'
const data = loadWorld()
assert.equal(data.schema, 3)
assert.match(data.credit, /ODbL/)
assert.deepEqual(data.bounds, [-11800, -16200, 17100, 10900])
assert.ok(
  data.native > 20000 &&
    data.native === data.blocks.length &&
    data.fabric.blocks.length > 115000 &&
    data.roads.length > 25000,
)
assert.equal(data.bridges.length, 13)
assert.equal(new Set(data.bridges.map((r) => r.name)).size, 13)
for (let [k, id, w, f, ...a] of data.roads) {
  assert.ok(k >= 0 && k <= 8 && id >= 0 && id < data.names.length && w > 0)
  assert.ok(a.length >= 4 && a.length % 2 === 0 && a.every(Number.isFinite))
  if (f & 16) assert.ok(data.bridges[f >> 6])
}
const buf = gunzipSync(fs.readFileSync(new URL('../assets/trees.bin.gz', import.meta.url)))
let offset = 4,
  plants = 0
for (let j = 0; j < buf.readUInt32LE(0); j++) {
  const n = buf.readUInt32LE(offset + 4)
  plants += n
  offset += 8 + n * 4
}
assert.equal(offset, buf.byteLength)
assert.ok(plants > 900000)
const g = new Geo(data),
  nav = new Navigator(g),
  sites = destinations(g),
  u = new Pilot(g)
assert.ok(g.parking.length>=600 && g.bays.length>=20)
for(const v of g.bays.filter(v=>v.parked)){
  assert.ok(!g.wet(v.x,v.z))
  assert.ok(g.collision(v.x,v.z,.04,v.y))
}
assert.equal(g.build.find(b=>b.osm===208901628)?.h,93.95)
const tours = journeys(g).concat(busTrips(g, nav, sites))
assert.equal(g.ports.length, 15)
assert.ok(tours.length >= 30)
assert.ok(tours.some(t=>t.name==='凌波门看日出'))
{
  const boat = new Pilot(g)
  for (const site of sites) {
    boat.reset(site.mode, site.dest)
    boat.change(2)
    const eye = boat.camera()[0]
    assert.ok(safeWater(g, boat.x, boat.z), 'boarding from ' + site.name)
    assert.ok(g.wet(eye.x, eye.z), 'camera clear of the bank at ' + site.name)
    boat.change(0)
    assert.ok(!g.surface(boat.x, boat.z, boat.bridge, boat.y).wet, 'ashore at ' + site.name)
  }
  const lake = sites.find((v) => v.name === '南湖湖畔')
  boat.reset(lake.mode, lake.dest)
  boat.change(2)
  const camera = boat.camera()[0]
  assert.equal(g.waterName(boat.x, boat.z), '南湖')
  assert.ok(g.wet(camera.x, camera.z), 'the view from the boat should clear the railing')
  assert.ok(g.shore(camera.x, camera.z) > 1)
  boat.change(0)
  assert.ok(!g.wet(boat.x, boat.z) && distance(boat, lake.dest) < 60)
  assert.equal(Math.round(tours.find((t) => t.name === '南湖泛舟').len), 6236)
}
assert.ok(sites.length >= 60)
assert.equal(new Set(sites.map((q) => q.name)).size, sites.length)
assert.equal(g.region(676, 324), '武昌')
assert.equal(g.region(-3919, -7926), '汉口')
assert.equal(g.region(-1431, -889), '汉阳')
assert.ok(g.wet(-454, -596) && g.wet(-2744, -1638) && g.wet(9100, -881))
const idle = { forward: 0, side: 0, lx: 0, ly: 0, rise: 0, brake: false, shift: false }
const forward = { ...idle, forward: 1, shift: true }
const good = (q) => [q.x, q.y, q.z].every(Number.isFinite)
for (let p of sites) {
  assert.ok(good(p.dest) && g.inside(p.dest.x, p.dest.z), p.name)
  u.reset(p.mode, p.dest)
  for (let i of [0, 1, 3, 4, 2, 0]) {
    u.change(i)
    assert.ok(good(u), p.name)
    if (i === 2) assert.ok(g.wet(u.x, u.z), p.name + ' water')
    for (let view of [0, 1, 2]) {
      u.view = view
      const [a, b, fov] = u.camera()
      assert.ok(good(a) && good(b) && fov > 9 && fov < 130, p.name)
    }
  }
}
// With no steering input, follow each boulevard through moderate bends.
const streets = [
  '沿江大道',
  '中山大道',
  '武珞路',
  '解放大道',
  '洪山路',
  '徐东大街',
  '珞喻路',
  '汉阳大道',
  '东湖路',
  '建设大道',
  '友谊大道',
  '和平大道',
  '临江大道',
  '珞狮路',
  '雄楚大道',
]
const car = new Pilot(g)
car.assist = true
const normal = { ...idle, forward: 1 }
for (const name of streets) {
  const r = g.routes.filter((r) => r.name === name && r.k < 5).sort((a, b) => b.path.len - a.path.len)[0]
  assert.ok(r, name)
  const q = r.path.at(2, lane(r, 1))
  car.reset(1, { ...q, y: level(q.x, q.z) + 0.2 })
  let metres = 0
  for (let i = 0; i < 2800; i++) {
    car.update(1 / 75, normal)
    metres += car.speed / 75
    assert.ok(car.road, name + ' left road on step ' + i)
  }
  assert.ok(metres > 900, name + ' covered ' + metres)
}
let crossings = 0
for (let b of g.bridges) {
  assert.ok(b.len > 400 && b.h > 5 && b.focus > 0 && b.focus < b.len)
  for (let d of [1, -1]) {
    const ride = driveBridge(g, b.i, d)
    u.reset(1, ride.at(0))
    const start = ride.at(0)
    let left = b.len,
      k = 0
    while (left > 1 && k++ < 12000) {
      u.update(1 / 75, forward)
      const q = b.nearest(u.x, u.z)
      left = d === 1 ? b.len - q.s : q.s
    }
    assert.ok(left < 1.01 && distance(u, start) > b.len * 0.55, b.name + ' crossing ' + d)
    crossings++
  }
}
for (const path of tours) {
  assert.ok(path.len > 10 && Number.isFinite(path.len), path.name)
  u.route(path)
  u.rate = 4
  u.seek(0.42)
  assert.ok(distance(u, path.at(path.len * 0.42)) < 0.04)
  const pos = u.progress
  u.parked = true
  u.update(0.01, idle)
  assert.equal(u.progress, pos)
  u.parked = false
  u.seek(0.97)
  for (let i = 0; i < 12000 && u.tour; i++) u.update(1 / 60, idle)
  assert.ok(!u.tour, path.name)
  assert.ok(distance(path.at(path.len), u) < 0.14, path.name)
  if (path.mode === 2)
    for (let s = 0; s < path.len; s += 8) {
      const q = path.at(s)
      assert.ok(g.wet(q.x, q.z) && g.shore(q.x, q.z, 12) > 7, path.name + ' navigation')
    }
  u.route(path)
  u.update(0.01, forward)
  assert.ok(!u.tour && !u.coach && !u.liner, 'takeover ' + path.name)
}
for (let [a, b] of [
  [0, 18],
  [18, 31],
  [31, 0],
  [20, 2],
  [38, 12],
  [15, 30],
  [16, 30],
  [0, 1],
  [25, 4],
  [0, 9],
]) {
  let p = sites[a].dest,
    v = sites[b],
    q = nav.find(p, v.dest, false)
  assert.ok(q && q.len > 1, 'car route ' + a + ' to ' + b)
  const info = guide(q, { ...q.start, mode: 1, yaw: 0 }, v.dest)
  assert.ok(info.remain > 0 && Number.isFinite(info.angle) && info.hint.length)
  const trip = roadTrip(g, nav, p, v)
  assert.ok(trip && trip.len > 20, 'automatic trip ' + a + ' to ' + b)
}
const path = new Path([0, 0, 0, -100, 100, -100])
const sample = {
  path,
  finish: { x: 100, z: -100 },
  steps: [0, 100, 200].map((s) => ({ n: path.at(s), r: { name: '例路' } })),
}
assert.match(guide(sample, { x: 0, z: -48, yaw: 0, mode: 1 }, sample.finish).hint, /右转/)
console.log(
  'OK',
  JSON.stringify({
    stamp: data.stamp,
    assisted: streets.length,
    streets: g.routes.length,
    buildings: g.build.length,
    plants,
    ports: g.ports.length,
    crossings,
    tours: tours.length,
    landings: sites.length,
  }),
)

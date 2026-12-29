// Run with npm test (Node 20+ and npm install). No browser, network, WebGL,
// mouse capture, display or operating-system input is used by these tests.
import assert from 'node:assert/strict'
import Module, { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Space, distance, aimAt, delta, clamp } from '../src/space.js'
import { Sim } from '../src/sim.js'
import { Circuit } from '../src/circuit.js'
import { Tour } from '../src/tour.js'
import { checkJobs } from './jobs.mjs'
import { checkStreets } from './streets.mjs'
import { checkSafeStart } from './sim-test.mjs'
import { checkEndless } from './sim-endless.mjs'
import { campaign, sightline } from './sim-play.mjs'

// Normal installations resolve three from the local node_modules. Also support
// an external npm cache without changing the packaged game or the user's PATH.
if (process.env.NODE_PATH && Module.registerHooks) {
  const req = createRequire(import.meta.url)
  const base = dirname(dirname(req.resolve('three')))
  Module.registerHooks({
    resolve(specifier, ctx, next) {
      const file =
        specifier === 'three'
          ? 'build/three.module.js'
          : specifier.startsWith('three/addons/')
            ? 'examples/jsm/' + specifier.slice('three/addons/'.length)
            : null
      if (!file) return next(specifier, ctx)
      return { shortCircuit: true, url: pathToFileURL(join(base, file)).href }
    },
  })
}
const { T, tex, loadTextures } = await import('../src/kit.js')
const { City } = await import('../src/city.js')
const { Drone } = await import('../src/machines.js')
function blankCanvas() {
  const canvas = {}
  const gradient = () => ({ addColorStop() {} })
  const noop = () => {}
  const context = new Proxy(
    { canvas, createLinearGradient: gradient, createRadialGradient: gradient },
    {
      get(obj, key) {
        return obj[key] ?? noop
      },
    }
  )
  canvas.getContext = () => context
  return canvas
}
async function loadCity(mapId) {
  const old = globalThis.document
  try {
    globalThis.document = {
      createElement(tag) {
        assert.equal(tag, 'canvas')
        return blankCanvas()
      },
    }
    for (const name of ['ads', 'flats', 'office', 'shop', 'asphalt', 'clouds', 'banyan']) {
      tex[name] = new T.Texture({ width: 1024, height: 1024 })
    }
    if (!tex.halo) await loadTextures({})
    const scene = new T.Scene(),
      space = new Space(mapId)
    const root = new T.Group()
    scene.add(root)
    const World = mapId === 'campus' ? (await import('../src/campus.js')).Campus : City
    const city = new World(root, space)
    const { Services } = await import('../src/services.js')
    const services = new Services(root, space)
    services.update(0.06)

    const { home } = space.profile
    city.update(0.06, new T.Vector3(home.x, 2, home.z))
    scene.updateMatrixWorld(true)
    assert(space.walls.length > 100)
    let triangles = 0,
      meshes = 0
    scene.traverse((obj) => {
      const geo = obj.geometry
      if (!geo?.attributes?.position) return
      meshes++
      if (obj.isMesh) triangles += (geo.index?.count ?? geo.attributes.position.count) / 3
      assert(obj.matrixWorld.elements.every(Number.isFinite))
      assert(geo.attributes.position.array.every(Number.isFinite))
    })
    const categories = Object.fromEntries(
      [...new Set(space.walls.map((b) => b.kind))].map((k) => [
        k,
        space.walls.filter((b) => b.kind === k).length,
      ])
    )
    console.log(
      'Geometry',
      mapId,
      JSON.stringify({ meshes, triangles, obstacles: space.walls.length, categories })
    )
    for (const b of space.walls) {
      assert([b.x, b.z, b.c, b.s, b.h, b.w, b.d, b.rad].every(Number.isFinite))
      assert(b.w > 0 && b.d > 0 && b.h > b.base)
    }
    assert(space.free(home.x, home.z, 0.4))
    // The camera is independent of the event listeners in Controls.
    // It only needs Three.js and the same collision geometry as the game.
    const { Camera } = await import('../src/input.js')
    return { space, Camera }
  } finally {
    if (old === undefined) delete globalThis.document
    else globalThis.document = old
  }
}

function advance(sim, count, input) {
  for (let i = 0; i < count; i++) {
    sim.step(1 / 60, typeof input === 'function' ? input(i) : input)
    sim.events.length = 0
  }
}
function cameraAim(sim, enemy, y, first, zoom, crouch, Camera) {
  const space = sim.space
  const p = sim.p
  p.aim = zoom
  p.crouch = crouch
  const playerCamera = new T.PerspectiveCamera(63, 16 / 9, 0.04, 400)
  const input = { yaw: aimAt(p, enemy), pitch: 0 }
  const game = {
    sim,
    space,
    input,
    settings: { first, shake: true },
    r: { camera: playerCamera },
    t: sim.time,
  }
  const camera = new Camera(game)
  for (let n = 0; n < 24; n++) {
    camera.tick(1 / 60)
    const eye = playerCamera.position
    input.yaw = aimAt(eye, enemy)
    input.pitch = clamp(Math.atan2(y - eye.y, distance(eye, enemy)), -1.36, 1.43)
  }
  const cmd = { ...input, aim: !!zoom, crouch }
  camera.apply(cmd, 1 / 60)
  assert.equal(sim.trace(cmd.origin, cmd.dir, 200).target, enemy)
  sim.weapon(1 / 60, cmd)
  assert.equal(sim.aimTarget, enemy)
  assert.equal(p.first, first)
}
function checkBoss(space, Camera) {
  // Test the actual command drone's model bounds, excluding glow sprites.
  // Rays at both its roof and its undercarriage should land from either view.
  const sim = new Sim(space, 1)
  const target = sim.targets[3]
  const pos = sim.nav.place(target.x, target.z - 18, 1.25, 1.85, target)
  Object.assign(sim.p, pos)
  sim.beginStage(3)
  const e = sim.boss
  assert(e && !e.dead)
  if (e.type === 5) {
    assert(e.ground && e.height > 4)
    for (const y of [e.feet + 0.25, e.feet + e.weak[1], e.feet + e.height - 0.12]) {
      for (const first of [false, true])
        for (const zoom of [0, 1])
          for (const crouch of [false, true]) cameraAim(sim, e, y, first, zoom, crouch, Camera)
    }
    console.log('Ground boss head, core and feet passed')
    return
  }
  const model = new Drone(new T.Scene(), e.type)
  const box = new T.Box3()
  for (let i = 0; i < 18; i++) {
    model.update({ ...e, stun: i > 8 ? 1 : 0 }, 1 / 60, i * 0.16)
    model.root.updateMatrixWorld(true)
    model.root.traverse((obj) => {
      if (obj.isMesh && !obj.isInstancedMesh) box.expandByObject(obj, true)
    })
  }
  assert(box.max.y > e.y && box.min.y < e.y)
  for (const y of [box.min.y, e.y, box.max.y]) {
    for (const first of [false, true]) {
      for (const zoom of [0, 1]) {
        for (const crouch of [false, true]) cameraAim(sim, e, y, first, zoom, crouch, Camera)
      }
    }
  }
  // Walk directly below the command drone. It must fly back into view.
  Object.assign(sim.p, { x: e.x, z: e.z })
  advance(sim, 118, {})
  assert(distance(e, sim.p) > 6)
  assert(sightline(sim, e, 0) || sightline(sim, e, 1))
  console.log('Complete boss height and close-range recovery passed')
}
function checkVehicle(space) {
  const sim = new Sim(space, 1, true)
  for (const [i, car] of sim.cars.entries()) {
    assert(space.free(car.x, car.z, 0.96, car))
    assert.equal(car.x, space.profile.cars[i].x, 'Relocated car ' + i)
    assert.equal(car.z, space.profile.cars[i].z, 'Relocated car ' + i)
  }
  advance(sim, 60, { right: 1 })
  assert(sim.nearCar === sim.cars[0])
  sim.step(1 / 60, { enter: true })
  assert(sim.car === sim.cars[0])
  advance(sim, 170, { forward: 1 })
  assert(sim.car.speed > 12)
  assert(sim.car.x > 28)
  sim.step(1 / 60, { jump: true })
  advance(sim, 100, { forward: -1 })
  advance(sim, 120, {})
  sim.step(1 / 60, { enter: true })
  assert(!sim.car)
  assert(space.free(sim.p.x, sim.p.z, 0.3))
  assert(!sim.enemies.length)
  console.log('Free drive, brake and exit on the final city geometry passed')
}
// Steer through the entire course with normal game controls. Listen for
// crashes against the actual terrain instead of teleporting between gates.
function driveCourse(space, cornerSpeed, limit, medal) {
  const sim = new Sim(space, 1, true)
  const circuit = new Circuit(sim)
  assert(!circuit.toggle())
  advance(sim, 61, { right: 1 })
  sim.step(1 / 60, { enter: true })
  const car = sim.car
  assert(car && circuit.toggle())
  assert(circuit.running && !circuit.started && sim.racing)
  for (const gate of circuit.points) {
    assert(space.roadAt(gate.x, gate.z))
    assert(space.free(gate.x, gate.z, 1.15, car))
  }
  for (let tick = 0; tick < 60 * 150 && circuit.running; tick++) {
    const gate = circuit.target
    const corner = gate.turn === 'left' || gate.turn === 'right'
    const angle = delta(aimAt(car, gate), car.yaw)
    const gap = Math.max(0, distance(car, gate) - circuit.radius - 1.5)
    const brake = Math.sqrt(33 * gap + cornerSpeed ** 2)
    const speed = Math.min(limit, corner ? brake : limit, Math.abs(angle) > 0.3 ? cornerSpeed : limit)
    sim.step(1 / 60, {
      forward: car.speed > speed + 0.2 ? -1 : car.speed < speed ? 1 : 0,
      right: clamp(angle * 2.7, -1, 1),
    })
    circuit.step(1 / 60)
    assert(!sim.events.some((e) => e.type === 'crash'), 'Crash near ' + gate.name)
    if (!circuit.started && !circuit.finished) assert.equal(circuit.time, 0)
    sim.events.length = 0
  }
  assert(circuit.finished && !circuit.running && !circuit.target && !sim.racing)
  assert.equal(circuit.index, circuit.points.length - 1)
  assert.equal(circuit.splits.length, circuit.points.length)
  assert(circuit.splits.every((t, i, s) => (i === 0 ? t === 0 : t > s[i - 1])))
  assert.equal(circuit.medal, medal)
  const result = circuit.time
  advance(sim, 95, (i) => ({ jump: i % 24 === 0 }))
  circuit.step(95 / 60)
  assert.equal(circuit.time, result)
  sim.step(1 / 60, { enter: true })
  circuit.step(1 / 60)
  assert(!sim.car && !circuit.finished && !circuit.running)
  console.log(space.mapId, medal, result.toFixed(2) + 's')
}

function checkStops(space) {
  const sim = new Sim(space, 1, true)
  const [from, to] = sim.stops
  walk(sim, from)
  sim.step(0.084, { enter: true })
  assert(sim.nearStop === to && distance(sim.p, to) < 4)
  assert(space.free(sim.p.x, sim.p.z, 0.34))
  sim.step(0.033, { enter: true })
  assert(sim.nearStop === from && distance(sim.p, from) < 4)
  assert(space.free(sim.p.x, sim.p.z, 0.34))
  assert.equal(sim.events.filter((e) => e.type === 'travel').length, 2)
  console.log('Two-way shuttle stops passed')
}
function walk(sim, stop, threshold = 0.75) {
  const p = sim.p
  const maxFrames = Math.ceil(30 * (12 + distance(p, stop) / 3))
  let line = sim.nav.directions(p, stop),
    joint = 1,
    slow = 0,
    n = 0
  while (distance(p, stop) > threshold && n++ < maxFrames) {
    if (slow > 9 || joint >= line.length) {
      line = sim.nav.directions(p, stop)
      joint = 1
      slow = 0
    }
    if (joint < line.length - 1 && distance(p, line[joint]) < 0.65) joint++
    const goal = line[joint] || stop
    const d = distance(p, goal)
    sim.step(1 / 30, { forward: 1, sprint: d > 2, yaw: aimAt(p, goal) })
    if (p.speed < 0.35) slow++
    else slow = 0
    sim.events.length = 0
  }
  assert(
    distance(p, stop) <= threshold,
    'Unreachable ' + (stop.name || JSON.stringify(stop)) + ' from ' + p.x + ',' + p.z
  )
}
function checkSights(space) {
  const sim = new Sim(space, 1, true)
  const game = {
    profile: sim.profile,
    sim,
    record: { stamps: 0 },
    r: { camera: { aspect: 16 / 9 } },
    hud: { c: {} },
    ui: { hint() {} },
    sound: { click() {} },
    invalidate() {},
    circuit: new Circuit(sim),
  }
  const tour = new Tour(game)
  for (const stop of tour.sights) {
    tour.select(stop.index)
    assert(tour.waypoint)
    assert(space.free(stop.x, stop.z, 0.4), 'Blocked photo spot ' + stop.name)
    const view = aimAt(stop, { x: stop.dx, z: stop.dz })
    const near = space.ray(
      { x: stop.x, y: 1.62, z: stop.z },
      { x: Math.sin(view), y: 0, z: -Math.cos(view) },
      3,
      0.12
    )
    assert(near > 2, 'Blocked photo view ' + stop.name)
    walk(sim, stop)
    tour.update(0.4)
    assert.equal(tour.close, stop)
    const camera = {
      pos: new T.Vector3(),
      fov: 62,
      pane: {
        querySelector() {
          return {}
        },
      },
    }
    tour.align(camera, stop)
    assert.equal(tour.orientation(camera, stop).hint, '')
    const dir = new T.Vector3().subVectors(stop.focus, camera.pos).normalize()
    assert(space.ray(camera.pos, dir, 3, 0.12) > 2)
  }
  console.log('All six photo spots reached on foot', space.mapId, Math.round(sim.time) + 's')
}
function checkInteriors(space) {
  const sim = new Sim(space, 1, true)
  const path =
    space.mapId === 'campus'
      ? [
          [0, 64],
          [0, 44],
          [-8.2, 39],
          [0, 25],
          [0, 14],
          [0, 24],
          [8.2, 33],
          [0, 48],
          [0, 64],
        ]
      : [
          [-4, -13],
          [0, -31],
          [-4, -55],
          [0, -80],
          [0, -96],
          [0, -77],
          [4, -55],
          [0, -31],
          [-4, -13],
        ]
  for (const [x, z] of path) walk(sim, { x, z })
  console.log('Indoor passage and return via both entrances passed', space.mapId)
}
function checkFleet(space) {
  const sim = new Sim(space, 1, true)
  for (const [index, c] of sim.cars.entries()) {
    const door = sim.nav.place(c.x - 1.83 * c.c, c.z + 1.83 * c.s, 0.4, 1.8)
    walk(sim, door, 0.54)
    assert.equal(sim.nearCar, c, 'No door for car ' + index)
    const position = { x: c.x, z: c.z }
    sim.step(1 / 60, { enter: true })
    assert.equal(sim.car, c)
    advance(sim, 41, { forward: 1 })
    assert(distance(position, c) > 1)
    advance(sim, 44, { jump: true })
    sim.step(1 / 60, { enter: true })
    assert(!sim.car)
    assert(space.free(sim.p.x, sim.p.z, 0.3))
  }
  console.log('Walk to, drive and leave all vehicles passed', space.mapId)
}
async function checkPatrol(space) {
  const { PatrolCast } = await import('../src/patrol.js')
  const scene = new T.Scene(),
    cast = new PatrolCast(scene)
  const sim = new Sim(space, 1)
  const target = sim.targets[3]
  Object.assign(sim.p, sim.nav.place(target.x, target.z - 15, 0.5, 1.8))
  sim.beginStage(3)
  const roles = new Set()
  let shots = 0
  for (let i = 0; i < 220; i++) {
    sim.step(1 / 60, { support: i === 0 })
    cast.update(sim, 1 / 60, sim.time)
    scene.updateMatrixWorld(true)
    for (const [e, unit] of cast.active) {
      roles.add(e.type)
      assert(unit.root.matrixWorld.elements.every(Number.isFinite))
      assert.equal(unit.root.position.y, e.feet)
      if (i % 20 === 0)
        assert(unit.mesh.skeleton.bones.every((b) => b.matrixWorld.elements.every(Number.isFinite)))
    }
    for (const ev of sim.events) if (ev.type === 'allyShot') shots++
    sim.events.length = 0
  }
  assert(shots > 0)
  assert.deepEqual([...roles].sort(), space.mapId === 'campus' ? [3, 4, 5, 6] : [3, 4, 6])
  cast.update(sim, 1 / 60, sim.time, true)
  assert.equal(cast.active.size, 0)
  cast.dispose()
  console.log('Patrol poses, reinforcement and allied firing passed', space.mapId)
}
function checkBridge(space) {
  const sim = new Sim(space, 1, true)
  for (const [z, yaw] of [
    [-6, 0],
    [-85, Math.PI],
  ]) {
    Object.assign(sim.p, { x: 0, z, y: 0, vx: 0, vy: 0, vz: 0 })
    let high = 0
    for (let tick = 0; tick < 570; tick++) {
      sim.step(1 / 60, { forward: 1, sprint: true, yaw })
      high = Math.max(high, sim.p.y)
    }
    assert.equal(high, 4.5)
    assert(sim.p.grounded && sim.p.y === 0)
    assert(Math.abs(sim.p.z - z) > 79)
  }
  console.log('Both directions of the elevated campus footbridge passed')
}
for (const mapId of ['baoan', 'campus']) {
  const { space, Camera } = await loadCity(mapId)
  for (const level of [0, 1, 2]) checkSafeStart(space, level)
  console.log('Safe spawn for 20 seconds on all difficulties', mapId)
  checkVehicle(space)
  checkStops(space)
  checkBoss(space, Camera)
  checkSights(space)
  checkInteriors(space)
  checkFleet(space)
  checkJobs(space, walk)
  checkStreets(space)
  await checkPatrol(space)
  checkEndless(space)
  if (mapId === 'campus') checkBridge(space)
  for (const [level, view, gun] of [
    [0, 0, 1],
    [1, 1, 0],
    [2, 0, 2],
  ]) {
    const stats = campaign(space, level, {
      view,
      gun,
      perks: [0, 2, level],
      retryStage: [0, 2, 3][level],
      dt: [1 / 30, 1 / 60, 1 / 72][level],
    })
    console.log('Full scene', JSON.stringify(stats))
  }
  driveCourse(space, 6, 9, '完赛')
  driveCourse(space, 8, 13, '铜牌')
  driveCourse(space, 10, 16, '银牌')
  driveCourse(space, 14, 27, '金牌')
}
console.log('Geometry and full gameplay checks passed')

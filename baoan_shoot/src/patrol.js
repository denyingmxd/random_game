import { group } from './kit.js'
import { clamp } from './space.js'
import { Unit } from './patrol-rig.js'
import { discharge } from './patrol-emp.js'
import { StreetLife } from './patrol-walk.js'
import { makeHound, animateHound } from './patrol-hound.js'
import { makeSentry, animateSentry } from './patrol-sentry.js'
import { makeHeavy, animateHeavy } from './patrol-heavy.js'
import { makeOfficer, animateOfficer } from './patrol-officer.js'

const types = {
  3: { build: makeHound, advance: animateHound },
  4: { build: makeSentry, advance: animateSentry },
  5: { build: makeHeavy, advance: animateHeavy },
  6: { build: makeOfficer, advance: animateOfficer },
}

// A unit belongs to a simulation object for as long as that object is alive.
// Reordering enemies never transfers one character's gait or firing cycle to
// another. Recycle before allocation to bound each pool at its peak headcount.
export class PatrolCast {
  constructor(scene) {
    this.root = group(scene)
    this.root.name = 'Bay Patrol · ground units'
    this.root.userData.noProbe = true
    this.people = new StreetLife(this.root)
    this.active = new Map()
    this.pending = new Map()
    this.shapes = {}
    this.banks = {}
    for (const id of [3, 4, 5, 6]) {
      this.shapes[id] = types[id].build()
      this.banks[id] = []
    }
  }
  collect(list, p) {
    if (!list) return
    for (const e of list) {
      if (!e || e.dead || !types[e.type]) continue
      const dx = e.x - (p?.x ?? e.x),
        dz = e.z - (p?.z ?? e.z)
      this.pending.set(e, dx * dx + dz * dz)
    }
  }
  update(sim, dt, t, menu = false) {
    const { active, pending, banks } = this
    if (menu || !sim) {
      this.clear()
      return
    }
    this.collect(sim.enemies, sim.p)
    this.collect(sim.allies, sim.p)
    if (sim.companion) {
      const dog = sim.companion
      this.pending.set(dog, (dog.x - sim.p.x) ** 2 + (dog.z - sim.p.z) ** 2)
    }
    for (const [e, unit] of active) {
      if (!pending.has(e) || e.type !== unit.template.type) {
        this.release(unit)
        active.delete(e)
      }
    }
    dt = clamp(dt, 0, 0.1)
    this.people.update(sim, dt, t)
    for (const [e, distanceSq] of pending) {
      let unit = active.get(e)
      if (!unit) {
        unit = banks[e.type].pop() || new Unit(this.root, this.shapes[e.type])
        unit.reset(e)
        active.set(e, unit)
      }
      unit.advance(e, dt, t, distanceSq)
      types[e.type].advance(unit, e, dt)
      if (unit.emp > 0.09 || unit.arc) discharge(unit, t)
    }
    pending.clear()
  }
  release(unit) {
    unit.root.visible = false
    this.banks[unit.template.type].push(unit)
  }
  clear() {
    this.people.clear()
    for (const unit of this.active.values()) this.release(unit)
    this.active.clear()
    this.pending.clear()
  }
  dispose() {
    this.clear()
    this.people.dispose()
    this.root.removeFromParent()
    for (const id of [3, 4, 5, 6]) {
      for (const unit of this.banks[id]) {
        unit.mesh.skeleton.dispose()
        unit.mesh.material.dispose()
        unit.shadow.material.dispose()
        for (const { node } of unit.lights) node.material.dispose()
        if (unit.arc) {
          unit.arc.geometry.dispose()
          unit.arc.material.dispose()
        }
      }
      this.banks[id].length = 0
      this.shapes[id].near.dispose()
      this.shapes[id].far.dispose()
    }
    this.root.clear()
  }
}

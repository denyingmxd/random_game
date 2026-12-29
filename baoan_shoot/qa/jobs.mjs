// Logical progression and real collision checks for both local jobs.
import assert from 'node:assert/strict'
import { Exam } from '../src/exam.js'
import { beginFlight } from '../src/sim-flight.js'
import { inJobArea } from '../src/maps.js'
import { Sim } from '../src/sim.js'
import { distance } from '../src/space.js'
import { sightline } from './sim-play.mjs'

function examCheck() {
  const questions = new Set()
  for (let key = 0; key < 6; key++) {
    for (let bank = 0; bank < 3; bank++) {
      let initial = true
      const exam = new Exam(null, () => {
        if (initial) {
          initial = false
          return (key + 0.4) / 6
        }
        return (bank + 0.5) / 3
      })
      assert.deepEqual(
        exam.paper.map((q) => q.topic),
        ['ImageNet', 'CNN', 'Transformer']
      )
      assert.equal(new Set(exam.paper.map((q) => q.truth)).size, 2)
      exam.paper.forEach((q) => questions.add(q.text))
      const target = (key + bank) % 4
      assert(!exam.answer('true') && !exam.next())
      for (let i = 0; i < 3; i++) {
        const q = exam.question
        assert(q.why && q.text && !exam.finished)
        const answer = i < target ? q.truth : !q.truth
        assert(exam.answer(answer))
        assert(!exam.answer(!answer) && q.answer === answer)
        assert.equal(exam.passed, false)
        assert(exam.next())
      }
      assert(exam.finished && !exam.next() && !exam.answer(true))
      assert.equal(exam.score, target)
      assert.equal(exam.passed, target >= 2)
      const retry = new Exam(exam, () => 0.1)
      assert(retry.paper.every((q, i) => q.text !== exam.paper[i].text && q.answer === null))
    }
  }
  assert.equal(questions.size, 18)
  console.log('Passed all 18 questions, all grade boundaries, answer lock, retry')
}

export function checkJobs(space, walk) {
  const job = space.profile.job
  const sim = new Sim(space, 1, true)
  assert(!inJobArea(job, sim.p))
  assert(!beginFlight(sim))
  assert(space.free(job.x, job.z, 0.5))
  walk(sim, job)
  assert(inJobArea(job, sim.p))
  // Reach the counter/podium, including the part behind the street marker.
  const inside = { x: job.x, z: job.z - (job.depth - 1.28) * Math.cos(job.yaw) }
  assert(space.free(inside.x, inside.z, 0.5), 'the point in front of the desk must be clear')
  walk(sim, inside, 0.45)
  assert(distance(inside, job) > job.radius && inJobArea(job, sim.p))
  assert(!inJobArea(job, { ...sim.p, y: 2.1 }))
  if (job.id === 'exam') {
    assert(!beginFlight(sim) && sim.free)
    examCheck()
    return
  }
  assert(beginFlight(sim))
  assert(distance(sim.p, job) < 0.2)
  for (let diff = 0; diff < 3; diff++) {
    const s = new Sim(space, diff, true)
    const p = s.p
    walk(s, job)
    s.step(0.12, { fire: true })
    assert(s.shots > 0)
    assert(beginFlight(s) && !beginFlight(s))
    assert(s.active && !s.free && s.wave === 1 && s.enemies.length === 3 && !s.allies.length)
    assert.equal(s.shots, 0)
    for (let i = 0; i < 60 * 60 && s.phase === 'play'; i++) s.step(1 / 60)
    assert.equal(s.phase, 'lost')
    assert(s.retry() && s.active && s.wave === 1 && s.remaining === 9 && !s.allies.length)
    assert(p.hp === 100 && s.time === 0 && !s.incident.breaks)
    const waves = new Set()
    let stunned = false
    for (let i = 0; i < 60 * 55 && s.phase === 'play'; i++) {
      waves.add(s.wave)
      const alive = s.enemies.filter((e) => !e.dead)
      assert(alive.length <= 3)
      assert(alive.every((e) => e.type <= 2 && !e.ground))
      assert.equal(s.kills + s.remaining, 9)
      const target = alive.find((e) => e.relay) || alive[0]
      const cmd = target && sightline(s, target, diff % 2)
      if (s.incident.breaks && alive.some((e) => e.stun > 2.75)) stunned = true
      s.step(1 / 60, { ...(cmd || {}), swap: i === 0 ? diff : -1, reload: !target && p.ammo < p.mag })
      s.events.length = 0
    }
    assert.equal(s.phase, 'won')
    assert.equal(s.kills, 9)
    assert(stunned && s.incident.breaks === 3)
    assert(s.objective.done && s.score > 0 && !s.choices.length && s.boss.dead)
    assert.deepEqual([...waves], [1, 2, 3])
    console.log('Flight test', diff, 'won with gun', p.gun, 'in', s.time.toFixed(2), 's, score', s.score)
    assert(s.retry() && s.active && s.kills === 0 && s.score === 0)
    assert.equal(space.profile.targets.length, 4)
  }
}

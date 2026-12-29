import assert from 'node:assert/strict'
import * as a from './engine.mjs'
import { restoreGames, saveGame } from './progress.mjs'
const observed = new Set()
function play(seed, policy) {
  let rng = seed * 73
  const rand = (n) => {
    rng = (Math.imul(1103515245, rng) + 12345) >>> 0
    return Math.floor((n * rng) / 4294967296)
  }
  let s = a.newRun(seed)
  assert.deepEqual(s, a.newRun(seed))
  assert(a.valid(s))
  for (let d = 1; d <= 50; d++) {
    assert.equal(s.day, d)
    if (s.pending) {
      observed.add(s.pending)
      const id = s.pending
      assert(!a.act(s, 5))
      let choice = rand(2)
      if ((a.events[id].options[choice].delta.cash || 0) < -s.stats.cash) choice = 1 - choice
      const next = a.events[id].options[choice].next
      if (next) nexts.push(next[0])
      assert(a.answerEvent(s, choice))
      assert(!a.answerEvent(s, choice))
      assert.equal(s.day, d)
    }
    const list = a.actions.slice(0, 6).map((k, j) => a.predict(s, j))
    const available = list.flatMap((k, i) => (k.reason ? [] : [i]))
    const V = s.stats
    const ordered = [0, 1, 2].sort((i, j) => V[a.paper[i]] - V[a.paper[j]])
    let pick = 5
    if (policy === 'random') pick = available[rand(available.length)]
    if (policy === 'experiment') pick = available.includes(1) ? 1 : 5
    if (['balanced', 'casual', 'focused'].includes(policy)) {
      if (V.power < 18) pick = 5
      else if (V.mood < (policy === 'casual' ? 45 : 68)) pick = 4
      else if (policy === 'focused' && available.includes(3) && V.mood < 80) pick = 3
      else if (V.idea < 25) pick = 0
      else if (V.exp < 25) pick = 1
      else if (policy === 'casual') pick = rand(4)
      else pick = ordered[0]
    }
    if (!available.includes(pick)) pick = available[0]
    const before = { ...s.stats }
    assert(a.act(s, pick))
    const expected = { ...list[pick].change }
    if (d < 50 && d % 10 === 0) expected.cash = (expected.cash || 0) + 20
    assert.deepEqual(s.log.at(-1).delta, expected)
    for (const key in before) assert.equal(s.stats[key], before[key] + (expected[key] || 0))
    if (seed % 31 === 0) {
      assert(a.valid(s))
      s = JSON.parse(JSON.stringify(s))
    }
  }
  for (let required of ['cold', 'dinner', 'model', 'ball', ...nexts])
    assert(s.log.some((e) => e.type === 'event' && e.id === required))
  nexts = []
  assert.equal(s.phase, 'review')
  assert(!a.act(s, 0))
  assert.equal(s.log.filter((e) => e.type === 'act').length, 50)
  const pre = a.review(s)
  assert(
    a.decide(s, pre.filter((r) => !r.positive).sort((u, v) => v.rating - u.rating)[0]?.key || a.weakest(s))
  )
  assert(!a.decide(s, 'exp'))
  assert(a.valid(s))
  const saved = JSON.parse(JSON.stringify(s))
  assert(a.valid(saved))
  if (s.result.accept) assert(s.stats.idea >= 65 && s.stats.exp >= 65 && s.stats.write >= 45)
  assert.deepEqual(a.review(s, s.result.response), a.review(saved, saved.result.response))
  return s
}
let nexts = []
for (let policy of ['rest', 'experiment', 'random', 'casual', 'balanced', 'focused']) {
  const n = +process.env.RUNS || 250,
    report = { policy, idea: 0, exp: 0, write: 0, accept: 0, oral: 0 }
  for (let i = 0; i < n; i++) {
    const s = play(i * 73721 + 1321, policy)
    report.accept += Number(s.result.accept)
    report.oral += Number(s.result.oral)
    for (let k of a.paper) report[k] += s.stats[k]
  }
  for (let k of a.paper) report[k] = Math.round(report[k] / n)
  console.log({ ...report, total: n })
  if (['rest', 'experiment'].includes(policy)) assert.equal(report.accept, 0)
  if (policy === 'balanced') assert(report.accept / n > 0.65)
}
if ((+process.env.RUNS || 250) >= 100) assert.equal(observed.size, Object.keys(a.events).length - 4)
console.log('validated ' + observed.size + ' encounters, timing, autosaves, scoring and responses')

const oldSave = a.newRun(99)
assert(a.act(oldSave, 0))
delete oldSave.topic
oldSave.log[0].body = 'old-note'
const oldStats = { ...oldSave.stats }
assert(a.updateStory(oldSave))
assert.deepEqual(oldSave.stats, oldStats)
assert(!JSON.stringify(oldSave).includes('old-note'))
assert.equal(oldSave.topic, 'cnn-story')
assert(!a.updateStory(oldSave))
assert(a.valid(oldSave))
const jump = a.newRun(9)
Object.assign(jump.stats, { idea: 14, exp: 20, mood: 100 })
jump.buff.focus = 2
assert(a.act(jump, 0))
assert.equal(jump.log.at(-1).discovery, 2)
assert.equal(jump.log.at(-1).firstDiscovery, 1)
assert.equal(jump.highlight, 1)
console.log('legacy progress and same-day consecutive discoveries passed')

// Regression cases: an old review is not a new game's starting screen, and
// a direct decision always agrees with the explicit day-50 verdict.
const load = (value) => restoreGames((key) => value[key] ?? null)
const blank = load({})
assert.equal(blank.active, null)
assert.equal(blank.submission, null)
assert.equal(load({ [a.LEGACY_SAVE]: oldSave }).active.day, 2)
const day50 = a.newRun(741)
for (let day = 1; day <= a.DAYS; day++) {
  if (day50.pending) assert(a.answerEvent(day50, 0) || a.answerEvent(day50, 1))
  if (day === a.DAYS) {
    assert.equal(day50.phase, 'day')
    assert.equal(load({ [a.LEGACY_SAVE]: day50 }).active.day, a.DAYS)
  }
  assert(a.act(day50, 5))
  day50.highlight = 0
}
assert.equal(day50.phase, 'review')
const legacyReview = load({ [a.LEGACY_SAVE]: day50 })
assert.equal(legacyReview.active, null)
assert.equal((legacyReview.active || a.newRun(10)).day, 1)
assert.equal(legacyReview.submission.id, day50.id)
const rejected = structuredClone(day50)
assert.equal(a.verdict(rejected).accept, false)
assert(a.decide(rejected))
assert(a.valid(rejected))
assert.equal(rejected.result.response, null)
assert.equal(rejected.result.accept, false)
assert.equal(load({ [a.LEGACY_SAVE]: rejected }).active, null)

const paper = structuredClone(day50)
Object.assign(paper.stats, { idea: 75, exp: 100, write: 48 })
paper.judges = [4, 0, 0]
assert.deepEqual(
  a.review(paper).map((r) => r.rating),
  [4, 4, 2]
)
const initial = a.verdict(paper)
assert.equal(paper.phase, 'review')
assert.equal(initial.accept, true)
assert.equal(initial.support, 2)
for (const key of [null, ...a.paper]) {
  const candidate = structuredClone(paper)
  assert(a.decide(candidate, key))
  assert(candidate.result.accept)
  assert(candidate.result.score >= initial.score)
  assert.deepEqual(candidate.result, a.verdict(paper, key))
  assert(a.valid(candidate))
  assert(!a.decide(candidate, key))
}
const borderline = structuredClone(paper)
Object.assign(borderline.stats, { idea: 78, exp: 78, write: 78 })
borderline.judges = [1, 0, -8]
assert(!a.verdict(borderline).accept)
assert(a.verdict(borderline, 'exp').accept)
const nextPaper = a.newRun(999)
assert(a.act(nextPaper, 0))
const continuing = saveGame(saveGame(blank, paper), nextPaper)
assert(a.decide(paper, 'write'))
const both = saveGame(continuing, paper)
const restored = load({ [a.SAVE]: JSON.parse(JSON.stringify(both)), [a.LEGACY_SAVE]: rejected })
assert.deepEqual(restored.active, nextPaper)
assert.equal(restored.active.day, 2)
assert.deepEqual(restored.submission, paper)
assert.equal(saveGame(legacyReview, day50).active, null)
assert.equal(saveGame({ ...blank, active: day50 }, day50).active, null)
console.log('stored submissions, optional rebuttal, day 50 decisions and independent day 2 progress passed')

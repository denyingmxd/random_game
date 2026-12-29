import { SAVE, LEGACY_SAVE, valid } from './engine.mjs'

// Only unfinished days can be resumed on entry. The latest submission has
// its own slot so reading or answering its reviews can't advance another run.
export function restoreGames(read) {
  const saved = read(SAVE)
  if (saved?.v === 2) {
    const { active, submission } = saved
    return {
      v: 2,
      active: valid(active) && active.phase === 'day' ? active : null,
      submission: valid(submission) && submission.phase !== 'day' ? submission : null,
    }
  }
  // Leave the old single-slot save untouched, including unsubmitted replies.
  const old = read(LEGACY_SAVE)
  const slots = { v: 2, active: null, submission: null }
  return valid(old) ? saveGame(slots, old) : slots
}

export function saveGame(slots, run) {
  if (run.phase === 'day') return { ...slots, active: run }
  return {
    v: 2,
    active: slots.active?.id === run.id ? null : slots.active,
    submission: run,
  }
}


// Small text helpers shared by many pages.

/**
 * plural(1, 'lesson') -> "1 lesson", plural(5, 'lesson') -> "5 lessons"
 * For irregular words, give the plural: plural(2, 'quiz', 'quizzes') -> "2 quizzes"
 */
export function plural(count, word, many = `${word}s`) {
  return `${count} ${count === 1 ? word : many}`
}

/** A course's review state: 'draft', 'changes' (sent back by the Admin), 'pending' or 'published'. */
export function statusKey(course) {
  if (course.status === 'draft' && course.review_note) return 'changes'
  return course.status
}

/** percent(3, 4) -> 75 */
export function percent(score, total) {
  return total ? Math.round((100 * score) / total) : 0
}

/** Colors for a score: green from 80%, amber from 50%, red below. */
export function scoreTone(pct) {
  if (pct >= 80) return 'bg-emerald-50 text-emerald-700 ring-emerald-200'
  if (pct >= 50) return 'bg-amber-50 text-amber-700 ring-amber-200'
  return 'bg-rose-50 text-rose-700 ring-rose-200'
}

/** "17 Dec 2026" */
export function formatDate(value) {
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** "17 Dec 2026, 10:42" */
export function formatDateTime(value) {
  return new Date(value).toLocaleString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

/**
 * The best attempt for each lesson's quiz, from GET /my-attempts/.
 * Returns { lessonId: { score, total, attempts } }.
 */
export function bestScores(attempts) {
  const best = {}
  for (const a of attempts ?? []) {
    const current = best[a.lesson_id]
    if (!current || percent(a.score, a.total) > percent(current.score, current.total)) {
      best[a.lesson_id] = { score: a.score, total: a.total, attempts: (current?.attempts ?? 0) + 1 }
    } else {
      current.attempts += 1
    }
  }
  return best
}

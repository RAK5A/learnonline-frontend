// Small text helpers shared by many pages.

/** plural(1, 'lesson') -> "1 lesson", plural(5, 'lesson') -> "5 lessons" */
export function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`
}

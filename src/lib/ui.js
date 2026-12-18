// Tailwind class strings reused by many forms, so every page looks the same.

export const inputClass =
  'w-full rounded-xl border-0 bg-white px-4 py-2.5 text-slate-900 ring-1 ring-slate-300 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500'

export const labelClass = 'mb-1 block text-sm font-semibold text-slate-700'

export const cardClass = 'rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200'

export const primaryButton =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 font-semibold text-white shadow-md shadow-blue-600/25 hover:bg-blue-700 disabled:opacity-60'

export const secondaryButton =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50 disabled:opacity-60'

export const dangerButton =
  'inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 font-semibold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50 disabled:opacity-60'

export const iconButton =
  'inline-flex size-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-30 disabled:hover:bg-transparent'

/**
 * Group the instructor API's units and lessons the same way the backend does:
 * units by order, lessons by order inside each unit, numbered 1.1, 1.2, 2.1...
 * Lessons whose unit was deleted go into a last "Other lessons" group (id null).
 */
export function groupCurriculum(units, lessons) {
  const byOrder = (a, b) => a.order - b.order || a.id - b.id
  const sortedUnits = [...units].sort(byOrder)
  const groups = sortedUnits.map((unit, i) => ({
    ...unit,
    number: i + 1,
    lessons: lessons
      .filter((l) => l.unit === unit.id)
      .sort(byOrder)
      .map((l, j) => ({ ...l, number: `${i + 1}.${j + 1}` })),
  }))
  const loose = lessons.filter((l) => l.unit === null).sort(byOrder)
  if (loose.length) {
    groups.push({ id: null, number: null, title: 'Other lessons', lessons: loose.map((l) => ({ ...l, number: null })) })
  }
  return groups
}

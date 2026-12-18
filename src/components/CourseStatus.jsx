// A course's review status as a colored label:
// Draft -> (submit) -> Waiting for review -> (Admin approves) -> Published.
// A draft the Admin sent back (it has a review note) shows "Changes requested".
import { statusKey } from '../lib/format'

const STYLES = {
  published: ['Published', 'bg-emerald-500 text-white'],
  pending: ['Waiting for review', 'bg-sky-500 text-white'],
  changes: ['Changes requested', 'bg-amber-500 text-white'],
  draft: ['Draft', 'bg-slate-700 text-white'],
}

export function StatusBadge({ course, className = '' }) {
  const [label, style] = STYLES[statusKey(course)] ?? STYLES.draft
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${style} ${className}`}>{label}</span>
}

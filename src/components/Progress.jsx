import { percent, scoreTone } from '../lib/format'

/** A green bar that fills from 0 to 100. */
export function ProgressBar({ value, className = 'h-2' }) {
  return (
    <div className={`overflow-hidden rounded-full bg-slate-200 ${className}`} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-linear-to-r from-emerald-500 to-teal-500 transition-all duration-500" style={{ width: `${value}%` }} />
    </div>
  )
}

/** "2/3 (67%)", colored green, amber or red by how good the score is. */
export function ScoreBadge({ score, total }) {
  const pct = percent(score, total)
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${scoreTone(pct)}`}>
      {score}/{total} ({pct}%)
    </span>
  )
}

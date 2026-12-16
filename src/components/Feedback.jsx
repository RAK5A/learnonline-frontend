// Small building blocks for "loading", "error" and "nothing here" states.
import { InboxIcon } from './Icons'

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-20 text-slate-500" role="status">
      <div className="size-10 animate-spin rounded-full border-4 border-blue-100 border-t-blue-600" />
      <span className="text-sm">{label}</span>
    </div>
  )
}

export function ErrorBox({ message, onRetry }) {
  return (
    <div className="mx-auto my-10 max-w-lg rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
      <p className="font-medium text-rose-700">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-4 rounded-lg bg-white px-4 py-2 text-sm font-medium text-rose-700 ring-1 ring-rose-200 hover:bg-rose-100">
          Try again
        </button>
      )}
    </div>
  )
}

export function EmptyState({ icon: IconComponent = InboxIcon, title, children }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white/60 px-6 py-14 text-center">
      <IconComponent className="mx-auto size-10 text-slate-400" />
      <h3 className="mt-3 text-lg font-semibold text-slate-800">{title}</h3>
      {children && <div className="mt-1 text-slate-500">{children}</div>}
    </div>
  )
}

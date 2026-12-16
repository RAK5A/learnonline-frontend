import { Link } from 'react-router-dom'
import { WrenchIcon } from '../components/Icons'

/** Temporary stand-in for pages built in Phases 4 and 5. Delete once they all exist. */
export default function ComingSoon({ title, phase }) {
  return (
    <div className="mx-auto max-w-xl px-6 py-24 text-center">
      <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
        <WrenchIcon className="size-8" />
      </span>
      <h1 className="mt-4 text-2xl font-extrabold text-slate-900">{title}</h1>
      <p className="mt-2 text-slate-500">This page arrives in Phase {phase}.</p>
      <Link to="/courses" className="mt-6 inline-block font-semibold text-blue-600 hover:underline">← Back to courses</Link>
    </div>
  )
}

import { Link } from 'react-router-dom'

/** Shown for any address that matches no page (the "*" route), so you never get a blank screen. */
export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-28 text-center">
      <p className="bg-linear-to-br from-blue-600 to-violet-600 bg-clip-text text-8xl font-black text-transparent">404</p>
      <h1 className="mt-4 text-2xl font-extrabold text-slate-900">Page not found</h1>
      <p className="mt-2 text-slate-500">The page you're looking for doesn't exist or has moved.</p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="rounded-xl bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700">Go home</Link>
        <Link to="/courses" className="rounded-xl px-5 py-2.5 font-semibold text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">Browse courses</Link>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { ADMIN_URL } from '../lib/api'

const ROLE_BADGE = {
  student: 'bg-blue-50 text-blue-700',
  instructor: 'bg-violet-50 text-violet-700',
  admin: 'bg-amber-50 text-amber-700',
}

function navClass({ isActive }) {
  return `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false) // mobile menu

  // The links change with the role
  const links = [{ to: '/courses', label: 'Courses' }]
  if (user?.role === 'student') links.push({ to: '/my-learning', label: 'My learning' })
  if (user?.role === 'instructor' || user?.role === 'admin') links.push({ to: '/instructor', label: 'Instructor' })
  if (user?.role === 'admin') links.push({ to: '/admin-panel', label: 'Admin panel' })

  function handleLogout() {
    logout()
    setOpen(false)
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/80 backdrop-blur-lg">
      <nav className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
          <span className="flex size-9 items-center justify-center rounded-xl bg-linear-to-br from-blue-600 to-violet-600 text-lg font-black text-white shadow-md shadow-blue-600/30">
            L
          </span>
          <span className="text-lg font-extrabold tracking-tight text-slate-900">
            Learn<span className="text-blue-600">Online</span>
          </span>
        </Link>

        {/* Desktop links */}
        <div className="ml-4 hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={navClass}>{link.label}</NavLink>
          ))}
          {user?.role === 'admin' && (
            <a href={ADMIN_URL} target="_blank" rel="noreferrer" className={navClass({ isActive: false })} title="Django's built-in admin (backup)">
              Django admin ↗
            </a>
          )}
        </div>

        <div className="ml-auto hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <span className="text-sm text-slate-700">
                Hi, <strong>{user.first_name || user.username}</strong>
              </span>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${ROLE_BADGE[user.role]}`}>
                {user.role}
              </span>
              <button onClick={handleLogout} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100">
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100">
                Log in
              </Link>
              <Link to="/register" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-blue-600/25 hover:bg-blue-700">
                Sign up
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setOpen(!open)}
          className="ml-auto rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden"
          aria-label="Menu"
          aria-expanded={open}
        >
          <svg className="size-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
        </button>
      </nav>

      {/* Mobile menu */}
      {open && (
        <div className="space-y-1 border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={(s) => `block ${navClass(s)}`} onClick={() => setOpen(false)}>
              {link.label}
            </NavLink>
          ))}
          {user?.role === 'admin' && (
            <a href={ADMIN_URL} target="_blank" rel="noreferrer" className={`block ${navClass({ isActive: false })}`}>
              Django admin ↗
            </a>
          )}
          <div className="border-t border-slate-100 pt-2">
            {user ? (
              <button onClick={handleLogout} className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-600 hover:bg-slate-100">
                Log out ({user.username})
              </button>
            ) : (
              <div className="flex gap-2">
                <Link to="/login" onClick={() => setOpen(false)} className="flex-1 rounded-lg px-4 py-2 text-center text-sm font-semibold text-slate-700 ring-1 ring-slate-200">Log in</Link>
                <Link to="/register" onClick={() => setOpen(false)} className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-center text-sm font-semibold text-white">Sign up</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}

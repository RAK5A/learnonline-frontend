import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EmptyState, ErrorBox, Spinner } from '../../components/Feedback'
import { PlusIcon, SearchIcon, UsersIcon } from '../../components/Icons'
import RoleBadge from '../../components/RoleBadge'
import api, { getErrorMessage } from '../../lib/api'
import { formatDate, plural } from '../../lib/format'
import { cardClass, inputClass, labelClass, primaryButton, secondaryButton } from '../../lib/ui'
import useFetch from '../../lib/useFetch'

const ROLES = [['', 'Everyone'], ['student', 'Students'], ['instructor', 'Instructors'], ['admin', 'Admins']]

/** Every account: search, filter by role and active status, 20 per page. */
export default function AdminUsers() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('') // what is typed
  const [query, setQuery] = useState('') // what is searched (300 ms after typing stops)
  const [role, setRole] = useState('')
  const [active, setActive] = useState('')
  const [page, setPage] = useState(1)
  const [creating, setCreating] = useState(false)

  // Wait until typing stops, so we don't ask the server on every key
  useEffect(() => {
    const timer = setTimeout(() => { setQuery(search.trim()); setPage(1) }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const params = new URLSearchParams({ page })
  if (query) params.set('search', query)
  if (role) params.set('role', role)
  if (active) params.set('active', active)
  const users = useFetch(`/admin/users/?${params}`)

  const pages = users.data ? Math.max(1, Math.ceil(users.data.count / 20)) : 1

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <SearchIcon className="absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
          <input className={`${inputClass} pl-11`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, username or email" />
        </div>
        <select className={`${inputClass} w-auto`} value={active} onChange={(e) => { setActive(e.target.value); setPage(1) }} aria-label="Account status">
          <option value="">Active and deactivated</option>
          <option value="true">Active only</option>
          <option value="false">Deactivated only</option>
        </select>
        {!creating && <button onClick={() => setCreating(true)} className={primaryButton}><PlusIcon /> New instructor</button>}
      </div>

      <div className="flex flex-wrap gap-2">
        {ROLES.map(([key, label]) => (
          <button
            key={key}
            onClick={() => { setRole(key); setPage(1) }}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
              role === key ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-blue-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {creating && <NewInstructorForm onCancel={() => setCreating(false)} onCreated={(user) => navigate(`/admin-panel/users/${user.id}`)} />}

      {users.loading && <Spinner />}
      {users.error && <ErrorBox message={users.error} onRetry={users.reload} />}
      {users.data && (
        users.data.results.length === 0 ? (
          <EmptyState icon={UsersIcon} title="No users found">Try another search or filter.</EmptyState>
        ) : (
          <>
            <p className="text-sm text-slate-500">{plural(users.data.count, 'user')}</p>
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
              {users.data.results.map((u) => (
                <li key={u.id}>
                  <button onClick={() => navigate(`/admin-panel/users/${u.id}`)} className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 text-left hover:bg-slate-50">
                    <span className={`flex size-10 shrink-0 items-center justify-center rounded-full font-bold ${u.is_active ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-500'}`}>
                      {u.name[0].toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className={`truncate font-semibold ${u.is_active ? 'text-slate-900' : 'text-slate-400 line-through'}`}>{u.name}</span>
                        <RoleBadge role={u.role} />
                        {!u.is_active && <span className="rounded-full bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">Deactivated</span>}
                      </span>
                      <span className="block truncate text-sm text-slate-500">@{u.username} · {u.email || 'no email'}</span>
                    </span>
                    <span className="text-right text-sm text-slate-500">
                      {u.role === 'student' ? plural(u.enrollment_count, 'enrollment') : plural(u.course_count, 'course')}
                      <span className="block text-xs">joined {formatDate(u.date_joined)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {pages > 1 && (
              <div className="flex items-center justify-center gap-3">
                <button onClick={() => setPage(page - 1)} disabled={page === 1} className={secondaryButton}>← Previous</button>
                <span className="text-sm text-slate-600">Page {page} of {pages}</span>
                <button onClick={() => setPage(page + 1)} disabled={page === pages} className={secondaryButton}>Next →</button>
              </div>
            )}
          </>
        )
      )}
    </div>
  )
}

function NewInstructorForm({ onCancel, onCreated }) {
  const [form, setForm] = useState({ username: '', email: '', password: '', first_name: '', last_name: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const field = (name) => ({ id: `new-${name}`, value: form[name], onChange: (e) => setForm({ ...form, [name]: e.target.value }), className: inputClass })

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const res = await api.post('/admin/users/', form)
      onCreated(res.data)
    } catch (err) {
      setError(getErrorMessage(err))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className={`${cardClass} space-y-4`}>
      <h2 className="text-lg font-bold text-slate-900">New instructor account</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className={labelClass} htmlFor="new-username">Username</label><input required {...field('username')} /></div>
        <div><label className={labelClass} htmlFor="new-email">Email</label><input required type="email" {...field('email')} /></div>
        <div><label className={labelClass} htmlFor="new-first_name">First name (optional)</label><input {...field('first_name')} /></div>
        <div><label className={labelClass} htmlFor="new-last_name">Last name (optional)</label><input {...field('last_name')} /></div>
        <div className="sm:col-span-2">
          <label className={labelClass} htmlFor="new-password">Starting password</label>
          <input required type="password" autoComplete="new-password" {...field('password')} />
          <p className="mt-1 text-xs text-slate-500">Give it to the instructor privately. The same password rules as sign-up apply.</p>
        </div>
      </div>
      {error && <p className="text-sm text-rose-600">{error}</p>}
      <div className="flex gap-3">
        <button disabled={busy} className={primaryButton}>{busy ? 'Creating…' : 'Create instructor'}</button>
        <button type="button" onClick={onCancel} className={secondaryButton}>Cancel</button>
      </div>
    </form>
  )
}

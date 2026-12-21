import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { StatusBadge } from '../../components/CourseStatus'
import { ErrorBox, Spinner } from '../../components/Feedback'
import { BookIcon, CheckCircleIcon, UsersIcon } from '../../components/Icons'
import { ProgressBar } from '../../components/Progress'
import RoleBadge from '../../components/RoleBadge'
import { formatDate, formatDateTime, scoreTone } from '../../lib/format'
import { cardClass, secondaryButton } from '../../lib/ui'
import useFetch from '../../lib/useFetch'
import api, { getErrorMessage } from '../../lib/api'
import AdminCategories from './AdminCategories'
import AdminCourses from './AdminCourses'
import AdminReview from './AdminReview'
import AdminUsers from './AdminUsers'

const TABS = [
  ['overview', 'Overview'],
  ['review', 'Waiting for review'],
  ['users', 'Users'],
  ['courses', 'Courses'],
  ['categories', 'Categories'],
  ['activity', 'Activity log'],
]

/** /admin-panel?tab=...: the Admin's control room. */
export default function AdminPanel() {
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = TABS.some(([key]) => key === searchParams.get('tab')) ? searchParams.get('tab') : 'overview'
  const pending = useFetch('/admin/courses/?status=pending') // for the badge and the review tab

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-3xl font-extrabold text-slate-900">Admin panel</h1>
      <p className="mt-1 text-slate-500">Review courses and manage users, courses and categories.</p>

      {/* Tabs (they scroll sideways on small screens) */}
      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-slate-200">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setSearchParams({ tab: key })}
            className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
              tab === key ? 'border-blue-600 text-blue-700' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {label}
            {key === 'review' && pending.data?.length > 0 && (
              <span className="rounded-full bg-sky-500 px-2 py-0.5 text-xs font-bold text-white">{pending.data.length}</span>
            )}
          </button>
        ))}
      </div>

      <div className="mt-8">
        {tab === 'overview' && <Overview pendingCount={pending.data?.length ?? 0} onReview={() => setSearchParams({ tab: 'review' })} />}
        {tab === 'review' && <AdminReview pending={pending} />}
        {tab === 'users' && <AdminUsers />}
        {tab === 'courses' && <AdminCourses onChanged={pending.reload} />}
        {tab === 'categories' && <AdminCategories />}
        {tab === 'activity' && <Activity />}
      </div>
    </div>
  )
}

// ---------- Overview: totals, sign-ups, per-course stats ----------

function Overview({ pendingCount, onReview }) {
  const { data, loading, error, reload } = useFetch('/admin/stats/')
  if (loading) return <Spinner />
  if (error) return <ErrorBox message={error} onRetry={reload} />
  const t = data.totals

  return (
    <div className="space-y-8">
      {pendingCount > 0 && (
        <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-sky-50 p-5 ring-1 ring-sky-200">
          <p className="flex-1 font-semibold text-sky-900">
            {pendingCount} {pendingCount === 1 ? 'course is' : 'courses are'} waiting for your review.
          </p>
          <button onClick={onReview} className="rounded-xl bg-sky-600 px-5 py-2.5 font-semibold text-white hover:bg-sky-700">Review now</button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={UsersIcon} color="bg-blue-50 text-blue-700" label="Students" value={t.students} />
        <Stat icon={UsersIcon} color="bg-violet-50 text-violet-700" label="Instructors" value={t.instructors} />
        <Stat icon={BookIcon} color="bg-emerald-50 text-emerald-700" label="Courses" value={t.courses}
          note={`${t.published} published · ${t.pending} waiting · ${t.drafts} drafts`} />
        <Stat icon={CheckCircleIcon} color="bg-amber-50 text-amber-700" label="Enrollments" value={t.enrollments}
          note={`${t.quiz_attempts} quiz attempts`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        {/* Per-course stats */}
        <div className={`${cardClass} overflow-x-auto p-0`}>
          <h2 className="px-6 pt-5 text-lg font-bold text-slate-900">Courses</h2>
          <table className="mt-3 w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wider text-slate-500">
                <th className="px-6 py-2 font-semibold">Course</th>
                <th className="px-3 py-2 font-semibold">Students</th>
                <th className="px-3 py-2 font-semibold">Avg. progress</th>
                <th className="px-6 py-2 font-semibold">Avg. quiz score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.courses.map((c) => (
                <tr key={c.id}>
                  <td className="px-6 py-3">
                    <Link to={`/instructor/courses/${c.id}`} className="font-semibold text-slate-900 hover:text-blue-700">{c.title}</Link>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      <StatusBadge course={c} /> {c.instructor_name ?? 'no instructor'}
                    </div>
                  </td>
                  <td className="px-3 py-3 font-semibold text-slate-700">{c.students}</td>
                  <td className="w-40 px-3 py-3">
                    <span className="mb-1 block text-xs font-semibold text-emerald-600">{c.avg_progress}%</span>
                    <ProgressBar value={c.avg_progress} />
                  </td>
                  <td className="px-6 py-3">
                    {c.avg_score === null ? (
                      <span className="text-slate-400">no attempts</span>
                    ) : (
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${scoreTone(c.avg_score)}`}>{c.avg_score}%</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Recent sign-ups */}
        <div className={cardClass}>
          <h2 className="text-lg font-bold text-slate-900">Recent sign-ups</h2>
          <ul className="mt-3 space-y-3">
            {data.recent_signups.map((u) => (
              <li key={u.id}>
                <Link to={`/admin-panel/users/${u.id}`} className="flex items-center gap-3 rounded-xl p-1 hover:bg-slate-50">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-slate-100 font-bold text-slate-600">
                    {u.name[0].toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-900">{u.name}</span>
                    <span className="text-xs text-slate-500">{formatDate(u.date_joined)}</span>
                  </span>
                  <RoleBadge role={u.role} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

function Stat({ icon: StatIcon, color, label, value, note }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <span className={`flex size-10 items-center justify-center rounded-xl ${color}`}><StatIcon /></span>
      <p className="mt-3 text-2xl font-extrabold text-slate-900">{value}</p>
      <p className="text-sm text-slate-500">{label}</p>
      {note && <p className="mt-1 text-xs text-slate-400">{note}</p>}
    </div>
  )
}

// ---------- Activity log ----------

function Activity() {
  const first = useFetch('/admin/activity/')
  const [more, setMore] = useState({ entries: [], next: undefined }) // pages loaded with "Load more"
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (first.loading) return <Spinner />
  if (first.error) return <ErrorBox message={first.error} onRetry={first.reload} />

  const entries = [...first.data.results, ...more.entries]
  const next = more.next === undefined ? first.data.next : more.next

  async function loadMore() {
    setBusy(true)
    try {
      const res = await api.get(next) // DRF gives the full address of the next page
      setMore({ entries: [...more.entries, ...res.data.results], next: res.data.next })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  if (entries.length === 0) {
    return <p className="rounded-2xl bg-white p-8 text-center text-slate-500 ring-1 ring-slate-200">Nothing yet. Changes made in this panel show up here.</p>
  }

  return (
    <div className={`${cardClass} p-0`}>
      <ol className="divide-y divide-slate-100">
        {entries.map((e) => (
          <li key={e.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-6 py-3.5 text-sm">
            <span className="font-semibold text-slate-900">{e.actor_name}</span>
            <span className="text-slate-600">{e.action}</span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-800">{e.target}</span>
            <span className="ml-auto text-xs text-slate-400">{formatDateTime(e.created_at)}</span>
          </li>
        ))}
      </ol>
      {next && (
        <div className="border-t border-slate-100 p-4 text-center">
          <button onClick={loadMore} disabled={busy} className={secondaryButton}>{busy ? 'Loading…' : 'Load more'}</button>
          {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
        </div>
      )}
    </div>
  )
}

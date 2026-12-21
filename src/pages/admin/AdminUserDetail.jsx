import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import ConfirmDialog from '../../components/ConfirmDialog'
import { StatusBadge } from '../../components/CourseStatus'
import { ErrorBox, Spinner } from '../../components/Feedback'
import { ProgressBar, ScoreBadge } from '../../components/Progress'
import RoleBadge from '../../components/RoleBadge'
import api, { getErrorMessage } from '../../lib/api'
import { formatDate, formatDateTime, plural } from '../../lib/format'
import { cardClass, dangerButton, inputClass, primaryButton, secondaryButton } from '../../lib/ui'
import useFetch from '../../lib/useFetch'

/** /admin-panel/users/:id: one account, with its role, status, enrollments and courses. */
export default function AdminUserDetail() {
  const { id } = useParams()
  const { data, loading, error, reload } = useFetch(`/admin/users/${id}/`)

  if (loading) return <Spinner />
  if (error) return <ErrorBox message={error} onRetry={reload} />
  return <Detail key={data.id} initial={data} />
}

function Detail({ initial }) {
  const { user: me } = useAuth()
  const [user, setUser] = useState(initial)
  const [role, setRole] = useState(initial.role)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [dialog, setDialog] = useState(null) // { kind: 'upgrade' | 'active' | 'remove', ... }

  const isMe = user.id === me.id
  const locked = isMe || user.role === 'admin' // safety rules 1 and 2 (the server checks them too)

  async function patch(data) {
    setBusy(true)
    setError('')
    try {
      const res = await api.patch(`/admin/users/${user.id}/`, data)
      setUser(res.data)
      setRole(res.data.role)
      setDialog(null)
    } catch (err) {
      if (err.response?.status === 409 && err.response.data.needs_confirmation) {
        // Safety rule 4: the server wants a "yes, I'm sure" first
        setDialog({ kind: 'upgrade', message: err.response.data.detail })
      } else {
        setError(getErrorMessage(err))
        setDialog(null)
      }
    } finally {
      setBusy(false)
    }
  }

  async function removeEnrollment() {
    setBusy(true)
    setError('')
    try {
      await api.delete(`/admin/enrollments/${dialog.enrollment.id}/`)
      setUser({ ...user, enrollments: user.enrollments.filter((e) => e.id !== dialog.enrollment.id) })
      setDialog(null)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <Link to="/admin-panel?tab=users" className="text-sm text-slate-500 hover:text-blue-600">← All users</Link>

      {/* Header */}
      <div className="mt-3 flex flex-wrap items-center gap-4">
        <span className={`flex size-16 items-center justify-center rounded-2xl text-2xl font-black ${user.is_active ? 'bg-blue-100 text-blue-700' : 'bg-slate-200 text-slate-500'}`}>
          {user.name[0].toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="flex flex-wrap items-center gap-2 text-3xl font-extrabold text-slate-900">
            {user.name} <RoleBadge role={user.role} />
            {!user.is_active && <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">Deactivated</span>}
          </h1>
          <p className="text-slate-500">
            @{user.username} · {user.email || 'no email'} · joined {formatDate(user.date_joined)} ·{' '}
            {user.last_login ? `last login ${formatDateTime(user.last_login)}` : 'never logged in'}
          </p>
        </div>
      </div>

      {/* Account actions */}
      <div className={`${cardClass} mt-6`}>
        <h2 className="text-lg font-bold text-slate-900">Account</h2>
        {locked ? (
          <p className="mt-2 text-sm text-slate-500">
            {isMe ? "This is your own account, so it can't be changed here." : 'Admin accounts are managed with Django (createsuperuser), not here.'}
          </p>
        ) : (
          <div className="mt-4 flex flex-wrap items-end gap-6">
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700" htmlFor="role">Role</label>
              <div className="flex gap-2">
                <select id="role" className={`${inputClass} w-44`} value={role} onChange={(e) => setRole(e.target.value)}>
                  <option value="student">Student</option>
                  <option value="instructor">Instructor</option>
                </select>
                <button onClick={() => patch({ role })} disabled={busy || role === user.role} className={primaryButton}>Change role</button>
              </div>
            </div>
            <div>
              <p className="mb-1 text-sm font-semibold text-slate-700">Access</p>
              {user.is_active ? (
                <button onClick={() => setDialog({ kind: 'active' })} disabled={busy} className={dangerButton}>Deactivate account</button>
              ) : (
                <button onClick={() => patch({ is_active: true })} disabled={busy} className={secondaryButton}>Reactivate account</button>
              )}
            </div>
          </div>
        )}
        {error && <p className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
      </div>

      {/* Courses they teach */}
      {user.courses.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-bold text-slate-900">Teaches {plural(user.courses.length, 'course')}</h2>
          <ul className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
            {user.courses.map((c) => (
              <li key={c.id} className="flex items-center gap-3 px-5 py-3">
                <Link to={`/instructor/courses/${c.id}`} className="flex-1 font-semibold text-slate-900 hover:text-blue-700">{c.title}</Link>
                <span className="text-sm text-slate-500">{plural(c.student_count, 'student')}</span>
                <StatusBadge course={c} />
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-500">To give a course to another instructor, use the Courses tab.</p>
        </section>
      )}

      {/* Enrollments */}
      <section className="mt-8">
        <h2 className="text-xl font-bold text-slate-900">Enrolled in {plural(user.enrollments.length, 'course')}</h2>
        {user.enrollments.length === 0 ? (
          <p className="mt-3 rounded-2xl bg-white p-6 text-center text-sm text-slate-500 ring-1 ring-slate-200">Not enrolled in any course.</p>
        ) : (
          <div className="mt-3 space-y-4">
            {user.enrollments.map((e) => (
              <div key={e.id} className={cardClass}>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="min-w-0 flex-1">
                    <Link to={`/courses/${e.course_id}`} className="font-bold text-slate-900 hover:text-blue-700">{e.course_title}</Link>
                    <p className="text-xs text-slate-500">enrolled {formatDate(e.enrolled_at)}</p>
                  </div>
                  <div className="w-48">
                    <span className="mb-1 flex justify-between text-xs">
                      <span className="text-slate-500">{e.completed_count}/{e.lesson_count} lessons</span>
                      <span className="font-bold text-emerald-600">{e.progress}%</span>
                    </span>
                    <ProgressBar value={e.progress} />
                  </div>
                  <button onClick={() => setDialog({ kind: 'remove', enrollment: e })} className="text-sm font-semibold text-rose-600 hover:underline">
                    Remove from course
                  </button>
                </div>
                {e.quizzes.length > 0 && (
                  <ul className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                    {e.quizzes.map((q) => (
                      <li key={q.lesson_title} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-1.5 text-sm text-slate-700">
                        {q.lesson_title} <ScoreBadge score={q.best_score} total={q.total} />
                        <span className="text-xs text-slate-400">{plural(q.attempts, 'try', 'tries')}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* "Are you sure?" boxes */}
      {dialog?.kind === 'upgrade' && (
        <ConfirmDialog title="Make this student an instructor?" confirmLabel="Yes, make instructor" busy={busy}
          onConfirm={() => patch({ role: 'instructor', confirm: true })} onCancel={() => setDialog(null)}>
          {dialog.message}
        </ConfirmDialog>
      )}
      {dialog?.kind === 'active' && (
        <ConfirmDialog title={`Deactivate ${user.username}?`} confirmLabel="Deactivate" busy={busy}
          onConfirm={() => patch({ is_active: false })} onCancel={() => setDialog(null)}>
          They are logged out at once and can't log in again until you reactivate the account. Nothing is deleted.
        </ConfirmDialog>
      )}
      {dialog?.kind === 'remove' && (
        <ConfirmDialog title={`Remove from "${dialog.enrollment.course_title}"?`} confirmLabel="Remove" busy={busy}
          onConfirm={removeEnrollment} onCancel={() => setDialog(null)}>
          They lose access to the course. Their progress and quiz scores are kept, so enrolling again brings them back.
        </ConfirmDialog>
      )}
    </div>
  )
}

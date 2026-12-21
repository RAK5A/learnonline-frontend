import { useState } from 'react'
import { Link } from 'react-router-dom'
import ConfirmDialog from '../../components/ConfirmDialog'
import { StatusBadge } from '../../components/CourseStatus'
import { EmptyState, ErrorBox, Spinner } from '../../components/Feedback'
import { BookIcon, PencilIcon, TrophyIcon } from '../../components/Icons'
import api, { getErrorMessage } from '../../lib/api'
import { plural, statusKey } from '../../lib/format'
import { iconButton } from '../../lib/ui'
import useFetch from '../../lib/useFetch'

const FILTERS = [['', 'All'], ['published', 'Published'], ['pending', 'Waiting for review'], ['draft', 'Drafts']]

/** Every course: change its instructor, publish or unpublish it, and feature it on the home page. */
export default function AdminCourses({ onChanged }) {
  const [filter, setFilter] = useState('')
  const courses = useFetch(`/admin/courses/${filter ? `?status=${filter}` : ''}`)
  // Who can own a course: active instructors, and the Admin
  const instructors = useFetch('/admin/users/?role=instructor&active=true')
  const admins = useFetch('/admin/users/?role=admin')
  const owners = [...(instructors.data?.results ?? []), ...(admins.data?.results ?? [])]

  const [changed, setChanged] = useState({}) // courseId -> updated course from the server
  const [errors, setErrors] = useState({}) // courseId -> message
  const [busyId, setBusyId] = useState(null)
  const [toUnpublish, setToUnpublish] = useState(null)

  async function patch(course, data) {
    setBusyId(course.id)
    setErrors({ ...errors, [course.id]: '' })
    try {
      const res = await api.patch(`/admin/courses/${course.id}/`, data)
      setChanged((c) => ({ ...c, [course.id]: res.data }))
      setToUnpublish(null)
      onChanged() // the review badge may need updating
    } catch (err) {
      setErrors((e) => ({ ...e, [course.id]: getErrorMessage(err) }))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {FILTERS.map(([key, label]) => (
          <button
            key={key}
            onClick={() => { setFilter(key); setChanged({}) }}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
              filter === key ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-blue-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {courses.loading && <Spinner />}
      {courses.error && <ErrorBox message={courses.error} onRetry={courses.reload} />}
      {courses.data?.length === 0 && <EmptyState icon={BookIcon} title="No courses here" />}

      {courses.data?.length > 0 && (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          {courses.data.map((original) => {
            const course = changed[original.id] ?? original
            const key = statusKey(course)
            const busy = busyId === course.id
            return (
              <li key={course.id} className="px-5 py-4">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900">{course.title}</span>
                      <StatusBadge course={course} />
                      {course.is_featured && (
                        <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-700">
                          <TrophyIcon className="size-3.5" /> Featured
                        </span>
                      )}
                    </p>
                    <p className="text-sm text-slate-500">
                      {course.category_name} · {plural(course.lesson_count, 'lesson')} · {plural(course.student_count, 'student')}
                    </p>
                  </div>

                  {/* Owner: give the course to another instructor */}
                  <label className="text-sm text-slate-500">
                    <span className="sr-only">Instructor</span>
                    <select
                      value={course.instructor ?? ''}
                      disabled={busy || owners.length === 0}
                      onChange={(e) => patch(course, { instructor: Number(e.target.value) })}
                      className="rounded-lg border-0 bg-slate-50 py-1.5 pl-3 pr-8 text-sm text-slate-800 ring-1 ring-slate-200 focus:ring-2 focus:ring-blue-500"
                    >
                      {course.instructor === null && <option value="">No instructor</option>}
                      {/* Keep the current owner in the list even if not on the first page */}
                      {!owners.some((u) => u.id === course.instructor) && course.instructor !== null && (
                        <option value={course.instructor}>{course.instructor_name}</option>
                      )}
                      {owners.map((u) => <option key={u.id} value={u.id}>{u.name}{u.role === 'admin' ? ' (Admin)' : ''}</option>)}
                    </select>
                  </label>

                  <div className="flex items-center gap-1">
                    {key === 'published' && (
                      <button
                        onClick={() => patch(course, { is_featured: !course.is_featured })}
                        disabled={busy}
                        className={`${iconButton} ${course.is_featured ? 'text-amber-500' : ''}`}
                        title={course.is_featured ? 'Remove from the home page' : 'Feature on the home page'}
                      >
                        <TrophyIcon className="size-5" />
                      </button>
                    )}
                    <Link to={`/instructor/courses/${course.id}`} className={iconButton} title="Open in the course editor">
                      <PencilIcon className="size-4" />
                    </Link>
                    {key === 'published' ? (
                      <button onClick={() => setToUnpublish(course)} disabled={busy} className="ml-1 rounded-lg px-3 py-1.5 text-sm font-semibold text-rose-600 ring-1 ring-rose-200 hover:bg-rose-50">
                        Unpublish
                      </button>
                    ) : key === 'pending' ? (
                      <Link to="/admin-panel?tab=review" className="ml-1 rounded-lg px-3 py-1.5 text-sm font-semibold text-sky-700 ring-1 ring-sky-200 hover:bg-sky-50">
                        Review
                      </Link>
                    ) : (
                      <button onClick={() => patch(course, { status: 'published' })} disabled={busy} className="ml-1 rounded-lg px-3 py-1.5 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50">
                        Publish
                      </button>
                    )}
                  </div>
                </div>
                {errors[course.id] && <p className="mt-2 text-sm text-rose-600">{errors[course.id]}</p>}
              </li>
            )
          })}
        </ul>
      )}

      {toUnpublish && (
        <ConfirmDialog title={`Unpublish "${toUnpublish.title}"?`} confirmLabel="Unpublish" busy={busyId === toUnpublish.id}
          onConfirm={() => patch(toUnpublish, { status: 'draft' })} onCancel={() => setToUnpublish(null)}>
          It leaves the catalog and the home page. Students who already enrolled keep access.
        </ConfirmDialog>
      )}
    </div>
  )
}

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import CourseCover from '../../components/CourseCover'
import { EmptyState, ErrorBox, Spinner } from '../../components/Feedback'
import { BookIcon, PlusIcon, UsersIcon } from '../../components/Icons'
import api, { getErrorMessage } from '../../lib/api'
import { plural } from '../../lib/format'
import { cardClass, inputClass, labelClass, primaryButton, secondaryButton } from '../../lib/ui'
import useFetch from '../../lib/useFetch'

/** /instructor: my courses, plus a form to create one. */
export default function InstructorDashboard() {
  const { user } = useAuth()
  const { data: courses, loading, error, reload } = useFetch('/instructor/courses/')
  const [creating, setCreating] = useState(false)

  if (loading) return <Spinner />
  if (error) return <ErrorBox message={error} onRetry={reload} />

  const totalStudents = courses.reduce((sum, c) => sum + c.student_count, 0)
  const published = courses.filter((c) => c.is_published).length

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">{user.role === 'admin' ? 'All courses' : 'My courses'}</h1>
          <p className="mt-1 text-slate-500">
            {plural(courses.length, 'course')} · {published} published · {plural(totalStudents, 'student')} enrolled
          </p>
        </div>
        {!creating && (
          <button onClick={() => setCreating(true)} className={primaryButton}>
            <PlusIcon /> New course
          </button>
        )}
      </div>

      {creating && <NewCourseForm onCancel={() => setCreating(false)} />}

      {courses.length === 0 && !creating ? (
        <div className="mt-8">
          <EmptyState icon={BookIcon} title="No courses yet">Click "New course" to create your first one.</EmptyState>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <div key={course.id} className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
              <div className="relative">
                <CourseCover course={{ ...course, category: { name: course.category_name } }} />
                <span className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  course.is_published ? 'bg-emerald-500 text-white' : 'bg-slate-800/80 text-white'
                }`}>
                  {course.is_published ? 'Published' : 'Draft'}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <h2 className="font-bold text-slate-900">{course.title}</h2>
                {user.role === 'admin' && <p className="text-sm text-slate-500">by {course.instructor_name ?? 'nobody'}</p>}
                <p className="mt-2 text-sm text-slate-500">
                  {plural(course.unit_count, 'unit')} · {plural(course.lesson_count, 'lesson')} · {plural(course.student_count, 'student')}
                </p>
                <div className="mt-auto flex gap-2 pt-5">
                  <Link to={`/instructor/courses/${course.id}`} className={`${primaryButton} flex-1 py-2`}>Edit</Link>
                  <Link to={`/instructor/courses/${course.id}/students`} className={`${secondaryButton} py-2`} title="Students">
                    <UsersIcon /> {course.student_count}
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function NewCourseForm({ onCancel }) {
  const navigate = useNavigate()
  const categories = useFetch('/categories/')
  const [form, setForm] = useState({ title: '', description: '', category: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const res = await api.post('/instructor/courses/', form)
      navigate(`/instructor/courses/${res.data.id}`) // straight to the editor to add units and lessons
    } catch (err) {
      setError(getErrorMessage(err))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className={`${cardClass} mt-6 space-y-4`}>
      <h2 className="text-lg font-bold text-slate-900">New course</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="new-title">Title</label>
          <input id="new-title" required className={inputClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Computer Hardware Basics" />
        </div>
        <div>
          <label className={labelClass} htmlFor="new-category">Category</label>
          <select id="new-category" required className={inputClass} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            <option value="">Choose a category…</option>
            {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className={labelClass} htmlFor="new-description">Description</label>
        <textarea id="new-description" rows={3} className={inputClass} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="What will students learn?" />
      </div>
      {error && <p className="text-sm text-rose-600">{error}</p>}
      <div className="flex gap-3">
        <button disabled={busy} className={primaryButton}>{busy ? 'Creating…' : 'Create draft'}</button>
        <button type="button" onClick={onCancel} className={secondaryButton}>Cancel</button>
      </div>
      <p className="text-xs text-slate-500">New courses start as drafts. Students only see them after you publish.</p>
    </form>
  )
}

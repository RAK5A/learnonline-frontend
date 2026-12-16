import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { plural } from '../lib/format'
import CourseCover from '../components/CourseCover'
import { ErrorBox, Spinner } from '../components/Feedback'
import { BookIcon, CheckCircleIcon, ClockIcon, QuizIcon } from '../components/Icons'
import api, { getErrorMessage } from '../lib/api'
import useFetch from '../lib/useFetch'

/** A course's public page: description, curriculum titles, instructor and the Enroll button. */
export default function CourseDetail() {
  const { id } = useParams()
  const { data: course, loading, error, reload } = useFetch(`/courses/${id}/`)

  if (loading) return <Spinner />
  if (error) return <ErrorBox message={error} onRetry={reload} />

  return (
    <>
      <section className="bg-slate-900 text-white">
        <div className="mx-auto max-w-6xl px-6 py-12 lg:pr-[26rem]">
          <Link to="/courses" className="text-sm text-slate-400 hover:text-white">← All courses</Link>
          {course.category && (
            <p className="mt-4 text-sm font-semibold uppercase tracking-wider text-blue-300">{course.category.name}</p>
          )}
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{course.title}</h1>
          <p className="mt-4 text-lg text-slate-300">{course.description}</p>
          <p className="mt-6 text-sm text-slate-400">
            Created by <span className="font-semibold text-white">{course.instructor_name ?? 'LearnOnline'}</span>
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 lg:grid-cols-[1fr_22rem]">
        <Curriculum course={course} />
        <aside className="lg:-mt-48">
          <EnrollCard course={course} />
        </aside>
      </div>
    </>
  )
}

function Curriculum({ course }) {
  const unitCount = course.units.filter((u) => u.id !== null).length
  // Every unit starts open; clicking its header folds it
  const [closed, setClosed] = useState({})

  return (
    <section>
      <h2 className="text-2xl font-extrabold text-slate-900">Course content</h2>
      <p className="mt-1 text-sm text-slate-500">
        {plural(unitCount, 'unit')} · {plural(course.lesson_count, 'lesson')}
      </p>

      <div className="mt-5 divide-y divide-slate-200 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
        {course.units.map((unit) => {
          const key = unit.id ?? 'other'
          const isOpen = !closed[key]
          return (
            <div key={key}>
              <button
                onClick={() => setClosed({ ...closed, [key]: isOpen })}
                className="flex w-full items-center gap-3 bg-slate-50 px-5 py-4 text-left hover:bg-slate-100"
                aria-expanded={isOpen}
              >
                {unit.number && (
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                    {unit.number}
                  </span>
                )}
                <span className="flex-1 font-semibold text-slate-900">{unit.title}</span>
                <span className="text-sm text-slate-500">{plural(unit.lessons.length, 'lesson')}</span>
                <svg className={`size-5 text-slate-400 transition ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>
              {isOpen && (
                <ul className="py-2">
                  {unit.lessons.map((lesson) => (
                    <li key={lesson.id} className="flex items-center gap-3 px-5 py-2.5 text-slate-700">
                      <svg className="size-4 shrink-0 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 018 0v4" />
                      </svg>
                      {lesson.number && <span className="w-8 text-sm font-medium text-slate-400">{lesson.number}</span>}
                      <span>{lesson.title}</span>
                    </li>
                  ))}
                  {unit.lessons.length === 0 && <li className="px-5 py-2.5 text-sm text-slate-400">No lessons yet.</li>}
                </ul>
              )}
            </div>
          )
        })}
        {course.units.length === 0 && <p className="p-5 text-slate-500">The curriculum is being prepared.</p>}
      </div>
    </section>
  )
}

function EnrollCard({ course }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function enroll() {
    if (!user) {
      // Log in first, then come straight back to this course page
      navigate('/login', { state: { from: location } })
      return
    }
    setBusy(true)
    setError('')
    try {
      await api.post(`/courses/${course.id}/enroll/`)
      navigate(`/learn/${course.id}`)
    } catch (err) {
      setError(getErrorMessage(err))
      setBusy(false)
    }
  }

  let action
  if (course.is_enrolled) {
    action = (
      <Link to={`/learn/${course.id}`} className="block w-full rounded-xl bg-emerald-600 py-3 text-center font-semibold text-white shadow-md shadow-emerald-600/25 hover:bg-emerald-700">
        Go to course →
      </Link>
    )
  } else if (user && user.role !== 'student') {
    action = <p className="rounded-xl bg-slate-50 p-3 text-center text-sm text-slate-500">Only student accounts can enroll.</p>
  } else {
    action = (
      <button onClick={enroll} disabled={busy} className="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white shadow-md shadow-blue-600/25 hover:bg-blue-700 disabled:opacity-60">
        {busy ? 'Enrolling…' : user ? 'Enroll now' : 'Log in to enroll'}
      </button>
    )
  }

  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-xl ring-1 ring-slate-200 lg:sticky lg:top-24">
      <CourseCover course={course} size="lg" />
      <div className="space-y-4 p-6">
        <p className="text-3xl font-extrabold text-slate-900">Free</p>
        {action}
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <ul className="space-y-2 text-sm text-slate-600">
          <li className="flex items-center gap-2"><BookIcon className="size-4 text-blue-600" />{plural(course.lesson_count, 'lesson')}</li>
          <li className="flex items-center gap-2"><QuizIcon className="size-4 text-violet-600" />A quiz after each lesson</li>
          <li className="flex items-center gap-2"><CheckCircleIcon className="size-4 text-emerald-600" />Track your progress</li>
          <li className="flex items-center gap-2"><ClockIcon className="size-4 text-slate-500" />Learn at your own pace</li>
        </ul>
      </div>
    </div>
  )
}

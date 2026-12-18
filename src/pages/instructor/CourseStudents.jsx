import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { EmptyState, ErrorBox, Spinner } from '../../components/Feedback'
import { ChevronDownIcon, SearchIcon, UsersIcon } from '../../components/Icons'
import { ProgressBar, ScoreBadge } from '../../components/Progress'
import { formatDate, plural } from '../../lib/format'
import { inputClass } from '../../lib/ui'
import useFetch from '../../lib/useFetch'

/** /instructor/courses/:id/students: who is enrolled, their progress and best quiz scores. */
export default function CourseStudents() {
  const { id } = useParams()
  const { data, loading, error, reload } = useFetch(`/instructor/courses/${id}/students/`)
  const [search, setSearch] = useState('')
  const [openId, setOpenId] = useState(null) // the student whose quiz scores are shown

  if (loading) return <Spinner />
  if (error) return <ErrorBox message={error} onRetry={reload} />

  const students = data.students
  const word = search.trim().toLowerCase()
  const shown = students.filter((s) => !word || `${s.name} ${s.username} ${s.email}`.toLowerCase().includes(word))
  const finished = students.filter((s) => s.progress === 100).length
  const averageProgress = students.length ? Math.round(students.reduce((sum, s) => sum + s.progress, 0) / students.length) : 0

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <Link to={`/instructor/courses/${id}`} className="text-sm text-slate-500 hover:text-blue-600">← Back to the course</Link>
      <h1 className="mt-2 text-3xl font-extrabold text-slate-900">Students</h1>
      <p className="mt-1 text-slate-500">{data.course_title}</p>

      <div className="mt-6 grid grid-cols-3 gap-4">
        <Stat label="Enrolled" value={students.length} />
        <Stat label="Average progress" value={`${averageProgress}%`} />
        <Stat label="Finished the course" value={finished} />
      </div>

      {students.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={UsersIcon} title="No students yet">When students enroll, they show up here with their progress.</EmptyState>
        </div>
      ) : (
        <>
          <div className="relative mt-8">
            <SearchIcon className="absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
            <input className={`${inputClass} pl-11`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, username or email" />
          </div>

          <ul className="mt-4 divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
            {shown.map((s) => {
              const open = openId === s.id
              return (
                <li key={s.id}>
                  <button onClick={() => setOpenId(open ? null : s.id)} className="flex w-full flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 text-left hover:bg-slate-50" aria-expanded={open}>
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-700">
                      {s.name[0].toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-slate-900">{s.name}</span>
                      <span className="block truncate text-sm text-slate-500">@{s.username} · {s.email || 'no email'} · joined {formatDate(s.enrolled_at)}</span>
                    </span>
                    <span className="w-40">
                      <span className="mb-1 flex justify-between text-xs">
                        <span className="text-slate-500">{s.completed_count}/{data.lesson_count} lessons</span>
                        <span className="font-bold text-emerald-600">{s.progress}%</span>
                      </span>
                      <ProgressBar value={s.progress} />
                    </span>
                    <span className="text-sm text-slate-500">{plural(s.quizzes.length, 'quiz', 'quizzes')}</span>
                    <ChevronDownIcon className={`size-4 text-slate-400 transition ${open ? 'rotate-180' : ''}`} />
                  </button>
                  {open && (
                    <div className="bg-slate-50 px-5 py-4">
                      {s.quizzes.length === 0 ? (
                        <p className="text-sm text-slate-500">No quizzes taken yet.</p>
                      ) : (
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="text-left text-xs uppercase tracking-wider text-slate-500">
                              <th className="pb-2 font-semibold">Lesson</th>
                              <th className="pb-2 font-semibold">Best score</th>
                              <th className="pb-2 text-right font-semibold">Tries</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {s.quizzes.map((q) => (
                              <tr key={q.quiz_id}>
                                <td className="py-2 text-slate-800">{q.lesson_title}</td>
                                <td className="py-2"><ScoreBadge score={q.best_score} total={q.total} /></td>
                                <td className="py-2 text-right text-slate-600">{q.attempts}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
            {shown.length === 0 && <li className="px-5 py-6 text-center text-sm text-slate-500">No student matches "{search}".</li>}
          </ul>
        </>
      )}
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <p className="text-2xl font-extrabold text-slate-900">{value}</p>
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  )
}

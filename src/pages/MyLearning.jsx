import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import CourseCover from '../components/CourseCover'
import { EmptyState, ErrorBox, Spinner } from '../components/Feedback'
import { BookIcon, CheckCircleIcon, QuizIcon, TrophyIcon } from '../components/Icons'
import { ProgressBar, ScoreBadge } from '../components/Progress'
import { bestScores, formatDate, percent } from '../lib/format'
import useFetch from '../lib/useFetch'

/** The student's dashboard: enrolled courses with progress, and quiz results. */
export default function MyLearning() {
  const { user } = useAuth()
  const courses = useFetch('/my-courses/')
  const attempts = useFetch('/my-attempts/')

  if (courses.loading || attempts.loading) return <Spinner />
  if (courses.error) return <ErrorBox message={courses.error} onRetry={courses.reload} />

  const myCourses = courses.data
  const myAttempts = attempts.data ?? []
  const best = Object.values(bestScores(myAttempts))
  const lessonsDone = myCourses.reduce((sum, c) => sum + c.completed_count, 0)
  const averageBest = best.length
    ? Math.round(best.reduce((sum, b) => sum + percent(b.score, b.total), 0) / best.length)
    : null

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="text-3xl font-extrabold text-slate-900">My learning</h1>
      <p className="mt-1 text-slate-500">Welcome back, {user.first_name || user.username}. Pick up where you left off.</p>

      {/* Stats */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={BookIcon} color="bg-blue-50 text-blue-700" label="Courses" value={myCourses.length} />
        <Stat icon={CheckCircleIcon} color="bg-emerald-50 text-emerald-700" label="Lessons completed" value={lessonsDone} />
        <Stat icon={QuizIcon} color="bg-violet-50 text-violet-700" label="Quizzes taken" value={best.length} />
        <Stat icon={TrophyIcon} color="bg-amber-50 text-amber-700" label="Average best score" value={averageBest === null ? '-' : `${averageBest}%`} />
      </div>

      {/* Courses */}
      <h2 className="mt-12 text-xl font-bold text-slate-900">My courses</h2>
      {myCourses.length === 0 ? (
        <div className="mt-4">
          <EmptyState icon={BookIcon} title="You haven't enrolled in a course yet">
            <Link to="/courses" className="font-semibold text-blue-600 hover:underline">Browse the free courses</Link>
          </EmptyState>
        </div>
      ) : (
        <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {myCourses.map((course) => <MyCourseCard key={course.id} course={course} />)}
        </div>
      )}

      {/* Quiz results */}
      <h2 className="mt-12 text-xl font-bold text-slate-900">Recent quiz results</h2>
      {attempts.error && <ErrorBox message={attempts.error} onRetry={attempts.reload} />}
      {!attempts.error && myAttempts.length === 0 && (
        <div className="mt-4">
          <EmptyState icon={QuizIcon} title="No quizzes taken yet">Each lesson ends with a quick quiz. Your scores show up here.</EmptyState>
        </div>
      )}
      {myAttempts.length > 0 && (
        <div className="mt-4 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <ul className="divide-y divide-slate-100">
            {myAttempts.slice(0, 10).map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">{a.lesson_title}</p>
                  <p className="truncate text-sm text-slate-500">{a.course_title} · {formatDate(a.taken_at)}</p>
                </div>
                <ScoreBadge score={a.score} total={a.total} />
                <Link to={`/learn/${a.course_id}/quiz/${a.lesson_id}`} className="text-sm font-semibold text-violet-600 hover:underline">
                  Retake
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function Stat({ icon: StatIcon, color, label, value }) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <span className={`flex size-10 items-center justify-center rounded-xl ${color}`}><StatIcon /></span>
      <p className="mt-3 text-2xl font-extrabold text-slate-900">{value}</p>
      <p className="text-sm text-slate-500">{label}</p>
    </div>
  )
}

function MyCourseCard({ course }) {
  const action = course.progress === 0 ? 'Start course' : course.progress === 100 ? 'Review course' : 'Continue'
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:shadow-lg">
      <CourseCover course={course} />
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-bold text-slate-900">{course.title}</h3>
        <p className="text-sm text-slate-500">{course.instructor_name ?? 'LearnOnline'}</p>
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-sm">
            <span className="text-slate-500">{course.completed_count} of {course.lesson_count} lessons</span>
            <span className="font-bold text-emerald-600">{course.progress}%</span>
          </div>
          <ProgressBar value={course.progress} />
        </div>
        <Link
          to={`/learn/${course.id}`}
          className={`mt-5 rounded-xl py-2.5 text-center font-semibold ${
            course.progress === 100
              ? 'text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50'
              : 'bg-blue-600 text-white shadow-md shadow-blue-600/25 hover:bg-blue-700'
          }`}
        >
          {action}
        </Link>
      </div>
    </div>
  )
}

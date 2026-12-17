import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ErrorBox, Spinner } from '../components/Feedback'
import { CheckCircleIcon, ChevronDownIcon, ListIcon, QuizIcon, TrophyIcon } from '../components/Icons'
import Markdown from '../components/Markdown'
import { ProgressBar, ScoreBadge } from '../components/Progress'
import api, { getErrorMessage } from '../lib/api'
import { bestScores, percent } from '../lib/format'
import useFetch from '../lib/useFetch'

/**
 * The course player: one unit per page. All of a unit's lessons are sections
 * of one scrolling page; the sidebar jumps between them.
 *
 * The address says what to show:
 *   /learn/5?lesson=12  -> the unit holding lesson 12, scrolled to it
 *   /learn/5?unit=2     -> the 2nd unit, from the top
 *   /learn/5            -> the unit with your first unfinished lesson
 */
export default function CoursePlayer() {
  const { courseId } = useParams()
  const course = useFetch(`/courses/${courseId}/learn/`)
  const attempts = useFetch('/my-attempts/')

  if (course.loading) return <Spinner label="Opening your course…" />
  if (course.error) {
    return (
      <div className="px-6">
        <ErrorBox message={course.error} onRetry={course.reload} />
        <p className="text-center">
          <Link to={`/courses/${courseId}`} className="font-semibold text-blue-600 hover:underline">Go to the course page</Link>
        </p>
      </div>
    )
  }
  // key: start fresh if another course is opened
  return <Player key={course.data.id} course={course.data} best={bestScores(attempts.data)} />
}

function Player({ course, best }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [done, setDone] = useState({}) // lessonId -> true/false, for changes made on this page
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState(null) // { lessonId, message }
  const [activeId, setActiveId] = useState(null) // the lesson being read right now
  const [menuOpen, setMenuOpen] = useState(false) // the sidebar on phones

  const units = course.units
  const lessons = units.flatMap((u) => u.lessons)
  const isDone = (lesson) => done[lesson.id] ?? lesson.completed
  const completedCount = lessons.filter(isDone).length
  const progress = percent(completedCount, lessons.length)

  // ----- Which unit is on the page -----
  const lessonParam = Number(searchParams.get('lesson')) || null
  const unitParam = Number(searchParams.get('unit')) || null
  const firstUnfinished = lessons.find((l) => !l.completed) // from the server, so it doesn't jump while you tick
  const unitOf = (lessonId) => units.findIndex((u) => u.lessons.some((l) => l.id === lessonId))

  let unitIndex = 0
  if (lessonParam && unitOf(lessonParam) >= 0) unitIndex = unitOf(lessonParam)
  else if (unitParam && unitParam <= units.length) unitIndex = unitParam - 1
  else if (firstUnfinished) unitIndex = unitOf(firstUnfinished.id)
  const unit = units[unitIndex]

  // Coming back to a course you started: scroll to where you stopped
  const resumeId = !lessonParam && !unitParam && course.completed_count > 0 ? firstUnfinished?.id : null
  const scrollTarget = lessonParam ?? resumeId

  // ----- Scrolling -----
  useEffect(() => {
    if (scrollTarget) {
      document.getElementById(`lesson-${scrollTarget}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [scrollTarget, unitIndex])

  // Highlight, in the sidebar, the lesson that is on screen
  useEffect(() => {
    if (!unit) return
    const observer = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (top) setActiveId(Number(top.target.dataset.lessonId))
      },
      { rootMargin: '-80px 0px -55% 0px' }, // "on screen" = in the upper part, below the navbar
    )
    unit.lessons.forEach((l) => {
      const section = document.getElementById(`lesson-${l.id}`)
      if (section) observer.observe(section)
    })
    return () => observer.disconnect()
  }, [unit])

  function goToLesson(lessonId) {
    setMenuOpen(false)
    if (lessonId === lessonParam) {
      // Same address as now, so nothing would change: scroll by hand
      document.getElementById(`lesson-${lessonId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else {
      setSearchParams({ lesson: lessonId }, { replace: true })
    }
  }

  function goToUnit(index) {
    setSearchParams({ unit: index + 1 }, { replace: true })
  }

  // ----- Mark complete / undo -----
  async function toggleComplete(lesson) {
    const nowDone = !isDone(lesson)
    const url = `/courses/${course.id}/lessons/${lesson.id}/complete/`
    setBusyId(lesson.id)
    setError(null)
    try {
      if (nowDone) await api.post(url)
      else await api.delete(url)
      setDone((d) => ({ ...d, [lesson.id]: nowDone }))
    } catch (err) {
      setError({ lessonId: lesson.id, message: getErrorMessage(err) })
    } finally {
      setBusyId(null)
    }
  }

  const sidebar = (
    <Sidebar units={units} unitIndex={unitIndex} activeId={activeId} isDone={isDone} onLesson={goToLesson} />
  )

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Course header with overall progress */}
      <div className="mb-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="min-w-0 flex-1">
            <Link to="/my-learning" className="text-sm text-slate-500 hover:text-blue-600">← My learning</Link>
            <h1 className="truncate text-xl font-extrabold text-slate-900 sm:text-2xl">{course.title}</h1>
          </div>
          <div className="w-full sm:w-64">
            <div className="mb-1.5 flex justify-between text-sm">
              <span className="text-slate-500">{completedCount} of {lessons.length} lessons</span>
              <span className="font-bold text-emerald-600">{progress}%</span>
            </div>
            <ProgressBar value={progress} />
          </div>
        </div>
        {progress === 100 && (
          <div className="mt-4 flex items-center gap-3 rounded-xl bg-linear-to-r from-emerald-500 to-teal-500 p-4 text-white">
            <TrophyIcon className="size-8 shrink-0" />
            <div>
              <p className="font-bold">You finished this course. Great work!</p>
              <p className="text-sm text-emerald-50">Retake any quiz to improve your best score.</p>
            </div>
          </div>
        )}
      </div>

      {/* Phones: the sidebar opens as a panel */}
      <button
        onClick={() => setMenuOpen(!menuOpen)}
        className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl bg-white py-3 font-semibold text-slate-700 shadow-sm ring-1 ring-slate-200 lg:hidden"
      >
        <ListIcon /> {menuOpen ? 'Hide course content' : 'Course content'}
      </button>
      {menuOpen && <div className="mb-6 lg:hidden">{sidebar}</div>}

      <div className="lg:grid lg:grid-cols-[19rem_1fr] lg:gap-8">
        <aside className="hidden lg:block">
          <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto">{sidebar}</div>
        </aside>

        <div className="min-w-0">
          {!unit ? (
            <p className="rounded-2xl bg-white p-8 text-center text-slate-500 ring-1 ring-slate-200">This course has no lessons yet.</p>
          ) : (
            <>
              <div className="mb-6">
                <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
                  {unit.number ? `Unit ${unit.number} of ${units.filter((u) => u.number).length}` : 'Extra'}
                </p>
                <h2 className="mt-1 text-3xl font-extrabold text-slate-900">{unit.title}</h2>
              </div>

              <div className="space-y-8">
                {unit.lessons.map((lesson) => (
                  <LessonSection
                    key={lesson.id}
                    course={course}
                    lesson={lesson}
                    done={isDone(lesson)}
                    busy={busyId === lesson.id}
                    error={error?.lessonId === lesson.id ? error.message : ''}
                    best={best[lesson.id]}
                    onToggle={() => toggleComplete(lesson)}
                  />
                ))}
                {unit.lessons.length === 0 && (
                  <p className="rounded-2xl bg-white p-8 text-center text-slate-500 ring-1 ring-slate-200">No lessons in this unit yet.</p>
                )}
              </div>

              {/* Previous / next unit */}
              <div className="mt-10 grid gap-3 sm:grid-cols-2">
                {unitIndex > 0 ? (
                  <button onClick={() => goToUnit(unitIndex - 1)} className="rounded-xl bg-white p-4 text-left shadow-sm ring-1 ring-slate-200 hover:ring-blue-300">
                    <span className="text-sm text-slate-500">← Previous</span>
                    <span className="block font-semibold text-slate-900">{units[unitIndex - 1].title}</span>
                  </button>
                ) : <span />}
                {unitIndex < units.length - 1 && (
                  <button onClick={() => goToUnit(unitIndex + 1)} className="rounded-xl bg-blue-600 p-4 text-right text-white shadow-md shadow-blue-600/25 hover:bg-blue-700">
                    <span className="text-sm text-blue-100">Next unit →</span>
                    <span className="block font-semibold">{units[unitIndex + 1].title}</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function Sidebar({ units, unitIndex, activeId, isDone, onLesson }) {
  const [closed, setClosed] = useState({}) // every unit starts open

  return (
    <nav className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
      <p className="border-b border-slate-100 px-4 py-3 text-sm font-bold uppercase tracking-wider text-slate-500">Course content</p>
      {units.map((unit, index) => {
        const key = unit.id ?? 'other'
        const isOpen = !closed[key]
        const finished = unit.lessons.filter(isDone).length
        return (
          <div key={key} className="border-b border-slate-100 last:border-0">
            <button
              onClick={() => setClosed({ ...closed, [key]: isOpen })}
              className={`flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 ${index === unitIndex ? 'bg-slate-50' : ''}`}
              aria-expanded={isOpen}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-slate-900">
                  {unit.number ? `${unit.number}. ` : ''}{unit.title}
                </span>
                <span className="text-xs text-slate-500">{finished}/{unit.lessons.length} done</span>
              </span>
              <ChevronDownIcon className={`size-4 shrink-0 text-slate-400 transition ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
              <ul className="pb-2">
                {unit.lessons.map((lesson) => {
                  const active = index === unitIndex && lesson.id === activeId
                  const complete = isDone(lesson)
                  return (
                    <li key={lesson.id}>
                      <button
                        onClick={() => onLesson(lesson.id)}
                        className={`flex w-full items-start gap-2.5 border-l-4 px-4 py-2 text-left text-sm ${
                          active ? 'border-blue-600 bg-blue-50 font-semibold text-blue-700' : 'border-transparent text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {complete ? (
                          <CheckCircleIcon className="mt-px size-4 shrink-0 text-emerald-500" />
                        ) : (
                          <span className="mt-px size-4 shrink-0 rounded-full border-2 border-slate-300" />
                        )}
                        {lesson.number && <span className="shrink-0 text-slate-400">{lesson.number}</span>}
                        <span>{lesson.title}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )
      })}
    </nav>
  )
}

function LessonSection({ course, lesson, done, busy, error, best, onToggle }) {
  return (
    <section
      id={`lesson-${lesson.id}`}
      data-lesson-id={lesson.id}
      className="scroll-mt-24 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8"
    >
      <header className="flex flex-wrap items-center gap-3 border-b border-slate-100 pb-5">
        {lesson.number && (
          <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-sm font-bold text-blue-700">{lesson.number}</span>
        )}
        <h3 className="flex-1 text-2xl font-extrabold text-slate-900">{lesson.title}</h3>
        {done && (
          <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            <CheckCircleIcon className="size-4" /> Completed
          </span>
        )}
      </header>

      <div className="mt-6">
        <Markdown>{lesson.content}</Markdown>
      </div>

      <footer className="mt-8 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-6">
        {done ? (
          <>
            <span className="flex items-center gap-2 rounded-xl bg-emerald-50 px-5 py-2.5 font-semibold text-emerald-700 ring-1 ring-emerald-200">
              <CheckCircleIcon /> Completed
            </span>
            <button onClick={onToggle} disabled={busy} className="text-sm text-slate-500 hover:text-slate-800 hover:underline disabled:opacity-50">
              {busy ? 'Saving…' : 'Undo'}
            </button>
          </>
        ) : (
          <button
            onClick={onToggle}
            disabled={busy}
            className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 font-semibold text-white shadow-md shadow-emerald-600/25 hover:bg-emerald-700 disabled:opacity-60"
          >
            <CheckCircleIcon /> {busy ? 'Saving…' : 'Mark complete'}
          </button>
        )}

        {lesson.quiz && (
          <Link
            to={`/learn/${course.id}/quiz/${lesson.id}`}
            className="flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 font-semibold text-white shadow-md shadow-violet-600/25 hover:bg-violet-700"
          >
            <QuizIcon /> {best ? 'Retake quiz' : 'Take quiz'}
          </Link>
        )}
        {best && (
          <span className="flex items-center gap-2 text-sm text-slate-500">
            Best score <ScoreBadge score={best.score} total={best.total} />
          </span>
        )}
        {error && <p className="w-full text-sm text-rose-600">{error}</p>}
      </footer>
    </section>
  )
}

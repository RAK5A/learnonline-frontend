import { useState } from 'react'
import { Link } from 'react-router-dom'
import CourseCover from '../../components/CourseCover'
import { EmptyState, ErrorBox, Spinner } from '../../components/Feedback'
import { CheckCircleIcon, EyeIcon } from '../../components/Icons'
import api, { getErrorMessage } from '../../lib/api'
import { formatDateTime, plural } from '../../lib/format'
import { inputClass, secondaryButton } from '../../lib/ui'

/** Courses waiting for review, oldest request first. Approve, or send back with a note. */
export default function AdminReview({ pending }) {
  if (pending.loading) return <Spinner />
  if (pending.error) return <ErrorBox message={pending.error} onRetry={pending.reload} />
  if (pending.data.length === 0) {
    return <EmptyState icon={CheckCircleIcon} title="All caught up">No courses are waiting for review.</EmptyState>
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-500">
        Open a course to read its lessons and quizzes (it opens in the course editor), then approve it or send it back.
      </p>
      {pending.data.map((course) => <ReviewCard key={course.id} course={course} onDone={pending.reload} />)}
    </div>
  )
}

function ReviewCard({ course, onDone }) {
  const [rejecting, setRejecting] = useState(false)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function decide(decision) {
    setBusy(true)
    setError('')
    try {
      await api.post(`/admin/courses/${course.id}/review/`, decision === 'reject' ? { decision, note } : { decision })
      onDone() // reload the queue; this course leaves it
    } catch (err) {
      setError(getErrorMessage(err))
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 sm:flex-row">
      <div className="sm:w-56 sm:shrink-0">
        <CourseCover course={{ ...course, category: { name: course.category_name } }} />
      </div>
      <div className="flex-1 p-5">
        <h2 className="text-lg font-bold text-slate-900">{course.title}</h2>
        <p className="text-sm text-slate-500">
          by {course.instructor_name ?? 'nobody'} · {plural(course.lesson_count, 'lesson')} · sent {formatDateTime(course.submitted_at)}
        </p>
        {course.review_note && (
          <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
            <span className="font-semibold">Your last note:</span> {course.review_note}
          </p>
        )}

        {rejecting ? (
          <div className="mt-4 space-y-2">
            <label className="text-sm font-semibold text-slate-700" htmlFor={`note-${course.id}`}>What should the instructor fix?</label>
            <textarea
              id={`note-${course.id}`}
              rows={3}
              autoFocus
              className={inputClass}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Lesson 2.1 is empty, and the quiz for 1.3 has only one question."
            />
            <div className="flex gap-2">
              <button
                onClick={() => decide('reject')}
                disabled={busy || !note.trim()}
                className="rounded-xl bg-amber-500 px-4 py-2.5 font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
              >
                {busy ? 'Sending…' : 'Send back to instructor'}
              </button>
              <button onClick={() => setRejecting(false)} className={secondaryButton}>Cancel</button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to={`/instructor/courses/${course.id}`} className={secondaryButton}><EyeIcon className="size-4" /> Open course</Link>
            <button
              onClick={() => decide('approve')}
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 font-semibold text-white shadow-md shadow-emerald-600/25 hover:bg-emerald-700 disabled:opacity-60"
            >
              <CheckCircleIcon className="size-4" /> {busy ? 'Publishing…' : 'Approve and publish'}
            </button>
            <button onClick={() => setRejecting(true)} className="rounded-xl px-4 py-2.5 font-semibold text-amber-700 ring-1 ring-amber-300 hover:bg-amber-50">
              Send back
            </button>
          </div>
        )}
        {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
      </div>
    </div>
  )
}

import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { EmptyState, ErrorBox, Spinner } from '../components/Feedback'
import { QuizIcon, TrophyIcon } from '../components/Icons'
import { ProgressBar } from '../components/Progress'
import api, { getErrorMessage, mediaUrl } from '../lib/api'
import { percent, plural } from '../lib/format'
import useFetch from '../lib/useFetch'

const LETTERS = 'ABCDEFGHIJ'

/** A lesson's quiz. The server checks the answers, so the correct ones never reach the browser. */
export default function QuizPage() {
  const { courseId, lessonId } = useParams()
  const { data: quiz, loading, error, reload } = useFetch(`/courses/${courseId}/lessons/${lessonId}/quiz/`)
  const backUrl = `/learn/${courseId}?lesson=${lessonId}`

  if (loading) return <Spinner label="Loading quiz…" />
  if (error) {
    return (
      <div className="px-6">
        <ErrorBox message={error} onRetry={reload} />
        <p className="text-center"><Link to={backUrl} className="font-semibold text-blue-600 hover:underline">Back to the lesson</Link></p>
      </div>
    )
  }
  return <Quiz key={quiz.id} quiz={quiz} courseId={courseId} lessonId={lessonId} backUrl={backUrl} onReload={reload} />
}

function Quiz({ quiz, courseId, lessonId, backUrl, onReload }) {
  const [answers, setAnswers] = useState({}) // { questionId: choiceId }
  const [result, setResult] = useState(null) // { score, total } after submitting
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [outdated, setOutdated] = useState(false) // the instructor saved the quiz in the meantime

  const total = quiz.questions.length
  const answered = Object.keys(answers).length

  async function submit() {
    setBusy(true)
    setError('')
    try {
      const res = await api.post(`/courses/${courseId}/lessons/${lessonId}/quiz/submit/`, { answers })
      setResult(res.data)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setError(getErrorMessage(err))
      setOutdated(Boolean(err.response?.data?.quiz_changed))
    } finally {
      setBusy(false)
    }
  }

  function retake() {
    setAnswers({})
    setResult(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (result) return <Result result={result} quiz={quiz} backUrl={backUrl} onRetake={retake} />

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link to={backUrl} className="text-sm text-slate-500 hover:text-violet-600">← Back to the lesson</Link>

      <div className="mt-3 overflow-hidden rounded-2xl bg-linear-to-br from-violet-600 to-indigo-700 p-6 text-white shadow-lg sm:p-8">
        <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-violet-200">
          <QuizIcon className="size-4" /> Quiz · {quiz.lesson_title}
        </p>
        <h1 className="mt-2 text-3xl font-extrabold">{quiz.title}</h1>
        <p className="mt-2 text-violet-100">{plural(total, 'question')}. Pick one answer for each, then submit.</p>
      </div>

      {total === 0 ? (
        <div className="mt-6"><EmptyState icon={QuizIcon} title="No questions yet">The instructor hasn't added questions to this quiz.</EmptyState></div>
      ) : (
        <>
          <ol className="mt-6 space-y-5">
            {quiz.questions.map((question, qIndex) => (
              <li key={question.id} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
                <p className="text-sm font-semibold text-violet-600">Question {qIndex + 1} of {total}</p>
                <h2 className="mt-1 text-lg font-bold text-slate-900">{question.text}</h2>
                {question.image && (
                  <img src={mediaUrl(question.image)} alt="" className="mt-4 max-h-72 rounded-xl ring-1 ring-slate-200" />
                )}
                <div className="mt-4 space-y-2.5" role="radiogroup">
                  {question.choices.map((choice, cIndex) => {
                    const selected = answers[question.id] === choice.id
                    return (
                      <label
                        key={choice.id}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl p-3.5 ring-1 transition ${
                          selected ? 'bg-violet-50 ring-2 ring-violet-500' : 'ring-slate-200 hover:bg-slate-50 hover:ring-violet-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`question-${question.id}`}
                          checked={selected}
                          onChange={() => setAnswers({ ...answers, [question.id]: choice.id })}
                          className="sr-only"
                        />
                        <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                          selected ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {LETTERS[cIndex]}
                        </span>
                        <span className="text-slate-800">{choice.text}</span>
                      </label>
                    )
                  })}
                </div>
              </li>
            ))}
          </ol>

          {/* Stays at the bottom of the screen while scrolling */}
          <div className="sticky bottom-4 mt-6 rounded-2xl bg-white/90 p-4 shadow-xl ring-1 ring-slate-200 backdrop-blur">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <p className="mb-1.5 text-sm text-slate-600">{answered} of {total} answered</p>
                <ProgressBar value={percent(answered, total)} />
              </div>
              <button
                onClick={outdated ? onReload : submit}
                disabled={busy || answered < total}
                className="rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white shadow-md shadow-violet-600/25 hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? 'Checking…' : outdated ? 'Load new questions' : 'Submit'}
              </button>
            </div>
            {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
          </div>
        </>
      )}
    </div>
  )
}

function Result({ result, quiz, backUrl, onRetake }) {
  const pct = percent(result.score, result.total)
  const tone =
    pct >= 80 ? { ring: 'text-emerald-500', title: 'Excellent work!' }
      : pct >= 50 ? { ring: 'text-amber-500', title: 'Good effort!' }
        : { ring: 'text-rose-500', title: 'Keep practicing' }
  const circle = 2 * Math.PI * 52 // the length of the ring's outline

  return (
    <div className="mx-auto max-w-lg px-4 py-12 text-center sm:px-6">
      <div className="rounded-3xl bg-white p-8 shadow-xl ring-1 ring-slate-200">
        <p className="text-sm font-semibold uppercase tracking-wider text-violet-600">{quiz.title}</p>

        <div className="relative mx-auto mt-6 size-40">
          <svg className="size-full -rotate-90" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" fill="none" strokeWidth="10" className="stroke-slate-100" />
            <circle
              cx="60" cy="60" r="52" fill="none" strokeWidth="10" strokeLinecap="round"
              stroke="currentColor" className={`${tone.ring} transition-all duration-700`}
              strokeDasharray={circle} strokeDashoffset={circle * (1 - pct / 100)}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-4xl font-black text-slate-900">{result.score}/{result.total}</span>
            <span className="text-sm font-semibold text-slate-500">{pct}%</span>
          </div>
        </div>

        <h1 className="mt-6 flex items-center justify-center gap-2 text-2xl font-extrabold text-slate-900">
          {pct === 100 && <TrophyIcon className="size-7 text-amber-500" />} {tone.title}
        </h1>
        <p className="mt-2 text-slate-500">
          {pct === 100
            ? 'A perfect score. You really know this lesson.'
            : 'Review the lesson and try again to raise your best score. Every attempt is saved.'}
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button onClick={onRetake} className="flex-1 rounded-xl px-5 py-3 font-semibold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-50">
            Retake quiz
          </button>
          <Link to={backUrl} className="flex-1 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white shadow-md shadow-blue-600/25 hover:bg-blue-700">
            Back to the lesson
          </Link>
        </div>
      </div>
    </div>
  )
}

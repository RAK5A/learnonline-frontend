import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ConfirmDialog from '../../components/ConfirmDialog'
import { ErrorBox, Spinner } from '../../components/Feedback'
import { ArrowDownIcon, ArrowUpIcon, ImageIcon, PlusIcon, QuizIcon, TrashIcon } from '../../components/Icons'
import UnsavedWarning from '../../components/UnsavedWarning'
import api, { firstMessage, getErrorMessage, mediaUrl } from '../../lib/api'
import { plural } from '../../lib/format'
import { cardClass, dangerButton, iconButton, inputClass, labelClass, primaryButton, secondaryButton } from '../../lib/ui'
import useFetch from '../../lib/useFetch'

const LETTERS = 'ABCDEFGHIJ'
let nextKey = 1 // React needs a stable key for questions and choices that have no id yet
const newChoice = () => ({ key: nextKey++, text: '', is_correct: false })
const newQuestion = () => ({ key: nextKey++, id: undefined, text: '', image: null, choices: [newChoice(), newChoice(), newChoice(), newChoice()] })

/** Turn the server's quiz into what the form edits (adds keys). */
function toDraft(quiz) {
  return {
    title: quiz.title,
    questions: quiz.questions.map((q) => ({
      key: nextKey++, id: q.id, text: q.text, image: q.image,
      choices: q.choices.map((c) => ({ key: nextKey++, text: c.text, is_correct: c.is_correct })),
    })),
  }
}

/** What gets sent to the server. Sending a question's id keeps its picture. */
function toPayload(draft) {
  return {
    title: draft.title,
    questions: draft.questions.map((q) => ({
      id: q.id, text: q.text, choices: q.choices.map((c) => ({ text: c.text, is_correct: c.is_correct })),
    })),
  }
}

/** Problems to fix before saving, by question key. The server checks the same rules. */
function findProblems(draft) {
  const problems = {}
  draft.questions.forEach((q) => {
    if (!q.text.trim()) problems[q.key] = 'Write the question.'
    else if (q.choices.length < 2) problems[q.key] = 'Give at least 2 choices.'
    else if (q.choices.some((c) => !c.text.trim())) problems[q.key] = 'Fill in every choice, or remove the empty ones.'
    else if (q.choices.filter((c) => c.is_correct).length !== 1) problems[q.key] = 'Mark the correct answer.'
  })
  return problems
}

/** /instructor/courses/:id/lessons/:lessonId/quiz: build the lesson's quiz. */
export default function QuizBuilder() {
  const { id, lessonId } = useParams()
  const lesson = useFetch(`/instructor/courses/${id}/lessons/${lessonId}/`)
  const url = `/instructor/courses/${id}/lessons/${lessonId}/quiz/`
  const [state, setState] = useState({ url: null }) // { url, quiz } or { url, error }

  useEffect(() => {
    let ignore = false
    api.get(url)
      .then((res) => { if (!ignore) setState({ url, quiz: res.data }) })
      .catch((err) => {
        if (ignore) return
        // 404 just means "no quiz yet": start an empty one
        if (err.response?.status === 404) setState({ url, quiz: null })
        else setState({ url, error: getErrorMessage(err) })
      })
    return () => { ignore = true }
  }, [url])

  if (lesson.error) return <ErrorBox message={lesson.error} onRetry={lesson.reload} />
  if (state.error) return <ErrorBox message={state.error} />
  if (!lesson.data || state.url !== url) return <Spinner />

  return <Builder key={url} url={url} courseId={id} lesson={lesson.data} initialQuiz={state.quiz} />
}

function Builder({ url, courseId, lesson, initialQuiz }) {
  const startDraft = initialQuiz ? toDraft(initialQuiz) : { title: `${lesson.title} quiz`, questions: [newQuestion()] }
  const [draft, setDraft] = useState(startDraft)
  // The quiz as it was last saved (or the empty form, for a new quiz)
  const [savedJson, setSavedJson] = useState(JSON.stringify(toPayload(startDraft)))
  const [exists, setExists] = useState(Boolean(initialQuiz))
  const [problems, setProblems] = useState({})
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const dirty = JSON.stringify(toPayload(draft)) !== savedJson

  const setQuestion = (key, change) =>
    setDraft((d) => ({ ...d, questions: d.questions.map((q) => (q.key === key ? { ...q, ...change } : q)) }))
  const setChoices = (q, choices) => setQuestion(q.key, { choices })

  function moveQuestion(index, direction) {
    const questions = [...draft.questions]
    ;[questions[index], questions[index + direction]] = [questions[index + direction], questions[index]]
    setDraft({ ...draft, questions })
  }

  async function save() {
    const found = findProblems(draft)
    setProblems(found)
    setMessage(null)
    if (Object.keys(found).length) {
      setMessage({ ok: false, text: 'Fix the questions marked in red first.' })
      return
    }
    setBusy(true)
    try {
      const res = await api.put(url, toPayload(draft))
      const fresh = toDraft(res.data) // questions get new ids after every save
      setDraft(fresh)
      setSavedJson(JSON.stringify(toPayload(fresh)))
      setExists(true)
      setMessage({ ok: true, text: 'Quiz saved.' })
    } catch (err) {
      // If the server refused some questions, show its message on those questions
      const refused = {}
      draft.questions.forEach((q, i) => {
        const text = firstMessage(err.response?.data?.questions?.[i])
        if (text) refused[q.key] = text
      })
      setProblems(refused)
      setMessage({ ok: false, text: Object.keys(refused).length ? 'Fix the questions marked in red first.' : getErrorMessage(err) })
    } finally {
      setBusy(false)
    }
  }

  async function deleteQuiz() {
    setBusy(true)
    try {
      await api.delete(url)
      const empty = { title: `${lesson.title} quiz`, questions: [newQuestion()] }
      setDraft(empty)
      setSavedJson(JSON.stringify(toPayload(empty)))
      setExists(false)
      setConfirmDelete(false)
      setMessage({ ok: true, text: 'Quiz deleted.' })
    } catch (err) {
      setMessage({ ok: false, text: getErrorMessage(err) })
    } finally {
      setBusy(false)
    }
  }

  // Question pictures are saved straight away, separately from the quiz
  async function uploadImage(q, file) {
    const data = new FormData()
    data.append('image', file)
    try {
      const res = await api.put(`${url}questions/${q.id}/image/`, data)
      setQuestion(q.key, { image: res.data.image })
    } catch (err) {
      setProblems({ ...problems, [q.key]: getErrorMessage(err) })
    }
  }

  async function removeImage(q) {
    try {
      await api.delete(`${url}questions/${q.id}/image/`)
      setQuestion(q.key, { image: null })
    } catch (err) {
      setProblems({ ...problems, [q.key]: getErrorMessage(err) })
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <UnsavedWarning when={dirty} />
      <Link to={`/instructor/courses/${courseId}`} className="text-sm text-slate-500 hover:text-blue-600">← Back to the course</Link>

      <div className="mt-3 rounded-2xl bg-linear-to-br from-violet-600 to-indigo-700 p-6 text-white shadow-lg">
        <p className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-violet-200">
          <QuizIcon className="size-4" /> Quiz builder · {lesson.title}
        </p>
        <label className="sr-only" htmlFor="quiz-title">Quiz title</label>
        <input
          id="quiz-title"
          value={draft.title}
          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          className="mt-2 w-full rounded-lg bg-white/10 px-3 py-2 text-2xl font-extrabold text-white placeholder:text-violet-200 focus:outline-none focus:ring-2 focus:ring-white/60"
          placeholder="Quiz title"
        />
        <p className="mt-2 text-sm text-violet-100">
          {plural(draft.questions.length, 'question')}. {exists ? 'Students can take this quiz.' : 'Not saved yet: students don\'t see it.'}
        </p>
      </div>

      <ol className="mt-6 space-y-5">
        {draft.questions.map((q, index) => (
          <li key={q.key} className={`${cardClass} ${problems[q.key] ? 'ring-2 ring-rose-300' : ''}`}>
            <div className="flex items-center gap-2">
              <span className="font-bold text-violet-600">Question {index + 1}</span>
              <div className="ml-auto flex">
                <button className={iconButton} disabled={index === 0} onClick={() => moveQuestion(index, -1)} title="Move up"><ArrowUpIcon className="size-4" /></button>
                <button className={iconButton} disabled={index === draft.questions.length - 1} onClick={() => moveQuestion(index, 1)} title="Move down"><ArrowDownIcon className="size-4" /></button>
                <button
                  className={`${iconButton} hover:text-rose-600`}
                  disabled={draft.questions.length === 1}
                  onClick={() => setDraft({ ...draft, questions: draft.questions.filter((x) => x.key !== q.key) })}
                  title="Remove question"
                >
                  <TrashIcon className="size-4" />
                </button>
              </div>
            </div>

            <label className="sr-only" htmlFor={`q-${q.key}`}>Question text</label>
            <input id={`q-${q.key}`} className={`${inputClass} mt-2`} value={q.text} onChange={(e) => setQuestion(q.key, { text: e.target.value })} placeholder="e.g. Which part is the brain of the computer?" />

            <div className="mt-3">
              {q.image ? (
                <div className="flex items-end gap-3">
                  <img src={mediaUrl(q.image)} alt="" className="max-h-40 rounded-xl ring-1 ring-slate-200" />
                  <button onClick={() => removeImage(q)} className="text-sm font-semibold text-rose-600 hover:underline">Remove picture</button>
                </div>
              ) : q.id ? (
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline">
                  <ImageIcon className="size-4" /> Add a picture (optional)
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => { if (e.target.files[0]) uploadImage(q, e.target.files[0]); e.target.value = '' }} />
                </label>
              ) : (
                <p className="text-xs text-slate-400">Save the quiz first to add a picture to this question.</p>
              )}
            </div>

            {/* Choices: the radio button marks the correct one */}
            <p className={`${labelClass} mt-4`}>Choices <span className="font-normal text-slate-500">(pick the correct one)</span></p>
            <div className="space-y-2">
              {q.choices.map((c, cIndex) => (
                <div key={c.key} className={`flex items-center gap-2 rounded-xl p-1.5 pl-3 ring-1 ${c.is_correct ? 'bg-emerald-50 ring-emerald-300' : 'ring-slate-200'}`}>
                  <input
                    type="radio"
                    name={`correct-${q.key}`}
                    checked={c.is_correct}
                    onChange={() => setChoices(q, q.choices.map((x) => ({ ...x, is_correct: x.key === c.key })))}
                    className="size-4 accent-emerald-600"
                    aria-label={`Choice ${LETTERS[cIndex]} is correct`}
                  />
                  <span className="w-5 text-sm font-bold text-slate-500">{LETTERS[cIndex]}</span>
                  <input
                    className="min-w-0 flex-1 rounded-lg bg-transparent px-2 py-1.5 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={c.text}
                    onChange={(e) => setChoices(q, q.choices.map((x) => (x.key === c.key ? { ...x, text: e.target.value } : x)))}
                    placeholder={`Choice ${LETTERS[cIndex]}`}
                  />
                  {c.is_correct && <span className="text-xs font-bold text-emerald-700">Correct</span>}
                  <button
                    className={`${iconButton} size-8 hover:text-rose-600`}
                    disabled={q.choices.length <= 2}
                    onClick={() => setChoices(q, q.choices.filter((x) => x.key !== c.key))}
                    title="Remove choice"
                  >
                    <TrashIcon className="size-4" />
                  </button>
                </div>
              ))}
            </div>
            {q.choices.length < LETTERS.length && (
              <button onClick={() => setChoices(q, [...q.choices, newChoice()])} className="mt-2 text-sm font-semibold text-blue-600 hover:underline">
                + Add choice
              </button>
            )}
            {problems[q.key] && <p className="mt-3 text-sm font-medium text-rose-600">{problems[q.key]}</p>}
          </li>
        ))}
      </ol>

      <button onClick={() => setDraft({ ...draft, questions: [...draft.questions, newQuestion()] })} className={`${secondaryButton} mt-5 w-full border-2 border-dashed border-slate-300 ring-0`}>
        <PlusIcon /> Add question
      </button>

      <div className="sticky bottom-4 mt-6 flex flex-wrap items-center gap-3 rounded-2xl bg-white/90 p-4 shadow-xl ring-1 ring-slate-200 backdrop-blur">
        <button onClick={save} disabled={busy || (exists && !dirty)} className={primaryButton}>{busy ? 'Saving…' : exists ? 'Save changes' : 'Create quiz'}</button>
        {dirty && <span className="text-sm font-medium text-amber-600">Unsaved changes</span>}
        {message && <span className={`text-sm ${message.ok ? 'text-emerald-600' : 'text-rose-600'}`}>{message.text}</span>}
        {exists && (
          <button onClick={() => setConfirmDelete(true)} className={`${dangerButton} ml-auto`}><TrashIcon className="size-4" /> Delete quiz</button>
        )}
      </div>

      {confirmDelete && (
        <ConfirmDialog title="Delete this quiz?" busy={busy} onConfirm={deleteQuiz} onCancel={() => setConfirmDelete(false)}>
          This also deletes <strong>every student's attempts and scores</strong> for this quiz. This can't be undone.
        </ConfirmDialog>
      )}
    </div>
  )
}

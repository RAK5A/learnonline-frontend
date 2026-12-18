import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ConfirmDialog from '../../components/ConfirmDialog'
import { ErrorBox, Spinner } from '../../components/Feedback'
import { ImageIcon, PlusIcon, QuizIcon, TrashIcon } from '../../components/Icons'
import Markdown from '../../components/Markdown'
import api, { getErrorMessage, mediaUrl } from '../../lib/api'
import { cardClass, groupCurriculum, inputClass, labelClass, primaryButton, secondaryButton } from '../../lib/ui'
import useFetch from '../../lib/useFetch'

/** /instructor/courses/:id/lessons/:lessonId: title, unit, Markdown content and pictures. */
export default function LessonEditor() {
  const { id, lessonId } = useParams()
  const lesson = useFetch(`/instructor/courses/${id}/lessons/${lessonId}/`)
  const units = useFetch(`/instructor/courses/${id}/units/`)

  const failed = lesson.error || units.error
  if (failed) return <ErrorBox message={failed} onRetry={() => { lesson.reload(); units.reload() }} />
  if (!lesson.data || !units.data) return <Spinner />
  return <Editor key={lesson.data.id} courseId={Number(id)} initial={lesson.data} units={groupCurriculum(units.data, [])} />
}

function Editor({ courseId, initial, units }) {
  const [saved, setSaved] = useState(initial) // what the server has
  const [form, setForm] = useState({ title: initial.title, unit: initial.unit ?? '', content: initial.content })
  const [tab, setTab] = useState('write')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const textareaRef = useRef(null)

  const dirty = form.title !== saved.title || (form.unit || null) !== saved.unit || form.content !== saved.content
  const base = `/instructor/courses/${courseId}/lessons/${initial.id}/`

  // Warn before closing or refreshing the tab with unsaved work
  useEffect(() => {
    if (!dirty) return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  async function save(e) {
    e?.preventDefault()
    setBusy(true)
    setMessage(null)
    try {
      const res = await api.patch(base, { title: form.title, unit: form.unit || null, content: form.content })
      setSaved(res.data)
      setMessage({ ok: true, text: 'Saved.' })
    } catch (err) {
      setMessage({ ok: false, text: getErrorMessage(err) })
    } finally {
      setBusy(false)
    }
  }

  /** Put a picture's snippet where the cursor is (or at the end). */
  function insert(snippet) {
    const textarea = textareaRef.current
    const start = textarea ? textarea.selectionStart : form.content.length
    const end = textarea ? textarea.selectionEnd : form.content.length
    const content = `${form.content.slice(0, start)}\n${snippet}\n${form.content.slice(end)}`
    setForm({ ...form, content })
    setTab('write')
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <Link to={`/instructor/courses/${courseId}`} className="text-sm text-slate-500 hover:text-blue-600">← Back to the course</Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="flex-1 text-3xl font-extrabold text-slate-900">Edit lesson</h1>
        <Link to={`/instructor/courses/${courseId}/lessons/${initial.id}/quiz`} className={secondaryButton}>
          <QuizIcon className="size-4 text-violet-600" /> {saved.has_quiz ? 'Edit quiz' : 'Add quiz'}
        </Link>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_18rem]">
        <form onSubmit={save} className={`${cardClass} min-w-0 space-y-4`}>
          <div className="grid gap-4 sm:grid-cols-[1fr_14rem]">
            <div>
              <label className={labelClass} htmlFor="title">Title</label>
              <input id="title" required className={inputClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className={labelClass} htmlFor="unit">Unit</label>
              <select id="unit" className={inputClass} value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value ? Number(e.target.value) : '' })}>
                {units.map((u) => <option key={u.id} value={u.id}>{u.number}. {u.title}</option>)}
                <option value="">No unit (Other lessons)</option>
              </select>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className={labelClass}>Content</span>
              <div className="flex rounded-lg bg-slate-100 p-1 text-sm font-semibold">
                {['write', 'preview'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={`rounded-md px-3 py-1 capitalize ${tab === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            {tab === 'write' ? (
              <textarea
                ref={textareaRef}
                rows={22}
                className={`${inputClass} font-mono text-sm leading-relaxed`}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
                placeholder="Write the lesson in Markdown…"
              />
            ) : (
              <div className="min-h-[20rem] rounded-xl p-5 ring-1 ring-slate-200">
                {form.content.trim() ? <Markdown>{form.content}</Markdown> : <p className="text-slate-400">Nothing to preview yet.</p>}
              </div>
            )}
          </div>

          {/* Stays visible at the bottom while editing long lessons */}
          <div className="sticky bottom-4 flex items-center gap-3 rounded-xl bg-white/90 py-2 backdrop-blur">
            <button disabled={busy || !dirty} className={primaryButton}>{busy ? 'Saving…' : 'Save lesson'}</button>
            {dirty && <span className="text-sm font-medium text-amber-600">Unsaved changes</span>}
            {!dirty && message && <span className={`text-sm ${message.ok ? 'text-emerald-600' : 'text-rose-600'}`}>{message.text}</span>}
            {dirty && message && !message.ok && <span className="text-sm text-rose-600">{message.text}</span>}
          </div>
        </form>

        <div className="space-y-6">
          <Pictures base={base} onInsert={insert} />
          <MarkdownHelp />
        </div>
      </div>
    </div>
  )
}

function Pictures({ base, onInsert }) {
  const images = useFetch(`${base}images/`)
  const [added, setAdded] = useState([]) // uploaded on this page
  const [removed, setRemoved] = useState([]) // ids deleted on this page
  const [caption, setCaption] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [toDelete, setToDelete] = useState(null)

  const list = [...(images.data ?? []), ...added].filter((img) => !removed.includes(img.id))

  async function upload(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    const data = new FormData()
    data.append('image', file)
    data.append('caption', caption)
    setBusy(true)
    setError('')
    try {
      const res = await api.post(`${base}images/`, data)
      setAdded([...added, res.data])
      setCaption('')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setBusy(true)
    try {
      await api.delete(`${base}images/${toDelete.id}/`)
      setRemoved([...removed, toDelete.id])
      setToDelete(null)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={cardClass}>
      <h2 className="flex items-center gap-2 font-bold text-slate-900"><ImageIcon className="size-5 text-blue-600" /> Pictures</h2>
      <p className="mt-1 text-xs text-slate-500">Upload a picture, then click Insert to place it in the text where your cursor is.</p>

      <input className={`${inputClass} mt-3 text-sm`} value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Caption (optional)" />
      <label className={`${secondaryButton} mt-2 w-full cursor-pointer text-sm`}>
        <PlusIcon className="size-4" /> {busy ? 'Working…' : 'Upload picture'}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={upload} disabled={busy} />
      </label>
      {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}

      <ul className="mt-4 space-y-3">
        {list.map((img) => (
          <li key={img.id} className="overflow-hidden rounded-xl ring-1 ring-slate-200">
            <img src={mediaUrl(img.image)} alt={img.caption} className="h-28 w-full bg-slate-100 object-cover" />
            <div className="flex items-center gap-2 p-2">
              <span className="min-w-0 flex-1 truncate text-xs text-slate-600">{img.caption || 'No caption'}</span>
              <button type="button" onClick={() => onInsert(img.markdown)} className="rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100">Insert</button>
              <button type="button" onClick={() => setToDelete(img)} className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Delete"><TrashIcon className="size-4" /></button>
            </div>
          </li>
        ))}
        {images.data && list.length === 0 && <li className="text-sm text-slate-400">No pictures yet.</li>}
      </ul>

      {toDelete && (
        <ConfirmDialog title="Delete this picture?" busy={busy} onConfirm={remove} onCancel={() => setToDelete(null)}>
          If the lesson text still uses it, remove its snippet too, or students will see a broken picture.
        </ConfirmDialog>
      )}
    </div>
  )
}

const HELP = [
  ['**bold**', 'bold text'],
  ['# Heading', 'a big heading (## smaller)'],
  ['- item', 'a bullet list'],
  ['1. item', 'a numbered list'],
  ['`code`', 'code inside a sentence'],
  ['```python', 'start a code block (end it with ```)'],
  ['[text](https://…)', 'a link'],
]

function MarkdownHelp() {
  return (
    <div className={cardClass}>
      <h2 className="font-bold text-slate-900">Markdown cheat sheet</h2>
      <dl className="mt-3 space-y-2 text-sm">
        {HELP.map(([code, meaning]) => (
          <div key={code}>
            <dt><code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs text-rose-600">{code}</code></dt>
            <dd className="text-slate-500">{meaning}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

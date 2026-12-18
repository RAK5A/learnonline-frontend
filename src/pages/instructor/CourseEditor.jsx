import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import ConfirmDialog from '../../components/ConfirmDialog'
import CourseCover from '../../components/CourseCover'
import { StatusBadge } from '../../components/CourseStatus'
import { ErrorBox, Spinner } from '../../components/Feedback'
import {
  ArrowDownIcon, ArrowUpIcon, EyeIcon, ImageIcon, PencilIcon, PlusIcon, QuizIcon, TrashIcon, UsersIcon,
} from '../../components/Icons'
import api, { getErrorMessage } from '../../lib/api'
import { formatDate, plural, statusKey } from '../../lib/format'
import {
  cardClass, dangerButton, groupCurriculum, iconButton, inputClass, labelClass, primaryButton, secondaryButton,
} from '../../lib/ui'
import useFetch from '../../lib/useFetch'

/** /instructor/courses/:id: details, cover, publish switch, units and lessons. */
export default function CourseEditor() {
  const { id } = useParams()
  const course = useFetch(`/instructor/courses/${id}/`)
  const units = useFetch(`/instructor/courses/${id}/units/`)
  const lessons = useFetch(`/instructor/courses/${id}/lessons/`)

  const failed = course.error || units.error || lessons.error
  if (failed) return <ErrorBox message={failed} onRetry={() => { course.reload(); units.reload(); lessons.reload() }} />
  if (!course.data || !units.data || !lessons.data) return <Spinner />

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <Details key={course.data.id} initial={course.data} />
      <Curriculum key={`c${course.data.id}`} courseId={course.data.id} initialUnits={units.data} initialLessons={lessons.data} />
    </div>
  )
}

// ---------- Details, cover and review status ----------

function Details({ initial }) {
  const categories = useFetch('/categories/')
  const [course, setCourse] = useState(initial) // what the server has
  const [form, setForm] = useState({ title: initial.title, description: initial.description, category: initial.category })
  const [busy, setBusy] = useState('') // which action is running
  const [message, setMessage] = useState(null) // { ok, text }

  const url = `/instructor/courses/${course.id}/`
  const changed = form.title !== course.title || form.description !== course.description || Number(form.category) !== course.category

  async function patch(data, what) {
    setBusy(what)
    setMessage(null)
    try {
      const res = await api.patch(url, data)
      setCourse(res.data)
      return res.data
    } catch (err) {
      setMessage({ ok: false, text: getErrorMessage(err) })
      return null
    } finally {
      setBusy('')
    }
  }

  async function save(e) {
    e.preventDefault()
    if (await patch(form, 'save')) setMessage({ ok: true, text: 'Saved.' })
  }

  async function uploadCover(e) {
    const file = e.target.files[0]
    e.target.value = '' // so picking the same file again still triggers a change
    if (!file) return
    const data = new FormData() // files travel as a "multipart" form, not as JSON
    data.append('cover_image', file)
    await patch(data, 'cover')
  }

  return (
    <>
      <Link to="/instructor" className="text-sm text-slate-500 hover:text-blue-600">← All my courses</Link>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <h1 className="flex-1 text-3xl font-extrabold text-slate-900">{course.title}</h1>
        <Link to={`/instructor/courses/${course.id}/students`} className={secondaryButton}>
          <UsersIcon /> {plural(course.student_count, 'student')}
        </Link>
        {course.status === 'published' && (
          <Link to={`/courses/${course.id}`} className={secondaryButton}><EyeIcon /> Public page</Link>
        )}
      </div>

      <StatusBox course={course} onChange={setCourse} />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_18rem]">
        <form onSubmit={save} className={`${cardClass} space-y-4`}>
          <h2 className="text-lg font-bold text-slate-900">Course details</h2>
          <div>
            <label className={labelClass} htmlFor="title">Title</label>
            <input id="title" required className={inputClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className={labelClass} htmlFor="category">Category</label>
            <select id="category" className={inputClass} value={form.category} onChange={(e) => setForm({ ...form, category: Number(e.target.value) })}>
              {categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="description">Description</label>
            <textarea id="description" rows={4} className={inputClass} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="flex items-center gap-3">
            <button disabled={!changed || busy === 'save'} className={primaryButton}>{busy === 'save' ? 'Saving…' : 'Save details'}</button>
            {message && <span className={`text-sm ${message.ok ? 'text-emerald-600' : 'text-rose-600'}`}>{message.text}</span>}
          </div>
        </form>

        <div className={cardClass}>
          <h2 className="text-lg font-bold text-slate-900">Cover picture</h2>
          <div className="mt-3 overflow-hidden rounded-xl">
            <CourseCover course={{ ...course, category: null }} />
          </div>
          <p className="mt-2 text-xs text-slate-500">Optional. JPG, PNG or WebP. Without one, a colored cover is made for you.</p>
          <div className="mt-3 flex gap-2">
            <label className={`${secondaryButton} flex-1 cursor-pointer py-2 text-sm`}>
              <ImageIcon className="size-4" /> {busy === 'cover' ? 'Uploading…' : course.cover_image ? 'Replace' : 'Upload'}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={uploadCover} />
            </label>
            {course.cover_image && (
              <button onClick={() => patch({ cover_image: null }, 'cover')} className={`${dangerButton} py-2 text-sm`}>Remove</button>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

// ---------- Review status: submit, withdraw, unpublish ----------

function StatusBox({ course, onChange }) {
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmUnpublish, setConfirmUnpublish] = useState(false)
  const isAdmin = user.role === 'admin' // the Admin's own courses publish without review

  async function run(action) {
    setBusy(true)
    setError('')
    try {
      const res = await api.post(`/instructor/courses/${course.id}/status/`, { action })
      onChange(res.data)
      setConfirmUnpublish(false)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const key = statusKey(course)
  const box = {
    draft: {
      color: 'bg-slate-50 ring-slate-200', title: 'text-slate-900', text: 'text-slate-600',
      heading: 'Draft',
      body: isAdmin
        ? 'Only you can see this course. Publish it when it is ready.'
        : 'Only you can see this course. When it is ready, send it to the Admin for review.',
      button: { label: isAdmin ? 'Publish' : 'Submit for review', action: 'submit', primary: true },
    },
    changes: {
      color: 'bg-amber-50 ring-amber-200', title: 'text-amber-900', text: 'text-amber-800',
      heading: 'Changes requested',
      body: 'The Admin sent this course back. Fix the points below, then submit it again.',
      button: { label: 'Submit again', action: 'submit', primary: true },
    },
    pending: {
      color: 'bg-sky-50 ring-sky-200', title: 'text-sky-900', text: 'text-sky-800',
      heading: 'Waiting for review',
      body: `Sent on ${course.submitted_at ? formatDate(course.submitted_at) : 'an earlier day'}. You can keep editing; the Admin reviews the course as it is when they open it.`,
      button: { label: 'Withdraw', action: 'withdraw' },
    },
    published: {
      color: 'bg-emerald-50 ring-emerald-200', title: 'text-emerald-900', text: 'text-emerald-800',
      heading: 'Published',
      body: 'Everyone can find this course in the catalog. Your edits go live straight away.',
      button: { label: 'Unpublish', action: 'unpublish' },
    },
  }[key]

  return (
    <div className={`mt-6 rounded-2xl p-5 ring-1 ${box.color}`}>
      <div className="flex flex-wrap items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className={`flex items-center gap-2 font-bold ${box.title}`}>{box.heading} <StatusBadge course={course} /></p>
          <p className={`mt-0.5 text-sm ${box.text}`}>{box.body}</p>
        </div>
        <button
          onClick={() => (box.button.action === 'unpublish' ? setConfirmUnpublish(true) : run(box.button.action))}
          disabled={busy}
          className={box.button.primary ? primaryButton : secondaryButton}
        >
          {busy ? 'Working…' : box.button.label}
        </button>
      </div>
      {key === 'changes' && (
        <blockquote className="mt-4 whitespace-pre-line rounded-xl bg-white p-4 text-sm text-slate-800 ring-1 ring-amber-200">
          {course.review_note}
        </blockquote>
      )}
      {error && <p className="mt-3 text-sm font-medium text-rose-600">{error}</p>}

      {confirmUnpublish && (
        <ConfirmDialog title="Unpublish this course?" confirmLabel="Unpublish" busy={busy} onConfirm={() => run('unpublish')} onCancel={() => setConfirmUnpublish(false)}>
          It disappears from the catalog. Students who already enrolled keep access.
          {!isAdmin && ' To publish it again, the Admin has to review it again.'}
        </ConfirmDialog>
      )}
    </div>
  )
}

// ---------- Units and lessons ----------

function Curriculum({ courseId, initialUnits, initialLessons }) {
  const [units, setUnits] = useState(initialUnits)
  const [lessons, setLessons] = useState(initialLessons)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [newUnit, setNewUnit] = useState('')
  const [confirm, setConfirm] = useState(null) // { kind: 'unit' | 'lesson', item }

  const base = `/instructor/courses/${courseId}`
  const groups = groupCurriculum(units, lessons)

  /** Run a change, then reload units and lessons so the list matches the server. */
  async function run(action) {
    setBusy(true)
    setError('')
    try {
      await action()
      const [u, l] = await Promise.all([api.get(`${base}/units/`), api.get(`${base}/lessons/`)])
      setUnits(u.data)
      setLessons(l.data)
      return true
    } catch (err) {
      setError(getErrorMessage(err))
      return false
    } finally {
      setBusy(false)
    }
  }

  /** Swap an item with its neighbor, then save every changed position as 1, 2, 3... */
  function move(list, index, direction, path) {
    const items = [...list]
    const other = index + direction
    ;[items[index], items[other]] = [items[other], items[index]]
    return run(() => Promise.all(
      items.map((item, i) => (item.order !== i + 1 ? api.patch(`${base}/${path}/${item.id}/`, { order: i + 1 }) : null)),
    ))
  }

  async function addUnit(e) {
    e.preventDefault()
    if (await run(() => api.post(`${base}/units/`, { title: newUnit }))) setNewUnit('')
  }

  async function confirmDelete() {
    const { kind, item } = confirm
    await run(() => api.delete(`${base}/${kind === 'unit' ? 'units' : 'lessons'}/${item.id}/`))
    setConfirm(null)
  }

  const realUnits = groups.filter((g) => g.id !== null)

  return (
    <section className="mt-10">
      <div className="flex items-end justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900">Curriculum</h2>
          <p className="text-sm text-slate-500">{plural(units.length, 'unit')} · {plural(lessons.length, 'lesson')}. Use the arrows to change the order.</p>
        </div>
      </div>
      {error && <p className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}

      <div className="mt-5 space-y-5">
        {groups.map((group) => {
          const unitIndex = realUnits.findIndex((u) => u.id === group.id)
          return (
            <div key={group.id ?? 'other'} className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
              <UnitHeader
                group={group}
                busy={busy}
                canUp={unitIndex > 0}
                canDown={unitIndex >= 0 && unitIndex < realUnits.length - 1}
                onMove={(dir) => move(realUnits, unitIndex, dir, 'units')}
                onRename={(title) => run(() => api.patch(`${base}/units/${group.id}/`, { title }))}
                onDelete={() => setConfirm({ kind: 'unit', item: group })}
              />
              <ul className="divide-y divide-slate-100">
                {group.lessons.map((lesson, i) => (
                  <li key={lesson.id} className="flex flex-wrap items-center gap-2 px-5 py-3">
                    {lesson.number && <span className="w-10 text-sm font-semibold text-slate-400">{lesson.number}</span>}
                    <Link to={`/instructor/courses/${courseId}/lessons/${lesson.id}`} className="min-w-0 flex-1 truncate font-medium text-slate-800 hover:text-blue-700">
                      {lesson.title}
                    </Link>
                    <Link
                      to={`/instructor/courses/${courseId}/lessons/${lesson.id}/quiz`}
                      className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                        lesson.has_quiz ? 'bg-violet-50 text-violet-700 hover:bg-violet-100' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      <QuizIcon className="size-3.5" /> {lesson.has_quiz ? 'Quiz' : 'Add quiz'}
                    </Link>
                    <div className="flex">
                      <button className={iconButton} title="Move up" disabled={busy || i === 0} onClick={() => move(group.lessons, i, -1, 'lessons')}><ArrowUpIcon className="size-4" /></button>
                      <button className={iconButton} title="Move down" disabled={busy || i === group.lessons.length - 1} onClick={() => move(group.lessons, i, 1, 'lessons')}><ArrowDownIcon className="size-4" /></button>
                      <Link className={iconButton} title="Edit" to={`/instructor/courses/${courseId}/lessons/${lesson.id}`}><PencilIcon className="size-4" /></Link>
                      <button className={`${iconButton} hover:text-rose-600`} title="Delete" disabled={busy} onClick={() => setConfirm({ kind: 'lesson', item: lesson })}><TrashIcon className="size-4" /></button>
                    </div>
                  </li>
                ))}
                {group.lessons.length === 0 && <li className="px-5 py-3 text-sm text-slate-400">No lessons yet.</li>}
              </ul>
              {group.id !== null && (
                <AddLesson busy={busy} onAdd={(title) => run(() => api.post(`${base}/lessons/`, { title, unit: group.id }))} />
              )}
            </div>
          )
        })}
      </div>

      <form onSubmit={addUnit} className="mt-5 flex gap-3">
        <input className={inputClass} value={newUnit} onChange={(e) => setNewUnit(e.target.value)} placeholder="New unit title, e.g. Inside the computer" required />
        <button disabled={busy} className={`${primaryButton} shrink-0`}><PlusIcon /> Add unit</button>
      </form>

      {confirm && (
        <ConfirmDialog
          title={confirm.kind === 'unit' ? `Delete unit "${confirm.item.title}"?` : `Delete lesson "${confirm.item.title}"?`}
          busy={busy}
          onConfirm={confirmDelete}
          onCancel={() => setConfirm(null)}
        >
          {confirm.kind === 'unit'
            ? 'Its lessons are kept and move to "Other lessons", where you can put them in another unit.'
            : "This also deletes the lesson's pictures, its quiz, and every student's progress and quiz scores for it. This can't be undone."}
        </ConfirmDialog>
      )}
    </section>
  )
}

function UnitHeader({ group, busy, canUp, canDown, onMove, onRename, onDelete }) {
  const [editing, setEditing] = useState(false)
  const [title, setTitle] = useState(group.title)

  async function save(e) {
    e.preventDefault()
    if (await onRename(title)) setEditing(false)
  }

  if (editing) {
    return (
      <form onSubmit={save} className="flex gap-2 bg-slate-50 px-5 py-3">
        <input autoFocus required className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
        <button disabled={busy} className={`${primaryButton} py-2`}>Save</button>
        <button type="button" onClick={() => { setTitle(group.title); setEditing(false) }} className={`${secondaryButton} py-2`}>Cancel</button>
      </form>
    )
  }

  return (
    <div className="flex items-center gap-3 bg-slate-50 px-5 py-3">
      {group.number && (
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">{group.number}</span>
      )}
      <h3 className="flex-1 font-bold text-slate-900">{group.title}</h3>
      {group.id !== null && (
        <div className="flex">
          <button className={iconButton} title="Move up" disabled={busy || !canUp} onClick={() => onMove(-1)}><ArrowUpIcon className="size-4" /></button>
          <button className={iconButton} title="Move down" disabled={busy || !canDown} onClick={() => onMove(1)}><ArrowDownIcon className="size-4" /></button>
          <button className={iconButton} title="Rename" onClick={() => setEditing(true)}><PencilIcon className="size-4" /></button>
          <button className={`${iconButton} hover:text-rose-600`} title="Delete unit" disabled={busy} onClick={onDelete}><TrashIcon className="size-4" /></button>
        </div>
      )}
    </div>
  )
}

function AddLesson({ busy, onAdd }) {
  const [title, setTitle] = useState('')
  const [open, setOpen] = useState(false)

  async function submit(e) {
    e.preventDefault()
    if (await onAdd(title)) { setTitle(''); setOpen(false) }
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="flex w-full items-center gap-2 border-t border-slate-100 px-5 py-3 text-sm font-semibold text-blue-600 hover:bg-blue-50">
        <PlusIcon className="size-4" /> Add lesson
      </button>
    )
  }
  return (
    <form onSubmit={submit} className="flex gap-2 border-t border-slate-100 px-5 py-3">
      <input autoFocus required className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Lesson title" />
      <button disabled={busy} className={`${primaryButton} py-2`}>Add</button>
      <button type="button" onClick={() => setOpen(false)} className={`${secondaryButton} py-2`}>Cancel</button>
    </form>
  )
}

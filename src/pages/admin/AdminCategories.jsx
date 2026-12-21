import { useState } from 'react'
import ConfirmDialog from '../../components/ConfirmDialog'
import { ErrorBox, Spinner } from '../../components/Feedback'
import { PencilIcon, PlusIcon, TrashIcon } from '../../components/Icons'
import api, { getErrorMessage } from '../../lib/api'
import { plural } from '../../lib/format'
import { iconButton, inputClass, primaryButton, secondaryButton } from '../../lib/ui'
import useFetch from '../../lib/useFetch'

/** Add, rename and delete categories. A category still used by courses can't be deleted. */
export default function AdminCategories() {
  const { data, loading, error, reload } = useFetch('/admin/categories/')
  const [name, setName] = useState('')
  const [editing, setEditing] = useState(null) // { id, name }
  const [toDelete, setToDelete] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function run(action) {
    setBusy(true)
    setMessage('')
    try {
      await action()
      reload()
      return true
    } catch (err) {
      setMessage(getErrorMessage(err))
      return false
    } finally {
      setBusy(false)
    }
  }

  async function add(e) {
    e.preventDefault()
    if (await run(() => api.post('/admin/categories/', { name }))) setName('')
  }

  async function rename(e) {
    e.preventDefault()
    if (await run(() => api.patch(`/admin/categories/${editing.id}/`, { name: editing.name }))) setEditing(null)
  }

  async function remove() {
    await run(() => api.delete(`/admin/categories/${toDelete.id}/`))
    setToDelete(null) // on failure the message explains why (still used by courses)
  }

  if (loading && !data) return <Spinner />
  if (error) return <ErrorBox message={error} onRetry={reload} />

  return (
    <div className="max-w-2xl space-y-5">
      <form onSubmit={add} className="flex gap-3">
        <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="New category, e.g. Computer Hardware" required />
        <button disabled={busy} className={`${primaryButton} shrink-0`}><PlusIcon /> Add</button>
      </form>
      {message && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{message}</p>}

      <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
        {data?.map((c) => (
          <li key={c.id} className="px-5 py-3">
            {editing?.id === c.id ? (
              <form onSubmit={rename} className="flex gap-2">
                <input autoFocus required className={inputClass} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
                <button disabled={busy} className={`${primaryButton} py-2`}>Save</button>
                <button type="button" onClick={() => setEditing(null)} className={`${secondaryButton} py-2`}>Cancel</button>
              </form>
            ) : (
              <div className="flex items-center gap-3">
                <span className="flex-1 font-semibold text-slate-900">{c.name}</span>
                <span className="text-sm text-slate-500">{plural(c.course_count, 'course')}</span>
                <button className={iconButton} title="Rename" onClick={() => setEditing({ id: c.id, name: c.name })}><PencilIcon className="size-4" /></button>
                <button
                  className={`${iconButton} hover:text-rose-600`}
                  title={c.course_count ? 'Used by courses: move them first' : 'Delete'}
                  disabled={busy || c.course_count > 0}
                  onClick={() => setToDelete(c)}
                >
                  <TrashIcon className="size-4" />
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="text-xs text-slate-500">Renaming updates every course in that category. A category that courses still use can't be deleted.</p>

      {toDelete && (
        <ConfirmDialog title={`Delete "${toDelete.name}"?`} busy={busy} onConfirm={remove} onCancel={() => setToDelete(null)}>
          No course uses this category, so nothing else changes.
        </ConfirmDialog>
      )}
    </div>
  )
}

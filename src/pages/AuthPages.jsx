import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { homeForRole, useAuth } from '../auth/AuthContext'
import { getErrorMessage } from '../lib/api'

/** Shared frame for the login and register forms. */
function AuthCard({ title, subtitle, children, footer }) {
  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-linear-to-br from-blue-50 via-white to-violet-50 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-xl ring-1 ring-slate-200">
        <h1 className="text-2xl font-extrabold text-slate-900">{title}</h1>
        <p className="mt-1 text-slate-500">{subtitle}</p>
        <div className="mt-6">{children}</div>
        <p className="mt-6 text-center text-sm text-slate-500">{footer}</p>
      </div>
    </div>
  )
}

function Field({ label, optional, ...props }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-slate-700">
        {label} {optional && <span className="font-normal text-slate-400">(optional)</span>}
      </span>
      <input
        {...props}
        className="mt-1 w-full rounded-xl border-0 px-4 py-2.5 ring-1 ring-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
    </label>
  )
}

function SubmitButton({ busy, children }) {
  return (
    <button type="submit" disabled={busy} className="w-full rounded-xl bg-blue-600 py-3 font-semibold text-white shadow-md shadow-blue-600/25 hover:bg-blue-700 disabled:opacity-60">
      {busy ? 'Please wait…' : children}
    </button>
  )
}

/**
 * Where to go once logged in: back to the page that sent you here
 * (e.g. the course page whose Enroll button you clicked), or your role's home page.
 * Logging in sets the user, and the page then redirects itself with <Navigate>.
 */
function afterLoginPath(location, user) {
  const from = location.state?.from
  return from ? `${from.pathname}${from.search ?? ''}` : homeForRole(user.role)
}

export function Login() {
  const { user, login } = useAuth()
  const location = useLocation()
  const [form, setForm] = useState({ username: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (user) return <Navigate to={afterLoginPath(location, user)} replace />

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await login(form.username, form.password) // then the <Navigate> above takes over
    } catch (err) {
      setError(err.response?.status === 401 ? 'Wrong username or password.' : getErrorMessage(err))
      setBusy(false)
    }
  }

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Log in to continue learning."
      footer={<>No account yet? <Link to="/register" state={location.state} className="font-semibold text-blue-600 hover:underline">Sign up free</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Username" autoComplete="username" required value={form.username}
          onChange={(e) => setForm({ ...form, username: e.target.value })} />
        <Field label="Password" type="password" autoComplete="current-password" required value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })} />
        {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
        <SubmitButton busy={busy}>Log in</SubmitButton>
      </form>
    </AuthCard>
  )
}

export function Register() {
  const { user, register } = useAuth()
  const location = useLocation()
  const [form, setForm] = useState({ username: '', email: '', password: '', first_name: '', last_name: '' })
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState({}) // one message per field, from Django

  if (user) return <Navigate to={afterLoginPath(location, user)} replace />

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      await register(form) // registers, logs in, then the <Navigate> above takes over
    } catch (err) {
      const data = err.response?.data
      setErrors(data && typeof data === 'object' && !data.detail ? data : { general: getErrorMessage(err) })
      setBusy(false)
    }
  }

  const fieldError = (name) =>
    errors[name] && <p className="mt-1 text-sm text-rose-600">{[].concat(errors[name]).join(' ')}</p>

  return (
    <AuthCard
      title="Create your account"
      subtitle="Free forever. Start learning in a minute."
      footer={<>Already have an account? <Link to="/login" state={location.state} className="font-semibold text-blue-600 hover:underline">Log in</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" optional autoComplete="given-name" value={form.first_name} onChange={update('first_name')} />
          <Field label="Last name" optional autoComplete="family-name" value={form.last_name} onChange={update('last_name')} />
        </div>
        <div>
          <Field label="Username" autoComplete="username" required value={form.username} onChange={update('username')} />
          {fieldError('username')}
        </div>
        <div>
          <Field label="Email" type="email" autoComplete="email" required value={form.email} onChange={update('email')} />
          {fieldError('email')}
        </div>
        <div>
          <Field label="Password" type="password" autoComplete="new-password" required value={form.password} onChange={update('password')} />
          {fieldError('password') || <p className="mt-1 text-xs text-slate-400">At least 8 characters, not too common.</p>}
        </div>
        {(errors.general || errors.non_field_errors) && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{errors.general || errors.non_field_errors}</p>
        )}
        <SubmitButton busy={busy}>Create account</SubmitButton>
      </form>
    </AuthCard>
  )
}

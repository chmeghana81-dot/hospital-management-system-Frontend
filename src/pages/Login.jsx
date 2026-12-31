import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/client'
import Alert from '../components/Alert'
import { Input, PasswordInput } from '../components/Field'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { user, signIn, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [mode, setMode] = useState('login')
  const [form, setForm] = useState({
    identifier: '', username: '', password: '', email: '', first_name: '',
    last_name: '', password_confirm: '', phone: '',
  })
  // Off by default. Reception desks and ward terminals are shared machines,
  // so keeping a session past the browser window has to be a decision.
  const [remember, setRemember] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // Honour the route they were originally heading for, else the dashboard --
  // never "/" , which is the marketing page.
  const destination = location.state?.from?.pathname ?? '/dashboard'

  if (user) return <Navigate to={destination} replace />

  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value })

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (mode === 'login') {
        await signIn({ identifier: form.identifier, password: form.password, remember })
      } else {
        await register(form)
      }
      navigate(destination, { replace: true })
    } catch (err) {
      setError(errorMessage(err, 'Could not sign you in.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth">
      <div className="auth-panel">
        <div className="auth-brand">
          <span className="brand-mark" aria-hidden="true">✚</span>
          <div>
            <h1>Hospital Management System</h1>
            <p>{mode === 'login' ? 'Sign in to continue.' : 'Create a patient account.'}</p>
          </div>
        </div>

        <Alert tone="error" onDismiss={() => setError('')}>{error}</Alert>

        <form onSubmit={submit} className="auth-form">
          {mode === 'login' ? (
            <Input
              label="Username, email or phone"
              value={form.identifier} onChange={update('identifier')}
              autoComplete="username" inputMode="email" required
              placeholder="alicew · alice@example.com · +8801700000001"
              hint="Any of the three works — whichever you remember."
            />
          ) : (
            <Input
              label="Username" value={form.username} onChange={update('username')}
              autoComplete="username" required
            />
          )}

          {mode === 'register' && (
            <>
              <Input
                label="Email" type="email" value={form.email} onChange={update('email')}
                autoComplete="email" required
              />
              <div className="grid-2">
                <Input label="First name" value={form.first_name} onChange={update('first_name')} required />
                <Input label="Last name" value={form.last_name} onChange={update('last_name')} required />
              </div>
              <Input
                label="Phone" value={form.phone} onChange={update('phone')}
                autoComplete="tel"
                hint="Optional, and usable as a sign-in identifier later."
              />
            </>
          )}

          <PasswordInput
            label="Password" value={form.password} onChange={update('password')}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required
          />

          {mode === 'register' && (
            <PasswordInput
              label="Confirm password" value={form.password_confirm}
              onChange={update('password_confirm')} autoComplete="new-password" required
            />
          )}

          {mode === 'login' && (
            <div className="auth-row">
              <label className="checkbox">
                <input
                  type="checkbox" checked={remember}
                  onChange={(event) => setRemember(event.target.checked)}
                />
                <span>Remember me</span>
              </label>
              <Link to="/forgot-password" className="link-btn">Forgot password?</Link>
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <p className="auth-switch">
          {mode === 'login' ? "Don't have an account?" : 'Already registered?'}{' '}
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login')
              setError('')
            }}
          >
            {mode === 'login' ? 'Register as a patient' : 'Sign in instead'}
          </button>
        </p>

        {mode === 'login' && (
          <p className="auth-note">
            Leave <strong>Remember me</strong> unticked on a shared computer: the
            session then ends when you close the browser.
          </p>
        )}

        {mode === 'register' && (
          <p className="auth-note">
            Self-registration always creates a patient account. Staff accounts are
            created by an administrator.
          </p>
        )}

        <p className="auth-switch">
          <Link to="/" className="link-btn">What is Hospital MS?</Link>
        </p>
      </div>
    </div>
  )
}

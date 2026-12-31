import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { authApi } from '../api/auth'
import { errorMessage, fieldErrors } from '../api/client'
import Alert from '../components/Alert'
import { Input } from '../components/Field'

export default function ResetPassword() {
  const [params] = useSearchParams()
  const navigate = useNavigate()

  // Both halves come from the emailed link; neither is ever typed.
  const uid = params.get('uid') ?? ''
  const token = params.get('token') ?? ''
  const linkLooksComplete = Boolean(uid && token)

  const [form, setForm] = useState({ new_password: '', new_password_confirm: '' })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  const update = (key) => (event) => setForm({ ...form, [key]: event.target.value })

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setErrors({})
    setBusy(true)
    try {
      await authApi.confirmPasswordReset({ uid, token, ...form })
      setDone(true)
      // The reset signed every device out, this one included, so the only
      // sensible next stop is the sign-in form.
      setTimeout(() => navigate('/login', { replace: true }), 2500)
    } catch (err) {
      setErrors(fieldErrors(err))
      setError(errorMessage(err, 'Could not reset your password.'))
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
            <h1>Choose a new password</h1>
            <p>This also signs you out everywhere else.</p>
          </div>
        </div>

        {!linkLooksComplete && (
          <>
            <Alert tone="error">
              This link is incomplete. Open the one from the email exactly as it
              was sent, or ask for a new one.
            </Alert>
            <p className="auth-switch">
              <Link to="/forgot-password" className="link-btn">Send a new link</Link>
            </p>
          </>
        )}

        {linkLooksComplete && done && (
          <>
            <Alert tone="success">
              Password reset. Taking you to the sign-in page&hellip;
            </Alert>
            <p className="auth-switch">
              <Link to="/login" className="link-btn">Sign in now</Link>
            </p>
          </>
        )}

        {linkLooksComplete && !done && (
          <>
            <Alert tone="error" onDismiss={() => setError('')}>{error}</Alert>

            <form onSubmit={submit} className="auth-form">
              <Input
                label="New password" type="password" required autoFocus
                value={form.new_password} onChange={update('new_password')}
                error={errors.new_password} autoComplete="new-password"
                hint="At least 8 characters, and not one of the common ones."
              />
              <Input
                label="Confirm new password" type="password" required
                value={form.new_password_confirm}
                onChange={update('new_password_confirm')}
                error={errors.new_password_confirm} autoComplete="new-password"
              />
              <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
                {busy ? 'Saving…' : 'Set new password'}
              </button>
            </form>

            <p className="auth-switch">
              <Link to="/login" className="link-btn">Back to sign in</Link>
            </p>
          </>
        )}
      </div>
    </div>
  )
}

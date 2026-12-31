import { useState } from 'react'
import { Link } from 'react-router-dom'
import { authApi } from '../api/auth'
import { errorMessage } from '../api/client'
import Alert from '../components/Alert'
import { Input } from '../components/Field'

export default function ForgotPassword() {
  const [identifier, setIdentifier] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      await authApi.requestPasswordReset(identifier)
      setSent(true)
    } catch (err) {
      // Only a malformed request or the rate limit gets here -- the server
      // answers unknown accounts with a 200 on purpose.
      setError(errorMessage(err, 'Could not send the reset link.'))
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
            <h1>Reset your password</h1>
            <p>We&rsquo;ll email you a link to choose a new one.</p>
          </div>
        </div>

        <Alert tone="error" onDismiss={() => setError('')}>{error}</Alert>

        {sent ? (
          <>
            <Alert tone="success">
              If that account exists, a reset link is on its way to the email
              address on file. It expires in about an hour.
            </Alert>
            <p className="auth-note">
              Nothing arrived? Check the spam folder, then{' '}
              <button type="button" className="link-btn" onClick={() => setSent(false)}>
                try a different identifier
              </button>
              . If the account has no email address on file, ask an
              administrator to reset it for you.
            </p>
          </>
        ) : (
          <form onSubmit={submit} className="auth-form">
            <Input
              label="Username, email or phone"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              autoComplete="username" required autoFocus
              hint="The link always goes to the email address on the account."
            />
            <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
              {busy ? 'Sending…' : 'Email me a reset link'}
            </button>
          </form>
        )}

        <p className="auth-switch">
          <Link to="/login" className="link-btn">Back to sign in</Link>
        </p>
      </div>
    </div>
  )
}

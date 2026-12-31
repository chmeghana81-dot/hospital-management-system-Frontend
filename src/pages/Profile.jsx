import { useState } from 'react'
import { usersApi } from '../api/auth'
import { authApi } from '../api/auth'
import { errorMessage, fieldErrors, tokens } from '../api/client'
import { doctorsApi } from '../api/doctors'
import { patientsApi } from '../api/patients'
import Alert from '../components/Alert'
import Badge from '../components/Badge'
import { Input, Textarea } from '../components/Field'
import PageHeader from '../components/PageHeader'
import Spinner from '../components/Spinner'
import { ROLES, useAuth } from '../context/AuthContext'
import { useApi } from '../hooks/useApi'

export default function Profile() {
  const { user, setUser, hasRole } = useAuth()

  const [account, setAccount] = useState({
    first_name: user?.first_name ?? '', last_name: user?.last_name ?? '',
    email: user?.email ?? '', phone: user?.phone ?? '', address: user?.address ?? '',
  })
  const [accountErrors, setAccountErrors] = useState({})
  const [accountNote, setAccountNote] = useState('')

  const [passwords, setPasswords] = useState({
    old_password: '', new_password: '', new_password_confirm: '',
  })
  const [passwordErrors, setPasswordErrors] = useState({})
  const [passwordNote, setPasswordNote] = useState('')

  const [banner, setBanner] = useState('')
  const [busy, setBusy] = useState(false)

  const isDoctor = hasRole(ROLES.DOCTOR)
  const isPatient = hasRole(ROLES.PATIENT)

  const domain = useApi(() => {
    if (isDoctor) return doctorsApi.myProfile()
    if (isPatient) return patientsApi.myProfile()
    return Promise.resolve(null)
  }, [isDoctor, isPatient])

  const saveAccount = async (event) => {
    event.preventDefault()
    setBusy(true)
    setAccountErrors({})
    setAccountNote('')
    try {
      const updated = await usersApi.updateProfile(account)
      setUser(updated)
      setAccountNote('Profile updated.')
    } catch (err) {
      setAccountErrors(fieldErrors(err))
      setBanner(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const changePassword = async (event) => {
    event.preventDefault()
    setBusy(true)
    setPasswordErrors({})
    setPasswordNote('')
    try {
      const data = await authApi.changePassword(passwords)
      // Every other session was just revoked; keep this one alive with the
      // fresh pair the server returned.
      tokens.save({ access: data.access, refresh: data.refresh })
      setPasswords({ old_password: '', new_password: '', new_password_confirm: '' })
      setPasswordNote('Password changed. Other devices have been signed out.')
    } catch (err) {
      setPasswordErrors(fieldErrors(err))
      setBanner(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="My profile" subtitle="Your account details and password." />

      <Alert tone="error" onDismiss={() => setBanner('')}>{banner}</Alert>

      <div className="split">
        <section className="card">
          <div className="card-head">
            <h2 className="card-title">Account</h2>
            <Badge>{user?.role}</Badge>
          </div>
          <Alert tone="success" onDismiss={() => setAccountNote('')}>{accountNote}</Alert>
          <form onSubmit={saveAccount} className="form-grid">
            <Input label="Username" value={user?.username ?? ''} disabled
                   hint="Usernames cannot be changed." />
            <div className="grid-2">
              <Input label="First name" value={account.first_name} error={accountErrors.first_name}
                     onChange={(e) => setAccount({ ...account, first_name: e.target.value })} />
              <Input label="Last name" value={account.last_name} error={accountErrors.last_name}
                     onChange={(e) => setAccount({ ...account, last_name: e.target.value })} />
            </div>
            <Input label="Email" type="email" value={account.email} error={accountErrors.email}
                   onChange={(e) => setAccount({ ...account, email: e.target.value })} />
            <Input label="Phone" value={account.phone} error={accountErrors.phone}
                   onChange={(e) => setAccount({ ...account, phone: e.target.value })} />
            <Textarea label="Address" value={account.address} error={accountErrors.address}
                      onChange={(e) => setAccount({ ...account, address: e.target.value })} />
            <button type="submit" className="btn btn-primary" disabled={busy}>Save changes</button>
          </form>
        </section>

        <section className="card">
          <h2 className="card-title">Change password</h2>
          <Alert tone="success" onDismiss={() => setPasswordNote('')}>{passwordNote}</Alert>
          <form onSubmit={changePassword} className="form-grid">
            <Input label="Current password" type="password" required autoComplete="current-password"
                   value={passwords.old_password} error={passwordErrors.old_password}
                   onChange={(e) => setPasswords({ ...passwords, old_password: e.target.value })} />
            <Input label="New password" type="password" required autoComplete="new-password"
                   value={passwords.new_password} error={passwordErrors.new_password}
                   onChange={(e) => setPasswords({ ...passwords, new_password: e.target.value })} />
            <Input label="Confirm new password" type="password" required autoComplete="new-password"
                   value={passwords.new_password_confirm} error={passwordErrors.new_password_confirm}
                   onChange={(e) => setPasswords({ ...passwords, new_password_confirm: e.target.value })} />
            <p className="form-note">
              Changing your password signs out every other device.
            </p>
            <button type="submit" className="btn btn-primary" disabled={busy}>Change password</button>
          </form>
        </section>
      </div>

      {(isDoctor || isPatient) && (
        <section className="card">
          <h2 className="card-title">{isDoctor ? 'Doctor record' : 'Patient record'}</h2>
          {domain.loading && <Spinner />}
          {domain.error && <Alert tone="error">{domain.error}</Alert>}
          {domain.data && (
            <dl className="detail-grid">
              {isDoctor ? (
                <>
                  <div><dt>Department</dt><dd>{domain.data.department_name ?? '—'}</dd></div>
                  <div><dt>Specialization</dt><dd>{domain.data.specialization}</dd></div>
                  <div><dt>Experience</dt><dd>{domain.data.experience} years</dd></div>
                  <div><dt>Consultation fee</dt><dd>{domain.data.consultation_fee}</dd></div>
                  <div><dt>Available days</dt><dd>{domain.data.available_days?.join(', ') || '—'}</dd></div>
                  <div><dt>Accepting appointments</dt><dd>{domain.data.is_available ? 'Yes' : 'No'}</dd></div>
                </>
              ) : (
                <>
                  <div><dt>Age</dt><dd>{domain.data.age}</dd></div>
                  <div><dt>Blood group</dt><dd>{domain.data.blood_group}</dd></div>
                  <div><dt>Phone</dt><dd>{domain.data.phone || '—'}</dd></div>
                  <div><dt>Allergies</dt><dd>{domain.data.allergies || '—'}</dd></div>
                  <div><dt>Medical history</dt><dd>{domain.data.medical_history || '—'}</dd></div>
                </>
              )}
            </dl>
          )}
        </section>
      )}
    </>
  )
}

import { useState } from 'react'
import { Ban, CalendarPlus, CheckCheck } from 'lucide-react'
import { APPOINTMENT_STATUSES, appointmentsApi } from '../api/appointments'
import { errorMessage, fieldErrors } from '../api/client'
import { doctorsApi } from '../api/doctors'
import { patientsApi } from '../api/patients'
import Alert from '../components/Alert'
import Badge from '../components/Badge'
import DataTable from '../components/DataTable'
import { Input, Select, Textarea } from '../components/Field'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import Pagination from '../components/Pagination'
import { ROLES, useAuth } from '../context/AuthContext'
import { useApi, usePaginatedApi } from '../hooks/useApi'
import { formatDateTime, toLocalInput } from '../lib/format'

export default function Appointments() {
  const { user, hasRole, isStaff } = useAuth()
  const canBook = hasRole(ROLES.ADMIN, ROLES.RECEPTIONIST, ROLES.PATIENT)
  const canSetStatus = hasRole(ROLES.ADMIN, ROLES.RECEPTIONIST, ROLES.DOCTOR)

  // A doctor only ever sees their own appointments, so a doctor filter would
  // be a no-op for them; likewise a patient filter for a patient.
  const canFilterByDoctor = hasRole(ROLES.ADMIN, ROLES.RECEPTIONIST, ROLES.PATIENT)
  const canFilterByPatient = hasRole(ROLES.ADMIN, ROLES.RECEPTIONIST, ROLES.DOCTOR)

  const EMPTY_FILTERS = { status: '', date: '', doctor_id: '', patient_id: '' }
  const [filters, setFilters] = useState(EMPTY_FILTERS)
  const list = usePaginatedApi(
    (page) =>
      appointmentsApi.list({
        page,
        status: filters.status || undefined,
        date: filters.date || undefined,
        doctor_id: filters.doctor_id || undefined,
        patient_id: filters.patient_id || undefined,
      }),
    [filters.status, filters.date, filters.doctor_id, filters.patient_id],
  )

  // Every doctor, not just the available ones: past appointments may belong to
  // a doctor who has since been marked unavailable, and they still need to be
  // filterable. The booking form narrows this list itself.
  const doctors = useApi(() => doctorsApi.list({ page: 1 }), [])
  const patients = useApi(
    () => (canFilterByPatient ? patientsApi.list({ page: 1 }) : Promise.resolve(null)),
    [canFilterByPatient],
  )

  const doctorOptions = doctors.data?.results ?? []
  const patientOptions = patients.data?.results ?? []
  const hasFilters = Object.values(filters).some(Boolean)

  const [booking, setBooking] = useState(false)
  const [form, setForm] = useState({
    patient_id: '', doctor_id: '', appointment_date: toLocalInput(new Date(Date.now() + 86400000)), reason: '',
  })
  const [statusTarget, setStatusTarget] = useState(null)
  const [statusForm, setStatusForm] = useState({ status: 'approved', notes: '' })
  const [errors, setErrors] = useState({})
  const [banner, setBanner] = useState('')
  const [busy, setBusy] = useState(false)

  const book = async (event) => {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      await appointmentsApi.create({
        // Patients may send any patient_id; the server pins it to their own.
        patient_id: form.patient_id || undefined,
        doctor_id: form.doctor_id,
        appointment_date: new Date(form.appointment_date).toISOString(),
        reason: form.reason,
      })
      setBooking(false)
      list.reload()
    } catch (err) {
      setErrors(fieldErrors(err))
      setBanner(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const applyStatus = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      await appointmentsApi.updateStatus(statusTarget.id, statusForm)
      setStatusTarget(null)
      list.reload()
    } catch (err) {
      setBanner(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const cancel = async (row) => {
    if (!window.confirm('Cancel this appointment?')) return
    try {
      await appointmentsApi.cancel(row.id)
      list.reload()
    } catch (err) {
      setBanner(errorMessage(err))
    }
  }

  const cancellable = (row) => !['cancelled', 'completed'].includes(row.status)

  const columns = [
    { key: 'when', header: 'When', render: (r) => formatDateTime(r.appointment_date) },
    { key: 'patient', header: 'Patient', render: (r) => r.patient_details?.full_name ?? '—' },
    { key: 'doctor', header: 'Doctor', render: (r) => `Dr. ${r.doctor_details?.full_name ?? ''}` },
    { key: 'reason', header: 'Reason', render: (r) => r.reason || '—' },
    { key: 'status', header: 'Status', render: (r) => <Badge>{r.status}</Badge> },
    {
      key: 'actions', header: '', align: 'right',
      render: (row) => (
        <div className="row-actions">
          {canSetStatus && cancellable(row) && (
            <button
              type="button" className="icon-btn"
              onClick={() => { setStatusTarget(row); setStatusForm({ status: 'approved', notes: row.notes ?? '' }) }}
              aria-label="Update status"
            >
              <CheckCheck size={16} />
            </button>
          )}
          {cancellable(row) && (
            <button type="button" className="icon-btn icon-danger" onClick={() => cancel(row)} aria-label="Cancel appointment">
              <Ban size={15} />
            </button>
          )}
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Appointments"
        subtitle={isStaff ? 'All scheduled appointments.' : 'Your appointments.'}
        actions={
          canBook && (
            <button type="button" className="btn btn-primary" onClick={() => { setBooking(true); setErrors({}) }}>
              <CalendarPlus size={16} /> Book appointment
            </button>
          )
        }
      />

      <Alert tone="error" onDismiss={() => setBanner('')}>{banner}</Alert>

      <div className="toolbar">
        {canFilterByDoctor && (
          <select
            value={filters.doctor_id}
            onChange={(e) => setFilters({ ...filters, doctor_id: e.target.value })}
            aria-label="Filter by doctor"
          >
            <option value="">Any doctor</option>
            {doctorOptions.map((d) => (
              <option key={d.id} value={d.id}>Dr. {d.full_name}</option>
            ))}
          </select>
        )}
        {canFilterByPatient && (
          <select
            value={filters.patient_id}
            onChange={(e) => setFilters({ ...filters, patient_id: e.target.value })}
            aria-label="Filter by patient"
          >
            <option value="">Any patient</option>
            {patientOptions.map((p) => (
              <option key={p.id} value={p.id}>{p.full_name}</option>
            ))}
          </select>
        )}
        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })} aria-label="Filter by status">
          <option value="">Any status</option>
          {APPOINTMENT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <input type="date" value={filters.date} onChange={(e) => setFilters({ ...filters, date: e.target.value })} aria-label="Filter by date" />
        {hasFilters && (
          <button type="button" className="btn btn-ghost" onClick={() => setFilters(EMPTY_FILTERS)}>Clear</button>
        )}
      </div>

      {list.error && <Alert tone="error">{list.error}</Alert>}
      <DataTable columns={columns} rows={list.rows} loading={list.loading} empty="No appointments found." />
      <Pagination count={list.count} page={list.page} onChange={list.setPage} />

      <Modal
        open={booking} title="Book appointment" onClose={() => setBooking(false)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setBooking(false)}>Cancel</button>
            <button type="submit" form="booking-form" className="btn btn-primary" disabled={busy}>
              {busy ? 'Booking…' : 'Book'}
            </button>
          </>
        }
      >
        <form id="booking-form" onSubmit={book} className="form-grid">
          {isStaff && (
            <Select
              label="Patient" required placeholder="Select a patient…"
              value={form.patient_id} error={errors.patient_id || errors.patient}
              options={patientOptions.map((p) => ({ value: p.id, label: p.full_name }))}
              onChange={(e) => setForm({ ...form, patient_id: e.target.value })}
            />
          )}
          {!isStaff && (
            <p className="form-note">Booking as <strong>{user.full_name}</strong>.</p>
          )}
          <Select
            label="Doctor" required placeholder="Select a doctor…"
            value={form.doctor_id} error={errors.doctor_id || errors.doctor}
            // Booking is narrowed to available doctors even though the filter
            // above lists all of them; the server rejects the rest anyway.
            options={doctorOptions
              .filter((d) => d.is_available)
              .map((d) => ({
                value: d.id,
                label: `Dr. ${d.full_name} — ${d.specialization}`,
              }))}
            hint="Only doctors currently accepting appointments are listed."
            onChange={(e) => setForm({ ...form, doctor_id: e.target.value })}
          />
          <Input
            label="Date and time" type="datetime-local" required
            value={form.appointment_date} error={errors.appointment_date}
            min={toLocalInput(new Date())}
            onChange={(e) => setForm({ ...form, appointment_date: e.target.value })}
            hint="Slots are 30 minutes; a clash with the same doctor is rejected."
          />
          <Textarea label="Reason" value={form.reason} error={errors.reason}
                    onChange={(e) => setForm({ ...form, reason: e.target.value })} />
        </form>
      </Modal>

      <Modal
        open={statusTarget !== null} title="Update appointment status" onClose={() => setStatusTarget(null)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setStatusTarget(null)}>Cancel</button>
            <button type="submit" form="status-form" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : 'Update'}
            </button>
          </>
        }
      >
        <form id="status-form" onSubmit={applyStatus} className="form-grid">
          <Select
            label="Status" required options={APPOINTMENT_STATUSES} value={statusForm.status}
            onChange={(e) => setStatusForm({ ...statusForm, status: e.target.value })}
            hint="Approving requires the doctor to be marked available."
          />
          <Textarea label="Notes" value={statusForm.notes}
                    onChange={(e) => setStatusForm({ ...statusForm, notes: e.target.value })} />
        </form>
      </Modal>
    </>
  )
}

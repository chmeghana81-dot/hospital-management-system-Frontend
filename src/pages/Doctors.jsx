import { useState } from 'react'
import { Pencil, Plus, ToggleLeft, ToggleRight } from 'lucide-react'
import { errorMessage, fieldErrors } from '../api/client'
import { departmentsApi } from '../api/departments'
import { WEEKDAYS, doctorsApi } from '../api/doctors'
import { usersApi } from '../api/auth'
import Alert from '../components/Alert'
import Badge from '../components/Badge'
import DataTable from '../components/DataTable'
import { CheckboxGroup, Input, Select } from '../components/Field'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import Pagination from '../components/Pagination'
import { ROLES, useAuth } from '../context/AuthContext'
import { useApi, usePaginatedApi } from '../hooks/useApi'
import { formatMoney } from '../lib/format'

const BLANK = {
  user_id: '', department: '', specialization: '', phone: '', experience: 0,
  consultation_fee: '0.00', available_days: [], available_time_start: '',
  available_time_end: '',
}

export default function Doctors() {
  const { hasRole, user } = useAuth()
  const isAdmin = hasRole(ROLES.ADMIN)

  const [filters, setFilters] = useState({ specialization: '', department_id: '', available_day: '' })
  const list = usePaginatedApi(
    (page) =>
      doctorsApi.list({
        page,
        specialization: filters.specialization || undefined,
        department_id: filters.department_id || undefined,
        available_day: filters.available_day || undefined,
      }),
    [filters.specialization, filters.department_id, filters.available_day],
  )

  const departments = useApi(() => departmentsApi.list({ page: 1 }), [])
  // Only users with the doctor role can own a doctor profile.
  const candidates = useApi(
    () => (isAdmin ? usersApi.list({ page: 1 }) : Promise.resolve(null)),
    [isAdmin],
  )

  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(BLANK)
  const [errors, setErrors] = useState({})
  const [banner, setBanner] = useState('')
  const [busy, setBusy] = useState(false)

  const openCreate = () => {
    setEditing('new')
    setForm(BLANK)
    setErrors({})
  }

  const openEdit = (row) => {
    setEditing(row.id)
    setForm({
      department: row.department ?? '',
      specialization: row.specialization ?? '',
      phone: row.phone ?? '',
      experience: row.experience ?? 0,
      consultation_fee: row.consultation_fee ?? '0.00',
      available_days: row.available_days ?? [],
      available_time_start: row.available_time_start?.slice(0, 5) ?? '',
      available_time_end: row.available_time_end?.slice(0, 5) ?? '',
    })
    setErrors({})
  }

  const save = async (event) => {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    const payload = {
      ...form,
      department: form.department || null,
      available_time_start: form.available_time_start || null,
      available_time_end: form.available_time_end || null,
    }
    // user_id is only accepted on create -- the server drops it on update so a
    // profile can never be reassigned to another account.
    if (editing !== 'new') delete payload.user_id
    try {
      if (editing === 'new') await doctorsApi.create(payload)
      else await doctorsApi.update(editing, payload)
      setEditing(null)
      list.reload()
    } catch (err) {
      setErrors(fieldErrors(err))
      setBanner(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const toggle = async (row) => {
    try {
      await doctorsApi.toggleAvailability(row.id)
      list.reload()
    } catch (err) {
      setBanner(errorMessage(err))
    }
  }

  const canToggle = (row) => isAdmin || row.user_details?.id === user?.id

  const columns = [
    { key: 'name', header: 'Doctor', render: (r) => `Dr. ${r.full_name}` },
    { key: 'department_name', header: 'Department', render: (r) => r.department_name ?? '—' },
    { key: 'specialization', header: 'Specialization' },
    { key: 'experience', header: 'Years', align: 'right' },
    { key: 'consultation_fee', header: 'Fee', align: 'right', render: (r) => formatMoney(r.consultation_fee) },
    {
      key: 'available_days',
      header: 'Days',
      render: (r) => (r.available_days?.length ? r.available_days.map((d) => d.slice(0, 3)).join(', ') : '—'),
    },
    {
      key: 'is_available',
      header: 'Status',
      render: (r) => <Badge tone={r.is_available ? 'good' : 'muted'}>{r.is_available ? 'Available' : 'Unavailable'}</Badge>,
    },
    {
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <div className="row-actions">
          {canToggle(row) && (
            <button
              type="button" className="icon-btn" onClick={() => toggle(row)}
              aria-label={`Toggle availability for Dr. ${row.full_name}`}
            >
              {row.is_available ? <ToggleRight size={17} /> : <ToggleLeft size={17} />}
            </button>
          )}
          {isAdmin && (
            <button type="button" className="icon-btn" onClick={() => openEdit(row)} aria-label={`Edit Dr. ${row.full_name}`}>
              <Pencil size={15} />
            </button>
          )}
        </div>
      ),
    },
  ]

  const doctorUsers = (candidates.data?.results ?? [])
    .filter((u) => u.role === ROLES.DOCTOR)
    .map((u) => ({ value: u.id, label: `${u.full_name} (${u.username})` }))

  return (
    <>
      <PageHeader
        title="Doctors"
        subtitle="Profiles, specializations, fees and availability."
        actions={
          isAdmin && (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Add doctor
            </button>
          )
        }
      />

      <Alert tone="error" onDismiss={() => setBanner('')}>{banner}</Alert>

      <div className="toolbar">
        <input
          type="search" placeholder="Specialization…" value={filters.specialization}
          onChange={(e) => setFilters({ ...filters, specialization: e.target.value })}
          aria-label="Filter by specialization"
        />
        <select
          value={filters.department_id}
          onChange={(e) => setFilters({ ...filters, department_id: e.target.value })}
          aria-label="Filter by department"
        >
          <option value="">All departments</option>
          {(departments.data?.results ?? []).map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
        <select
          value={filters.available_day}
          onChange={(e) => setFilters({ ...filters, available_day: e.target.value })}
          aria-label="Filter by available day"
        >
          <option value="">Any day</option>
          {WEEKDAYS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      {list.error && <Alert tone="error">{list.error}</Alert>}
      <DataTable columns={columns} rows={list.rows} loading={list.loading} empty="No doctors match those filters." />
      <Pagination count={list.count} page={list.page} onChange={list.setPage} />

      <Modal
        open={editing !== null}
        title={editing === 'new' ? 'Add doctor' : 'Edit doctor'}
        onClose={() => setEditing(null)}
        wide
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
            <button type="submit" form="doctor-form" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save'}
            </button>
          </>
        }
      >
        <form id="doctor-form" onSubmit={save} className="form-grid">
          {editing === 'new' && (
            <Select
              label="User account" required options={doctorUsers} placeholder="Select a doctor account…"
              value={form.user_id} error={errors.user_id}
              hint="Only accounts with the doctor role appear here."
              onChange={(e) => setForm({ ...form, user_id: e.target.value })}
            />
          )}
          <div className="grid-2">
            <Select
              label="Department" placeholder="Unassigned" value={form.department} error={errors.department}
              options={(departments.data?.results ?? []).map((d) => ({ value: d.id, label: d.name }))}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
            />
            <Input label="Specialization" required value={form.specialization} error={errors.specialization}
                   onChange={(e) => setForm({ ...form, specialization: e.target.value })} />
          </div>
          <div className="grid-2">
            <Input label="Phone" value={form.phone} error={errors.phone}
                   onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <Input label="Years of experience" type="number" min="0" value={form.experience} error={errors.experience}
                   onChange={(e) => setForm({ ...form, experience: e.target.value })} />
          </div>
          <Input label="Consultation fee" type="number" min="0" step="0.01" value={form.consultation_fee}
                 error={errors.consultation_fee}
                 onChange={(e) => setForm({ ...form, consultation_fee: e.target.value })} />
          <CheckboxGroup
            label="Available days" options={WEEKDAYS} value={form.available_days}
            error={errors.available_days}
            onChange={(available_days) => setForm({ ...form, available_days })}
          />
          <div className="grid-2">
            <Input label="Available from" type="time" value={form.available_time_start}
                   error={errors.available_time_start}
                   onChange={(e) => setForm({ ...form, available_time_start: e.target.value })} />
            <Input label="Available until" type="time" value={form.available_time_end}
                   error={errors.available_time_end}
                   onChange={(e) => setForm({ ...form, available_time_end: e.target.value })} />
          </div>
        </form>
      </Modal>
    </>
  )
}

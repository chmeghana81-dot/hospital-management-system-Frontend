import { useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import { usersApi } from '../api/auth'
import { errorMessage, fieldErrors } from '../api/client'
import { BLOOD_GROUPS, GENDERS, patientsApi } from '../api/patients'
import Alert from '../components/Alert'
import DataTable from '../components/DataTable'
import { Input, Select, Textarea } from '../components/Field'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import Pagination from '../components/Pagination'
import { ROLES, useAuth } from '../context/AuthContext'
import { useApi, usePaginatedApi } from '../hooks/useApi'

const BLANK = {
  user_id: '', age: '', gender: 'M', blood_group: 'O+', address: '', phone: '',
  medical_history: '', allergies: '',
}

export default function Patients() {
  const { hasRole } = useAuth()
  const canEdit = hasRole(ROLES.ADMIN, ROLES.RECEPTIONIST)

  const [filters, setFilters] = useState({ gender: '', blood_group: '' })
  const list = usePaginatedApi(
    (page) =>
      patientsApi.list({
        page,
        gender: filters.gender || undefined,
        blood_group: filters.blood_group || undefined,
      }),
    [filters.gender, filters.blood_group],
  )

  const candidates = useApi(
    () => (canEdit ? usersApi.list({ page: 1 }) : Promise.resolve(null)),
    [canEdit],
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
      age: row.age, gender: row.gender, blood_group: row.blood_group,
      address: row.address ?? '', phone: row.phone ?? '',
      medical_history: row.medical_history ?? '', allergies: row.allergies ?? '',
    })
    setErrors({})
  }

  const save = async (event) => {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    const payload = { ...form }
    if (editing !== 'new') delete payload.user_id
    try {
      if (editing === 'new') await patientsApi.create(payload)
      else await patientsApi.update(editing, payload)
      setEditing(null)
      list.reload()
    } catch (err) {
      setErrors(fieldErrors(err))
      setBanner(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    { key: 'full_name', header: 'Patient' },
    { key: 'age', header: 'Age', align: 'right' },
    { key: 'gender', header: 'Gender', render: (r) => GENDERS.find((g) => g.value === r.gender)?.label ?? r.gender },
    { key: 'blood_group', header: 'Blood group' },
    { key: 'phone', header: 'Phone', render: (r) => r.phone || '—' },
    { key: 'allergies', header: 'Allergies', render: (r) => r.allergies || '—' },
  ]

  if (canEdit) {
    columns.push({
      key: 'actions', header: '', align: 'right',
      render: (row) => (
        <button type="button" className="icon-btn" onClick={() => openEdit(row)} aria-label={`Edit ${row.full_name}`}>
          <Pencil size={15} />
        </button>
      ),
    })
  }

  const patientUsers = (candidates.data?.results ?? [])
    .filter((u) => u.role === ROLES.PATIENT)
    .map((u) => ({ value: u.id, label: `${u.full_name} (${u.username})` }))

  return (
    <>
      <PageHeader
        title="Patients"
        subtitle="Demographics, contact details and medical background."
        actions={
          canEdit && (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Add patient
            </button>
          )
        }
      />

      <Alert tone="error" onDismiss={() => setBanner('')}>{banner}</Alert>

      <div className="toolbar">
        <select value={filters.gender} onChange={(e) => setFilters({ ...filters, gender: e.target.value })} aria-label="Filter by gender">
          <option value="">Any gender</option>
          {GENDERS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
        </select>
        <select value={filters.blood_group} onChange={(e) => setFilters({ ...filters, blood_group: e.target.value })} aria-label="Filter by blood group">
          <option value="">Any blood group</option>
          {BLOOD_GROUPS.map((b) => <option key={b} value={b}>{b}</option>)}
        </select>
      </div>

      {list.error && <Alert tone="error">{list.error}</Alert>}
      <DataTable columns={columns} rows={list.rows} loading={list.loading} empty="No patients match those filters." />
      <Pagination count={list.count} page={list.page} onChange={list.setPage} />

      <Modal
        open={editing !== null}
        title={editing === 'new' ? 'Add patient' : 'Edit patient'}
        onClose={() => setEditing(null)}
        wide
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
            <button type="submit" form="patient-form" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save'}
            </button>
          </>
        }
      >
        <form id="patient-form" onSubmit={save} className="form-grid">
          {editing === 'new' && (
            <Select
              label="User account" required options={patientUsers} placeholder="Select a patient account…"
              value={form.user_id} error={errors.user_id}
              onChange={(e) => setForm({ ...form, user_id: e.target.value })}
            />
          )}
          <div className="grid-3">
            <Input label="Age" type="number" min="0" max="150" required value={form.age} error={errors.age}
                   onChange={(e) => setForm({ ...form, age: e.target.value })} />
            <Select label="Gender" required options={GENDERS} value={form.gender} error={errors.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })} />
            <Select label="Blood group" required options={BLOOD_GROUPS} value={form.blood_group} error={errors.blood_group}
                    onChange={(e) => setForm({ ...form, blood_group: e.target.value })} />
          </div>
          <Input label="Phone" value={form.phone} error={errors.phone}
                 onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <Textarea label="Address" required value={form.address} error={errors.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })} />
          <Textarea label="Medical history" value={form.medical_history} error={errors.medical_history}
                    onChange={(e) => setForm({ ...form, medical_history: e.target.value })} />
          <Textarea label="Allergies" value={form.allergies} error={errors.allergies}
                    onChange={(e) => setForm({ ...form, allergies: e.target.value })} />
        </form>
      </Modal>
    </>
  )
}

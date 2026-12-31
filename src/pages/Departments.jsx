import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { departmentsApi } from '../api/departments'
import { errorMessage, fieldErrors } from '../api/client'
import Alert from '../components/Alert'
import DataTable from '../components/DataTable'
import { Input, Textarea } from '../components/Field'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import Pagination from '../components/Pagination'
import { ROLES, useAuth } from '../context/AuthContext'
import { usePaginatedApi } from '../hooks/useApi'

const BLANK = { name: '', description: '' }

export default function Departments() {
  const { hasRole } = useAuth()
  const canEdit = hasRole(ROLES.ADMIN)

  const [search, setSearch] = useState('')
  const list = usePaginatedApi(
    (page) => departmentsApi.list({ page, name: search || undefined }),
    [search],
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
    setForm({ name: row.name, description: row.description ?? '' })
    setErrors({})
  }

  const save = async (event) => {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      if (editing === 'new') await departmentsApi.create(form)
      else await departmentsApi.update(editing, form)
      setEditing(null)
      list.reload()
    } catch (err) {
      setErrors(fieldErrors(err))
      setBanner(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const remove = async (row) => {
    if (!window.confirm(`Delete "${row.name}"? Doctors in it will be left without a department.`)) return
    try {
      await departmentsApi.remove(row.id)
      list.reload()
    } catch (err) {
      setBanner(errorMessage(err))
    }
  }

  const columns = [
    { key: 'name', header: 'Department' },
    { key: 'description', header: 'Description', render: (r) => r.description || '—' },
    { key: 'doctor_count', header: 'Doctors', align: 'right' },
  ]

  if (canEdit) {
    columns.push({
      key: 'actions',
      header: '',
      align: 'right',
      render: (row) => (
        <div className="row-actions">
          <button type="button" className="icon-btn" onClick={() => openEdit(row)} aria-label={`Edit ${row.name}`}>
            <Pencil size={15} />
          </button>
          <button type="button" className="icon-btn icon-danger" onClick={() => remove(row)} aria-label={`Delete ${row.name}`}>
            <Trash2 size={15} />
          </button>
        </div>
      ),
    })
  }

  return (
    <>
      <PageHeader
        title="Departments"
        subtitle="Clinical departments and the doctors attached to them."
        actions={
          canEdit && (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> New department
            </button>
          )
        }
      />

      <Alert tone="error" onDismiss={() => setBanner('')}>{banner}</Alert>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search departments…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search departments"
        />
      </div>

      {list.error && <Alert tone="error">{list.error}</Alert>}
      <DataTable columns={columns} rows={list.rows} loading={list.loading} empty="No departments yet." />
      <Pagination count={list.count} page={list.page} onChange={list.setPage} />

      <Modal
        open={editing !== null}
        title={editing === 'new' ? 'New department' : 'Edit department'}
        onClose={() => setEditing(null)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
            <button type="submit" form="department-form" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save'}
            </button>
          </>
        }
      >
        <form id="department-form" onSubmit={save} className="form-grid">
          <Input label="Name" value={form.name} error={errors.name}
                 onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Textarea label="Description" value={form.description} error={errors.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </form>
      </Modal>
    </>
  )
}

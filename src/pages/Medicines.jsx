import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { errorMessage, fieldErrors } from '../api/client'
import { medicinesApi } from '../api/prescriptions'
import Alert from '../components/Alert'
import Badge from '../components/Badge'
import DataTable from '../components/DataTable'
import { Input, Textarea } from '../components/Field'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import Pagination from '../components/Pagination'
import { ROLES, useAuth } from '../context/AuthContext'
import { usePaginatedApi } from '../hooks/useApi'
import { formatMoney } from '../lib/format'

const BLANK = { name: '', description: '', unit: '', price: '0.00', stock_quantity: 0 }

export default function Medicines() {
  const { hasRole } = useAuth()
  const canEdit = hasRole(ROLES.ADMIN)

  const [search, setSearch] = useState('')
  const [stockFilter, setStockFilter] = useState('')
  const list = usePaginatedApi(
    (page) =>
      medicinesApi.list({
        page,
        search: search || undefined,
        in_stock: stockFilter || undefined,
      }),
    [search, stockFilter],
  )

  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(BLANK)
  const [errors, setErrors] = useState({})
  const [banner, setBanner] = useState('')
  const [busy, setBusy] = useState(false)

  const openCreate = () => { setEditing('new'); setForm(BLANK); setErrors({}) }
  const openEdit = (row) => {
    setEditing(row.id)
    setForm({
      name: row.name, description: row.description ?? '', unit: row.unit ?? '',
      price: row.price ?? '0.00', stock_quantity: row.stock_quantity ?? 0,
    })
    setErrors({})
  }

  const save = async (event) => {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      if (editing === 'new') await medicinesApi.create(form)
      else await medicinesApi.update(editing, form)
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
    if (!window.confirm(`Delete ${row.name}? Prescriptions referencing it will also be removed.`)) return
    try {
      await medicinesApi.remove(row.id)
      list.reload()
    } catch (err) {
      setBanner(errorMessage(err))
    }
  }

  const columns = [
    { key: 'name', header: 'Medicine' },
    { key: 'unit', header: 'Unit' },
    { key: 'price', header: 'Price', align: 'right', render: (r) => formatMoney(r.price) },
    { key: 'stock_quantity', header: 'Stock', align: 'right' },
    {
      key: 'in_stock', header: 'Status',
      render: (r) => (
        <Badge tone={r.stock_quantity === 0 ? 'warn' : r.stock_quantity <= 10 ? 'warn' : 'good'}>
          {r.stock_quantity === 0 ? 'Out of stock' : r.stock_quantity <= 10 ? 'Low' : 'In stock'}
        </Badge>
      ),
    },
  ]

  if (canEdit) {
    columns.push({
      key: 'actions', header: '', align: 'right',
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
        title="Medicines"
        subtitle="The dispensary catalogue, pricing and stock levels."
        actions={
          canEdit && (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} /> Add medicine
            </button>
          )
        }
      />

      <Alert tone="error" onDismiss={() => setBanner('')}>{banner}</Alert>

      <div className="toolbar">
        <input
          type="search"
          placeholder="Search name or description…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search medicines"
        />
        <select value={stockFilter} onChange={(e) => setStockFilter(e.target.value)} aria-label="Filter by stock">
          <option value="">All medicines</option>
          <option value="true">In stock</option>
          <option value="false">Out of stock</option>
        </select>
        {(search || stockFilter) && (
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => { setSearch(''); setStockFilter('') }}
          >
            Clear
          </button>
        )}
      </div>

      {list.error && <Alert tone="error">{list.error}</Alert>}
      <DataTable
        columns={columns}
        rows={list.rows}
        loading={list.loading}
        empty={search ? `No medicines match “${search}”.` : 'No medicines found.'}
      />
      <Pagination count={list.count} page={list.page} onChange={list.setPage} />

      <Modal
        open={editing !== null}
        title={editing === 'new' ? 'Add medicine' : 'Edit medicine'}
        onClose={() => setEditing(null)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
            <button type="submit" form="medicine-form" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : 'Save'}
            </button>
          </>
        }
      >
        <form id="medicine-form" onSubmit={save} className="form-grid">
          <Input label="Name" required value={form.name} error={errors.name}
                 onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <Textarea label="Description" required value={form.description} error={errors.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="grid-3">
            <Input label="Unit" required placeholder="500mg tablet" value={form.unit} error={errors.unit}
                   onChange={(e) => setForm({ ...form, unit: e.target.value })} />
            <Input label="Price" type="number" min="0" step="0.01" value={form.price} error={errors.price}
                   onChange={(e) => setForm({ ...form, price: e.target.value })} />
            <Input label="Stock" type="number" min="0" value={form.stock_quantity} error={errors.stock_quantity}
                   onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })} />
          </div>
        </form>
      </Modal>
    </>
  )
}

import { useState } from 'react'
import { BadgeCheck, Plus, Undo2 } from 'lucide-react'
import { PAYMENT_METHODS, billsApi } from '../api/billing'
import { errorMessage, fieldErrors } from '../api/client'
import { patientsApi } from '../api/patients'
import Alert from '../components/Alert'
import Badge from '../components/Badge'
import DataTable from '../components/DataTable'
import { Input, Select } from '../components/Field'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import Pagination from '../components/Pagination'
import { ROLES, useAuth } from '../context/AuthContext'
import { useApi, usePaginatedApi } from '../hooks/useApi'
import { formatDateTime, formatMoney, titleCase } from '../lib/format'

export default function Bills() {
  const { hasRole, isStaff } = useAuth()
  const canManage = hasRole(ROLES.ADMIN, ROLES.RECEPTIONIST)

  const [paidFilter, setPaidFilter] = useState('')
  const list = usePaginatedApi(
    (page) => billsApi.list({ page, paid: paidFilter || undefined }),
    [paidFilter],
  )
  const patients = useApi(
    () => (canManage ? patientsApi.list({ page: 1 }) : Promise.resolve(null)),
    [canManage],
  )

  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ patient: '', amount: '', payment_method: '' })
  const [settling, setSettling] = useState(null)
  const [method, setMethod] = useState('cash')
  const [errors, setErrors] = useState({})
  const [banner, setBanner] = useState('')
  const [busy, setBusy] = useState(false)

  const create = async (event) => {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      // invoice_number is deliberately omitted -- the server allocates it.
      await billsApi.create({ patient: form.patient, amount: form.amount })
      setCreating(false)
      setForm({ patient: '', amount: '', payment_method: '' })
      list.reload()
    } catch (err) {
      setErrors(fieldErrors(err))
      setBanner(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const settle = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      await billsApi.markPaid(settling.id, method)
      setSettling(null)
      list.reload()
    } catch (err) {
      setBanner(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const reopen = async (row) => {
    if (!window.confirm(`Mark invoice ${row.invoice_number} unpaid? The payment record is cleared.`)) return
    try {
      await billsApi.markUnpaid(row.id)
      list.reload()
    } catch (err) {
      setBanner(errorMessage(err))
    }
  }

  const columns = [
    { key: 'invoice_number', header: 'Invoice' },
    { key: 'patient_name', header: 'Patient' },
    { key: 'amount', header: 'Amount', align: 'right', render: (r) => formatMoney(r.amount) },
    { key: 'paid', header: 'Status', render: (r) => <Badge>{r.paid ? 'paid' : 'unpaid'}</Badge> },
    { key: 'payment_method', header: 'Method', render: (r) => (r.payment_method ? titleCase(r.payment_method) : '—') },
    { key: 'payment_date', header: 'Paid at', render: (r) => formatDateTime(r.payment_date) },
  ]

  if (canManage) {
    columns.push({
      key: 'actions', header: '', align: 'right',
      render: (row) =>
        row.paid ? (
          <button type="button" className="icon-btn" onClick={() => reopen(row)} aria-label="Mark unpaid">
            <Undo2 size={15} />
          </button>
        ) : (
          <button
            type="button" className="btn btn-ghost btn-sm"
            onClick={() => { setSettling(row); setMethod('cash') }}
          >
            <BadgeCheck size={15} /> Take payment
          </button>
        ),
    })
  }

  return (
    <>
      <PageHeader
        title="Billing"
        subtitle={isStaff ? 'Invoices and payment status.' : 'Your invoices.'}
        actions={
          canManage && (
            <button type="button" className="btn btn-primary" onClick={() => { setCreating(true); setErrors({}) }}>
              <Plus size={16} /> New bill
            </button>
          )
        }
      />

      <Alert tone="error" onDismiss={() => setBanner('')}>{banner}</Alert>

      <div className="toolbar">
        <select value={paidFilter} onChange={(e) => setPaidFilter(e.target.value)} aria-label="Filter by payment status">
          <option value="">All invoices</option>
          <option value="false">Unpaid</option>
          <option value="true">Paid</option>
        </select>
      </div>

      {list.error && <Alert tone="error">{list.error}</Alert>}
      <DataTable columns={columns} rows={list.rows} loading={list.loading} empty="No invoices found." />
      <Pagination count={list.count} page={list.page} onChange={list.setPage} />

      <Modal
        open={creating} title="New bill" onClose={() => setCreating(false)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setCreating(false)}>Cancel</button>
            <button type="submit" form="bill-form" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : 'Create bill'}
            </button>
          </>
        }
      >
        <form id="bill-form" onSubmit={create} className="form-grid">
          <Select
            label="Patient" required placeholder="Select a patient…" value={form.patient} error={errors.patient}
            options={(patients.data?.results ?? []).map((p) => ({ value: p.id, label: p.full_name }))}
            onChange={(e) => setForm({ ...form, patient: e.target.value })}
          />
          <Input
            label="Amount" type="number" min="0" step="0.01" required value={form.amount} error={errors.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            hint="The invoice number is generated automatically."
          />
        </form>
      </Modal>

      <Modal
        open={settling !== null} title="Take payment" onClose={() => setSettling(null)}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setSettling(null)}>Cancel</button>
            <button type="submit" form="settle-form" className="btn btn-primary" disabled={busy}>
              {busy ? 'Recording…' : 'Mark paid'}
            </button>
          </>
        }
      >
        <form id="settle-form" onSubmit={settle} className="form-grid">
          {settling && (
            <p className="form-note">
              Invoice <strong>{settling.invoice_number}</strong> for{' '}
              <strong>{formatMoney(settling.amount)}</strong> — {settling.patient_name}
            </p>
          )}
          <Select
            label="Payment method" required value={method}
            options={PAYMENT_METHODS.map((m) => ({ value: m, label: titleCase(m) }))}
            onChange={(e) => setMethod(e.target.value)}
          />
        </form>
      </Modal>
    </>
  )
}

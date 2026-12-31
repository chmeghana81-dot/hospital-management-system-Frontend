import { useState } from 'react'
import { FilePlus2, Trash2 } from 'lucide-react'
import { appointmentsApi } from '../api/appointments'
import { errorMessage, fieldErrors } from '../api/client'
import { medicinesApi, prescriptionsApi } from '../api/prescriptions'
import Alert from '../components/Alert'
import DataTable from '../components/DataTable'
import { Input, Select, Textarea } from '../components/Field'
import Modal from '../components/Modal'
import PageHeader from '../components/PageHeader'
import Pagination from '../components/Pagination'
import { ROLES, useAuth } from '../context/AuthContext'
import { useApi, usePaginatedApi } from '../hooks/useApi'
import { formatDate } from '../lib/format'

const BLANK_LINE = { medicine: '', dosage: '', duration: '', frequency: '', instructions: '' }

export default function Prescriptions() {
  const { hasRole } = useAuth()
  const canWrite = hasRole(ROLES.ADMIN, ROLES.DOCTOR)

  const list = usePaginatedApi((page) => prescriptionsApi.list({ page }), [])
  const medicines = useApi(() => medicinesApi.list({ page: 1 }), [])
  // A doctor may only prescribe against their own appointments, and the list
  // endpoint already scopes to those.
  const appointments = useApi(
    () => (canWrite ? appointmentsApi.list({ page: 1 }) : Promise.resolve(null)),
    [canWrite],
  )

  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ appointment: '', diagnosis: '', notes: '' })
  const [lines, setLines] = useState([{ ...BLANK_LINE }])
  const [detail, setDetail] = useState(null)
  const [errors, setErrors] = useState({})
  const [banner, setBanner] = useState('')
  const [busy, setBusy] = useState(false)

  const openCreate = () => {
    setForm({ appointment: '', diagnosis: '', notes: '' })
    setLines([{ ...BLANK_LINE }])
    setErrors({})
    setCreating(true)
  }

  const updateLine = (index, key, value) =>
    setLines(lines.map((line, i) => (i === index ? { ...line, [key]: value } : line)))

  const save = async (event) => {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      await prescriptionsApi.create({
        ...form,
        // Drop blank rows; entries carry no `prescription` key -- the server
        // attaches them to the row it creates.
        medicines: lines
          .filter((line) => line.medicine)
          .map(({ medicine, dosage, duration, frequency, instructions }) => ({
            medicine, dosage, duration, frequency, instructions,
          })),
      })
      setCreating(false)
      list.reload()
    } catch (err) {
      setErrors(fieldErrors(err))
      setBanner(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const columns = [
    { key: 'patient_name', header: 'Patient' },
    { key: 'doctor_name', header: 'Doctor', render: (r) => `Dr. ${r.doctor_name}` },
    { key: 'diagnosis', header: 'Diagnosis' },
    { key: 'medicines', header: 'Medicines', align: 'right', render: (r) => r.medicines?.length ?? 0 },
    { key: 'created_at', header: 'Issued', render: (r) => formatDate(r.created_at) },
    {
      key: 'actions', header: '', align: 'right',
      render: (row) => (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDetail(row)}>View</button>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Prescriptions"
        subtitle="Diagnoses and the medicines issued against each appointment."
        actions={
          canWrite && (
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <FilePlus2 size={16} /> New prescription
            </button>
          )
        }
      />

      <Alert tone="error" onDismiss={() => setBanner('')}>{banner}</Alert>

      {list.error && <Alert tone="error">{list.error}</Alert>}
      <DataTable columns={columns} rows={list.rows} loading={list.loading} empty="No prescriptions yet." />
      <Pagination count={list.count} page={list.page} onChange={list.setPage} />

      <Modal
        open={creating} title="New prescription" onClose={() => setCreating(false)} wide
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setCreating(false)}>Cancel</button>
            <button type="submit" form="prescription-form" className="btn btn-primary" disabled={busy}>
              {busy ? 'Saving…' : 'Issue prescription'}
            </button>
          </>
        }
      >
        <form id="prescription-form" onSubmit={save} className="form-grid">
          <Select
            label="Appointment" required placeholder="Select an appointment…"
            value={form.appointment} error={errors.appointment}
            options={(appointments.data?.results ?? []).map((a) => ({
              value: a.id,
              label: `${a.patient_details?.full_name} — ${formatDate(a.appointment_date)}`,
            }))}
            hint="One prescription per appointment."
            onChange={(e) => setForm({ ...form, appointment: e.target.value })}
          />
          <Textarea label="Diagnosis" required value={form.diagnosis} error={errors.diagnosis}
                    onChange={(e) => setForm({ ...form, diagnosis: e.target.value })} />
          <Textarea label="Notes" value={form.notes} error={errors.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })} />

          <div className="lines">
            <div className="lines-head">
              <h3>Medicines</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLines([...lines, { ...BLANK_LINE }])}>
                Add medicine
              </button>
            </div>
            {errors.medicines && <p className="field-error">{errors.medicines}</p>}

            {lines.map((line, index) => (
              <div className="line" key={index}>
                <Select
                  label="Medicine" placeholder="Select…" value={line.medicine}
                  options={(medicines.data?.results ?? []).map((m) => ({
                    value: m.id,
                    label: `${m.name}${m.in_stock ? '' : ' (out of stock)'}`,
                  }))}
                  onChange={(e) => updateLine(index, 'medicine', e.target.value)}
                />
                <Input label="Dosage" placeholder="500mg" value={line.dosage}
                       onChange={(e) => updateLine(index, 'dosage', e.target.value)} />
                <Input label="Duration" placeholder="7 days" value={line.duration}
                       onChange={(e) => updateLine(index, 'duration', e.target.value)} />
                <Input label="Frequency" placeholder="Twice daily" value={line.frequency}
                       onChange={(e) => updateLine(index, 'frequency', e.target.value)} />
                <Input label="Instructions" placeholder="After meals" value={line.instructions}
                       onChange={(e) => updateLine(index, 'instructions', e.target.value)} />
                <button
                  type="button" className="icon-btn icon-danger line-remove"
                  onClick={() => setLines(lines.filter((_, i) => i !== index))}
                  disabled={lines.length === 1} aria-label="Remove medicine"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </form>
      </Modal>

      <Modal open={detail !== null} title="Prescription" onClose={() => setDetail(null)} wide>
        {detail && (
          <div className="detail">
            <dl className="detail-grid">
              <div><dt>Patient</dt><dd>{detail.patient_name}</dd></div>
              <div><dt>Doctor</dt><dd>Dr. {detail.doctor_name}</dd></div>
              <div><dt>Issued</dt><dd>{formatDate(detail.created_at)}</dd></div>
            </dl>
            <h3 className="detail-title">Diagnosis</h3>
            <p>{detail.diagnosis}</p>
            {detail.notes && (<><h3 className="detail-title">Notes</h3><p>{detail.notes}</p></>)}
            <h3 className="detail-title">Medicines</h3>
            <DataTable
              rows={detail.medicines}
              empty="No medicines on this prescription."
              columns={[
                { key: 'medicine_name', header: 'Medicine' },
                { key: 'dosage', header: 'Dosage' },
                { key: 'frequency', header: 'Frequency', render: (r) => r.frequency || '—' },
                { key: 'duration', header: 'Duration' },
                { key: 'instructions', header: 'Instructions', render: (r) => r.instructions || '—' },
              ]}
            />
          </div>
        )}
      </Modal>
    </>
  )
}

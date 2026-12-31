import { useState } from 'react'
import { intelligenceApi } from '../api/intelligence'
import Alert from '../components/Alert'
import DataTable from '../components/DataTable'
import PageHeader from '../components/PageHeader'
import Spinner from '../components/Spinner'
import { useApi } from '../hooks/useApi'
import { formatDate, formatMoney, formatPercent, titleCase } from '../lib/format'

const WINDOWS = [7, 30, 90, 365]

/** A dependency-free horizontal bar, so the chart matches the page's type. */
function Bars({ rows, labelKey, valueKey, format = (v) => v }) {
  const max = Math.max(...rows.map((r) => Number(r[valueKey]) || 0), 1)
  if (!rows.length) return <p className="empty-state">No data in this window.</p>

  return (
    <ul className="bars">
      {rows.map((row) => (
        <li key={row[labelKey]}>
          <span className="bar-label">{row[labelKey]}</span>
          <span className="bar-track">
            <span className="bar-fill" style={{ width: `${(Number(row[valueKey]) / max) * 100}%` }} />
          </span>
          <span className="bar-value">{format(row[valueKey])}</span>
        </li>
      ))}
    </ul>
  )
}

export default function Reports() {
  const [days, setDays] = useState(30)
  const [threshold, setThreshold] = useState(10)

  const appointments = useApi(() => intelligenceApi.appointments(days), [days])
  const revenue = useApi(() => intelligenceApi.revenue(days), [days])
  const doctors = useApi(() => intelligenceApi.doctors(days), [days])
  const pharmacy = useApi(() => intelligenceApi.pharmacy(threshold), [threshold])

  const anyError = appointments.error || revenue.error || doctors.error || pharmacy.error

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Aggregated across departments, doctors, billing and the dispensary."
        actions={
          <select value={days} onChange={(e) => setDays(Number(e.target.value))} aria-label="Reporting window">
            {WINDOWS.map((w) => <option key={w} value={w}>Last {w} days</option>)}
          </select>
        }
      />

      {anyError && <Alert tone="error">{anyError}</Alert>}

      <section className="card">
        <h2 className="card-title">Revenue</h2>
        {revenue.loading ? <Spinner /> : revenue.data && (
          <>
            <div className="stat-grid stat-grid-compact">
              <div className="stat"><span className="stat-value">{formatMoney(revenue.data.billed)}</span><span className="stat-label">Billed</span></div>
              <div className="stat"><span className="stat-value">{formatMoney(revenue.data.collected)}</span><span className="stat-label">Collected</span></div>
              <div className="stat"><span className="stat-value">{formatMoney(revenue.data.outstanding)}</span><span className="stat-label">Outstanding</span></div>
              <div className="stat"><span className="stat-value">{revenue.data.bills_unpaid}/{revenue.data.bills_total}</span><span className="stat-label">Unpaid invoices</span></div>
            </div>
            <h3 className="card-subtitle">By payment method</h3>
            <Bars
              rows={revenue.data.by_payment_method.map((r) => ({ ...r, label: titleCase(r.payment_method) }))}
              labelKey="label" valueKey="total" format={formatMoney}
            />
          </>
        )}
      </section>

      <section className="card">
        <h2 className="card-title">Appointments</h2>
        {appointments.loading ? <Spinner /> : appointments.data && (
          <div className="split">
            <div>
              <h3 className="card-subtitle">By status</h3>
              <Bars
                rows={appointments.data.by_status.map((r) => ({ ...r, name: titleCase(r.name) }))}
                labelKey="name" valueKey="count"
              />
            </div>
            <div>
              <h3 className="card-subtitle">By department</h3>
              <Bars rows={appointments.data.by_department} labelKey="name" valueKey="appointments" />
            </div>
          </div>
        )}
      </section>

      <section className="card">
        <h2 className="card-title">Doctor utilization</h2>
        <DataTable
          rows={doctors.data ?? []}
          loading={doctors.loading}
          rowKey={(row) => row.doctor_id}
          empty="No doctor activity in this window."
          columns={[
            { key: 'name', header: 'Doctor', render: (r) => `Dr. ${r.name}` },
            { key: 'department', header: 'Department', render: (r) => r.department ?? '—' },
            { key: 'appointments_total', header: 'Appointments', align: 'right' },
            { key: 'appointments_completed', header: 'Completed', align: 'right' },
            { key: 'appointments_cancelled', header: 'Cancelled', align: 'right' },
            { key: 'completion_rate', header: 'Completion', align: 'right', render: (r) => formatPercent(r.completion_rate) },
            { key: 'revenue_collected', header: 'Collected', align: 'right', render: (r) => formatMoney(r.revenue_collected) },
          ]}
        />
      </section>

      <section className="card">
        <div className="card-head">
          <h2 className="card-title">Dispensary</h2>
          <label className="inline-field">
            Low stock at or below
            <input
              type="number" min="0" value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
            />
          </label>
        </div>
        {pharmacy.loading ? <Spinner /> : pharmacy.data && (
          <>
            <div className="stat-grid stat-grid-compact">
              <div className="stat"><span className="stat-value">{pharmacy.data.medicines_total}</span><span className="stat-label">Medicines</span></div>
              <div className="stat"><span className="stat-value">{pharmacy.data.out_of_stock}</span><span className="stat-label">Out of stock</span></div>
              <div className="stat"><span className="stat-value">{formatMoney(pharmacy.data.stock_value)}</span><span className="stat-label">Stock value</span></div>
            </div>
            <div className="split">
              <div>
                <h3 className="card-subtitle">Low stock</h3>
                <DataTable
                  rows={pharmacy.data.low_stock}
                  rowKey={(row) => row.medicine_id}
                  empty="Everything is above the threshold."
                  columns={[
                    { key: 'name', header: 'Medicine' },
                    { key: 'stock_quantity', header: 'Stock', align: 'right' },
                  ]}
                />
              </div>
              <div>
                <h3 className="card-subtitle">Most prescribed</h3>
                <Bars rows={pharmacy.data.most_prescribed} labelKey="name" valueKey="times_prescribed" />
              </div>
            </div>
          </>
        )}
      </section>

      {appointments.data?.daily?.length > 0 && (
        <section className="card">
          <h2 className="card-title">Daily volume</h2>
          <Bars
            rows={appointments.data.daily.map((r) => ({ ...r, day: formatDate(r.date) }))}
            labelKey="day" valueKey="count"
          />
        </section>
      )}
    </>
  )
}

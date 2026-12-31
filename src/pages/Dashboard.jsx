import { Link } from 'react-router-dom'
import {
  CalendarClock, CircleDollarSign, Pill, Stethoscope, TriangleAlert, Users,
} from 'lucide-react'
import { appointmentsApi } from '../api/appointments'
import { billsApi } from '../api/billing'
import { intelligenceApi } from '../api/intelligence'
import { prescriptionsApi } from '../api/prescriptions'
import Alert from '../components/Alert'
import Badge from '../components/Badge'
import DataTable from '../components/DataTable'
import PageHeader from '../components/PageHeader'
import Spinner from '../components/Spinner'
import { ROLES, useAuth } from '../context/AuthContext'
import { useApi } from '../hooks/useApi'
import { formatDateTime, formatMoney } from '../lib/format'

function Stat({ icon: Icon, label, value, tone = 'plain', to }) {
  const body = (
    <>
      <span className={`stat-icon stat-${tone}`}><Icon size={18} aria-hidden="true" /></span>
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </>
  )
  return to ? <Link to={to} className="stat stat-link">{body}</Link> : <div className="stat">{body}</div>
}

/** Admin and receptionist see hospital-wide reporting. */
function StaffDashboard() {
  const { data, error, loading } = useApi(() => intelligenceApi.overview(), [])

  if (loading) return <Spinner label="Building your dashboard" />
  if (error) return <Alert tone="error">{error}</Alert>

  return (
    <>
      <section className="stat-grid">
        <Stat icon={Users} label="Patients" value={data.patients} to="/patients" />
        <Stat icon={Stethoscope} label={`Doctors (${data.doctors_available} available)`} value={data.doctors} to="/doctors" />
        <Stat icon={CalendarClock} label="Appointments today" value={data.appointments_today} tone="info" to="/appointments" />
        <Stat icon={CalendarClock} label="Upcoming" value={data.appointments_upcoming} tone="info" to="/appointments" />
        <Stat icon={CircleDollarSign} label="Collected" value={formatMoney(data.revenue_collected)} tone="good" to="/bills" />
        <Stat icon={CircleDollarSign} label="Outstanding" value={formatMoney(data.revenue_outstanding)} tone="warn" to="/bills" />
        <Stat icon={Pill} label="Low stock medicines" value={data.medicines_low_stock} tone={data.medicines_low_stock ? 'warn' : 'plain'} to="/medicines" />
        <Stat icon={TriangleAlert} label="Pending approval" value={data.appointments_pending} tone={data.appointments_pending ? 'warn' : 'plain'} to="/appointments?status=pending" />
      </section>

      <p className="hint-row">
        Full breakdowns by department, doctor and payment method live in{' '}
        <Link to="/reports">Reports</Link>.
      </p>
    </>
  )
}

/** Doctors and patients get their own records rather than hospital totals. */
function PersonalDashboard() {
  const { user } = useAuth()
  const isDoctor = user.role === ROLES.DOCTOR

  const appointments = useApi(() => appointmentsApi.list({ page: 1 }), [])
  const prescriptions = useApi(() => prescriptionsApi.list({ page: 1 }), [])
  const bills = useApi(
    () => (isDoctor ? Promise.resolve(null) : billsApi.list({ page: 1 })),
    [isDoctor],
  )

  if (appointments.loading) return <Spinner label="Loading your records" />
  if (appointments.error) return <Alert tone="error">{appointments.error}</Alert>

  const rows = appointments.data?.results ?? []
  const upcoming = rows.filter((row) => ['pending', 'approved'].includes(row.status))
  const outstanding = (bills.data?.results ?? []).filter((bill) => !bill.paid)

  return (
    <>
      <section className="stat-grid">
        <Stat icon={CalendarClock} label="Upcoming appointments" value={upcoming.length} tone="info" to="/appointments" />
        <Stat icon={CalendarClock} label="Total appointments" value={appointments.data?.count ?? 0} to="/appointments" />
        <Stat icon={Pill} label="Prescriptions" value={prescriptions.data?.count ?? 0} to="/prescriptions" />
        {!isDoctor && (
          <Stat
            icon={CircleDollarSign}
            label="Unpaid bills"
            value={outstanding.length}
            tone={outstanding.length ? 'warn' : 'good'}
            to="/bills"
          />
        )}
      </section>

      <section className="card">
        <h2 className="card-title">Next appointments</h2>
        <DataTable
          rows={upcoming.slice(0, 5)}
          empty="No upcoming appointments."
          columns={[
            { key: 'when', header: 'When', render: (r) => formatDateTime(r.appointment_date) },
            {
              key: 'who',
              header: isDoctor ? 'Patient' : 'Doctor',
              render: (r) =>
                isDoctor
                  ? r.patient_details?.full_name
                  : `Dr. ${r.doctor_details?.full_name ?? ''}`,
            },
            { key: 'reason', header: 'Reason', render: (r) => r.reason || '—' },
            { key: 'status', header: 'Status', render: (r) => <Badge>{r.status}</Badge> },
          ]}
        />
      </section>
    </>
  )
}

export default function Dashboard() {
  const { user, isStaff } = useAuth()

  return (
    <>
      <PageHeader
        title={`Welcome back, ${user?.first_name || user?.username}`}
        subtitle={
          isStaff
            ? 'Hospital-wide activity at a glance.'
            : 'Your appointments, prescriptions and bills.'
        }
      />
      {isStaff ? <StaffDashboard /> : <PersonalDashboard />}
    </>
  )
}

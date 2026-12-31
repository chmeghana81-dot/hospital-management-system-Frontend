const STATUS_TONES = {
  pending: 'warn',
  approved: 'info',
  completed: 'good',
  cancelled: 'muted',
  paid: 'good',
  unpaid: 'warn',
  admin: 'info',
  doctor: 'info',
  patient: 'muted',
  receptionist: 'muted',
}

export default function Badge({ children, tone }) {
  const resolved = tone ?? STATUS_TONES[String(children).toLowerCase()] ?? 'muted'
  return <span className={`badge badge-${resolved}`}>{children}</span>
}

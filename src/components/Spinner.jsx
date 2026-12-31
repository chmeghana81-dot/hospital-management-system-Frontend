export default function Spinner({ full = false, label = 'Loading' }) {
  return (
    <div className={full ? 'spinner-full' : 'spinner-inline'} role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span className="spinner-label">{label}…</span>
    </div>
  )
}

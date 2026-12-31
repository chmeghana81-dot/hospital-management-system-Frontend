import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'

const ICONS = {
  error: AlertTriangle,
  success: CheckCircle2,
  info: Info,
}

export default function Alert({ tone = 'info', children, onDismiss }) {
  if (!children) return null
  const Icon = ICONS[tone] ?? Info

  return (
    <div className={`alert alert-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon size={16} aria-hidden="true" />
      <span>{children}</span>
      {onDismiss && (
        <button type="button" className="alert-close" onClick={onDismiss} aria-label="Dismiss">
          <X size={14} />
        </button>
      )}
    </div>
  )
}

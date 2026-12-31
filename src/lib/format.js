const DATE_TIME = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})
const DATE_ONLY = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })

export function formatDateTime(value) {
  if (!value) return '—'
  return DATE_TIME.format(new Date(value))
}

export function formatDate(value) {
  if (!value) return '—'
  return DATE_ONLY.format(new Date(value))
}

export function formatMoney(value) {
  if (value == null || value === '') return '—'
  const amount = Number(value)
  return Number.isNaN(amount)
    ? String(value)
    : amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function formatPercent(value) {
  if (value == null) return '—'
  return `${Math.round(Number(value) * 100)}%`
}

/** Turns a Date into the value an <input type="datetime-local"> expects. */
export function toLocalInput(date = new Date()) {
  const offset = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

export function titleCase(value) {
  if (!value) return ''
  return String(value)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
}

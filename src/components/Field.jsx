import { useId, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

export function Field({ label, error, hint, children, required }) {
  return (
    <label className="field">
      <span className="field-label">
        {label}
        {required && <span className="field-required" aria-hidden="true"> *</span>}
      </span>
      {children}
      {hint && !error && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </label>
  )
}

export function Input({ label, error, hint, required, ...props }) {
  const id = useId()
  return (
    <Field label={label} error={error} hint={hint} required={required}>
      <input id={id} aria-invalid={Boolean(error)} required={required} {...props} />
    </Field>
  )
}

/**
 * A password box with a reveal toggle.
 *
 * Typing a password you cannot see is where most sign-in failures come from,
 * so the eye is worth the small exposure -- it starts hidden, and revealing is
 * a deliberate click. State is per-field: showing one password does not
 * uncover the confirmation box next to it.
 */
export function PasswordInput({ label, error, hint, required, ...props }) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const action = visible ? 'Hide password' : 'Show password'

  return (
    <Field label={label} error={error} hint={hint} required={required}>
      <div className="password-input">
        <input
          {...props}
          id={id}
          type={visible ? 'text' : 'password'}
          aria-invalid={Boolean(error)}
          required={required}
        />
        <button
          type="button"
          className="password-toggle"
          onClick={() => setVisible((shown) => !shown)}
          // Stays in the tab order. type="button" means Enter activates the
          // toggle rather than submitting, so a keyboard-only user can reach
          // the feature at the cost of one extra tab stop.
          aria-label={action}
          title={action}
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </Field>
  )
}

export function Textarea({ label, error, hint, required, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} required={required}>
      <textarea rows={3} aria-invalid={Boolean(error)} required={required} {...props} />
    </Field>
  )
}

export function Select({ label, error, hint, required, options = [], placeholder, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} required={required}>
      <select aria-invalid={Boolean(error)} required={required} {...props}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => {
          const value = typeof option === 'object' ? option.value : option
          const text = typeof option === 'object' ? option.label : option
          return (
            <option key={value} value={value}>
              {text}
            </option>
          )
        })}
      </select>
    </Field>
  )
}

export function CheckboxGroup({ label, options, value = [], onChange, error }) {
  const toggle = (option) => {
    onChange(value.includes(option) ? value.filter((v) => v !== option) : [...value, option])
  }
  return (
    <Field label={label} error={error}>
      <div className="checkbox-group">
        {options.map((option) => (
          <label key={option} className="checkbox">
            <input
              type="checkbox"
              checked={value.includes(option)}
              onChange={() => toggle(option)}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    </Field>
  )
}

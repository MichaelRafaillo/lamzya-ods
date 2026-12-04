import { Icon } from '@iconify/react'

export default function OptionRadioCard({
  name,
  value,
  checked,
  disabled,
  onChange,
  icon,
  title,
  hint,
  compact = false,
}) {
  return (
    <label
      className={`option-radio-card${compact ? ' option-radio-card-compact' : ''}${
        checked ? ' is-selected' : ''
      }`}
    >
      <input
        type="radio"
        className="option-radio-card-input"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={onChange}
      />
      {icon ? (
        <span className="option-radio-card-icon" aria-hidden="true">
          <Icon icon={icon} className="text-base" />
        </span>
      ) : null}
      <span className="option-radio-card-title">{title}</span>
      {hint ? <span className="option-radio-card-hint">{hint}</span> : null}
    </label>
  )
}

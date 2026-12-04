import { Icon } from '@iconify/react'

export default function FilterChips({ items = [] }) {
  if (!items.length) {
    return null
  }

  return (
    <div className="filter-chips" aria-label="Active filters">
      {items.map((item) => (
        <span key={item.key} className="filter-chip">
          <span className="filter-chip-label">{item.label}:</span>
          <span className="filter-chip-value">{item.value}</span>
          <button
            type="button"
            className="filter-chip-remove"
            aria-label={`Remove ${item.label} filter`}
            onClick={item.onRemove}
          >
            <Icon icon="heroicons-outline:x-mark" />
          </button>
        </span>
      ))}
    </div>
  )
}

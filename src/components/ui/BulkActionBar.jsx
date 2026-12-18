import { Icon } from '@iconify/react'

/**
 * Floating bulk action pill (reuses orders-bulk-bar styling).
 */
export default function BulkActionBar({
  count = 0,
  label = 'selected',
  hint,
  disabled = false,
  onClear,
  children,
}) {
  if (count <= 0) return null

  return (
    <div className="orders-bulk-bar admin-bulk-bar" role="toolbar" aria-label="Bulk actions">
      <div className="orders-bulk-bar-meta">
        <span className="orders-bulk-bar-count" aria-hidden="true">
          {count}
        </span>
        <span className="orders-bulk-bar-label">{label}</span>
        {hint ? <span className="orders-bulk-bar-hint">· {hint}</span> : null}
      </div>
      <div className="orders-bulk-bar-divider" aria-hidden="true" />
      <div className="orders-bulk-bar-actions">
        {children}
        {onClear ? (
          <button
            type="button"
            className="btn btn-outline-dark btn-sm btn-with-icon"
            disabled={disabled}
            onClick={onClear}
            aria-label="Clear selection"
          >
            <Icon icon="heroicons-outline:x-mark" className="text-base" />
            Clear
          </button>
        ) : null}
      </div>
    </div>
  )
}

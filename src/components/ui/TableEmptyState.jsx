import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'

export default function TableEmptyState({
  icon = 'heroicons-outline:magnifying-glass',
  title,
  description,
  actionLabel,
  onAction,
  actionTo,
}) {
  return (
    <div className="table-empty-state">
      <div className="table-empty-state-icon" aria-hidden="true">
        <Icon icon={icon} />
      </div>
      <h5 className="table-empty-state-title">{title}</h5>
      {description ? <p className="table-empty-state-desc">{description}</p> : null}

      {actionLabel && actionTo ? (
        <Link to={actionTo} className="btn btn-primary btn-sm table-empty-state-action">
          {actionLabel}
        </Link>
      ) : null}

      {actionLabel && !actionTo && onAction ? (
        <button
          type="button"
          className="btn btn-primary btn-sm table-empty-state-action"
          onClick={onAction}
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  )
}

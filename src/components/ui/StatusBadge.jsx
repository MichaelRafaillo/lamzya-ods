import { Icon } from '@iconify/react'
import { BADGE_BASE, badgeClassFor, badgeIconFor, mutedBadgeClass } from '../../utils/statusBadges'

/**
 * Colored enum badge using DashCode theme `.badge` sizing.
 * @param {{ type?: string, value?: string|boolean|null, label?: string|null, empty?: string, className?: string, showIcon?: boolean }} props
 */
export default function StatusBadge({
  type = 'order_status',
  value,
  label,
  empty = '—',
  className = '',
  showIcon = true,
}) {
  const text = label || (value === true || value === false ? String(value) : value)
  if (text === null || text === undefined || text === '') {
    return <span className="text-sm text-slate-500">{empty}</span>
  }

  const hasValue = value !== null && value !== undefined && value !== ''
  const tone = hasValue ? badgeClassFor(type, value) : mutedBadgeClass()
  const icon = showIcon && hasValue ? badgeIconFor(type, value) : null

  return (
    <span className={`${BADGE_BASE} ${tone} ${className}`.trim()}>
      {icon ? (
        <Icon icon={icon} className="status-badge-icon" aria-hidden="true" />
      ) : null}
      <span>{text}</span>
    </span>
  )
}

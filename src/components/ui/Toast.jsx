import { useEffect, useState } from 'react'
import { Icon } from '@iconify/react'
import { ALERT_VARIANTS } from '../../constants/alertVariants'

const TOAST_ICON = Object.fromEntries(
  Object.entries(ALERT_VARIANTS).map(([key, value]) => [key, value.icon]),
)

export default function Toast({ id, message, variant = 'info', duration, onDismiss }) {
  const [exiting, setExiting] = useState(false)
  const toastVariant = ALERT_VARIANTS[variant] ? variant : 'info'
  const icon = TOAST_ICON[toastVariant]

  useEffect(() => {
    const hideTimer = window.setTimeout(() => setExiting(true), Math.max(0, duration - 280))
    const removeTimer = window.setTimeout(() => onDismiss(id), duration)

    return () => {
      window.clearTimeout(hideTimer)
      window.clearTimeout(removeTimer)
    }
  }, [duration, id, onDismiss])

  const handleDismiss = () => {
    setExiting(true)
    window.setTimeout(() => onDismiss(id), 280)
  }

  return (
    <div
      className={`toast-item toast-item--${toastVariant} ${
        exiting ? 'toast-item--exit' : 'toast-item--enter'
      }`.trim()}
      role="status"
      aria-live="polite"
    >
      <div className="toast-item-body">
        <Icon icon={icon} className="toast-item-icon" aria-hidden="true" />
        <p className="toast-item-message">{message}</p>
        <button
          type="button"
          className="toast-item-close"
          onClick={handleDismiss}
          aria-label="Dismiss notification"
        >
          <Icon icon="heroicons-outline:x-mark" className="text-lg" />
        </button>
      </div>
    </div>
  )
}

import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '@iconify/react'
import Spinner from './Spinner'

/**
 * Shared popup shell for order section edits (DashCode confirm-modal sizing).
 */
export default function SectionModal({
  open,
  title,
  message,
  icon = 'heroicons-outline:pencil-square',
  loading = false,
  confirmText = 'Save',
  cancelText = 'Cancel',
  onCancel,
  onConfirm,
  children,
  confirmDisabled = false,
}) {
  useEffect(() => {
    if (!open) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div
      className="confirm-modal-root"
      role="dialog"
      aria-modal="true"
      aria-labelledby="section-modal-title"
      aria-busy={loading}
    >
      <div
        className="confirm-modal-backdrop"
        onClick={loading ? undefined : onCancel}
      />

      <div className="confirm-modal-panel confirm-modal-panel-form">
        <div className="confirm-modal-header">
          <div className="confirm-modal-header-main">
            <div className="confirm-modal-icon confirm-modal-icon-default">
              <Icon icon={icon} className="text-xl" />
            </div>
            <div>
              <h4 id="section-modal-title" className="confirm-modal-title">
                {title}
              </h4>
              {message ? <p className="confirm-modal-message">{message}</p> : null}
            </div>
          </div>

          <button
            type="button"
            className="confirm-modal-close"
            onClick={onCancel}
            disabled={loading}
            aria-label="Close"
          >
            <Icon icon="heroicons-outline:x" className="text-xl" />
          </button>
        </div>

        <div className="confirm-modal-body space-y-4">{children}</div>

        <div className="confirm-modal-footer">
          <button
            type="button"
            className="btn btn-outline-dark btn-sm confirm-modal-cancel"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-dark confirm-modal-confirm-btn"
            onClick={onConfirm}
            disabled={loading || confirmDisabled}
            aria-busy={loading}
          >
            {loading ? (
              <Spinner size="sm" label={confirmText} className="confirm-modal-btn-spinner" />
            ) : (
              confirmText
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

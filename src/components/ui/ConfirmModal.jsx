import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '@iconify/react'
import Spinner from './Spinner'

export default function ConfirmModal({
  open,
  title = 'Confirm',
  message = 'Are you sure you want to continue?',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
  children,
}) {
  useEffect(() => {
    if (!open) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  if (!open) {
    return null
  }

  const isDanger = variant === 'danger'

  return createPortal(
    <div
      className="confirm-modal-root"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      aria-busy={loading}
    >
      <div
        className="confirm-modal-backdrop"
        onClick={loading ? undefined : onCancel}
      />

      <div className={`confirm-modal-panel${children ? ' confirm-modal-panel-form' : ''}`}>
        <div className="confirm-modal-header">
          <div className="confirm-modal-header-main">
            <div
              className={`confirm-modal-icon ${
                isDanger ? 'confirm-modal-icon-danger' : 'confirm-modal-icon-default'
              }`}
            >
              <Icon
                icon={
                  isDanger
                    ? 'heroicons-outline:exclamation'
                    : 'heroicons-outline:question-mark-circle'
                }
                className="text-xl"
              />
            </div>
            <div>
              <h4 id="confirm-modal-title" className="confirm-modal-title">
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

        {children ? <div className="confirm-modal-body">{children}</div> : null}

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
            className={`btn btn-sm confirm-modal-confirm-btn ${
              isDanger
                ? 'confirm-modal-confirm-danger'
                : variant === 'primary'
                  ? 'btn-primary'
                  : 'btn-dark'
            }`}
            onClick={onConfirm}
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? (
              <Spinner
                size="sm"
                label={confirmText}
                className="confirm-modal-btn-spinner"
              />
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

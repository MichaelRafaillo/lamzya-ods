import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '@iconify/react'
import Spinner from './Spinner'
import OptionRadioCard from './OptionRadioCard'
import { ORDER_FEEDBACK_STATUSES } from '../../constants/roles'

const FEEDBACK_CARD_META = {
  positive: {
    icon: 'heroicons-outline:hand-thumb-up',
    hint: 'Customer was satisfied',
  },
  negative: {
    icon: 'heroicons-outline:hand-thumb-down',
    hint: 'Customer was unhappy',
  },
  no_answer: {
    icon: 'heroicons-outline:phone-x-mark',
    hint: 'Could not reach the customer',
  },
}

export default function FeedbackOrderModal({
  open,
  order,
  loading = false,
  onCancel,
  onSubmit,
}) {
  const [feedbackStatus, setFeedbackStatus] = useState('')
  const [feedbackNote, setFeedbackNote] = useState('')

  useEffect(() => {
    if (!open || !order) return
    setFeedbackStatus(order.feedback_status || '')
    setFeedbackNote(order.feedback_note || '')
  }, [open, order])

  if (!open || !order) return null

  const handleConfirm = () => {
    if (!feedbackStatus) return
    onSubmit?.({
      feedback_status: feedbackStatus,
      feedback_note: feedbackNote || null,
    })
  }

  return createPortal(
    <div
      className="confirm-modal-root"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-order-modal-title"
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
              <Icon icon="heroicons-outline:chat-bubble-left-right" className="text-xl" />
            </div>
            <div>
              <h4 id="feedback-order-modal-title" className="confirm-modal-title">
                Order feedback
              </h4>
              <p className="confirm-modal-message">
                Record how the customer responded after this order closed.
              </p>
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

        <div className="confirm-modal-body space-y-4">
          <div>
            <div className="form-label">Feedback</div>
            <div
              className="option-radio-grid-wrap"
              role="radiogroup"
              aria-label="Feedback"
            >
              {ORDER_FEEDBACK_STATUSES.map((item) => {
                const meta = FEEDBACK_CARD_META[item.value] || {}
                return (
                  <OptionRadioCard
                    key={item.value}
                    name="feedback_status"
                    value={item.value}
                    checked={feedbackStatus === item.value}
                    disabled={loading}
                    onChange={(event) => setFeedbackStatus(event.target.value)}
                    icon={meta.icon}
                    title={item.label}
                    hint={meta.hint}
                    compact
                  />
                )
              })}
            </div>
          </div>

          <div>
            <label className="form-label" htmlFor="modal_feedback_note">
              Feedback note
            </label>
            <textarea
              id="modal_feedback_note"
              rows={3}
              className="form-control py-2"
              value={feedbackNote}
              onChange={(event) => setFeedbackNote(event.target.value)}
              disabled={loading}
              placeholder="Optional details"
            />
          </div>
        </div>

        <div className="confirm-modal-footer">
          <button
            type="button"
            className="btn btn-outline-dark btn-sm confirm-modal-cancel"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-sm btn-dark confirm-modal-confirm-btn"
            onClick={handleConfirm}
            disabled={loading || !feedbackStatus}
            aria-busy={loading}
          >
            {loading ? (
              <Spinner
                size="sm"
                label="Save"
                className="confirm-modal-btn-spinner"
              />
            ) : (
              'Save feedback'
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

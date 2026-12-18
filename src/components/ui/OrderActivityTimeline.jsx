import { useState } from 'react'
import { Icon } from '@iconify/react'
import { formatOrderDateTime } from '../../utils/orderUi'

const TYPE_META = {
  info: {
    icon: 'heroicons:information-circle',
    className: 'order-activity-item--info',
  },
  warning: {
    icon: 'heroicons:exclamation-triangle',
    className: 'order-activity-item--warning',
  },
  comment: {
    icon: 'heroicons:chat-bubble-left-ellipsis',
    className: 'order-activity-item--comment',
  },
}

function ActivityItem({ log }) {
  const meta = TYPE_META[log.type] || TYPE_META.info

  return (
    <li className={`order-activity-item ${meta.className}`}>
      <div className="order-activity-icon" aria-hidden="true">
        <Icon icon={meta.icon} className="text-lg" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <div className="font-semibold text-slate-900 dark:text-white text-sm">
            {log.title}
          </div>
          <time className="text-xs text-slate-500 dark:text-slate-400 shrink-0">
            {formatOrderDateTime(log.created_at)}
          </time>
        </div>
        {log.description ? (
          <p className="mb-0 mt-1 text-sm text-slate-600 dark:text-slate-300 whitespace-pre-wrap">
            {log.description}
          </p>
        ) : null}
        <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {log.created_by_name || 'System'}
          {log.type_label ? ` · ${log.type_label}` : null}
        </div>
      </div>
    </li>
  )
}

/**
 * Order activity timeline (info / warning / comment) with optional comment composer.
 */
export default function OrderActivityTimeline({
  logs = [],
  canComment = false,
  submitting = false,
  onSubmitComment,
  placeholder = 'Write a comment for this order…',
}) {
  const [description, setDescription] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    const text = description.trim()
    if (!text || !onSubmitComment) return
    try {
      await onSubmitComment(text)
      setDescription('')
    } catch {
      // Toast handled by caller
    }
  }

  return (
    <div className="space-y-4">
      {logs.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
          No activity yet.
        </p>
      ) : (
        <ol className="order-activity-list mb-0">
          {logs.map((log) => (
            <ActivityItem key={log.id} log={log} />
          ))}
        </ol>
      )}

      {canComment ? (
        <form onSubmit={handleSubmit} className="order-activity-composer">
          <label className="form-label" htmlFor="order_activity_comment">
            Add comment
          </label>
          <textarea
            id="order_activity_comment"
            className="form-control"
            rows={3}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder={placeholder}
            disabled={submitting}
          />
          <div className="flex justify-end mt-3">
            <button
              type="submit"
              className="btn btn-dark btn-sm"
              disabled={submitting || !description.trim()}
            >
              {submitting ? 'Posting…' : 'Post comment'}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  )
}

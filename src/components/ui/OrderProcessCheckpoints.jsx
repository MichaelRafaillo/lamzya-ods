import { Icon } from '@iconify/react'
import { getOrderProcessCheckpoints, orderStatusIcon } from '../../utils/orderUi'

/**
 * Segmented order-process track (label above, progress segment below).
 */
export default function OrderProcessCheckpoints({ status }) {
  const { steps, exception } = getOrderProcessCheckpoints(status)

  return (
    <div className="space-y-3">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
        Order process
      </div>

      <ol className="order-checkpoints">
        {steps.map((step) => (
          <li
            key={step.value}
            className={`order-checkpoint order-checkpoint--${step.state}`}
          >
            <div className="order-checkpoint-head">
              {step.state === 'active' ? (
                <span className="order-checkpoint-pulse" aria-hidden="true" />
              ) : step.state === 'passed' ? (
                <Icon
                  icon="heroicons:check-circle"
                  className="order-checkpoint-done"
                  aria-hidden="true"
                />
              ) : step.state === 'cancelled' ? (
                <Icon
                  icon="heroicons:x-circle"
                  className="order-checkpoint-cancel"
                  aria-hidden="true"
                />
              ) : (
                <Icon
                  icon={orderStatusIcon(step.value)}
                  className="order-checkpoint-pending-icon"
                  aria-hidden="true"
                />
              )}
              <span className="order-checkpoint-label">{step.label}</span>
            </div>
            <div className="order-checkpoint-segment" aria-hidden="true" />
          </li>
        ))}
      </ol>

      {exception ? (
        <div
          className={`text-xs font-medium ${
            status === 'cancelled_on_confirmation' || status === 'cancelled_in_delivery'
              ? 'text-danger-500'
              : 'text-warning-500'
          }`}
        >
          {exception}
        </div>
      ) : null}
    </div>
  )
}

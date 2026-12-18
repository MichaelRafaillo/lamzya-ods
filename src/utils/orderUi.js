const FORWARD_STATUSES = new Set(['confirmed', 'packaged', 'fulfilled', 'paid'])

export {
  orderStatusBadgeClass,
  statusBadgeClass,
  feedbackStatusBadgeClass,
  shipmentMethodBadgeClass,
  paymentMethodBadgeClass,
  orderStatusIcon,
  shipmentMethodIcon,
  paymentMethodIcon,
  feedbackStatusIcon,
  badgeIconFor,
} from './statusBadges'

export function formatOrderMoney(value) {
  if (value === null || value === undefined || value === '') return '—'
  const num = Number(value)
  if (Number.isNaN(num)) return String(value)
  return `EGP ${num.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function startOfLocalDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/** 12-hour time: `11:54 am`, `2:03 am` (no leading zero). */
function formatFriendlyTime(date) {
  const hours = date.getHours()
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const hour12 = hours % 12 || 12
  const suffix = hours < 12 ? 'am' : 'pm'
  return `${hour12}:${minutes} ${suffix}`
}

/**
 * Friendly order date style:
 * - Today at 11:54 am
 * - Yesterday at 10:47 pm
 * - Friday at 6:02 pm  (within last 6 days)
 * - Jul 25 at 6:19 pm  (older, same year)
 * - Jul 25, 2025 at 6:19 pm (different year)
 *
 * Pass `{ includeTime: false }` for date-only labels (index tables).
 */
/** Prefer merchant order date; fall back to created_at. */
export function resolveOrderDate(order) {
  if (!order) return null
  return order.ordered_at || order.created_at || null
}

export function formatFriendlyOrderDate(value, options = {}) {
  if (!value) return '—'

  const includeTime = options.includeTime !== false
  const now = options.now instanceof Date ? options.now : new Date()
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)

  const dayDiff = Math.round(
    (startOfLocalDay(now).getTime() - startOfLocalDay(date).getTime()) / 86_400_000,
  )

  let label
  if (dayDiff === 0) {
    label = 'Today'
  } else if (dayDiff === 1) {
    label = 'Yesterday'
  } else if (dayDiff > 1 && dayDiff < 7) {
    label = date.toLocaleDateString('en-US', { weekday: 'long' })
  } else {
    label = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    if (date.getFullYear() !== now.getFullYear()) {
      label = `${label}, ${date.getFullYear()}`
    }
  }

  if (!includeTime) return label
  return `${label} at ${formatFriendlyTime(date)}`
}

export function formatOrderDate(value) {
  if (!value) return '—'
  try {
    return new Date(value).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return value
  }
}

export function formatOrderDateTime(value) {
  if (!value) return '—'
  try {
    return new Date(value).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return value
  }
}

/** Primary UI label: display name, name, #number, or Order {id}. */
export function orderDisplayName(order) {
  if (!order) return '—'
  if (order.display_name) return order.display_name
  if (order.name) return order.name
  if (order.number != null && String(order.number).trim() !== '') {
    const number = String(order.number).replace(/^#+/, '')
    return `#${number}`
  }
  return order.id != null ? `Order ${order.id}` : '—'
}

export function actionButtonClass(status) {
  if (status === 'confirmed' || status === 'packaged' || status === 'fulfilled') {
    return 'btn btn-dark btn-sm'
  }
  if (status === 'paid') {
    return 'btn btn-success btn-sm'
  }
  if (status === 'cancelled_on_confirmation' || status === 'cancelled_in_delivery') {
    return 'btn btn-outline-danger btn-sm'
  }
  return 'btn btn-outline-dark btn-sm'
}

export function actionLabel(status, label) {
  const map = {
    confirmed: 'Confirm',
    packaged: 'Mark Packaged',
    fulfilled: 'Fulfill',
    paid: 'Mark Paid',
    on_hold: 'On Hold',
    no_answer: 'No Answer',
    cancelled_on_confirmation: 'Cancel (Confirmation)',
    cancelled_in_delivery: 'Cancel in Delivery',
  }
  return map[status] || label
}

/** Short label for the primary quick-action button on the index. */
export function quickActionLabel(status, label) {
  const map = {
    confirmed: 'Confirm',
    packaged: 'Package',
    fulfilled: 'Fulfill',
    paid: 'Paid',
  }
  return map[status] || actionLabel(status, label)
}

export function primaryForwardTransition(transitions = []) {
  return transitions.find((t) => FORWARD_STATUSES.has(t.value)) || null
}

export function canDeleteOrder(order) {
  return order?.status === 'new' || order?.status === 'cancelled_on_confirmation'
}

/** Closed = paid or cancelled — feedback can be recorded. */
export function isClosedOrder(order) {
  if (typeof order?.is_closed === 'boolean') return order.is_closed
  return (
    order?.status === 'paid' ||
    order?.status === 'cancelled_on_confirmation' ||
    order?.status === 'cancelled_in_delivery'
  )
}

/** Core order details (shipping / fulfillment / payment) while order is open. */
export function canEditOrderCore(order) {
  return Boolean(order) && !isClosedOrder(order)
}

/** Merchant notes/tags can be edited even after close. */
export function canEditOrderNotes() {
  return true
}

/** Happy-path order process checkpoints (side statuses map onto this track). */
export const ORDER_PROCESS_STEPS = [
  { value: 'new', label: 'New' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'packaged', label: 'Packaged' },
  { value: 'fulfilled', label: 'Fulfilled' },
  { value: 'paid', label: 'Paid' },
]

/**
 * Resolve checkpoint UI state for the order status.
 * Completed steps are `passed` (full bar); the next step is `active` (partial bar + pulse).
 * @returns {{
 *   steps: Array<{ value: string, label: string, state: 'passed'|'active'|'upcoming'|'cancelled' }>,
 *   exception: string|null
 * }}
 */
export function getOrderProcessCheckpoints(status) {
  const indexByStatus = {
    new: 0,
    on_hold: 0,
    no_answer: 0,
    cancelled_on_confirmation: 1,
    confirmed: 1,
    packaged: 2,
    fulfilled: 3,
    cancelled_in_delivery: 3,
    paid: 4,
  }

  const currentIndex = indexByStatus[status] ?? 0
  const isCancelled =
    status === 'cancelled_on_confirmation' || status === 'cancelled_in_delivery'

  const exceptionByStatus = {
    on_hold: 'On hold — waiting before confirmation',
    no_answer: 'No answer — follow up before confirming',
    cancelled_on_confirmation: 'Cancelled during confirmation',
    cancelled_in_delivery: 'Cancelled in delivery',
  }

  const steps = ORDER_PROCESS_STEPS.map((step, index) => {
    let state = 'upcoming'

    if (isCancelled) {
      if (index < currentIndex) state = 'passed'
      else if (index === currentIndex) state = 'cancelled'
      return { ...step, state }
    }

    // Still at intake — pulse stays on New.
    if (status === 'new' || status === 'on_hold' || status === 'no_answer') {
      if (index === 0) state = 'active'
      return { ...step, state }
    }

    // Paid — entire track complete.
    if (status === 'paid') {
      state = 'passed'
      return { ...step, state }
    }

    // Completed statuses are full; pulse + partial bar mark the next step.
    if (index <= currentIndex) state = 'passed'
    else if (index === currentIndex + 1) state = 'active'

    return { ...step, state }
  })

  return {
    steps,
    exception: exceptionByStatus[status] || null,
  }
}

export function ordersShareSameStatus(orders = []) {
  if (!orders.length) return false
  const first = orders[0]?.status
  return orders.every((order) => order?.status === first)
}

export function ordersShareSameShipment(orders = []) {
  if (!orders.length) return false
  const first = orders[0]?.shipment_method ?? null
  return orders.every((order) => (order?.shipment_method ?? null) === first)
}

/** Shared allowed transitions when all selected orders are the same status. */
export function sharedAllowedTransitions(orders = []) {
  if (!ordersShareSameStatus(orders)) return []
  return orders[0]?.allowed_status_transitions || []
}

/** Theme DashCode `.badge` base — keep colors only in the tone helpers. */
export const BADGE_BASE = 'badge status-badge'

export function mutedBadgeClass() {
  return 'bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-100'
}

const ORDER_STATUS_ICONS = {
  new: 'heroicons-outline:sparkles',
  on_hold: 'heroicons-outline:pause-circle',
  no_answer: 'heroicons-outline:phone-x-mark',
  cancelled_on_confirmation: 'heroicons-outline:x-circle',
  confirmed: 'heroicons-outline:check-circle',
  packaged: 'heroicons-outline:archive-box',
  fulfilled: 'heroicons-outline:truck',
  paid: 'heroicons-outline:banknotes',
  cancelled_in_delivery: 'heroicons-outline:no-symbol',
}

const SHIPMENT_ICONS = {
  in_house: 'heroicons-outline:home',
  bosta: 'heroicons-outline:truck',
}

const PAYMENT_ICONS = {
  shopify_prepaid: 'heroicons-outline:shopping-bag',
  bosta_cod: 'heroicons-outline:currency-dollar',
  cash: 'heroicons-outline:banknotes',
  visa: 'heroicons-outline:credit-card',
  instapay: 'heroicons-outline:device-phone-mobile',
}

const FEEDBACK_ICONS = {
  positive: 'heroicons-outline:hand-thumb-up',
  negative: 'heroicons-outline:hand-thumb-down',
  no_answer: 'heroicons-outline:phone-x-mark',
}

export function orderStatusIcon(status) {
  return ORDER_STATUS_ICONS[status] || 'heroicons-outline:tag'
}

export function shipmentMethodIcon(method) {
  return SHIPMENT_ICONS[method] || 'heroicons-outline:truck'
}

export function paymentMethodIcon(method) {
  return PAYMENT_ICONS[method] || 'heroicons-outline:credit-card'
}

export function feedbackStatusIcon(status) {
  return FEEDBACK_ICONS[status] || 'heroicons-outline:chat-bubble-left-ellipsis'
}

export function badgeIconFor(type, value) {
  switch (type) {
    case 'order_status':
      return orderStatusIcon(value)
    case 'feedback':
      return feedbackStatusIcon(value)
    case 'shipment':
      return shipmentMethodIcon(value)
    case 'payment':
      return paymentMethodIcon(value)
    default:
      return null
  }
}

export function orderStatusBadgeClass(status) {
  switch (status) {
    case 'new':
      return 'bg-slate-700 text-white dark:bg-slate-500'
    case 'confirmed':
    case 'packaged':
    case 'fulfilled':
      return 'bg-primary-500 text-white'
    case 'paid':
      return 'bg-success-500 text-white'
    case 'on_hold':
    case 'no_answer':
      return 'bg-warning-500 text-white'
    case 'cancelled_on_confirmation':
    case 'cancelled_in_delivery':
      return 'bg-danger-500 text-white'
    default:
      return mutedBadgeClass()
  }
}

/** @deprecated Prefer orderStatusBadgeClass — kept for existing imports. */
export function statusBadgeClass(status) {
  return orderStatusBadgeClass(status)
}

export function feedbackStatusBadgeClass(status) {
  switch (status) {
    case 'positive':
      return 'bg-success-500 text-white'
    case 'negative':
      return 'bg-danger-500 text-white'
    case 'no_answer':
      return 'bg-warning-500 text-white'
    default:
      return mutedBadgeClass()
  }
}

export function shipmentMethodBadgeClass(method) {
  switch (method) {
    case 'in_house':
      return 'bg-primary-500 text-white'
    case 'bosta':
      return 'bg-info-500 text-white'
    default:
      return mutedBadgeClass()
  }
}

export function paymentMethodBadgeClass(method) {
  if (!method) return mutedBadgeClass()
  return 'bg-slate-900 text-white dark:bg-slate-200 dark:text-slate-900'
}

export function emailMarketingBadgeClass(state) {
  switch (state) {
    case 'subscribed':
      return 'bg-success-500 text-white'
    case 'pending':
      return 'bg-warning-500 text-white'
    case 'unsubscribed':
    case 'invalid':
      return 'bg-danger-500 text-white'
    case 'not_subscribed':
    case 'redacted':
      return mutedBadgeClass()
    default:
      return mutedBadgeClass()
  }
}

export function booleanBadgeClass(value) {
  if (value === true) return 'bg-success-500 text-white'
  if (value === false) return 'bg-secondary-500 text-white'
  return mutedBadgeClass()
}

export function badgeClassFor(type, value) {
  switch (type) {
    case 'order_status':
      return orderStatusBadgeClass(value)
    case 'feedback':
      return feedbackStatusBadgeClass(value)
    case 'shipment':
      return shipmentMethodBadgeClass(value)
    case 'payment':
      return paymentMethodBadgeClass(value)
    case 'email_marketing':
      return emailMarketingBadgeClass(value)
    case 'boolean':
      return booleanBadgeClass(value)
    default:
      return mutedBadgeClass()
  }
}

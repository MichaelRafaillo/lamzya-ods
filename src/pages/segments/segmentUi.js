import { formatOrderMoney } from '../../utils/orderUi'

export const DEFAULT_SEGMENT_QUERY = `FROM customers
SHOW customer_name, email_subscription_status, location, number_of_orders, amount_spent
WHERE number_of_orders >= 1`

export const SEGMENT_COLUMN_LABELS = {
  customer_name: 'Customer name',
  email: 'Email',
  phone: 'Phone',
  email_subscription_status: 'Email subscription',
  location: 'Location',
  number_of_orders: 'Orders',
  amount_spent: 'Amount spent',
  tags: 'Tags',
}

export function formatSegmentPercent(value) {
  if (value === null || value === undefined || value === '') return '—'
  const num = Number(value)
  if (Number.isNaN(num)) return '—'
  return `${num.toLocaleString(undefined, { maximumFractionDigits: 1 })}%`
}

export function formatSegmentCellValue(column, row) {
  const value = row[column]

  switch (column) {
    case 'amount_spent':
      return formatOrderMoney(value)
    case 'number_of_orders':
      return value ?? 0
    case 'tags':
      return Array.isArray(value) && value.length ? value.join(', ') : '—'
    case 'customer_name':
      return value || row.display_name || '—'
    default:
      return value ?? '—'
  }
}
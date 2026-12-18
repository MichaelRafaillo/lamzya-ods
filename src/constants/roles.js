export const USER_ROLES = [
  { value: 'administrator', label: 'Administrator' },
  { value: 'moderator', label: 'Moderator' },
  { value: 'inventory_user', label: 'Inventory User' },
  { value: 'editor', label: 'Editor' },
  { value: 'driver', label: 'Driver' },
]

export const isDriver = (user) => user?.role === 'driver'

export const canManageUsers = (user) =>
  ['administrator', 'moderator'].includes(user?.role)

export const canCreateUsers = (user) => user?.role === 'administrator'

export const canManageAiSettings = (user) => user?.role === 'administrator'

export const canManageCatalog = (user) =>
  ['administrator', 'moderator', 'editor'].includes(user?.role)

export const canManageInventory = (user) =>
  ['administrator', 'moderator', 'inventory_user'].includes(user?.role)

export const canViewCatalog = (user) =>
  canManageCatalog(user) || user?.role === 'inventory_user'

export const canManageCustomers = (user) => canManageCatalog(user)

export const canViewCustomers = (user) => canViewCatalog(user)

export const canManageOrders = (user) => canManageCatalog(user)

export const canViewOrders = (user) =>
  canViewCatalog(user) || isDriver(user)

/** Staff order screens (index / assignments / show) — not the driver run page. */
export const canAccessStaffOrders = (user) => canViewCatalog(user)

export const canAccessStaffApp = (user) => Boolean(user) && !isDriver(user)

export const CATEGORY_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export const PRODUCT_STATUSES = [
  { value: 'draft', label: 'Draft' },
  { value: 'active', label: 'Active' },
  { value: 'archived', label: 'Archived' },
]

export const VARIANT_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
]

export const INVENTORY_TRANSACTION_TYPES = [
  { value: 'purchase', label: 'Purchase' },
  { value: 'sale', label: 'Sale' },
  { value: 'transfer_out', label: 'Transfer out' },
  { value: 'transfer_in', label: 'Transfer in' },
  { value: 'adjustment', label: 'Adjustment' },
  { value: 'return', label: 'Return' },
  { value: 'reserve', label: 'Reserve' },
  { value: 'release', label: 'Release' },
]

export const INVENTORY_TRANSFER_STATUSES = [
  { value: 'draft', label: 'Draft' },
  { value: 'approved', label: 'Approved' },
  { value: 'cancelled', label: 'Cancelled' },
]

export const EMAIL_MARKETING_STATES = [
  { value: 'subscribed', label: 'Subscribed' },
  { value: 'not_subscribed', label: 'Not subscribed' },
  { value: 'unsubscribed', label: 'Unsubscribed' },
  { value: 'pending', label: 'Pending' },
  { value: 'invalid', label: 'Invalid' },
  { value: 'redacted', label: 'Redacted' },
]

export const ORDER_STATUSES = [
  { value: 'new', label: 'New' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'no_answer', label: 'No Answer' },
  { value: 'cancelled_on_confirmation', label: 'Cancelled on Confirmation' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'packaged', label: 'Packaged' },
  { value: 'fulfilled', label: 'Fulfilled' },
  { value: 'paid', label: 'Paid' },
  { value: 'cancelled_in_delivery', label: 'Cancelled in Delivery' },
]

export const ORDER_SHIPMENT_METHODS = [
  { value: 'in_house', label: 'In-house' },
  { value: 'bosta', label: 'Bosta' },
]

export const ORDER_PAYMENT_METHODS = [
  { value: 'prepaid', label: 'Prepaid' },
  { value: 'bosta_cod', label: 'Bosta COD' },
  { value: 'cash', label: 'Cash' },
  { value: 'visa', label: 'Visa' },
  { value: 'instapay', label: 'Instapay' },
]

export const ORDER_FEEDBACK_STATUSES = [
  { value: 'positive', label: 'Positive' },
  { value: 'negative', label: 'Negative' },
  { value: 'no_answer', label: 'No answer' },
]

export const ORDER_STOCK_STATES = {
  reserved: { label: 'Stock reserved', badgeClass: 'bg-warning-500 text-white' },
  committed: { label: 'Stock committed', badgeClass: 'bg-success-500 text-white' },
  released: { label: 'Stock released', badgeClass: 'bg-slate-500 text-white' },
  returned: { label: 'Stock returned', badgeClass: 'bg-slate-500 text-white' },
}

export const DISCOUNT_TYPES = [
  { value: 'percentage', label: 'Percentage' },
  { value: 'fixed_amount', label: 'Fixed amount' },
]

export const DISCOUNT_METHODS = [
  { value: 'code', label: 'Discount code' },
  { value: 'automatic', label: 'Automatic discount' },
]

export const DISCOUNT_CLASSES = [
  {
    value: 'product',
    label: 'Amount off products',
    description: 'Discount specific products or collections of products.',
    icon: 'heroicons-outline:tag',
  },
  {
    value: 'bxgy',
    label: 'Buy X get Y',
    description: 'Discount specific products or collections of products.',
    icon: 'heroicons-outline:gift',
  },
  {
    value: 'order',
    label: 'Amount off order',
    description: 'Discount the total order amount.',
    icon: 'heroicons-outline:shopping-bag',
  },
  {
    value: 'shipping',
    label: 'Free shipping',
    description: 'Offer free shipping on an order.',
    icon: 'heroicons-outline:truck',
  },
]

export const DISCOUNT_APPLIES_TO = [
  { value: 'all', label: 'All products' },
  { value: 'specific_collections', label: 'Specific collections' },
  { value: 'specific_products', label: 'Specific products' },
]

export const DISCOUNT_CUSTOMER_ELIGIBILITY = [
  { value: 'all', label: 'All customers' },
  { value: 'specific_segments', label: 'Specific segments' },
]

export const ACTIVE_FILTER_OPTIONS = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
]

/** Prepaid is always available (e.g. prepaid order + Bosta delivery). */
export function paymentMethodsForShipment(shipmentMethod) {
  const methods = [ORDER_PAYMENT_METHODS.find((m) => m.value === 'prepaid')]
  if (shipmentMethod === 'bosta') {
    methods.push(ORDER_PAYMENT_METHODS.find((m) => m.value === 'bosta_cod'))
  }
  if (shipmentMethod === 'in_house') {
    methods.push(
      ...ORDER_PAYMENT_METHODS.filter((m) =>
        ['cash', 'visa', 'instapay'].includes(m.value),
      ),
    )
  }
  return methods.filter(Boolean)
}

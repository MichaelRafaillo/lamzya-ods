/** @param {object|null|undefined} user */
export const userPermissions = (user) =>
  Array.isArray(user?.permissions) ? user.permissions : []

/** @param {object|null|undefined} user */
export const userRoles = (user) => {
  if (Array.isArray(user?.roles) && user.roles.length > 0) {
    return user.roles.map((role) => (typeof role === 'string' ? role : role?.name)).filter(Boolean)
  }
  return user?.role ? [user.role] : []
}

export const hasPermission = (user, permission) =>
  userPermissions(user).includes(permission)

export const hasAnyPermission = (user, permissions = []) =>
  permissions.some((permission) => hasPermission(user, permission))

export const hasRole = (user, roleName) => userRoles(user).includes(roleName)

export const isDriver = (user) =>
  hasRole(user, 'driver') && !hasPermission(user, 'dashboard.view')

export const canManageUsers = (user) =>
  hasAnyPermission(user, ['users.view', 'users.update', 'users.create', 'users.delete'])

export const canCreateUsers = (user) => hasPermission(user, 'users.create')

export const canDeleteUsers = (user) => hasPermission(user, 'users.delete')

export const canManageAiSettings = (user) => hasPermission(user, 'ai.settings.manage')

export const canViewAiUsage = (user) => hasPermission(user, 'ai.usage.view')

export const canViewAiAudit = (user) => hasPermission(user, 'ai.audit.view')

export const canUseAiChat = (user) => hasPermission(user, 'ai.chat.use')

export const canManageRoles = (user) =>
  hasAnyPermission(user, ['roles.view', 'roles.create', 'roles.update', 'roles.delete'])

export const canViewRoles = (user) => hasPermission(user, 'roles.view')

export const canManageCatalog = (user) =>
  hasAnyPermission(user, [
    'products.create',
    'products.update',
    'products.delete',
    'collections.create',
    'collections.update',
    'collections.delete',
    'cms.create',
    'cms.update',
    'cms.delete',
    'cms.customize',
    'discounts.create',
    'discounts.update',
    'discounts.delete',
    'shipping_rates.create',
    'shipping_rates.update',
    'shipping_rates.delete',
  ])

export const canManageInventory = (user) =>
  hasAnyPermission(user, [
    'inventories.create',
    'inventories.update',
    'inventories.delete',
    'inventory_transfers.create',
    'inventory_transfers.update',
    'inventory_transfers.approve',
    'inventory_purchases.create',
    'inventory_purchases.update',
    'inventory_purchases.receive',
  ])

export const canViewCatalog = (user) =>
  hasAnyPermission(user, [
    'products.view',
    'collections.view',
    'cms.view',
    'discounts.view',
    'shipping_rates.view',
  ]) || canManageCatalog(user)

export const canManageCustomers = (user) =>
  hasAnyPermission(user, ['customers.create', 'customers.update', 'customers.delete'])

export const canViewCustomers = (user) =>
  hasPermission(user, 'customers.view') || canManageCustomers(user)

export const canManageOrders = (user) =>
  hasAnyPermission(user, [
    'orders.create',
    'orders.update',
    'orders.assign_driver',
    'orders.update_status',
    'orders.update_payment',
  ])

export const canViewOrders = (user) =>
  hasPermission(user, 'orders.view') || canManageOrders(user)

/** Staff order screens (index / assignments / show) — not the driver run page. */
export const canAccessStaffOrders = (user) =>
  hasPermission(user, 'orders.view') && hasPermission(user, 'dashboard.view')

export const canAccessStaffApp = (user) => Boolean(user) && hasPermission(user, 'dashboard.view')

export const canViewAnalytics = (user) => hasPermission(user, 'analytics.view')

export const canViewAbandonedCheckouts = (user) =>
  hasPermission(user, 'abandoned_checkouts.view')

export const canManageAbandonedCheckouts = (user) =>
  hasPermission(user, 'abandoned_checkouts.manage')

export const canViewSalesChannels = (user) =>
  hasPermission(user, 'sales_channels.view')

export const canManageSalesChannelCredentials = (user) =>
  hasPermission(user, 'sales_channels.manage_credentials')

export const canConnectSalesChannels = (user) =>
  hasPermission(user, 'sales_channels.connect')

export const canDisconnectSalesChannels = (user) =>
  hasPermission(user, 'sales_channels.disconnect')

export const canSyncSalesChannelProducts = (user) =>
  hasPermission(user, 'sales_channels.sync_products')

export const canManageSalesChannelTracking = (user) =>
  hasPermission(user, 'sales_channels.manage_tracking')

export const canViewSalesChannelDiagnostics = (user) =>
  hasPermission(user, 'sales_channels.view_diagnostics')

/** Legacy fallback labels while role options load from the API. */
export const USER_ROLES = [
  { value: 'administrator', label: 'Administrator' },
  { value: 'moderator', label: 'Moderator' },
  { value: 'inventory_user', label: 'Inventory User' },
  { value: 'editor', label: 'Editor' },
  { value: 'driver', label: 'Driver' },
]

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

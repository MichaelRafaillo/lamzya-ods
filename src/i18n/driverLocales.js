const STORAGE_KEY = 'driver_locale'

export const DRIVER_LOCALES = {
  en: 'en',
  ar: 'ar',
}

const STATUS_LABELS = {
  en: {
    new: 'New',
    on_hold: 'On Hold',
    no_answer: 'No Answer',
    cancelled_on_confirmation: 'Cancelled on Confirmation',
    confirmed: 'Confirmed',
    packaged: 'Packaged',
    fulfilled: 'Fulfilled',
    paid: 'Paid',
    cancelled_in_delivery: 'Cancelled in Delivery',
  },
  ar: {
    new: 'جديد',
    on_hold: 'معلّق',
    no_answer: 'لا يرد',
    cancelled_on_confirmation: 'ملغي عند التأكيد',
    confirmed: 'مؤكد',
    packaged: 'مُغلّف',
    fulfilled: 'تم التوصيل',
    paid: 'مدفوع',
    cancelled_in_delivery: 'ملغي أثناء التوصيل',
  },
}

const PAYMENT_LABELS = {
  en: {
    shopify_prepaid: 'Shopify prepaid',
    bosta_cod: 'Bosta COD',
    cash: 'Cash',
    visa: 'Visa',
    instapay: 'Instapay',
  },
  ar: {
    shopify_prepaid: 'مدفوع مسبقاً (Shopify)',
    bosta_cod: 'تحصيل بوبا',
    cash: 'نقدي',
    visa: 'فيزا',
    instapay: 'إنستاباي',
  },
}

const MESSAGES = {
  en: {
    myDeliveries: 'My deliveries',
    driver: 'Driver',
    jumpToToday: 'Today',
    previousDay: 'Previous day',
    nextDay: 'Next day',
    loading: 'Loading…',
    loadingDeliveries: 'Loading your stops...',
    assignedOrders: '{count} stop',
    assignedOrders_plural: '{count} stops',
    noDeliveries: 'No stops today',
    nothingAssigned: 'Nothing assigned for this delivery date.',
    loadFailed: 'Failed to load deliveries.',
    payment: 'Payment',
    total: 'Total',
    items: 'Items',
    packaging: 'Packaging',
    shipment: 'Shipment note',
    note: 'Note',
    collect: 'Collect {amount}',
    collectAmount: 'Collect {amount}',
    paidAlready: 'Paid',
    customer: 'Customer',
    today: 'Today',
    yesterday: 'Yesterday',
    tomorrow: 'Tomorrow',
    switchToLight: 'Switch to light mode',
    switchToDark: 'Switch to dark mode',
    signOut: 'Sign out',
    language: 'Language',
    call: 'Call',
    navigate: 'Navigate',
    stop: 'Stop',
    stops: 'Stops',
    itemsAndNotes: 'Items',
    showDetails: 'Show details',
    hideDetails: 'Hide details',
    noPhone: 'No phone',
    noAddress: 'No address',
    hasNotes: 'Has notes',
  },
  ar: {
    myDeliveries: 'توصيلاتي',
    driver: 'سائق',
    jumpToToday: 'اليوم',
    previousDay: 'اليوم السابق',
    nextDay: 'اليوم التالي',
    loading: 'جاري التحميل…',
    loadingDeliveries: 'جاري تحميل التوقفات...',
    assignedOrders: 'توقف واحد',
    assignedOrders_plural: '{count} توقفات',
    noDeliveries: 'لا توجد توقفات اليوم',
    nothingAssigned: 'لا توجد طلبات معيّنة لهذا التاريخ.',
    loadFailed: 'تعذر تحميل التوصيلات.',
    payment: 'الدفع',
    total: 'الإجمالي',
    items: 'المنتجات',
    packaging: 'التعبئة',
    shipment: 'ملاحظة الشحن',
    note: 'ملاحظة',
    collect: 'حصّل {amount}',
    collectAmount: 'حصّل {amount}',
    paidAlready: 'مدفوع',
    customer: 'عميل',
    today: 'اليوم',
    yesterday: 'أمس',
    tomorrow: 'غداً',
    switchToLight: 'الوضع الفاتح',
    switchToDark: 'الوضع الداكن',
    signOut: 'تسجيل الخروج',
    language: 'اللغة',
    call: 'اتصال',
    navigate: 'توجيه',
    stop: 'توقف',
    stops: 'توقفات',
    itemsAndNotes: 'المنتجات',
    showDetails: 'عرض التفاصيل',
    hideDetails: 'إخفاء التفاصيل',
    noPhone: 'لا يوجد هاتف',
    noAddress: 'لا يوجد عنوان',
    hasNotes: 'يوجد ملاحظات',
  },
}

export function readStoredDriverLocale() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === DRIVER_LOCALES.ar || stored === DRIVER_LOCALES.en) return stored
  } catch {
    // ignore
  }
  return DRIVER_LOCALES.en
}

export function storeDriverLocale(locale) {
  try {
    localStorage.setItem(STORAGE_KEY, locale)
  } catch {
    // ignore
  }
}

export function translateDriver(locale, key, vars = {}) {
  const table = MESSAGES[locale] || MESSAGES.en
  let text = table[key] ?? MESSAGES.en[key] ?? key
  Object.entries(vars).forEach(([name, value]) => {
    text = text.replaceAll(`{${name}}`, String(value))
  })
  return text
}

export function driverStatusLabel(locale, status, fallback = status) {
  return STATUS_LABELS[locale]?.[status] || STATUS_LABELS.en[status] || fallback || status
}

export function driverPaymentLabel(locale, method, fallback = method) {
  if (!method) return '—'
  return PAYMENT_LABELS[locale]?.[method] || PAYMENT_LABELS.en[method] || fallback || method
}

export function formatDriverAssignedCount(locale, count) {
  if (count === 1) return translateDriver(locale, 'assignedOrders', { count })
  return translateDriver(locale, 'assignedOrders_plural', { count })
}

export function formatDriverDayHeading(locale, iso, toIsoDate, shiftIsoDate) {
  if (!iso) return '—'
  const [year, month, day] = iso.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  const today = toIsoDate()
  const yesterday = shiftIsoDate(today, -1)
  const tomorrow = shiftIsoDate(today, 1)
  const dateLocale = locale === 'ar' ? 'ar-EG' : 'en-US'

  const weekday = date.toLocaleDateString(dateLocale, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  })

  if (iso === today) return `${translateDriver(locale, 'today')} · ${weekday}`
  if (iso === yesterday) return `${translateDriver(locale, 'yesterday')} · ${weekday}`
  if (iso === tomorrow) return `${translateDriver(locale, 'tomorrow')} · ${weekday}`
  return weekday
}

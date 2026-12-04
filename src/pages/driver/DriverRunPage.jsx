import { useEffect, useMemo, useState } from 'react'
import { Icon } from '@iconify/react'
import Alert from '../../components/ui/Alert'
import StatusBadge from '../../components/ui/StatusBadge'
import { LoadingBlock } from '../../components/ui/Spinner'
import orderService from '../../services/orderService'
import { useDriverLocale } from '../../i18n/DriverLocaleContext'
import {
  formatOrderMoney,
  orderDisplayName,
} from '../../utils/orderUi'

function toIsoDate(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function shiftIsoDate(iso, days) {
  const [year, month, day] = iso.split('-').map(Number)
  const next = new Date(year, month - 1, day)
  next.setDate(next.getDate() + days)
  return toIsoDate(next)
}

function customerName(order, fallback) {
  return (
    order?.customer_snapshot?.display_name ||
    [order?.customer_snapshot?.first_name, order?.customer_snapshot?.last_name]
      .filter(Boolean)
      .join(' ') ||
    fallback
  )
}

function customerPhone(order) {
  return (
    order?.shipping_address_snapshot?.phone ||
    order?.customer_snapshot?.phone ||
    null
  )
}

function formatAddress(order) {
  const address = order?.shipping_address_snapshot
  if (!address) return null
  return (
    [address.address1, address.address2, address.city, address.province]
      .filter(Boolean)
      .join(', ') || null
  )
}

function mapsUrl(addressText) {
  if (!addressText) return null
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addressText)}`
}

function DriverOrderCard({ order, stopNumber }) {
  const { t, statusLabel, paymentLabel } = useDriverLocale()
  const [detailsOpen, setDetailsOpen] = useState(false)

  const phone = customerPhone(order)
  const address = formatAddress(order)
  const items = order.items || []
  const needsCollect =
    !order.is_paid &&
    (order.payment_method === 'bosta_cod' || order.payment_method === 'cash')
  const shipmentNote = (order.shipment_note || '').trim()
  const hasShipmentNote = Boolean(shipmentNote)
  const hasDetails = items.length > 0
  const money = formatOrderMoney(order.total_price)

  return (
    <article className="driver-stop-card">
      <div className="driver-stop-card-head">
        <div className="driver-stop-number" aria-label={`${t('stop')} ${stopNumber}`}>
          {stopNumber}
        </div>
        <div className="driver-stop-card-head-main min-w-0">
          <h2 className="driver-stop-customer">
            {customerName(order, t('customer'))}
          </h2>
          <div className="driver-stop-meta-row">
            <span className="driver-stop-order-id">{orderDisplayName(order)}</span>
            <StatusBadge
              type="order_status"
              value={order.status}
              label={statusLabel(order.status, order.status_label || order.status)}
            />
          </div>
        </div>
      </div>

      <div className="driver-stop-address-block">
        {address ? (
          <p className="driver-stop-address mb-0">{address}</p>
        ) : (
          <p className="driver-stop-address driver-stop-address--empty mb-0">
            {t('noAddress')}
          </p>
        )}
      </div>

      {needsCollect ? (
        <div className="driver-stop-cod" dir="ltr">
          <Icon icon="heroicons-outline:banknotes" className="text-xl shrink-0" />
          <span>{t('collectAmount', { amount: money })}</span>
        </div>
      ) : order.is_paid ? (
        <div className="driver-stop-paid">
          <Icon icon="heroicons-outline:check-badge" className="text-base shrink-0" />
          <span>
            {t('paidAlready')}
            {order.payment_method
              ? ` · ${paymentLabel(order.payment_method, order.payment_method_label)}`
              : ''}
          </span>
          <span className="driver-stop-paid-amount" dir="ltr">
            {money}
          </span>
        </div>
      ) : (
        <div className="driver-stop-paid">
          <Icon icon="heroicons-outline:clock" className="text-base shrink-0" />
          <span>
            {paymentLabel(order.payment_method, order.payment_method_label || t('payment'))}
          </span>
          <span className="driver-stop-paid-amount" dir="ltr">
            {money}
          </span>
        </div>
      )}

      {hasShipmentNote ? (
        <div className="driver-stop-shipment-note">
          <div className="driver-stop-shipment-note-label">
            <Icon icon="heroicons-outline:document-text" className="text-base shrink-0" />
            <span>{t('shipment')}</span>
          </div>
          <p className="driver-stop-shipment-note-text mb-0">{shipmentNote}</p>
        </div>
      ) : null}

      <div className="driver-stop-actions">
        {phone ? (
          <a href={`tel:${phone}`} className="driver-stop-action driver-stop-action--call">
            <Icon icon="heroicons-outline:phone" className="text-xl" />
            <span>{t('call')}</span>
          </a>
        ) : (
          <span
            className="driver-stop-action driver-stop-action--disabled"
            aria-disabled="true"
            title={t('noPhone')}
          >
            <Icon icon="heroicons-outline:phone" className="text-xl" />
            <span>{t('noPhone')}</span>
          </span>
        )}
        {address ? (
          <a
            href={mapsUrl(address)}
            target="_blank"
            rel="noreferrer"
            className="driver-stop-action driver-stop-action--nav"
          >
            <Icon icon="heroicons-outline:map" className="text-xl" />
            <span>{t('navigate')}</span>
          </a>
        ) : (
          <span
            className="driver-stop-action driver-stop-action--disabled"
            aria-disabled="true"
            title={t('noAddress')}
          >
            <Icon icon="heroicons-outline:map" className="text-xl" />
            <span>{t('noAddress')}</span>
          </span>
        )}
      </div>

      {hasDetails ? (
        <div className="driver-stop-details">
          <button
            type="button"
            className="driver-stop-details-toggle"
            onClick={() => setDetailsOpen((open) => !open)}
            aria-expanded={detailsOpen}
          >
            <span className="driver-stop-details-toggle-label">
              <Icon
                icon={detailsOpen ? 'heroicons-outline:chevron-up' : 'heroicons-outline:chevron-down'}
                className="text-base shrink-0"
              />
              {detailsOpen ? t('hideDetails') : t('items')}
            </span>
          </button>

          {detailsOpen ? (
            <div className="driver-stop-details-body">
              <ul className="driver-stop-item-list mb-0">
                {items.map((item) => (
                  <li key={item.id} className="driver-order-card-item">
                    <span className="driver-order-card-item-qty" dir="ltr">
                      {item.quantity}×
                    </span>
                    <span className="min-w-0">
                      {item.title}
                      {item.variant_title ? (
                        <span className="text-slate-500"> · {item.variant_title}</span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}

export default function DriverRunPage() {
  const {
    t,
    assignedCountLabel,
    dayHeading,
  } = useDriverLocale()
  const today = useMemo(() => toIsoDate(), [])
  const [deliveryDate, setDeliveryDate] = useState(today)
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setError('')
      try {
        const response = await orderService.list({
          delivery_date: deliveryDate,
          per_page: 100,
          sort: 'assignment',
        })
        if (active) setOrders(response.data || [])
      } catch (err) {
        if (active) {
          setOrders([])
          setError(err.response?.data?.message || t('loadFailed'))
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [deliveryDate, t])

  return (
    <div className="driver-run">
      <div className="driver-run-bar">
        <div className="driver-date-bar">
          <button
            type="button"
            className="driver-date-nav"
            onClick={() => setDeliveryDate((prev) => shiftIsoDate(prev, -1))}
            aria-label={t('previousDay')}
          >
            <Icon icon="heroicons-outline:chevron-left" className="text-xl" />
          </button>
          <div className="text-center min-w-0 flex-1">
            <div className="driver-run-day-heading truncate">
              {dayHeading(deliveryDate, toIsoDate, shiftIsoDate)}
            </div>
            <div className="driver-run-stop-count">
              {loading ? t('loading') : assignedCountLabel(orders.length)}
            </div>
            {deliveryDate !== today ? (
              <button
                type="button"
                className="driver-run-today-btn"
                onClick={() => setDeliveryDate(today)}
              >
                {t('jumpToToday')}
              </button>
            ) : null}
          </div>
          <button
            type="button"
            className="driver-date-nav"
            onClick={() => setDeliveryDate((prev) => shiftIsoDate(prev, 1))}
            aria-label={t('nextDay')}
          >
            <Icon icon="heroicons-outline:chevron-right" className="text-xl" />
          </button>
        </div>
      </div>

      <div className="driver-run-body space-y-3">
        {error ? (
          <Alert variant="danger" onClose={() => setError('')}>
            {error}
          </Alert>
        ) : null}

        {loading ? (
          <div className="driver-stop-card driver-stop-card--loading">
            <LoadingBlock label={t('loadingDeliveries')} />
          </div>
        ) : null}

        {!loading && !orders.length ? (
          <div className="driver-empty">
            <Icon icon="heroicons-outline:map" className="text-3xl text-slate-400 mb-2" />
            <div className="font-medium text-slate-800 dark:text-slate-100">{t('noDeliveries')}</div>
            <p className="text-sm text-slate-500 mb-0 mt-1">{t('nothingAssigned')}</p>
          </div>
        ) : null}

        {!loading && orders.length > 0
          ? orders.map((order, index) => (
              <DriverOrderCard key={order.id} order={order} stopNumber={index + 1} />
            ))
          : null}
      </div>
    </div>
  )
}

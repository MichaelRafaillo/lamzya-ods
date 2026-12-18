import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import StatusBadge from '../../components/ui/StatusBadge'
import ConfirmOrderModal from '../../components/ui/ConfirmOrderModal'
import EditFulfillmentModal from '../../components/ui/EditFulfillmentModal'
import EditNotesModal from '../../components/ui/EditNotesModal'
import EditPaymentModal from '../../components/ui/EditPaymentModal'
import EditShippingModal from '../../components/ui/EditShippingModal'
import FeedbackOrderModal from '../../components/ui/FeedbackOrderModal'
import FulfillOrderModal from '../../components/ui/FulfillOrderModal'
import PaidOrderModal from '../../components/ui/PaidOrderModal'
import { LoadingBlock } from '../../components/ui/Spinner'
import OrderProcessCheckpoints from '../../components/ui/OrderProcessCheckpoints'
import OrderActivityTimeline from '../../components/ui/OrderActivityTimeline'
import orderService from '../../services/orderService'
import { ROUTES } from '../../constants/routes'
import { canManageOrders, ORDER_STOCK_STATES } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors } from '../../utils/userFormValidation'
import {
  actionButtonClass,
  actionLabel,
  canEditOrderCore,
  formatOrderDate,
  formatOrderDateTime,
  formatOrderMoney,
  formatFriendlyOrderDate,
  resolveOrderDate,
  isClosedOrder,
  orderDisplayName,
  orderStatusIcon,
} from '../../utils/orderUi'

function CardSectionHeader({ title, subtitle, action }) {
  return (
    <header className="card-header flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h4 className="card-title">{title}</h4>
        {subtitle ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-0 font-normal">
            {subtitle}
          </p>
        ) : null}
      </div>
      {action || null}
    </header>
  )
}

function SectionEditButton({
  onClick,
  label = 'Edit',
  icon = 'heroicons:pencil-square',
}) {
  return (
    <button
      type="button"
      className="action-btn"
      onClick={onClick}
      title={label}
      aria-label={label}
    >
      <Icon icon={icon} />
    </button>
  )
}

function MetaItem({ label, children }) {
  return (
    <div className="min-w-0">
      <div className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">
        {label}
      </div>
      <div className="text-sm font-medium text-slate-900 dark:text-white break-words">
        {children || '—'}
      </div>
    </div>
  )
}

function HeaderStat({ label, children }) {
  return (
    <div className="min-w-0 px-5 sm:px-6 py-5 border-l border-slate-700/90 first:border-l-0">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
        {label}
      </div>
      <div className="text-sm font-semibold text-white truncate leading-snug">
        {children || '—'}
      </div>
    </div>
  )
}

function addressLines(address = {}) {
  return [
    [address.first_name, address.last_name].filter(Boolean).join(' '),
    address.company,
    address.address1,
    address.address2,
    [address.city, address.province, address.zip].filter(Boolean).join(', '),
    address.country,
    address.phone,
  ].filter(Boolean)
}

export default function OrdersShowPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const manager = canManageOrders(user)

  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [transitioning, setTransitioning] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [fulfillOpen, setFulfillOpen] = useState(false)
  const [paidOpen, setPaidOpen] = useState(false)
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [shippingOpen, setShippingOpen] = useState(false)
  const [fulfillmentOpen, setFulfillmentOpen] = useState(false)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [notesOpen, setNotesOpen] = useState(false)
  const [savingFeedback, setSavingFeedback] = useState(false)
  const [savingSection, setSavingSection] = useState(false)
  const [commenting, setCommenting] = useState(false)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await orderService.show(id)
      setOrder(data)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load order.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const runTransition = async (status, extra = {}) => {
    setTransitioning(true)
    try {
      const response = await orderService.transitionStatus(id, { status, ...extra })
      setOrder(response.data)
      setConfirmOpen(false)
      setFulfillOpen(false)
      setPaidOpen(false)
      toast.fromResponse(response, { fallback: 'Order updated.' })
    } catch (err) {
      const fieldErrors = getFieldErrors(err)
      const first = Object.values(fieldErrors)[0]
      toast.fromError(err, first || 'Failed to update order.')
    } finally {
      setTransitioning(false)
    }
  }

  const handleAction = async (next) => {
    if (next.value === 'confirmed') {
      setFulfillOpen(false)
      setPaidOpen(false)
      setConfirmOpen(true)
      return
    }
    if (next.value === 'fulfilled') {
      setConfirmOpen(false)
      setPaidOpen(false)
      setFulfillOpen(true)
      return
    }
    if (next.value === 'paid') {
      setConfirmOpen(false)
      setFulfillOpen(false)
      setPaidOpen(true)
      return
    }
    await runTransition(next.value)
  }

  const submitConfirm = async (payload) => {
    await runTransition('confirmed', payload)
  }

  const submitFulfill = async (payload) => {
    await runTransition('fulfilled', payload)
  }

  const submitPaid = async (payload) => {
    await runTransition('paid', payload)
  }

  const submitFeedback = async (payload) => {
    setSavingFeedback(true)
    try {
      const response = await orderService.updateFeedback(id, payload)
      setOrder(response.data)
      setFeedbackOpen(false)
      toast.fromResponse(response, { fallback: 'Feedback saved.' })
    } catch (err) {
      const fieldErrors = getFieldErrors(err)
      const first = Object.values(fieldErrors)[0]
      toast.fromError(err, first || 'Failed to save feedback.')
    } finally {
      setSavingFeedback(false)
    }
  }

  const saveSection = async (payload, close) => {
    setSavingSection(true)
    try {
      const response = await orderService.update(id, payload)
      setOrder(response.data)
      close?.()
      toast.fromResponse(response, { fallback: 'Order updated.' })
    } catch (err) {
      const fieldErrors = getFieldErrors(err)
      const first = Object.values(fieldErrors)[0]
      toast.fromError(err, first || 'Failed to update order.')
    } finally {
      setSavingSection(false)
    }
  }

  const submitComment = async (description) => {
    setCommenting(true)
    try {
      const response = await orderService.addComment(id, description)
      setOrder(response.data)
      toast.fromResponse(response, { fallback: 'Comment added.' })
    } catch (err) {
      const fieldErrors = getFieldErrors(err)
      const first = Object.values(fieldErrors)[0]
      toast.fromError(err, first || 'Failed to add comment.')
      throw err
    } finally {
      setCommenting(false)
    }
  }

  const customer = order?.customer_snapshot || {}
  const address = order?.shipping_address_snapshot || {}
  const lines = addressLines(address)
  const closed = isClosedOrder(order)
  const editCore = manager && canEditOrderCore(order)

  if (loading) {
    return (
      <>
        <Breadcrumb items={[{ label: 'Orders', to: ROUTES.ORDERS }, { label: 'Order' }]} />
        <div className="card">
          <LoadingBlock label="Loading order..." />
        </div>
      </>
    )
  }

  if (error) {
    return (
      <>
        <Breadcrumb items={[{ label: 'Orders', to: ROUTES.ORDERS }, { label: 'Order' }]} />
        <Alert variant="danger" onClose={() => setError('')}>
          {error}
        </Alert>
      </>
    )
  }

  if (!order) return null

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Orders', to: ROUTES.ORDERS },
          { label: orderDisplayName(order) },
        ]}
      />

      <div className="space-y-5">
        <div className="card">
          <div className="card-body p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 min-w-0">
                <h2 className="text-2xl font-semibold text-slate-900 dark:text-white mb-0">
                  {orderDisplayName(order)}
                </h2>
                <StatusBadge
                  type="order_status"
                  value={order.status}
                  label={order.status_label || order.status}
                />
                {ORDER_STOCK_STATES[order.stock_state] && (
                  <span
                    className={`badge ${ORDER_STOCK_STATES[order.stock_state].badgeClass}`}
                    title="Inventory reservation state for this order"
                  >
                    {ORDER_STOCK_STATES[order.stock_state].label}
                  </span>
                )}
              </div>

              <div className="text-right shrink-0">
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Total
                </div>
                <div className="text-xl font-semibold text-slate-900 dark:text-white leading-tight">
                  {formatOrderMoney(order.total_price)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 rounded-md overflow-hidden bg-slate-900 dark:bg-slate-950">
              <HeaderStat label="Order date">
                {resolveOrderDate(order)
                  ? formatFriendlyOrderDate(resolveOrderDate(order))
                  : '—'}
              </HeaderStat>
              <HeaderStat label="Delivery">
                {formatOrderDate(order.delivery_date)}
              </HeaderStat>
              <HeaderStat label="Customer">
                {customer.display_name || '—'}
              </HeaderStat>
              <HeaderStat label="Shipment">
                {order.shipment_method ? (
                  <StatusBadge
                    type="shipment"
                    value={order.shipment_method}
                    label={order.shipment_method_label || order.shipment_method}
                  />
                ) : (
                  '—'
                )}
              </HeaderStat>
              <HeaderStat label="Payment">
                <div className="flex flex-wrap items-center">
                  {order.payment_method ? (
                    <StatusBadge
                      type="payment"
                      value={order.payment_method}
                      label={order.payment_method_label || order.payment_method}
                    />
                  ) : null}
                  <StatusBadge
                    type="boolean"
                    value={order.is_paid}
                    label={order.is_paid ? 'Paid' : 'Unpaid'}
                    className={order.payment_method ? 'ml-2' : ''}
                  />
                </div>
              </HeaderStat>
              <HeaderStat label="Items">
                {order.items?.length ?? order.items_count ?? 0}
              </HeaderStat>
            </div>

            <OrderProcessCheckpoints status={order.status} />

            {manager && order.allowed_status_transitions?.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 mr-1">
                  Next
                </span>
                {order.allowed_status_transitions.map((next) => (
                  <button
                    key={next.value}
                    type="button"
                    className={`${actionButtonClass(next.value)} btn-with-icon`}
                    disabled={transitioning}
                    onClick={() => handleAction(next)}
                  >
                    <Icon
                      icon={orderStatusIcon(next.value)}
                      className="text-base"
                      aria-hidden="true"
                    />
                    {actionLabel(next.value, next.label)}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-12 gap-5">
          <div className="xl:col-span-8 col-span-12 space-y-5">
            <div className="card">
              <CardSectionHeader
                title="Customer & shipping"
                subtitle="Snapshot captured with the order"
                action={
                  editCore ? (
                    <SectionEditButton onClick={() => setShippingOpen(true)} />
                  ) : null
                }
              />
              <div className="card-body p-6">
                <div className="grid md:grid-cols-2 grid-cols-1 gap-6">
                  <div className="space-y-4">
                    <h5 className="text-sm font-semibold text-slate-900 dark:text-white mb-0">
                      Customer
                    </h5>
                    <div className="grid grid-cols-1 gap-4">
                      <MetaItem label="Name">{customer.display_name}</MetaItem>
                      <MetaItem label="Email">{customer.email}</MetaItem>
                      <MetaItem label="Phone">{customer.phone}</MetaItem>
                      {order.customer_id ? (
                        <div>
                          <Link
                            to={ROUTES.CUSTOMER_SHOW(order.customer_id)}
                            className="text-sm text-primary-500 hover:underline"
                          >
                            View customer record
                          </Link>
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h5 className="text-sm font-semibold text-slate-900 dark:text-white mb-0">
                      Shipping address
                    </h5>
                    <div className="text-sm text-slate-700 dark:text-slate-200 space-y-1">
                      {lines.length > 0 ? (
                        lines.map((line) => <div key={line}>{line}</div>)
                      ) : (
                        <div>—</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <CardSectionHeader
                title="Items"
                subtitle={`${order.items?.length || 0} line item${(order.items?.length || 0) === 1 ? '' : 's'}`}
              />
              <div className="card-body px-6 pb-6 pt-2 overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700">
                  <thead className="bg-slate-100 dark:bg-slate-700">
                    <tr>
                      <th className="table-th">Product</th>
                      <th className="table-th">SKU</th>
                      <th className="table-th">Qty</th>
                      <th className="table-th">Unit</th>
                      <th className="table-th">Discount</th>
                      <th className="table-th">Line total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                    {(order.items || []).map((item) => (
                      <tr key={item.id} className="even:bg-slate-50 dark:even:bg-slate-700">
                        <td className="table-td">
                          <div className="font-medium text-slate-900 dark:text-white">
                            {item.title}
                          </div>
                          {item.variant_title ? (
                            <div className="text-xs text-slate-500">{item.variant_title}</div>
                          ) : null}
                        </td>
                        <td className="table-td">{item.sku || '—'}</td>
                        <td className="table-td">{item.quantity}</td>
                        <td className="table-td">
                          {formatOrderMoney(item.unit_price)}
                        </td>
                        <td className="table-td">
                          {formatOrderMoney(item.line_discount)}
                        </td>
                        <td className="table-td font-medium">
                          {formatOrderMoney(item.line_total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="mt-5 ml-auto max-w-xs space-y-2 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Subtotal</span>
                    <span>{formatOrderMoney(order.subtotal_price)}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Discounts</span>
                    <span>{formatOrderMoney(order.total_discounts)}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Shipping</span>
                    <span>{formatOrderMoney(order.total_shipping)}</span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500">Tax</span>
                    <span>{formatOrderMoney(order.total_tax)}</span>
                  </div>
                  <div className="flex justify-between gap-4 border-t border-slate-200 dark:border-slate-700 pt-2 font-semibold text-slate-900 dark:text-white">
                    <span>Total</span>
                    <span>{formatOrderMoney(order.total_price)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <CardSectionHeader
                title="Activity"
                subtitle="Status changes, updates, and comments"
              />
              <div className="card-body p-6">
                <OrderActivityTimeline
                  logs={order.app_logs || []}
                  canComment={manager}
                  submitting={commenting}
                  onSubmitComment={submitComment}
                />
              </div>
            </div>
          </div>

          <div className="xl:col-span-4 col-span-12 space-y-5">
            <div className="card">
              <CardSectionHeader title="Conversion" />
              <div className="card-body p-6 space-y-3">
                {[
                  {
                    key: 'fraud',
                    label: 'Fraud risk',
                    icon: 'heroicons-outline:shield-check',
                    value: order.conversion?.fraud_risk || 'Not available',
                  },
                  {
                    key: 'sessions',
                    label: 'Sessions',
                    icon: 'heroicons-outline:chart-bar',
                    value: order.conversion?.sessions_label || '—',
                  },
                  {
                    key: 'first_session',
                    label: 'First session',
                    icon: 'heroicons-outline:eye',
                    value: order.conversion?.first_session || '—',
                  },
                  {
                    key: 'source',
                    label: 'Source',
                    icon: 'heroicons-outline:cursor-arrow-rays',
                    value: order.conversion?.source || '—',
                  },
                  {
                    key: 'landing',
                    label: 'Landing page',
                    icon: 'heroicons-outline:square-2-stack',
                    value: order.conversion?.landing_page || '—',
                    title: order.conversion?.landing_page || undefined,
                    truncate: true,
                  },
                  {
                    key: 'visited',
                    label: 'Visited',
                    icon: 'heroicons-outline:calendar',
                    value: order.conversion?.visited_at
                      ? formatOrderDateTime(order.conversion.visited_at)
                      : '—',
                  },
                ].map((row) => (
                  <div
                    key={row.key}
                    className="flex items-start justify-between gap-3 text-sm"
                  >
                    <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 min-w-0">
                      <Icon icon={row.icon} className="text-base shrink-0" aria-hidden="true" />
                      <span>{row.label}</span>
                    </div>
                    <div
                      className={`text-right text-slate-900 dark:text-white font-medium min-w-0 ${
                        row.truncate ? 'truncate max-w-[55%]' : ''
                      }`}
                      title={row.title}
                    >
                      {row.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <CardSectionHeader
                title="Fulfillment"
                action={
                  editCore ? (
                    <SectionEditButton onClick={() => setFulfillmentOpen(true)} />
                  ) : null
                }
              />
              <div className="card-body p-6 grid grid-cols-1 gap-4">
                <MetaItem label="Shipment method">
                  <StatusBadge
                    type="shipment"
                    value={order.shipment_method}
                    label={order.shipment_method_label}
                    empty="Not set"
                  />
                </MetaItem>
                <MetaItem label="Driver">{order.driver?.name}</MetaItem>
                <MetaItem label="Delivery date">{formatOrderDate(order.delivery_date)}</MetaItem>
                <MetaItem label="Packaging note">{order.packaging_note}</MetaItem>
                <MetaItem label="Shipment note">{order.shipment_note}</MetaItem>
                <MetaItem label="Bosta tracking">
                  {order.bosta_tracking_number || order.bosta_delivery_id}
                </MetaItem>
              </div>
            </div>

            <div className="card">
              <CardSectionHeader
                title="Payment"
                action={
                  editCore ? (
                    <SectionEditButton onClick={() => setPaymentOpen(true)} />
                  ) : null
                }
              />
              <div className="card-body p-6 grid grid-cols-1 gap-4">
                <MetaItem label="Method">
                  {order.payment_method ? (
                    <StatusBadge
                      type="payment"
                      value={order.payment_method}
                      label={order.payment_method_label}
                      empty="Not set"
                    />
                  ) : (
                    '—'
                  )}
                </MetaItem>
                <MetaItem label="Paid">
                  <StatusBadge
                    type="boolean"
                    value={order.is_paid}
                    label={order.is_paid ? 'Paid' : 'Unpaid'}
                  />
                </MetaItem>
                {order.payment_method === 'bosta_cod' ? (
                  <MetaItem label="COD collected">
                    <StatusBadge
                      type="boolean"
                      value={order.bosta_cod_collected}
                      label={
                        order.bosta_cod_collected === true
                          ? 'Yes'
                          : order.bosta_cod_collected === false
                            ? 'No'
                            : null
                      }
                      empty="Not set"
                    />
                  </MetaItem>
                ) : null}
                <MetaItem label="Total">{formatOrderMoney(order.total_price)}</MetaItem>
              </div>
            </div>

            <div className="card">
              <CardSectionHeader
                title="Feedback & notes"
                subtitle={
                  closed
                    ? 'Record customer feedback for this closed order'
                    : 'Available after the order is paid or cancelled'
                }
                action={
                  <div className="flex space-x-3 rtl:space-x-reverse">
                    {manager ? (
                      <SectionEditButton
                        label="Edit notes"
                        onClick={() => setNotesOpen(true)}
                      />
                    ) : null}
                    {manager && closed ? (
                      <SectionEditButton
                        label={
                          order.feedback_status ? 'Edit feedback' : 'Set feedback'
                        }
                        icon="heroicons:chat-bubble-left-right"
                        onClick={() => setFeedbackOpen(true)}
                      />
                    ) : null}
                  </div>
                }
              />
              <div className="card-body p-6 space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <MetaItem label="Feedback">
                    <StatusBadge
                      type="feedback"
                      value={order.feedback_status}
                      label={order.feedback_status_label}
                      empty="Not set"
                    />
                  </MetaItem>
                  <MetaItem label="Feedback note">{order.feedback_note}</MetaItem>
                  {!closed ? (
                    <p className="text-sm text-slate-500 mb-0">
                      Feedback can be set once the order is closed (paid or cancelled).
                    </p>
                  ) : null}
                </div>

                <div className="border-t border-slate-200 dark:border-slate-700 pt-4 grid grid-cols-1 gap-4">
                  <MetaItem label="Merchant note">{order.note}</MetaItem>
                  <MetaItem label="Tags">
                    {order.tags?.length ? order.tags.join(', ') : '—'}
                  </MetaItem>
                </div>
              </div>
            </div>

            <div className="card">
              <CardSectionHeader title="Integrations" />
              <div className="card-body p-6 grid grid-cols-1 gap-4">
                <MetaItem label="Created">{formatOrderDateTime(order.created_at)}</MetaItem>
                <MetaItem label="Bosta delivery ID">{order.bosta_delivery_id}</MetaItem>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ConfirmOrderModal
        open={confirmOpen}
        order={order}
        loading={transitioning}
        onSubmit={submitConfirm}
        onCancel={() => {
          setConfirmOpen(false)
        }}
      />

      <FulfillOrderModal
        open={fulfillOpen}
        order={order}
        loading={transitioning}
        onCancel={() => {
          setFulfillOpen(false)
        }}
        onSubmit={submitFulfill}
      />

      <PaidOrderModal
        open={paidOpen}
        order={order}
        loading={transitioning}
        onCancel={() => {
          setPaidOpen(false)
        }}
        onSubmit={submitPaid}
      />

      <FeedbackOrderModal
        open={feedbackOpen}
        order={order}
        loading={savingFeedback}
        onCancel={() => {
          setFeedbackOpen(false)
        }}
        onSubmit={submitFeedback}
      />

      <EditShippingModal
        open={shippingOpen}
        order={order}
        loading={savingSection}
        onCancel={() => setShippingOpen(false)}
        onSubmit={(payload) => saveSection(payload, () => setShippingOpen(false))}
      />

      <EditFulfillmentModal
        open={fulfillmentOpen}
        order={order}
        loading={savingSection}
        onCancel={() => setFulfillmentOpen(false)}
        onSubmit={(payload) => saveSection(payload, () => setFulfillmentOpen(false))}
      />

      <EditPaymentModal
        open={paymentOpen}
        order={order}
        loading={savingSection}
        onCancel={() => setPaymentOpen(false)}
        onSubmit={(payload) => saveSection(payload, () => setPaymentOpen(false))}
      />

      <EditNotesModal
        open={notesOpen}
        order={order}
        loading={savingSection}
        onCancel={() => setNotesOpen(false)}
        onSubmit={(payload) => saveSection(payload, () => setNotesOpen(false))}
      />
    </>
  )
}

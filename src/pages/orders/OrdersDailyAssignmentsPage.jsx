import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import EditFulfillmentModal from '../../components/ui/EditFulfillmentModal'
import { LoadingBlock } from '../../components/ui/Spinner'
import StatusBadge from '../../components/ui/StatusBadge'
import TableEmptyState from '../../components/ui/TableEmptyState'
import useQueryFilters from '../../hooks/useQueryFilters'
import orderService from '../../services/orderService'
import { ROUTES } from '../../constants/routes'
import { canManageOrders, ORDER_SHIPMENT_METHODS, ORDER_STATUSES } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors } from '../../utils/userFormValidation'
import { canEditOrderCore, formatOrderMoney, orderDisplayName } from '../../utils/orderUi'

const SEARCH_DEBOUNCE_MS = 350
const VALID_ASSIGNMENT = new Set(['pending', 'assigned'])
const VALID_STATUS = new Set(ORDER_STATUSES.map((s) => s.value))
const VALID_SHIPMENT = new Set(ORDER_SHIPMENT_METHODS.map((s) => s.value))
const TABLE_COLSPAN = 8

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

function formatBoardDate(iso) {
  if (!iso) return '—'
  const [year, month, day] = iso.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function customerLabel(order) {
  return (
    order?.customer_snapshot?.display_name ||
    [order?.customer_snapshot?.first_name, order?.customer_snapshot?.last_name]
      .filter(Boolean)
      .join(' ') ||
    '—'
  )
}

function customerPhone(order) {
  return (
    order?.shipping_address_snapshot?.phone ||
    order?.customer_snapshot?.phone ||
    '—'
  )
}

function StatCard({
  label,
  value,
  icon,
  hint,
  active = false,
  tone = 'default',
  onClick,
}) {
  const toneClass =
    tone === 'warning'
      ? 'daily-stat-card--warning'
      : tone === 'success'
        ? 'daily-stat-card--success'
        : tone === 'info'
          ? 'daily-stat-card--info'
          : ''

  return (
    <button
      type="button"
      onClick={onClick}
      className={`daily-stat-card ${toneClass}${active ? ' is-active' : ''}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="daily-stat-card-label">{label}</div>
          <div className="daily-stat-card-value">{value}</div>
          {hint ? <div className="daily-stat-card-hint">{hint}</div> : null}
        </div>
        <div className="daily-stat-card-icon">
          <Icon icon={icon} className="text-lg" />
        </div>
      </div>
    </button>
  )
}

export default function OrdersDailyAssignmentsPage() {
  const { user } = useAuth()
  const toast = useToast()
  const manager = canManageOrders(user)
  const today = useMemo(() => toIsoDate(), [])

  const { filters, searchInput, setSearchInput, setFilters } = useQueryFilters({
    debounceMs: SEARCH_DEBOUNCE_MS,
    extraKeys: ['delivery_date', 'assignment', 'status', 'shipment_method'],
  })

  const deliveryDate = /^\d{4}-\d{2}-\d{2}$/.test(filters.delivery_date)
    ? filters.delivery_date
    : ''
  const assignment = VALID_ASSIGNMENT.has(filters.assignment) ? filters.assignment : ''
  const status = VALID_STATUS.has(filters.status) ? filters.status : ''
  const shipmentMethod = VALID_SHIPMENT.has(filters.shipment_method)
    ? filters.shipment_method
    : ''

  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [statsLoading, setStatsLoading] = useState(true)
  const [error, setError] = useState('')
  const [fulfillOpen, setFulfillOpen] = useState(false)
  const [activeOrder, setActiveOrder] = useState(null)
  const [savingFulfillment, setSavingFulfillment] = useState(false)
  const requestIdRef = useRef(0)

  useEffect(() => {
    if (deliveryDate) return
    setFilters({ delivery_date: today, page: 1 }, { replace: true })
  }, [deliveryDate, today, setFilters])

  const listFilters = useMemo(
    () => ({
      delivery_date: deliveryDate,
      assignment,
      status,
      shipment_method: shipmentMethod,
      search: filters.search,
      sort: 'assignment',
      page: filters.page,
      per_page: 50,
    }),
    [deliveryDate, assignment, status, shipmentMethod, filters.search, filters.page],
  )

  const loadBoard = async () => {
    if (!deliveryDate) return

    const requestId = ++requestIdRef.current
    setLoading(true)
    setStatsLoading(true)
    setError('')

    try {
      const [listResponse, statsResponse] = await Promise.all([
        orderService.list(listFilters),
        orderService.assignmentStats(deliveryDate),
      ])

      if (requestId !== requestIdRef.current) return

      setItems(listResponse.data || [])
      setMeta(listResponse.meta || null)
      setStats(statsResponse || null)
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setItems([])
      setMeta(null)
      setStats(null)
      setError(err.response?.data?.message || 'Failed to load daily assignments.')
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false)
        setStatsLoading(false)
      }
    }
  }

  useEffect(() => {
    loadBoard()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    deliveryDate,
    assignment,
    status,
    shipmentMethod,
    filters.search,
    filters.page,
  ])

  const setDay = (iso) => {
    setFilters({ delivery_date: iso, page: 1 })
  }

  const toggleAssignmentFilter = (value) => {
    setFilters({
      assignment: assignment === value ? '' : value,
      page: 1,
    })
  }

  const openFulfillment = (order) => {
    setActiveOrder(order)
    setFulfillOpen(true)
  }

  const saveFulfillment = async (payload) => {
    if (!activeOrder) return
    setSavingFulfillment(true)
    try {
      const response = await orderService.update(activeOrder.id, payload)
      setFulfillOpen(false)
      setActiveOrder(null)
      toast.fromResponse(response, { fallback: 'Fulfillment updated.' })
      await loadBoard()
    } catch (err) {
      const fieldErrors = getFieldErrors(err)
      const first = Object.values(fieldErrors)[0]
      toast.fromError(err, first || 'Failed to update fulfillment.')
    } finally {
      setSavingFulfillment(false)
    }
  }

  const isToday = deliveryDate === today
  const confirmedCount = stats?.by_status?.confirmed || 0
  const packagedCount = stats?.by_status?.packaged || 0
  const fulfilledCount = stats?.by_status?.fulfilled || 0

  return (
    <>
      <div className="users-page-toolbar">
        <Breadcrumb
          items={[
            { label: 'Orders', to: ROUTES.ORDERS },
            { label: 'Daily Assignments' },
          ]}
          className="users-page-breadcrumb"
        />
        <div className="users-page-toolbar-actions">
          <button
            type="button"
            className="action-btn"
            title="Previous day"
            aria-label="Previous day"
            onClick={() => deliveryDate && setDay(shiftIsoDate(deliveryDate, -1))}
            disabled={!deliveryDate}
          >
            <Icon icon="heroicons:chevron-left" />
          </button>
          <input
            type="date"
            className="form-control py-2 toolbar-date-control"
            value={deliveryDate || today}
            onChange={(e) => setDay(e.target.value)}
            aria-label="Delivery date"
          />
          <button
            type="button"
            className="action-btn"
            title="Next day"
            aria-label="Next day"
            onClick={() => deliveryDate && setDay(shiftIsoDate(deliveryDate, 1))}
            disabled={!deliveryDate}
          >
            <Icon icon="heroicons:chevron-right" />
          </button>
          <button
            type="button"
            className={`btn btn-sm ${isToday ? 'btn-dark' : 'btn-outline-dark'}`}
            onClick={() => setDay(today)}
            disabled={isToday}
          >
            Today
          </button>
          <Link to={ROUTES.ORDERS} className="btn btn-outline-dark btn-sm">
            All orders
          </Link>
        </div>
      </div>

      <div className="space-y-5">
        <div className="card">
          <div className="card-body p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0">
                <h4 className="card-title mb-1">Daily order assignments</h4>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
                  Plan fulfillment for a delivery day — set shipment, driver, or Bosta details
                  quickly.
                </p>
              </div>
              <div className="text-sm font-medium text-slate-700 dark:text-slate-200 whitespace-nowrap">
                {formatBoardDate(deliveryDate || today)}
              </div>
            </div>
          </div>
        </div>

        {error ? <Alert variant="danger">{error}</Alert> : null}

        <div className="grid xl:grid-cols-6 md:grid-cols-3 sm:grid-cols-2 grid-cols-1 gap-4">
          <StatCard
            label="Total"
            value={statsLoading ? '—' : stats?.total ?? 0}
            icon="heroicons-outline:clipboard-document-list"
            hint="Orders for this day"
            active={!assignment && !status && !shipmentMethod}
            onClick={() =>
              setFilters({
                assignment: '',
                status: '',
                shipment_method: '',
                page: 1,
              })
            }
          />
          <StatCard
            label="Pending"
            value={statsLoading ? '—' : stats?.pending ?? 0}
            icon="heroicons-outline:exclamation-triangle"
            hint="Missing shipment or driver"
            tone="warning"
            active={assignment === 'pending'}
            onClick={() => toggleAssignmentFilter('pending')}
          />
          <StatCard
            label="Assigned"
            value={statsLoading ? '—' : stats?.assigned ?? 0}
            icon="heroicons-outline:check-circle"
            hint="Fulfillment details set"
            tone="success"
            active={assignment === 'assigned'}
            onClick={() => toggleAssignmentFilter('assigned')}
          />
          <StatCard
            label="In-house"
            value={statsLoading ? '—' : stats?.in_house ?? 0}
            icon="heroicons-outline:home"
            hint="Local driver deliveries"
            tone="info"
            active={shipmentMethod === 'in_house'}
            onClick={() =>
              setFilters({
                shipment_method: shipmentMethod === 'in_house' ? '' : 'in_house',
                page: 1,
              })
            }
          />
          <StatCard
            label="Bosta"
            value={statsLoading ? '—' : stats?.bosta ?? 0}
            icon="heroicons-outline:truck"
            hint="Courier handoff"
            tone="info"
            active={shipmentMethod === 'bosta'}
            onClick={() =>
              setFilters({
                shipment_method: shipmentMethod === 'bosta' ? '' : 'bosta',
                page: 1,
              })
            }
          />
          <StatCard
            label="Pipeline"
            value={
              statsLoading
                ? '—'
                : `${confirmedCount}/${packagedCount}/${fulfilledCount}`
            }
            icon="heroicons-outline:queue-list"
            hint="Confirmed / packaged / fulfilled"
            onClick={() =>
              setFilters({
                assignment: '',
                status: '',
                shipment_method: '',
                page: 1,
              })
            }
          />
        </div>

        <div className="card">
          <div className="card-body px-6 pb-6 pt-6">
            <div className="daily-board-filters mb-4">
              <div className="toolbar-search">
                <input
                  type="text"
                  className="form-control py-2"
                  placeholder="Search order, customer, phone..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />
                <Icon
                  icon="heroicons-outline:search"
                  className="toolbar-search-icon"
                />
              </div>
              <select
                className="form-control py-2 toolbar-control"
                value={status}
                onChange={(e) => setFilters({ status: e.target.value, page: 1 })}
                aria-label="Filter by status"
              >
                <option value="">All statuses</option>
                {ORDER_STATUSES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            {loading ? (
              <LoadingBlock label="Loading assignments..." />
            ) : (
              <div className="table-h-scroll -mx-6">
                <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700 table-has-sticky-cols">
                  <thead className="bg-slate-100 dark:bg-slate-700">
                    <tr>
                      <th className="table-th table-sticky-col table-sticky-order">Order</th>
                      <th className="table-th table-sticky-col table-sticky-customer">Customer</th>
                      <th className="table-th">Status</th>
                      <th className="table-th">Assignment</th>
                      <th className="table-th">Shipment</th>
                      <th className="table-th">Driver / tracking</th>
                      <th className="table-th">Total</th>
                      <th className="table-th">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700">
                    {items.length === 0 ? (
                      <tr>
                        <td colSpan={TABLE_COLSPAN} className="table-td">
                          <TableEmptyState
                            icon="heroicons-outline:truck"
                            title="No orders for this day"
                            description="Try another delivery date, or clear the assignment filters."
                            actionLabel="Show all for day"
                            onAction={() =>
                              setFilters({
                                assignment: '',
                                status: '',
                                shipment_method: '',
                                search: '',
                                page: 1,
                              })
                            }
                          />
                        </td>
                      </tr>
                    ) : (
                      items.map((order) => {
                        const complete = Boolean(order.assignment_complete)
                        const editable = manager && canEditOrderCore(order)

                        return (
                          <tr
                            key={order.id}
                            className="even:bg-slate-50 dark:even:bg-slate-700"
                          >
                            <td className="table-td table-sticky-col table-sticky-order">
                              <Link
                                to={ROUTES.ORDER_SHOW(order.id)}
                                className="font-medium text-slate-900 dark:text-white hover:underline"
                              >
                                {orderDisplayName(order)}
                              </Link>
                            </td>
                            <td className="table-td table-sticky-col table-sticky-customer">
                              <div className="font-medium text-slate-900 dark:text-white">
                                {customerLabel(order)}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {customerPhone(order)}
                              </div>
                            </td>
                            <td className="table-td">
                              <StatusBadge
                                type="order_status"
                                value={order.status}
                                label={order.status_label}
                              />
                            </td>
                            <td className="table-td">
                              <span
                                className={`badge ${
                                  complete
                                    ? 'bg-success-500 text-white'
                                    : 'bg-warning-500 text-white'
                                }`}
                              >
                                {complete ? 'Assigned' : 'Pending'}
                              </span>
                            </td>
                            <td className="table-td">
                              <StatusBadge
                                type="shipment"
                                value={order.shipment_method}
                                label={order.shipment_method_label}
                                empty="Not set"
                              />
                            </td>
                            <td className="table-td">
                              {order.shipment_method === 'in_house'
                                ? order.driver?.name || (
                                    <span className="text-warning-500">No driver</span>
                                  )
                                : order.shipment_method === 'bosta'
                                  ? order.bosta_tracking_number ||
                                    order.bosta_delivery_id ||
                                    '—'
                                  : '—'}
                            </td>
                            <td className="table-td">{formatOrderMoney(order.total_price)}</td>
                            <td className="table-td">
                              {editable ? (
                                <button
                                  type="button"
                                  className="btn btn-dark btn-sm inline-flex items-center gap-2"
                                  onClick={() => openFulfillment(order)}
                                >
                                  <Icon icon="heroicons-outline:truck" />
                                  Set fulfillment
                                </button>
                              ) : (
                                <span className="text-sm text-slate-500">—</span>
                              )}
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {meta && meta.last_page > 1 ? (
              <div className="flex items-center justify-between mt-6">
                <div className="text-sm text-slate-500">
                  Page {meta.current_page} of {meta.last_page}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="btn btn-outline-dark btn-sm"
                    disabled={meta.current_page <= 1 || loading}
                    onClick={() => setFilters({ page: meta.current_page - 1 })}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-dark btn-sm"
                    disabled={meta.current_page >= meta.last_page || loading}
                    onClick={() => setFilters({ page: meta.current_page + 1 })}
                  >
                    Next
                  </button>
                </div>
              </div>
            ) : null}

            {loading ? null : (
              <div className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                Showing {items.length}
                {meta?.total != null ? ` of ${meta.total}` : ''} order
                {(meta?.total ?? items.length) === 1 ? '' : 's'}
              </div>
            )}
          </div>
        </div>
      </div>

      <EditFulfillmentModal
        open={fulfillOpen}
        order={activeOrder}
        loading={savingFulfillment}
        onCancel={() => {
          if (savingFulfillment) return
          setFulfillOpen(false)
          setActiveOrder(null)
        }}
        onSubmit={saveFulfillment}
      />
    </>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import TableActionsDropdown from '../../components/ui/TableActionsDropdown'
import StatusBadge from '../../components/ui/StatusBadge'
import ConfirmOrderModal from '../../components/ui/ConfirmOrderModal'
import FeedbackOrderModal from '../../components/ui/FeedbackOrderModal'
import FulfillOrderModal from '../../components/ui/FulfillOrderModal'
import PaidOrderModal from '../../components/ui/PaidOrderModal'
import Spinner, { LoadingBlock } from '../../components/ui/Spinner'
import TableEmptyState from '../../components/ui/TableEmptyState'
import FilterChips from '../../components/ui/FilterChips'
import Alert from '../../components/ui/Alert'
import ThemeCheckbox from '../../components/ui/ThemeCheckbox'
import useQueryFilters from '../../hooks/useQueryFilters'
import orderService from '../../services/orderService'
import userService from '../../services/userService'
import { ROUTES } from '../../constants/routes'
import {
  canManageOrders,
  ORDER_STATUSES,
  ORDER_SHIPMENT_METHODS,
  ORDER_PAYMENT_METHODS,
  ORDER_FEEDBACK_STATUSES,
  SHOPIFY_LINK_FILTERS,
} from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors } from '../../utils/userFormValidation'
import {
  actionButtonClass,
  actionLabel,
  canDeleteOrder,
  formatOrderDate,
  formatOrderMoney,
  formatShopifyOrderDate,
  orderDisplayName,
  orderStatusIcon,
  isClosedOrder,
  ordersShareSameShipment,
  ordersShareSameStatus,
  primaryForwardTransition,
  quickActionLabel,
  sharedAllowedTransitions,
} from '../../utils/orderUi'

const SEARCH_DEBOUNCE_MS = 350
const VALID_STATUS = new Set(ORDER_STATUSES.map((s) => s.value))
const VALID_SHIPMENT = new Set(ORDER_SHIPMENT_METHODS.map((s) => s.value))
const VALID_PAYMENT = new Set(ORDER_PAYMENT_METHODS.map((s) => s.value))
const VALID_FEEDBACK = new Set(ORDER_FEEDBACK_STATUSES.map((s) => s.value))
const VALID_LINKED = new Set(SHOPIFY_LINK_FILTERS.map((s) => s.value))
const TABLE_COLSPAN = 9
const TABLE_COLSPAN_MANAGER = 10

export default function OrdersIndexPage() {
  const { user } = useAuth()
  const confirm = useConfirm()
  const toast = useToast()
  const manager = canManageOrders(user)
  const { filters, searchInput, setSearchInput, setFilters, clearFilters } = useQueryFilters({
    debounceMs: SEARCH_DEBOUNCE_MS,
    extraKeys: [
      'status',
      'shipment_method',
      'payment_method',
      'feedback_status',
      'driver_user_id',
      'linked_to_shopify',
      'is_paid',
    ],
  })

  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [drivers, setDrivers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [transitioningId, setTransitioningId] = useState(null)
  const [bulkBusy, setBulkBusy] = useState(false)
  const [bulkMode, setBulkMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [fulfillOpen, setFulfillOpen] = useState(false)
  const [paidOpen, setPaidOpen] = useState(false)
  const [feedbackOpen, setFeedbackOpen] = useState(false)
  const [activeOrder, setActiveOrder] = useState(null)
  const [savingFeedback, setSavingFeedback] = useState(false)
  const filterRef = useRef(null)
  const requestIdRef = useRef(0)

  const status = VALID_STATUS.has(filters.status) ? filters.status : ''
  const shipmentMethod = VALID_SHIPMENT.has(filters.shipment_method) ? filters.shipment_method : ''
  const paymentMethod = VALID_PAYMENT.has(filters.payment_method) ? filters.payment_method : ''
  const feedbackStatus = VALID_FEEDBACK.has(filters.feedback_status) ? filters.feedback_status : ''
  const linkedToShopify = VALID_LINKED.has(filters.linked_to_shopify) ? filters.linked_to_shopify : ''
  const isPaidFilter =
    filters.is_paid === 'true' || filters.is_paid === 'false' ? filters.is_paid : ''
  const driverUserId = filters.driver_user_id || ''
  const listFilters = {
    search: filters.search,
    status,
    shipment_method: shipmentMethod,
    payment_method: paymentMethod,
    feedback_status: feedbackStatus,
    driver_user_id: driverUserId,
    linked_to_shopify: linkedToShopify,
    is_paid: isPaidFilter,
    page: filters.page,
  }

  const loadItems = async (nextFilters = listFilters) => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError('')

    try {
      const response = await orderService.list({
        search: nextFilters.search || undefined,
        status: nextFilters.status || undefined,
        shipment_method: nextFilters.shipment_method || undefined,
        payment_method: nextFilters.payment_method || undefined,
        feedback_status: nextFilters.feedback_status || undefined,
        driver_user_id: nextFilters.driver_user_id || undefined,
        linked_to_shopify: nextFilters.linked_to_shopify || undefined,
        is_paid: nextFilters.is_paid || undefined,
        page: nextFilters.page,
      })

      if (requestId !== requestIdRef.current) return
      setItems(response.data || [])
      setMeta(response.meta || null)
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setError(err.response?.data?.message || 'Failed to load orders.')
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }

  useEffect(() => {
    loadItems(listFilters)
    setSelectedIds(new Set())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    listFilters.search,
    listFilters.status,
    listFilters.shipment_method,
    listFilters.payment_method,
    listFilters.feedback_status,
    listFilters.driver_user_id,
    listFilters.linked_to_shopify,
    listFilters.is_paid,
    listFilters.page,
  ])

  useEffect(() => {
    if (!manager) return
    let active = true
    userService
      .list({ role: 'driver', per_page: 100 })
      .then((response) => {
        if (active) setDrivers(response.data || [])
      })
      .catch(() => {
        if (active) setDrivers([])
      })
    return () => {
      active = false
    }
  }, [manager])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setFilterOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const patchOrderInList = (updated) => {
    setItems((prev) => prev.map((row) => (row.id === updated.id ? updated : row)))
  }

  const patchOrdersInList = (updatedList = []) => {
    const byId = new Map(updatedList.map((row) => [row.id, row]))
    setItems((prev) => prev.map((row) => byId.get(row.id) || row))
  }

  const clearSelection = () => setSelectedIds(new Set())

  const selectedOrders = items.filter((item) => selectedIds.has(item.id))
  const pageIds = items.map((item) => item.id)
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id))
  const somePageSelected = pageIds.some((id) => selectedIds.has(id))
  const sameStatusSelected = ordersShareSameStatus(selectedOrders)
  const bulkTransitions = sameStatusSelected
    ? sharedAllowedTransitions(selectedOrders).filter(
        (next) => next.value !== 'paid' || ordersShareSameShipment(selectedOrders),
      )
    : []
  const tableColSpan = manager ? TABLE_COLSPAN_MANAGER : TABLE_COLSPAN
  const anyBusy = bulkBusy || Boolean(transitioningId)

  const toggleSelectAll = () => {
    if (allPageSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev)
        pageIds.forEach((id) => next.delete(id))
        return next
      })
      return
    }
    setSelectedIds((prev) => {
      const next = new Set(prev)
      pageIds.forEach((id) => next.add(id))
      return next
    })
  }

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const runTransition = async (order, statusValue, extra = {}) => {
    setTransitioningId(order.id)
    try {
      const response = await orderService.transitionStatus(order.id, {
        status: statusValue,
        ...extra,
      })
      patchOrderInList(response.data)
      setConfirmOpen(false)
      setFulfillOpen(false)
      setPaidOpen(false)
      setActiveOrder(null)
      setBulkMode(false)
      toast.fromResponse(response, { fallback: 'Order updated.' })
    } catch (err) {
      const fieldErrors = getFieldErrors(err)
      const first = Object.values(fieldErrors)[0]
      toast.fromError(err, first || 'Failed to update order.')
    } finally {
      setTransitioningId(null)
    }
  }

  const runBulkTransition = async (statusValue, extra = {}) => {
    const ids = [...selectedIds]
    if (!ids.length) return

    setBulkBusy(true)
    try {
      const response = await orderService.bulkTransitionStatus({
        order_ids: ids,
        status: statusValue,
        ...extra,
      })
      patchOrdersInList(response.data || [])
      setConfirmOpen(false)
      setFulfillOpen(false)
      setPaidOpen(false)
      setActiveOrder(null)
      setBulkMode(false)
      clearSelection()
      toast.fromResponse(response, { fallback: 'Orders updated.' })
      await loadItems(listFilters)
    } catch (err) {
      const fieldErrors = getFieldErrors(err)
      const first = Object.values(fieldErrors)[0]
      toast.fromError(err, first || 'Failed to update orders.')
    } finally {
      setBulkBusy(false)
    }
  }

  const handleStatusAction = (order, next) => {
    setBulkMode(false)
    if (next.value === 'confirmed') {
      setActiveOrder(order)
      setFulfillOpen(false)
      setPaidOpen(false)
      setConfirmOpen(true)
      return
    }
    if (next.value === 'fulfilled') {
      setActiveOrder(order)
      setConfirmOpen(false)
      setPaidOpen(false)
      setFulfillOpen(true)
      return
    }
    if (next.value === 'paid') {
      setActiveOrder(order)
      setConfirmOpen(false)
      setFulfillOpen(false)
      setPaidOpen(true)
      return
    }
    runTransition(order, next.value)
  }

  const handleBulkStatusAction = async (next) => {
    if (!sameStatusSelected || !selectedOrders.length) return

    if (next.value === 'paid' && !ordersShareSameShipment(selectedOrders)) {
      toast.fromError(
        { message: 'Selected orders must share the same shipment method to mark as paid.' },
        'Selected orders must share the same shipment method to mark as paid.',
      )
      return
    }

    const seed = selectedOrders[0]
    const count = selectedIds.size
    const label = actionLabel(next.value, next.label)
    const destructive =
      next.value === 'cancelled_on_confirmation' || next.value === 'cancelled_in_delivery'

    // Confirm / Fulfill / Paid collect required fields — those modals are the confirmation.
    if (next.value === 'confirmed') {
      setBulkMode(true)
      setActiveOrder(seed)
      setFulfillOpen(false)
      setPaidOpen(false)
      setConfirmOpen(true)
      return
    }
    if (next.value === 'fulfilled') {
      setBulkMode(true)
      setActiveOrder(seed)
      setConfirmOpen(false)
      setPaidOpen(false)
      setFulfillOpen(true)
      return
    }
    if (next.value === 'paid') {
      setBulkMode(true)
      setActiveOrder(seed)
      setConfirmOpen(false)
      setFulfillOpen(false)
      setPaidOpen(true)
      return
    }

    try {
      await confirm({
        title: `Bulk ${label}`,
        message: `Apply “${label}” to ${count} selected order${count === 1 ? '' : 's'}?`,
        confirmText: label,
        cancelText: 'Cancel',
        variant: destructive ? 'danger' : 'dark',
        onConfirm: async () => {
          const ids = [...selectedIds]
          if (!ids.length) return

          setBulkBusy(true)
          try {
            const response = await orderService.bulkTransitionStatus({
              order_ids: ids,
              status: next.value,
            })
            patchOrdersInList(response.data || [])
            clearSelection()
            toast.fromResponse(response, { fallback: 'Orders updated.' })
            await loadItems(listFilters)
          } catch (err) {
            const fieldErrors = getFieldErrors(err)
            const first = Object.values(fieldErrors)[0]
            toast.fromError(err, first || 'Failed to update orders.')
            throw err
          } finally {
            setBulkBusy(false)
          }
        },
      })
    } catch {
      // Error already toasted; cancel resolves false without throwing.
    }
  }

  const submitConfirm = async (payload) => {
    if (bulkMode) {
      await runBulkTransition('confirmed', payload)
      return
    }
    if (!activeOrder) return
    await runTransition(activeOrder, 'confirmed', payload)
  }

  const submitFulfill = async (payload) => {
    if (bulkMode) {
      await runBulkTransition('fulfilled', payload)
      return
    }
    if (!activeOrder) return
    await runTransition(activeOrder, 'fulfilled', payload)
  }

  const submitPaid = async (payload) => {
    if (bulkMode) {
      await runBulkTransition('paid', payload)
      return
    }
    if (!activeOrder) return
    await runTransition(activeOrder, 'paid', payload)
  }

  const submitFeedback = async (payload) => {
    if (!activeOrder) return
    setSavingFeedback(true)
    try {
      const response = await orderService.updateFeedback(activeOrder.id, payload)
      patchOrderInList(response.data)
      setFeedbackOpen(false)
      setActiveOrder(null)
      toast.fromResponse(response, { fallback: 'Feedback saved.' })
    } catch (err) {
      const fieldErrors = getFieldErrors(err)
      const first = Object.values(fieldErrors)[0]
      toast.fromError(err, first || 'Failed to save feedback.')
    } finally {
      setSavingFeedback(false)
    }
  }

  const handleDelete = async (item) => {
    try {
      await confirm({
        title: 'Delete Order',
        message: `Delete order ${orderDisplayName(item)}? This cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          const response = await orderService.remove(item.id)
          await loadItems(listFilters)
          toast.fromResponse(response, { fallback: 'Order deleted successfully.' })
        },
      })
    } catch (err) {
      toast.fromError(err, 'Failed to delete order.')
    }
  }

  const buildRowActions = (item) => {
    const busy = transitioningId === item.id
    const transitions = item.allowed_status_transitions || []
    const actions = [
      {
        key: 'view',
        label: 'View',
        icon: 'heroicons-outline:eye',
        to: ROUTES.ORDER_SHOW(item.id),
      },
    ]

    if (manager) {
      transitions.forEach((next) => {
        actions.push({
          key: `status-${next.value}`,
          label: actionLabel(next.value, next.label),
          icon: orderStatusIcon(next.value),
          danger:
            next.value === 'cancelled_on_confirmation' ||
            next.value === 'cancelled_in_delivery',
          onClick: () => {
            if (!busy) handleStatusAction(item, next)
          },
        })
      })

      if (isClosedOrder(item)) {
        actions.push({
          key: 'feedback',
          label: item.feedback_status ? 'Edit feedback' : 'Set feedback',
          icon: 'heroicons-outline:chat-bubble-left-right',
          onClick: () => {
            setActiveOrder(item)
            setConfirmOpen(false)
            setFulfillOpen(false)
            setPaidOpen(false)
            setFeedbackOpen(true)
          },
        })
      }

      if (canDeleteOrder(item)) {
        actions.push({
          key: 'delete',
          label: 'Delete',
          icon: 'fluent:delete-28-regular',
          danger: true,
          onClick: () => handleDelete(item),
        })
      }
    }

    return actions
  }

  const activeFilterCount = [
    listFilters.status,
    listFilters.shipment_method,
    listFilters.payment_method,
    listFilters.is_paid,
    listFilters.feedback_status,
    listFilters.driver_user_id,
    listFilters.linked_to_shopify,
  ].filter(Boolean).length

  const hasActiveQuery = Boolean(
    listFilters.search ||
      listFilters.status ||
      listFilters.shipment_method ||
      listFilters.payment_method ||
      listFilters.is_paid ||
      listFilters.feedback_status ||
      listFilters.driver_user_id ||
      listFilters.linked_to_shopify,
  )
  const hasRows = items.length > 0

  const driverLabel = (id) => drivers.find((d) => String(d.id) === String(id))?.name

  const activeFilterChips = [
    listFilters.status
      ? {
          key: 'status',
          label: 'Status',
          value: ORDER_STATUSES.find((s) => s.value === listFilters.status)?.label,
          onRemove: () => setFilters({ status: '', page: 1 }),
        }
      : null,
    listFilters.shipment_method
      ? {
          key: 'shipment_method',
          label: 'Shipment',
          value: ORDER_SHIPMENT_METHODS.find((s) => s.value === listFilters.shipment_method)?.label,
          onRemove: () => setFilters({ shipment_method: '', page: 1 }),
        }
      : null,
    listFilters.payment_method
      ? {
          key: 'payment_method',
          label: 'Payment',
          value: ORDER_PAYMENT_METHODS.find((s) => s.value === listFilters.payment_method)?.label,
          onRemove: () => setFilters({ payment_method: '', page: 1 }),
        }
      : null,
    listFilters.is_paid
      ? {
          key: 'is_paid',
          label: 'Paid',
          value: listFilters.is_paid === 'true' ? 'Paid' : 'Unpaid',
          onRemove: () => setFilters({ is_paid: '', page: 1 }),
        }
      : null,
    listFilters.feedback_status
      ? {
          key: 'feedback_status',
          label: 'Feedback',
          value: ORDER_FEEDBACK_STATUSES.find((s) => s.value === listFilters.feedback_status)?.label,
          onRemove: () => setFilters({ feedback_status: '', page: 1 }),
        }
      : null,
    listFilters.driver_user_id
      ? {
          key: 'driver_user_id',
          label: 'Driver',
          value: driverLabel(listFilters.driver_user_id) || `#${listFilters.driver_user_id}`,
          onRemove: () => setFilters({ driver_user_id: '', page: 1 }),
        }
      : null,
    listFilters.linked_to_shopify
      ? {
          key: 'linked_to_shopify',
          label: 'Shopify',
          value: SHOPIFY_LINK_FILTERS.find((s) => s.value === listFilters.linked_to_shopify)?.label,
          onRemove: () => setFilters({ linked_to_shopify: '', page: 1 }),
        }
      : null,
  ].filter(Boolean)

  const clearAllFilters = () => {
    setFilters({
      status: '',
      shipment_method: '',
      payment_method: '',
      is_paid: '',
      feedback_status: '',
      driver_user_id: '',
      linked_to_shopify: '',
      page: 1,
    })
    setFilterOpen(false)
  }

  return (
    <>
      <div className="users-page-toolbar">
        <Breadcrumb items={[{ label: 'Orders' }]} className="users-page-breadcrumb" />
        <div className="users-page-toolbar-actions">
          <div className="relative" ref={filterRef}>
            <button
              type="button"
              className="btn btn-dark btn-sm inline-flex items-center gap-2"
              onClick={() => setFilterOpen((prev) => !prev)}
            >
              <Icon icon="heroicons-outline:filter" />
              Filter
              {activeFilterCount > 0 && (
                <span className="users-filter-badge">{activeFilterCount}</span>
              )}
              <Icon icon="heroicons-outline:chevron-down" />
            </button>
            {filterOpen && (
              <div className="users-filter-panel">
                <div className="fromGroup mb-3">
                  <label className="block capitalize form-label">Status</label>
                  <select
                    className="form-control py-2"
                    value={listFilters.status}
                    onChange={(e) => setFilters({ status: e.target.value, page: 1 })}
                  >
                    <option value="">All</option>
                    {ORDER_STATUSES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="fromGroup mb-3">
                  <label className="block capitalize form-label">Shipment</label>
                  <select
                    className="form-control py-2"
                    value={listFilters.shipment_method}
                    onChange={(e) => setFilters({ shipment_method: e.target.value, page: 1 })}
                  >
                    <option value="">All</option>
                    {ORDER_SHIPMENT_METHODS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="fromGroup mb-3">
                  <label className="block capitalize form-label">Payment</label>
                  <select
                    className="form-control py-2"
                    value={listFilters.payment_method}
                    onChange={(e) => setFilters({ payment_method: e.target.value, page: 1 })}
                  >
                    <option value="">All</option>
                    {ORDER_PAYMENT_METHODS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="fromGroup mb-3">
                  <label className="block capitalize form-label">Paid status</label>
                  <select
                    className="form-control py-2"
                    value={listFilters.is_paid}
                    onChange={(e) => setFilters({ is_paid: e.target.value, page: 1 })}
                  >
                    <option value="">All</option>
                    <option value="true">Paid</option>
                    <option value="false">Unpaid</option>
                  </select>
                </div>
                {manager && (
                  <div className="fromGroup mb-3">
                    <label className="block capitalize form-label">Driver</label>
                    <select
                      className="form-control py-2"
                      value={listFilters.driver_user_id}
                      onChange={(e) => setFilters({ driver_user_id: e.target.value, page: 1 })}
                    >
                      <option value="">All</option>
                      {drivers.map((driver) => (
                        <option key={driver.id} value={driver.id}>
                          {driver.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="fromGroup mb-3">
                  <label className="block capitalize form-label">Feedback</label>
                  <select
                    className="form-control py-2"
                    value={listFilters.feedback_status}
                    onChange={(e) => setFilters({ feedback_status: e.target.value, page: 1 })}
                  >
                    <option value="">All</option>
                    {ORDER_FEEDBACK_STATUSES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="fromGroup mb-3">
                  <label className="block capitalize form-label">Shopify</label>
                  <select
                    className="form-control py-2"
                    value={listFilters.linked_to_shopify}
                    onChange={(e) => setFilters({ linked_to_shopify: e.target.value, page: 1 })}
                  >
                    <option value="">All</option>
                    {SHOPIFY_LINK_FILTERS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm w-full"
                  onClick={clearAllFilters}
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>
          <Link
            to={ROUTES.ORDER_DAILY_ASSIGNMENTS}
            className="btn btn-outline-dark btn-sm inline-flex items-center gap-2"
          >
            <Icon icon="heroicons-outline:truck" />
            Daily Assignments
          </Link>
          {manager && (
            <Link
              to={ROUTES.ORDER_CREATE}
              className="btn btn-dark btn-sm inline-flex items-center gap-2"
            >
              <Icon icon="heroicons-outline:plus" />
              Add Order
            </Link>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-body px-6 pb-6 pt-6">
          <form
            className="mb-4"
            onSubmit={(event) => {
              event.preventDefault()
              setFilters({ search: searchInput, page: 1 }, { replace: true })
            }}
          >
            <div className="users-search-wrap">
              <input
                type="text"
                className="form-control py-2 w-full"
                placeholder="Search order #, customer, tracking…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
              {loading && (
                <span className="users-search-spinner">
                  <Spinner size="sm" label="Searching" />
                </span>
              )}
            </div>
          </form>

          <FilterChips items={activeFilterChips} />

          {error && (
            <Alert variant="danger" className="mb-4" onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          <div className="table-h-scroll -mx-6">
            <table
              className={`min-w-full divide-y divide-slate-100 dark:divide-slate-700 table-has-sticky-cols${
                manager ? ' table-has-sticky-cols--with-check' : ''
              }`}
            >
              <thead className="bg-slate-200 dark:bg-slate-700">
                <tr>
                  {manager ? (
                    <th className="table-th w-10 table-sticky-col table-sticky-check">
                      <ThemeCheckbox
                        checked={allPageSelected}
                        indeterminate={somePageSelected && !allPageSelected}
                        onChange={toggleSelectAll}
                        disabled={!hasRows || anyBusy}
                        aria-label="Select all orders on this page"
                      />
                    </th>
                  ) : null}
                  <th className="table-th table-sticky-col table-sticky-order">Order</th>
                  <th className="table-th table-sticky-col table-sticky-customer">Customer</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Delivery</th>
                  <th className="table-th">Shipment</th>
                  <th className="table-th">Payment</th>
                  <th className="table-th">Items</th>
                  <th className="table-th">Total</th>
                  <th className="table-th">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700">
                {loading && !hasRows && (
                  <tr>
                    <td className="table-td table-empty-cell" colSpan={tableColSpan}>
                      <LoadingBlock label="Loading orders..." />
                    </td>
                  </tr>
                )}
                {!hasRows && !loading && (
                  <tr>
                    <td className="table-td table-empty-cell" colSpan={tableColSpan}>
                      {hasActiveQuery ? (
                        <TableEmptyState
                          title="No Orders With The Applied Filters"
                          description="Try changing filters or search."
                          actionLabel="View All Orders"
                          onAction={() => {
                            clearFilters()
                            setFilterOpen(false)
                          }}
                        />
                      ) : (
                        <TableEmptyState
                          icon="heroicons-outline:clipboard-document-list"
                          title="No Orders Found"
                          description="There are no orders yet."
                          actionLabel={manager ? 'Add Order' : undefined}
                          actionTo={manager ? ROUTES.ORDER_CREATE : undefined}
                        />
                      )}
                    </td>
                  </tr>
                )}
                {hasRows &&
                  items.map((item) => {
                    const busy = transitioningId === item.id
                    const forward = manager
                      ? primaryForwardTransition(item.allowed_status_transitions)
                      : null
                    const customer = item.customer_snapshot || {}
                    const checked = selectedIds.has(item.id)

                    return (
                      <tr key={item.id} className="even:bg-slate-50 dark:even:bg-slate-700">
                        {manager ? (
                          <td className="table-td table-sticky-col table-sticky-check">
                            <ThemeCheckbox
                              checked={checked}
                              onChange={() => toggleSelectOne(item.id)}
                              disabled={anyBusy}
                              aria-label={`Select order ${orderDisplayName(item)}`}
                            />
                          </td>
                        ) : null}
                        <td className="table-td table-sticky-col table-sticky-order">
                          <Link
                            to={ROUTES.ORDER_SHOW(item.id)}
                            className="text-lg font-semibold text-slate-900 dark:text-white hover:underline"
                          >
                            {orderDisplayName(item)}
                          </Link>
                          {item.shopify_ordered_at ? (
                            <div className="text-xs text-slate-500 mt-1">
                              {formatShopifyOrderDate(item.shopify_ordered_at, { includeTime: false })}
                            </div>
                          ) : null}
                        </td>
                        <td className="table-td table-sticky-col table-sticky-customer">
                          <div className="font-medium text-slate-900 dark:text-white">
                            {customer.display_name || '—'}
                          </div>
                          {customer.phone ? (
                            <div className="text-xs text-slate-500 mt-1">{customer.phone}</div>
                          ) : null}
                        </td>
                        <td className="table-td">
                          <StatusBadge
                            type="order_status"
                            value={item.status}
                            label={item.status_label || item.status}
                          />
                        </td>
                        <td className="table-td whitespace-nowrap">
                          {formatOrderDate(item.delivery_date)}
                        </td>
                        <td className="table-td">
                          <StatusBadge
                            type="shipment"
                            value={item.shipment_method}
                            label={item.shipment_method_label || item.shipment_method}
                          />
                          {item.shipment_method === 'in_house' && item.driver?.name ? (
                            <div className="text-xs text-slate-500 mt-1">{item.driver.name}</div>
                          ) : null}
                          {item.shipment_method === 'bosta' &&
                          (item.bosta_tracking_number || item.bosta_delivery_id) ? (
                            <div className="text-xs text-slate-500 mt-1">
                              {item.bosta_tracking_number || item.bosta_delivery_id}
                            </div>
                          ) : null}
                        </td>
                        <td className="table-td">
                          <div className="flex flex-wrap items-center">
                            {item.payment_method ? (
                              <StatusBadge
                                type="payment"
                                value={item.payment_method}
                                label={item.payment_method_label || item.payment_method}
                              />
                            ) : null}
                            <StatusBadge
                              type="boolean"
                              value={item.is_paid}
                              label={item.is_paid ? 'Paid' : 'Unpaid'}
                              className={item.payment_method ? 'ml-2' : ''}
                            />
                          </div>
                        </td>
                        <td className="table-td">{item.items_count ?? '—'}</td>
                        <td className="table-td whitespace-nowrap">
                          {formatOrderMoney(item.total_price)}
                        </td>
                        <td className="table-td">
                          <div className="flex items-center gap-2 justify-end">
                            {forward ? (
                              <button
                                type="button"
                                className={`${actionButtonClass(forward.value)} btn-with-icon`}
                                disabled={busy || anyBusy}
                                onClick={() => handleStatusAction(item, forward)}
                              >
                                {busy ? (
                                  '…'
                                ) : (
                                  <>
                                    <Icon
                                      icon={orderStatusIcon(forward.value)}
                                      className="text-base"
                                      aria-hidden="true"
                                    />
                                    {quickActionLabel(forward.value, forward.label)}
                                  </>
                                )}
                              </button>
                            ) : null}
                            <TableActionsDropdown items={buildRowActions(item)} />
                          </div>
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>

          {meta && meta.last_page > 1 && (
            <div className="flex items-center justify-between mt-6">
              <div className="text-sm text-slate-500">
                Page {meta.current_page} of {meta.last_page}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm"
                  disabled={loading || meta.current_page <= 1}
                  onClick={() => setFilters({ page: Math.max(1, listFilters.page - 1) })}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm"
                  disabled={loading || meta.current_page >= meta.last_page}
                  onClick={() => setFilters({ page: listFilters.page + 1 })}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {manager && selectedIds.size > 0 ? (
        <div className="orders-bulk-bar" role="toolbar" aria-label="Bulk order actions">
          <div className="orders-bulk-bar-meta">
            <span className="orders-bulk-bar-count" aria-hidden="true">
              {selectedIds.size}
            </span>
            <span className="orders-bulk-bar-label">
              {selectedIds.size === 1 ? 'order selected' : 'orders selected'}
            </span>
            {!sameStatusSelected ? (
              <span className="orders-bulk-bar-hint">· Same status required</span>
            ) : null}
          </div>
          <div className="orders-bulk-bar-divider" aria-hidden="true" />
          <div className="orders-bulk-bar-actions">
            {sameStatusSelected
              ? bulkTransitions.map((next) => (
                  <button
                    key={next.value}
                    type="button"
                    className={`${actionButtonClass(next.value)} btn-with-icon`}
                    disabled={anyBusy}
                    onClick={() => handleBulkStatusAction(next)}
                  >
                    <Icon
                      icon={orderStatusIcon(next.value)}
                      className="text-base"
                      aria-hidden="true"
                    />
                    {actionLabel(next.value, next.label)}
                  </button>
                ))
              : null}
            <button
              type="button"
              className="btn btn-outline-dark btn-sm btn-with-icon"
              disabled={anyBusy}
              onClick={clearSelection}
              aria-label="Clear selection"
            >
              <Icon icon="heroicons-outline:x-mark" className="text-base" />
              Clear
            </button>
          </div>
        </div>
      ) : null}

      <ConfirmOrderModal
        open={confirmOpen}
        order={bulkMode ? null : activeOrder}
        title={bulkMode ? `Confirm ${selectedIds.size} orders` : 'Confirm order'}
        message={
          bulkMode
            ? 'Set delivery details to apply when confirming all selected orders.'
            : 'Set delivery details before confirming this order.'
        }
        confirmText={bulkMode ? `Confirm ${selectedIds.size}` : 'Confirm'}
        loading={bulkMode ? bulkBusy : Boolean(activeOrder && transitioningId === activeOrder.id)}
        onSubmit={submitConfirm}
        onCancel={() => {
          setConfirmOpen(false)
          setActiveOrder(null)
          setBulkMode(false)
        }}
      />

      <FulfillOrderModal
        open={fulfillOpen}
        order={activeOrder}
        loading={bulkMode ? bulkBusy : Boolean(activeOrder && transitioningId === activeOrder.id)}
        onCancel={() => {
          setFulfillOpen(false)
          setActiveOrder(null)
          setBulkMode(false)
        }}
        onSubmit={submitFulfill}
      />

      <PaidOrderModal
        open={paidOpen}
        order={activeOrder}
        loading={bulkMode ? bulkBusy : Boolean(activeOrder && transitioningId === activeOrder.id)}
        onCancel={() => {
          setPaidOpen(false)
          setActiveOrder(null)
          setBulkMode(false)
        }}
        onSubmit={submitPaid}
      />

      <FeedbackOrderModal
        open={feedbackOpen}
        order={activeOrder}
        loading={savingFeedback}
        onCancel={() => {
          setFeedbackOpen(false)
          setActiveOrder(null)
        }}
        onSubmit={submitFeedback}
      />
    </>
  )
}

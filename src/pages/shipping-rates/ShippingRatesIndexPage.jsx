import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import BulkActionBar from '../../components/ui/BulkActionBar'
import TableActionsDropdown from '../../components/ui/TableActionsDropdown'
import ThemeCheckbox from '../../components/ui/ThemeCheckbox'
import Spinner, { LoadingBlock } from '../../components/ui/Spinner'
import TableEmptyState from '../../components/ui/TableEmptyState'
import FilterChips from '../../components/ui/FilterChips'
import Alert from '../../components/ui/Alert'
import useQueryFilters from '../../hooks/useQueryFilters'
import useRowSelection from '../../hooks/useRowSelection'
import shippingRateService from '../../services/shippingRateService'
import { ROUTES } from '../../constants/routes'
import { ACTIVE_FILTER_OPTIONS, canManageCatalog } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useToast } from '../../contexts/ToastContext'
import { formatOrderMoney } from '../../utils/orderUi'

const SEARCH_DEBOUNCE_MS = 350
const VALID_ACTIVE = new Set(ACTIVE_FILTER_OPTIONS.map((option) => option.value))

function formatDeliveryDays(rate) {
  const { estimated_days_min: min, estimated_days_max: max } = rate
  if (min == null && max == null) return '—'
  if (min != null && max != null && min !== max) return `${min}–${max} days`

  return `${min ?? max} ${(min ?? max) === 1 ? 'day' : 'days'}`
}

export default function ShippingRatesIndexPage() {
  const { user } = useAuth()
  const confirm = useConfirm()
  const toast = useToast()
  const { filters, searchInput, setSearchInput, setFilters, clearFilters } = useQueryFilters({
    debounceMs: SEARCH_DEBOUNCE_MS,
    extraKeys: ['is_active'],
  })

  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [bulkBusy, setBulkBusy] = useState(false)
  const filterRef = useRef(null)
  const requestIdRef = useRef(0)
  const manager = canManageCatalog(user)

  const isActive = VALID_ACTIVE.has(filters.is_active) ? filters.is_active : ''
  const listFilters = {
    search: filters.search,
    is_active: isActive,
    page: filters.page,
  }

  const loadItems = async (nextFilters = listFilters) => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError('')

    try {
      const response = await shippingRateService.list({
        search: nextFilters.search || undefined,
        is_active: nextFilters.is_active || undefined,
        page: nextFilters.page,
      })

      if (requestId !== requestIdRef.current) return

      setItems(response.data || [])
      setMeta(response.meta || null)
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setError(err.response?.data?.message || 'Failed to load shipping rates.')
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }

  useEffect(() => {
    loadItems(listFilters)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listFilters.search, listFilters.is_active, listFilters.page])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setFilterOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const {
    selectedCount,
    allPageSelected,
    somePageSelected,
    toggleOne,
    toggleAll,
    clearSelection,
    isSelected,
    selectedList,
  } = useRowSelection(items, {
    resetKey: `${listFilters.search}|${listFilters.is_active}|${listFilters.page}`,
  })

  const handleDelete = async (item) => {
    try {
      await confirm({
        title: 'Delete Shipping Rate',
        message: `Delete "${item.name}"? Checkout will stop offering this rate. Existing orders keep their rate snapshot.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          const response = await shippingRateService.remove(item.id)
          await loadItems(listFilters)
          clearSelection()
          toast.fromResponse(response, { fallback: 'Shipping rate deleted successfully.' })
        },
      })
    } catch (err) {
      toast.fromError(err, 'Failed to delete shipping rate.')
    }
  }

  const handleBulkDelete = async () => {
    const count = selectedList.length
    if (!count) return
    try {
      await confirm({
        title: 'Delete shipping rates',
        message: `Delete ${count} selected shipping rate${count === 1 ? '' : 's'}? This cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          setBulkBusy(true)
          try {
            for (const id of selectedList) {
              await shippingRateService.remove(id)
            }
            clearSelection()
            await loadItems(listFilters)
            toast.success(`Deleted ${count} shipping rate${count === 1 ? '' : 's'}.`)
          } finally {
            setBulkBusy(false)
          }
        },
      })
    } catch (err) {
      setBulkBusy(false)
      toast.fromError(err, 'Failed to delete shipping rates.')
    }
  }

  const tableColSpan = manager ? 9 : 8

  const activeFilterCount = [listFilters.is_active].filter(Boolean).length
  const hasActiveQuery = Boolean(listFilters.search || listFilters.is_active)
  const hasRows = items.length > 0
  const activeLabel = ACTIVE_FILTER_OPTIONS.find((o) => o.value === listFilters.is_active)?.label

  const activeFilterChips = [
    listFilters.is_active
      ? {
          key: 'is_active',
          label: 'Availability',
          value: activeLabel || listFilters.is_active,
          onRemove: () => setFilters({ is_active: '', page: 1 }),
        }
      : null,
  ].filter(Boolean)

  const clearAllFilters = () => {
    clearFilters()
    setFilterOpen(false)
  }

  return (
    <>
      <div className="users-page-toolbar">
        <Breadcrumb items={[{ label: 'Shipping Rates' }]} className="users-page-breadcrumb" />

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
                  <label className="block capitalize form-label">Availability</label>
                  <select
                    className="form-control py-2"
                    value={listFilters.is_active}
                    disabled={loading}
                    onChange={(e) => setFilters({ is_active: e.target.value, page: 1 })}
                  >
                    <option value="">All rates</option>
                    {ACTIVE_FILTER_OPTIONS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm w-full"
                  disabled={loading}
                  onClick={() => {
                    setFilters({ is_active: '', page: 1 })
                    setFilterOpen(false)
                  }}
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>

          {canManageCatalog(user) && (
            <Link
              to={ROUTES.SHIPPING_RATE_CREATE}
              className="btn btn-dark btn-sm inline-flex items-center gap-2"
            >
              <Icon icon="heroicons-outline:plus" />
              Add Shipping Rate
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
                placeholder="Search by name or code"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-busy={loading}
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

          <div className="overflow-x-auto -mx-6">
            <div className="inline-block min-w-full align-middle">
              <div className="overflow-visible">
                <table className="admin-data-table min-w-full divide-y divide-slate-100 table-fixed dark:divide-slate-700">
                  <thead className="bg-slate-200 dark:bg-slate-700">
                    <tr>
                      {manager ? (
                        <th className="table-th table-check-col">
                          <ThemeCheckbox
                            checked={allPageSelected}
                            indeterminate={somePageSelected && !allPageSelected}
                            onChange={toggleAll}
                            disabled={!hasRows || bulkBusy}
                            aria-label="Select all shipping rates on this page"
                          />
                        </th>
                      ) : null}
                      <th className="table-th">Name</th>
                      <th className="table-th">Method</th>
                      <th className="table-th">Zones</th>
                      <th className="table-th">Price</th>
                      <th className="table-th">Free Over</th>
                      <th className="table-th">Delivery</th>
                      <th className="table-th">Status</th>
                      <th className="table-th">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700">
                    {loading && !hasRows && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={tableColSpan}>
                          <LoadingBlock label="Loading shipping rates..." />
                        </td>
                      </tr>
                    )}

                    {!hasRows && !loading && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={tableColSpan}>
                          {hasActiveQuery ? (
                            <TableEmptyState
                              title="No Shipping Rates With The Applied Filters"
                              description="Try changing the filters or search terms for this view."
                              actionLabel="View All Shipping Rates"
                              onAction={clearAllFilters}
                            />
                          ) : (
                            <TableEmptyState
                              icon="heroicons-outline:truck"
                              title="No Shipping Rates Found"
                              description="Add a shipping rate so checkout can offer delivery options."
                              actionLabel={canManageCatalog(user) ? 'Add Shipping Rate' : undefined}
                              actionTo={
                                canManageCatalog(user) ? ROUTES.SHIPPING_RATE_CREATE : undefined
                              }
                            />
                          )}
                        </td>
                      </tr>
                    )}

                    {hasRows &&
                      items.map((item) => {
                        const checked = isSelected(item.id)
                        return (
                          <tr
                            key={item.id}
                            className={`even:bg-slate-50 dark:even:bg-slate-700 ${checked ? 'is-selected' : ''}`}
                          >
                            {manager ? (
                              <td className="table-td table-check-col">
                                <ThemeCheckbox
                                  checked={checked}
                                  onChange={() => toggleOne(item.id)}
                                  disabled={bulkBusy}
                                  aria-label={`Select ${item.name}`}
                                />
                              </td>
                            ) : null}
                          <td className="table-td">
                            <Link
                              to={ROUTES.SHIPPING_RATE_EDIT(item.id)}
                              className="table-row-link"
                            >
                              {item.name}
                            </Link>
                            <div className="text-xs text-slate-500">{item.code}</div>
                          </td>
                          <td className="table-td">{item.shipment_method_label || item.shipment_method}</td>
                          <td className="table-td">
                            {item.zone_codes?.length ? item.zone_codes.join(', ') : (
                              <span className="text-slate-500">All zones (fallback)</span>
                            )}
                          </td>
                          <td className="table-td">{formatOrderMoney(item.price)}</td>
                          <td className="table-td">
                            {item.free_shipping_threshold != null
                              ? formatOrderMoney(item.free_shipping_threshold)
                              : '—'}
                          </td>
                          <td className="table-td">{formatDeliveryDays(item)}</td>
                          <td className="table-td">
                            <span
                              className={`badge ${
                                item.is_active ? 'bg-success-500 text-white' : 'bg-danger-500 text-white'
                              }`}
                            >
                              {item.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="table-td">
                            <TableActionsDropdown
                              items={[
                                ...(manager
                                  ? [
                                      {
                                        key: 'edit',
                                        label: 'Edit',
                                        icon: 'clarity:note-edit-line',
                                        to: ROUTES.SHIPPING_RATE_EDIT(item.id),
                                      },
                                      {
                                        key: 'delete',
                                        label: 'Delete',
                                        icon: 'fluent:delete-28-regular',
                                        danger: true,
                                        onClick: () => handleDelete(item),
                                      },
                                    ]
                                  : []),
                              ]}
                            />
                          </td>
                          </tr>
                        )
                      })}
                  </tbody>
                </table>
              </div>
            </div>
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

      {manager ? (
        <BulkActionBar
          count={selectedCount}
          label={selectedCount === 1 ? 'shipping rate selected' : 'shipping rates selected'}
          disabled={bulkBusy}
          onClear={clearSelection}
        >
          <button
            type="button"
            className="btn btn-outline-danger btn-sm btn-with-icon"
            disabled={bulkBusy}
            onClick={handleBulkDelete}
          >
            <Icon icon="fluent:delete-28-regular" className="text-base" />
            Delete
          </button>
        </BulkActionBar>
      ) : null}
    </>
  )
}

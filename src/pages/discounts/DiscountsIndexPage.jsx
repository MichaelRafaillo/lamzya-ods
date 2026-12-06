import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import TableActionsDropdown from '../../components/ui/TableActionsDropdown'
import Spinner, { LoadingBlock } from '../../components/ui/Spinner'
import TableEmptyState from '../../components/ui/TableEmptyState'
import FilterChips from '../../components/ui/FilterChips'
import Alert from '../../components/ui/Alert'
import useQueryFilters from '../../hooks/useQueryFilters'
import discountService from '../../services/discountService'
import { ROUTES } from '../../constants/routes'
import { ACTIVE_FILTER_OPTIONS, canManageCatalog } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useToast } from '../../contexts/ToastContext'
import { formatOrderDateTime, formatOrderMoney } from '../../utils/orderUi'

const SEARCH_DEBOUNCE_MS = 350
const VALID_ACTIVE = new Set(ACTIVE_FILTER_OPTIONS.map((option) => option.value))

function formatValue(discount) {
  if (discount.type === 'percentage') return `${Number(discount.value)}%`

  return formatOrderMoney(discount.value)
}

function formatValidity(discount) {
  if (!discount.starts_at && !discount.ends_at) return 'Always'
  if (discount.starts_at && !discount.ends_at) return `From ${formatOrderDateTime(discount.starts_at)}`
  if (!discount.starts_at && discount.ends_at) return `Until ${formatOrderDateTime(discount.ends_at)}`

  return `${formatOrderDateTime(discount.starts_at)} – ${formatOrderDateTime(discount.ends_at)}`
}

export default function DiscountsIndexPage() {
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
  const filterRef = useRef(null)
  const requestIdRef = useRef(0)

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
      const response = await discountService.list({
        search: nextFilters.search || undefined,
        is_active: nextFilters.is_active || undefined,
        page: nextFilters.page,
      })

      if (requestId !== requestIdRef.current) return

      setItems(response.data || [])
      setMeta(response.meta || null)
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setError(err.response?.data?.message || 'Failed to load discounts.')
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

  const handleDelete = async (item) => {
    try {
      await confirm({
        title: 'Delete Discount',
        message: `Delete code "${item.code}"? Customers will no longer be able to apply it. Past orders keep their discount amounts.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          const response = await discountService.remove(item.id)
          await loadItems(listFilters)
          toast.fromResponse(response, { fallback: 'Discount deleted successfully.' })
        },
      })
    } catch (err) {
      toast.fromError(err, 'Failed to delete discount.')
    }
  }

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
        <Breadcrumb items={[{ label: 'Discounts' }]} className="users-page-breadcrumb" />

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
                    <option value="">All discounts</option>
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
              to={ROUTES.DISCOUNT_CREATE}
              className="btn btn-dark btn-sm inline-flex items-center gap-2"
            >
              <Icon icon="heroicons-outline:plus" />
              Add Discount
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
                placeholder="Search by code"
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
                <table className="min-w-full divide-y divide-slate-100 table-fixed dark:divide-slate-700">
                  <thead className="bg-slate-200 dark:bg-slate-700">
                    <tr>
                      <th className="table-th">Code</th>
                      <th className="table-th">Value</th>
                      <th className="table-th">Min Subtotal</th>
                      <th className="table-th">Used</th>
                      <th className="table-th">Valid</th>
                      <th className="table-th">Status</th>
                      <th className="table-th">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700">
                    {loading && !hasRows && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={7}>
                          <LoadingBlock label="Loading discounts..." />
                        </td>
                      </tr>
                    )}

                    {!hasRows && !loading && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={7}>
                          {hasActiveQuery ? (
                            <TableEmptyState
                              title="No Discounts With The Applied Filters"
                              description="Try changing the filters or search terms for this view."
                              actionLabel="View All Discounts"
                              onAction={clearAllFilters}
                            />
                          ) : (
                            <TableEmptyState
                              icon="heroicons-outline:tag"
                              title="No Discounts Found"
                              description="Create a discount code to offer promotions at checkout."
                              actionLabel={canManageCatalog(user) ? 'Add Discount' : undefined}
                              actionTo={canManageCatalog(user) ? ROUTES.DISCOUNT_CREATE : undefined}
                            />
                          )}
                        </td>
                      </tr>
                    )}

                    {hasRows &&
                      items.map((item) => (
                        <tr key={item.id} className="even:bg-slate-50 dark:even:bg-slate-700">
                          <td className="table-td">
                            <span className="font-mono font-medium text-slate-900 dark:text-white">
                              {item.code}
                            </span>
                            <div className="text-xs text-slate-500">{item.type_label}</div>
                          </td>
                          <td className="table-td">
                            {formatValue(item)}
                            {item.type === 'percentage' && item.max_discount_amount != null && (
                              <div className="text-xs text-slate-500">
                                up to {formatOrderMoney(item.max_discount_amount)}
                              </div>
                            )}
                          </td>
                          <td className="table-td">
                            {item.min_subtotal != null ? formatOrderMoney(item.min_subtotal) : '—'}
                          </td>
                          <td className="table-td">
                            {item.used_count}
                            {item.usage_limit ? ` / ${item.usage_limit}` : ''}
                          </td>
                          <td className="table-td text-sm">{formatValidity(item)}</td>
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
                                ...(canManageCatalog(user)
                                  ? [
                                      {
                                        key: 'edit',
                                        label: 'Edit',
                                        icon: 'clarity:note-edit-line',
                                        to: ROUTES.DISCOUNT_EDIT(item.id),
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
                      ))}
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
    </>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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
import discountService from '../../services/discountService'
import { ROUTES } from '../../constants/routes'
import { ACTIVE_FILTER_OPTIONS, canManageCatalog } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useToast } from '../../contexts/ToastContext'
import { formatOrderDateTime, formatOrderMoney } from '../../utils/orderUi'
import DiscountTypeModal from './DiscountTypeModal'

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
  const navigate = useNavigate()
  const { filters, searchInput, setSearchInput, setFilters, clearFilters } = useQueryFilters({
    debounceMs: SEARCH_DEBOUNCE_MS,
    extraKeys: ['is_active'],
  })

  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [typeModalOpen, setTypeModalOpen] = useState(false)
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
        title: 'Delete Discount',
        message: `Delete "${item.title || item.code}"? Customers will no longer be able to apply it. Past orders keep their discount amounts.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          const response = await discountService.remove(item.id)
          await loadItems(listFilters)
          clearSelection()
          toast.fromResponse(response, { fallback: 'Discount deleted successfully.' })
        },
      })
    } catch (err) {
      toast.fromError(err, 'Failed to delete discount.')
    }
  }

  const handleBulkDelete = async () => {
    const count = selectedList.length
    if (!count) return
    try {
      await confirm({
        title: 'Delete discounts',
        message: `Delete ${count} selected discount${count === 1 ? '' : 's'}? This cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          setBulkBusy(true)
          try {
            for (const id of selectedList) {
              await discountService.remove(id)
            }
            clearSelection()
            await loadItems(listFilters)
            toast.success(`Deleted ${count} discount${count === 1 ? '' : 's'}.`)
          } finally {
            setBulkBusy(false)
          }
        },
      })
    } catch (err) {
      setBulkBusy(false)
      toast.fromError(err, 'Failed to delete discounts.')
    }
  }

  const setDiscountActive = async (item, isActive) => {
    try {
      const response = await discountService.update(item.id, { is_active: isActive })
      await loadItems(listFilters)
      clearSelection()
      toast.fromResponse(response, {
        fallback: isActive ? 'Discount activated.' : 'Discount deactivated.',
      })
    } catch (err) {
      toast.fromError(err, isActive ? 'Failed to activate discount.' : 'Failed to deactivate discount.')
    }
  }

  const handleBulkSetActive = async (isActive) => {
    const count = selectedList.length
    if (!count) return

    setBulkBusy(true)
    try {
      for (const id of selectedList) {
        await discountService.update(id, { is_active: isActive })
      }
      clearSelection()
      await loadItems(listFilters)
      toast.success(
        isActive
          ? `Activated ${count} discount${count === 1 ? '' : 's'}.`
          : `Deactivated ${count} discount${count === 1 ? '' : 's'}.`,
      )
    } catch (err) {
      toast.fromError(err, isActive ? 'Failed to activate discounts.' : 'Failed to deactivate discounts.')
    } finally {
      setBulkBusy(false)
    }
  }

  const tableColSpan = manager ? 8 : 7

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
            <button
              type="button"
              className="btn btn-dark btn-sm inline-flex items-center gap-2"
              onClick={() => setTypeModalOpen(true)}
            >
              <Icon icon="heroicons-outline:plus" />
              Discount
            </button>
          )}
        </div>
      </div>

      <DiscountTypeModal
        open={typeModalOpen}
        onClose={() => setTypeModalOpen(false)}
        onSelect={(discountClass) => {
          setTypeModalOpen(false)
          navigate(`${ROUTES.DISCOUNT_CREATE}?class=${discountClass}`)
        }}
      />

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
                placeholder="Search and filter"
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
                            aria-label="Select all discounts on this page"
                          />
                        </th>
                      ) : null}
                      <th className="table-th">Title</th>
                      <th className="table-th">Status</th>
                      <th className="table-th">Method</th>
                      <th className="table-th">Type</th>
                      <th className="table-th">Used</th>
                      <th className="table-th">Valid</th>
                      <th className="table-th">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700">
                    {loading && !hasRows && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={tableColSpan}>
                          <LoadingBlock label="Loading discounts..." />
                        </td>
                      </tr>
                    )}

                    {!hasRows && !loading && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={tableColSpan}>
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
                              onAction={canManageCatalog(user) ? () => setTypeModalOpen(true) : undefined}
                            />
                          )}
                        </td>
                      </tr>
                    )}

                    {hasRows &&
                      items.map((item) => {
                        const checked = isSelected(item.id)
                        const title = item.title || item.code || 'Discount'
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
                                  aria-label={`Select ${title}`}
                                />
                              </td>
                            ) : null}
                            <td className="table-td">
                              <Link to={ROUTES.DISCOUNT_EDIT(item.id)} className="table-row-link">
                                {title}
                              </Link>
                              <div className="text-xs text-slate-500 mt-0.5">
                                {item.summary || formatValue(item)}
                              </div>
                            </td>
                          <td className="table-td">
                            <span
                              className={`badge ${
                                item.status === 'active'
                                  ? 'bg-success-500 text-white'
                                  : item.status === 'expired'
                                    ? 'bg-slate-400 text-white'
                                    : item.is_active
                                      ? 'bg-warning-500 text-white'
                                      : 'bg-danger-500 text-white'
                              }`}
                            >
                              {item.status || (item.is_active ? 'active' : 'disabled')}
                            </span>
                          </td>
                          <td className="table-td">{item.method_label || item.method || '—'}</td>
                          <td className="table-td">{item.class_label || item.type_label || '—'}</td>
                          <td className="table-td">
                            {item.used_count}
                            {item.usage_limit ? ` / ${item.usage_limit}` : ''}
                          </td>
                          <td className="table-td text-sm">{formatValidity(item)}</td>
                          <td className="table-td">
                            <TableActionsDropdown
                              items={[
                                ...(manager
                                  ? [
                                      {
                                        key: 'edit',
                                        label: 'Edit',
                                        icon: 'clarity:note-edit-line',
                                        to: ROUTES.DISCOUNT_EDIT(item.id),
                                      },
                                      item.is_active
                                        ? {
                                            key: 'deactivate',
                                            label: 'Deactivate',
                                            icon: 'heroicons-outline:pause',
                                            onClick: () => setDiscountActive(item, false),
                                          }
                                        : {
                                            key: 'activate',
                                            label: 'Activate',
                                            icon: 'heroicons-outline:play',
                                            onClick: () => setDiscountActive(item, true),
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
          label={selectedCount === 1 ? 'discount selected' : 'discounts selected'}
          disabled={bulkBusy}
          onClear={clearSelection}
        >
          <button
            type="button"
            className="btn btn-outline-dark btn-sm btn-with-icon"
            disabled={bulkBusy}
            onClick={() => handleBulkSetActive(true)}
          >
            <Icon icon="heroicons-outline:play" className="text-base" />
            Activate
          </button>
          <button
            type="button"
            className="btn btn-outline-dark btn-sm btn-with-icon"
            disabled={bulkBusy}
            onClick={() => handleBulkSetActive(false)}
          >
            <Icon icon="heroicons-outline:pause" className="text-base" />
            Deactivate
          </button>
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

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import TableActionsDropdown from '../../components/ui/TableActionsDropdown'
import Spinner, { LoadingBlock } from '../../components/ui/Spinner'
import TableEmptyState from '../../components/ui/TableEmptyState'
import FilterChips from '../../components/ui/FilterChips'
import Alert from '../../components/ui/Alert'
import StatusBadge from '../../components/ui/StatusBadge'
import useQueryFilters from '../../hooks/useQueryFilters'
import customerService from '../../services/customerService'
import { ROUTES } from '../../constants/routes'
import {
  canManageCustomers,
  EMAIL_MARKETING_STATES,
  SHOPIFY_LINK_FILTERS,
} from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useToast } from '../../contexts/ToastContext'

const SEARCH_DEBOUNCE_MS = 350
const VALID_MARKETING = new Set(EMAIL_MARKETING_STATES.map((s) => s.value))
const VALID_LINKED = new Set(SHOPIFY_LINK_FILTERS.map((s) => s.value))

export default function CustomersIndexPage() {
  const { user } = useAuth()
  const confirm = useConfirm()
  const toast = useToast()
  const { filters, searchInput, setSearchInput, setFilters, clearFilters } =
    useQueryFilters({
      debounceMs: SEARCH_DEBOUNCE_MS,
      extraKeys: ['email_marketing_state', 'linked_to_shopify'],
    })

  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const filterRef = useRef(null)
  const requestIdRef = useRef(0)

  const emailMarketingState = VALID_MARKETING.has(filters.email_marketing_state)
    ? filters.email_marketing_state
    : ''
  const linkedToShopify = VALID_LINKED.has(filters.linked_to_shopify)
    ? filters.linked_to_shopify
    : ''
  const listFilters = {
    search: filters.search,
    email_marketing_state: emailMarketingState,
    linked_to_shopify: linkedToShopify,
    page: filters.page,
  }

  const loadItems = async (nextFilters = listFilters) => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError('')

    try {
      const response = await customerService.list({
        search: nextFilters.search || undefined,
        email_marketing_state: nextFilters.email_marketing_state || undefined,
        linked_to_shopify: nextFilters.linked_to_shopify || undefined,
        page: nextFilters.page,
      })

      if (requestId !== requestIdRef.current) return

      setItems(response.data || [])
      setMeta(response.meta || null)
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setError(err.response?.data?.message || 'Failed to load customers.')
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }

  useEffect(() => {
    loadItems(listFilters)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    listFilters.search,
    listFilters.email_marketing_state,
    listFilters.linked_to_shopify,
    listFilters.page,
  ])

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
        title: 'Delete Customer',
        message: `Are you sure you want to delete "${item.display_name}"? This action cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          const response = await customerService.remove(item.id)
          await loadItems(listFilters)
          toast.fromResponse(response, { fallback: 'Customer deleted successfully.' })
        },
      })
    } catch (err) {
      toast.fromError(err, 'Failed to delete customer.')
    }
  }

  const activeFilterCount = [
    listFilters.email_marketing_state,
    listFilters.linked_to_shopify,
  ].filter(Boolean).length
  const hasActiveQuery = Boolean(
    listFilters.search ||
      listFilters.email_marketing_state ||
      listFilters.linked_to_shopify,
  )
  const hasRows = items.length > 0
  const marketingLabel = EMAIL_MARKETING_STATES.find(
    (s) => s.value === listFilters.email_marketing_state,
  )?.label
  const linkedLabel = SHOPIFY_LINK_FILTERS.find(
    (s) => s.value === listFilters.linked_to_shopify,
  )?.label

  const activeFilterChips = [
    listFilters.email_marketing_state
      ? {
          key: 'email_marketing_state',
          label: 'Marketing',
          value: marketingLabel || listFilters.email_marketing_state,
          onRemove: () => setFilters({ email_marketing_state: '', page: 1 }),
        }
      : null,
    listFilters.linked_to_shopify
      ? {
          key: 'linked_to_shopify',
          label: 'Shopify',
          value: linkedLabel || listFilters.linked_to_shopify,
          onRemove: () => setFilters({ linked_to_shopify: '', page: 1 }),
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
        <Breadcrumb items={[{ label: 'Customers' }]} className="users-page-breadcrumb" />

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
                  <label className="block capitalize form-label">Email marketing</label>
                  <select
                    className="form-control py-2"
                    value={listFilters.email_marketing_state}
                    disabled={loading}
                    onChange={(e) =>
                      setFilters({ email_marketing_state: e.target.value, page: 1 })
                    }
                  >
                    <option value="">All states</option>
                    {EMAIL_MARKETING_STATES.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="fromGroup mb-3">
                  <label className="block capitalize form-label">Shopify link</label>
                  <select
                    className="form-control py-2"
                    value={listFilters.linked_to_shopify}
                    disabled={loading}
                    onChange={(e) =>
                      setFilters({ linked_to_shopify: e.target.value, page: 1 })
                    }
                  >
                    <option value="">All customers</option>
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
                  disabled={loading}
                  onClick={() => {
                    setFilters({ email_marketing_state: '', linked_to_shopify: '', page: 1 })
                    setFilterOpen(false)
                  }}
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>

          {canManageCustomers(user) && (
            <Link
              to={ROUTES.CUSTOMER_CREATE}
              className="btn btn-dark btn-sm inline-flex items-center gap-2"
            >
              <Icon icon="heroicons-outline:plus" />
              Add Customer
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
                placeholder="Search name, email, phone, tags"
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
                      <th className="table-th">Customer</th>
                      <th className="table-th">Email</th>
                      <th className="table-th">Phone</th>
                      <th className="table-th">Marketing</th>
                      <th className="table-th">Shopify</th>
                      <th className="table-th">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700">
                    {loading && !hasRows && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={6}>
                          <LoadingBlock label="Loading customers..." />
                        </td>
                      </tr>
                    )}

                    {!hasRows && !loading && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={6}>
                          {hasActiveQuery ? (
                            <TableEmptyState
                              title="No Customers With The Applied Filters"
                              description="Try changing the filters or search terms for this view."
                              actionLabel="View All Customers"
                              onAction={clearAllFilters}
                            />
                          ) : (
                            <TableEmptyState
                              icon="heroicons-outline:user-group"
                              title="No Customers Found"
                              description="There are no customers to display yet."
                              actionLabel={canManageCustomers(user) ? 'Add Customer' : undefined}
                              actionTo={
                                canManageCustomers(user) ? ROUTES.CUSTOMER_CREATE : undefined
                              }
                            />
                          )}
                        </td>
                      </tr>
                    )}

                    {hasRows &&
                      items.map((item) => (
                        <tr key={item.id} className="even:bg-slate-50 dark:even:bg-slate-700">
                          <td className="table-td">
                            <Link
                              to={ROUTES.CUSTOMER_SHOW(item.id)}
                              className="text-slate-900 dark:text-white font-medium hover:underline"
                            >
                              {item.display_name}
                            </Link>
                            {item.tags?.length > 0 && (
                              <div className="text-xs text-slate-500 mt-1">
                                {item.tags.join(', ')}
                              </div>
                            )}
                          </td>
                          <td className="table-td">{item.email || '—'}</td>
                          <td className="table-td">{item.phone || '—'}</td>
                          <td className="table-td">
                            <StatusBadge
                              type="email_marketing"
                              value={item.email_marketing_state}
                              label={
                                item.email_marketing_state_label || item.email_marketing_state
                              }
                            />
                          </td>
                          <td className="table-td">
                            {item.shopify_gid ? (
                              <span className="badge bg-success-500 text-white">
                                Linked
                              </span>
                            ) : (
                              <span className="badge bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-100">
                                Local
                              </span>
                            )}
                          </td>
                          <td className="table-td">
                            <TableActionsDropdown
                              items={[
                                {
                                  key: 'view',
                                  label: 'View',
                                  icon: 'heroicons-outline:eye',
                                  to: ROUTES.CUSTOMER_SHOW(item.id),
                                },
                                ...(canManageCustomers(user)
                                  ? [
                                      {
                                        key: 'edit',
                                        label: 'Edit',
                                        icon: 'clarity:note-edit-line',
                                        to: ROUTES.CUSTOMER_EDIT(item.id),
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

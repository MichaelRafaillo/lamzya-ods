import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import ClickableTableRow from '../../components/ui/ClickableTableRow'
import Spinner, { LoadingBlock } from '../../components/ui/Spinner'
import TableEmptyState from '../../components/ui/TableEmptyState'
import FilterChips from '../../components/ui/FilterChips'
import Alert from '../../components/ui/Alert'
import useQueryFilters from '../../hooks/useQueryFilters'
import inventoryService from '../../services/inventoryService'
import { ROUTES } from '../../constants/routes'
import { canManageInventory } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'

const SEARCH_DEBOUNCE_MS = 350

export default function InventoriesIndexPage() {
  const { user } = useAuth()
  const { filters, searchInput, setSearchInput, setFilters, clearFilters } =
    useQueryFilters({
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

  const isActive =
    filters.is_active === 'true' || filters.is_active === 'false' ? filters.is_active : ''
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
      const response = await inventoryService.list({
        search: nextFilters.search || undefined,
        is_active: nextFilters.is_active === '' ? undefined : nextFilters.is_active,
        page: nextFilters.page,
      })

      if (requestId !== requestIdRef.current) return

      setItems(response.data || [])
      setMeta(response.meta || null)
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setError(err.response?.data?.message || 'Failed to load inventories.')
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

  const activeFilterCount = [listFilters.is_active].filter(Boolean).length
  const hasActiveQuery = Boolean(listFilters.search || listFilters.is_active)
  const hasRows = items.length > 0
  const statusLabel =
    listFilters.is_active === 'true'
      ? 'Active'
      : listFilters.is_active === 'false'
        ? 'Inactive'
        : ''

  const activeFilterChips = [
    listFilters.is_active !== ''
      ? {
          key: 'status',
          label: 'Status',
          value: statusLabel,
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
        <Breadcrumb items={[{ label: 'Inventories' }]} className="users-page-breadcrumb" />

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
                    value={listFilters.is_active}
                    disabled={loading}
                    onChange={(e) => setFilters({ is_active: e.target.value, page: 1 })}
                  >
                    <option value="">All statuses</option>
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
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

          {canManageInventory(user) && (
            <Link
              to={ROUTES.INVENTORY_CREATE}
              className="btn btn-dark btn-sm inline-flex items-center gap-2"
            >
              <Icon icon="heroicons-outline:plus" />
              Add Location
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
                placeholder="Search"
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
                      <th className="table-th">Name</th>
                      <th className="table-th">Code</th>
                      <th className="table-th">Status</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700">
                    {loading && !hasRows && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={3}>
                          <LoadingBlock label="Loading inventories..." />
                        </td>
                      </tr>
                    )}

                    {!hasRows && !loading && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={3}>
                          {hasActiveQuery ? (
                            <TableEmptyState
                              title="No Inventories With The Applied Filters"
                              description="Try changing the filters or search terms for this view."
                              actionLabel="View All Inventories"
                              onAction={clearAllFilters}
                            />
                          ) : (
                            <TableEmptyState
                              icon="heroicons-outline:building-storefront"
                              title="No Inventories Found"
                              description="There are no inventory locations to display yet."
                              actionLabel={canManageInventory(user) ? 'Add Location' : undefined}
                              actionTo={
                                canManageInventory(user) ? ROUTES.INVENTORY_CREATE : undefined
                              }
                            />
                          )}
                        </td>
                      </tr>
                    )}

                    {hasRows &&
                      items.map((item) => (
                        <ClickableTableRow
                          key={item.id}
                          to={ROUTES.INVENTORY_SHOW(item.id)}
                          ariaLabel={`View inventory ${item.name}`}
                          className="even:bg-slate-50 dark:even:bg-slate-700"
                        >
                          <td className="table-td">{item.name}</td>
                          <td className="table-td">{item.code}</td>
                          <td className="table-td">
                            <span
                              className={`badge ${
                                item.is_active
                                  ? 'bg-success-500 text-white'
                                  : 'bg-danger-500 text-white'
                              }`}
                            >
                              {item.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                        </ClickableTableRow>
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

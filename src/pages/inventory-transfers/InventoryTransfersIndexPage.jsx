import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Spinner, { LoadingBlock } from '../../components/ui/Spinner'
import TableEmptyState from '../../components/ui/TableEmptyState'
import ClickableTableRow from '../../components/ui/ClickableTableRow'
import FilterChips from '../../components/ui/FilterChips'
import Alert from '../../components/ui/Alert'
import InventoryDocumentStatusBadge from '../../components/inventory/InventoryDocumentStatusBadge'
import useQueryFilters from '../../hooks/useQueryFilters'
import inventoryService from '../../services/inventoryService'
import inventoryTransferService from '../../services/inventoryTransferService'
import { ROUTES } from '../../constants/routes'
import { INVENTORY_TRANSFER_STATUSES, canManageInventory } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'

const SEARCH_DEBOUNCE_MS = 350
const VALID_STATUSES = new Set(INVENTORY_TRANSFER_STATUSES.map((s) => s.value))

function formatListDate(value) {
  if (!value) return '—'
  return new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function lineSummary(row) {
  const lines = row.items_count ?? 0
  const units = row.total_units ?? 0
  if (!lines) return '—'
  return `${lines} line${lines === 1 ? '' : 's'} · ${units} unit${units === 1 ? '' : 's'}`
}

export default function InventoryTransfersIndexPage() {
  const { user } = useAuth()
  const manager = canManageInventory(user)

  const { filters, searchInput, setSearchInput, setFilters, clearFilters } = useQueryFilters({
    debounceMs: SEARCH_DEBOUNCE_MS,
    extraKeys: ['status', 'from_inventory_id', 'to_inventory_id'],
  })

  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [inventories, setInventories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const filterRef = useRef(null)
  const requestIdRef = useRef(0)

  useEffect(() => {
    inventoryService.options().then(setInventories).catch(() => setInventories([]))
  }, [])

  const status = VALID_STATUSES.has(filters.status) ? filters.status : ''
  const listFilters = {
    search: filters.search,
    status,
    from_inventory_id: filters.from_inventory_id || '',
    to_inventory_id: filters.to_inventory_id || '',
    page: filters.page,
  }

  const loadItems = async (nextFilters = listFilters) => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError('')

    try {
      const result = await inventoryTransferService.list({
        search: nextFilters.search || undefined,
        status: nextFilters.status || undefined,
        from_inventory_id: nextFilters.from_inventory_id || undefined,
        to_inventory_id: nextFilters.to_inventory_id || undefined,
        page: nextFilters.page,
      })

      if (requestId !== requestIdRef.current) return

      setItems(result.data || [])
      setMeta(result.meta || null)
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setError(err.response?.data?.message || 'Failed to load transfers.')
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }

  useEffect(() => {
    loadItems(listFilters)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    listFilters.search,
    listFilters.status,
    listFilters.from_inventory_id,
    listFilters.to_inventory_id,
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

  const activeFilterCount = [
    listFilters.status,
    listFilters.from_inventory_id,
    listFilters.to_inventory_id,
  ].filter(Boolean).length

  const hasActiveQuery = Boolean(
    listFilters.search ||
      listFilters.status ||
      listFilters.from_inventory_id ||
      listFilters.to_inventory_id,
  )

  const hasRows = items.length > 0
  const statusLabel = INVENTORY_TRANSFER_STATUSES.find((s) => s.value === listFilters.status)?.label
  const fromLabel = inventories.find(
    (i) => String(i.id) === String(listFilters.from_inventory_id),
  )?.name
  const toLabel = inventories.find(
    (i) => String(i.id) === String(listFilters.to_inventory_id),
  )?.name

  const activeFilterChips = [
    listFilters.from_inventory_id
      ? {
          key: 'from_inventory_id',
          label: 'From',
          value: fromLabel || listFilters.from_inventory_id,
          onRemove: () => setFilters({ from_inventory_id: '', page: 1 }),
        }
      : null,
    listFilters.to_inventory_id
      ? {
          key: 'to_inventory_id',
          label: 'To',
          value: toLabel || listFilters.to_inventory_id,
          onRemove: () => setFilters({ to_inventory_id: '', page: 1 }),
        }
      : null,
    listFilters.status
      ? {
          key: 'status',
          label: 'Status',
          value: statusLabel || listFilters.status,
          onRemove: () => setFilters({ status: '', page: 1 }),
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
        <Breadcrumb
          className="users-page-breadcrumb"
          items={[{ label: 'Inventory transfers' }]}
        />
        <div className="users-page-toolbar-actions">
          <div className="relative" ref={filterRef}>
            <button
              type="button"
              className="btn btn-dark btn-sm inline-flex items-center gap-2"
              onClick={() => setFilterOpen((open) => !open)}
            >
              <Icon icon="heroicons-outline:filter" />
              Filter
              {activeFilterCount > 0 && (
                <span className="users-filter-badge">{activeFilterCount}</span>
              )}
              <Icon icon="heroicons-outline:chevron-down" />
            </button>

            {filterOpen && (
              <div className="users-filter-panel users-filter-panel--wide">
                <div className="fromGroup mb-3">
                  <label className="form-label">Status</label>
                  <select
                    className="form-control py-2"
                    value={listFilters.status}
                    disabled={loading}
                    onChange={(e) => setFilters({ status: e.target.value, page: 1 })}
                  >
                    <option value="">All statuses</option>
                    {INVENTORY_TRANSFER_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="fromGroup mb-3">
                  <label className="form-label">From location</label>
                  <select
                    className="form-control py-2"
                    value={listFilters.from_inventory_id}
                    disabled={loading}
                    onChange={(e) => setFilters({ from_inventory_id: e.target.value, page: 1 })}
                  >
                    <option value="">All sources</option>
                    {inventories.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="fromGroup mb-3">
                  <label className="form-label">To location</label>
                  <select
                    className="form-control py-2"
                    value={listFilters.to_inventory_id}
                    disabled={loading}
                    onChange={(e) => setFilters({ to_inventory_id: e.target.value, page: 1 })}
                  >
                    <option value="">All destinations</option>
                    {inventories.map((inv) => (
                      <option key={inv.id} value={inv.id}>
                        {inv.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm w-full"
                  disabled={loading}
                  onClick={() => {
                    setFilters({
                      status: '',
                      from_inventory_id: '',
                      to_inventory_id: '',
                      page: 1,
                    })
                    setFilterOpen(false)
                  }}
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>

          {manager && (
            <Link
              to={ROUTES.INVENTORY_TRANSFER_CREATE}
              className="btn btn-dark btn-sm inline-flex items-center gap-2"
            >
              <Icon icon="heroicons-outline:plus" />
              Create transfer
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
                type="search"
                className="form-control py-2 w-full"
                placeholder="Search by ID, location, or creator…"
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

          {meta?.total != null && (
            <p className="text-sm text-slate-500 mb-4">
              {meta.total} transfer{meta.total === 1 ? '' : 's'}
              {hasActiveQuery ? ' matching your filters' : ''}
            </p>
          )}

          {error && (
            <Alert variant="danger" className="mb-4" onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          <div className="overflow-x-auto -mx-6">
            <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700">
              <thead className="bg-slate-200 dark:bg-slate-700">
                <tr>
                  <th className="table-th text-left">Transfer</th>
                  <th className="table-th text-left">Route</th>
                  <th className="table-th text-left">Lines</th>
                  <th className="table-th text-left">Status</th>
                  <th className="table-th text-left">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700 bg-white dark:bg-slate-800">
                {loading && !hasRows && (
                  <tr>
                    <td colSpan={5} className="table-td table-empty-cell">
                      <LoadingBlock label="Loading transfers..." />
                    </td>
                  </tr>
                )}

                {!hasRows && !loading && (
                  <tr>
                    <td colSpan={5} className="table-td table-empty-cell">
                      {hasActiveQuery ? (
                        <TableEmptyState
                          title="No transfers match your filters"
                          description="Try different search terms or clear filters to see all transfers."
                          actionLabel="Clear filters"
                          onAction={clearAllFilters}
                        />
                      ) : (
                        <TableEmptyState
                          icon="heroicons-outline:arrow-path"
                          title="No transfers yet"
                          description="Create a transfer to move stock between locations."
                          actionLabel={manager ? 'Create transfer' : undefined}
                          actionTo={manager ? ROUTES.INVENTORY_TRANSFER_CREATE : undefined}
                        />
                      )}
                    </td>
                  </tr>
                )}

                {hasRows &&
                  items.map((row) => (
                    <ClickableTableRow
                      key={row.id}
                      to={ROUTES.INVENTORY_TRANSFER_SHOW(row.id)}
                      ariaLabel={`View transfer ${row.id}`}
                      className="even:bg-slate-50 dark:even:bg-slate-700/50"
                    >
                      <td className="table-td">
                        <span className="font-medium text-slate-800 dark:text-slate-100">
                          #{row.id}
                        </span>
                        {row.creator_name && (
                          <span className="block text-xs text-slate-500 mt-0.5">
                            {row.creator_name}
                          </span>
                        )}
                      </td>
                      <td className="table-td">
                        <span className="inv-doc-route">
                          <span>{row.from_inventory_name || '—'}</span>
                          <Icon
                            icon="heroicons-outline:arrow-right"
                            className="inv-doc-route-arrow"
                            aria-hidden
                          />
                          <span>{row.to_inventory_name || '—'}</span>
                        </span>
                      </td>
                      <td className="table-td text-slate-600 dark:text-slate-300">
                        {lineSummary(row)}
                      </td>
                      <td className="table-td">
                        <InventoryDocumentStatusBadge
                          status={row.status}
                          label={row.status_label || row.status}
                        />
                      </td>
                      <td className="table-td text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {formatListDate(row.created_at)}
                      </td>
                    </ClickableTableRow>
                  ))}
              </tbody>
            </table>
          </div>

          {meta && meta.last_page > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 mt-6">
              <div className="text-sm text-slate-500">
                Page {meta.current_page} of {meta.last_page}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm"
                  disabled={loading || listFilters.page <= 1}
                  onClick={() => setFilters({ page: listFilters.page - 1 })}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm"
                  disabled={loading || listFilters.page >= meta.last_page}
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

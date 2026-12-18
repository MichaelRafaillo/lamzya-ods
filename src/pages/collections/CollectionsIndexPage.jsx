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
import collectionService from '../../services/collectionService'
import { ROUTES } from '../../constants/routes'
import { canManageCatalog, CATEGORY_STATUSES } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useToast } from '../../contexts/ToastContext'

const SEARCH_DEBOUNCE_MS = 350
const VALID_STATUSES = new Set(CATEGORY_STATUSES.map((s) => s.value))

export default function CollectionsIndexPage() {
  const { user } = useAuth()
  const confirm = useConfirm()
  const toast = useToast()
  const { filters, searchInput, setSearchInput, setFilters, clearFilters } =
    useQueryFilters({
      debounceMs: SEARCH_DEBOUNCE_MS,
      extraKeys: ['status'],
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

  const status = VALID_STATUSES.has(filters.status) ? filters.status : ''
  const listFilters = {
    search: filters.search,
    status,
    page: filters.page,
  }

  const loadItems = async (nextFilters = listFilters) => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError('')

    try {
      const response = await collectionService.list({
        search: nextFilters.search || undefined,
        status: nextFilters.status || undefined,
        page: nextFilters.page,
      })

      if (requestId !== requestIdRef.current) return

      setItems(response.data || [])
      setMeta(response.meta || null)
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setError(err.response?.data?.message || 'Failed to load collections.')
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }

  useEffect(() => {
    loadItems(listFilters)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listFilters.search, listFilters.status, listFilters.page])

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
    resetKey: `${listFilters.search}|${listFilters.status}|${listFilters.page}`,
  })

  const handleDelete = async (item) => {
    try {
      await confirm({
        title: 'Delete Collection',
        message: `Are you sure you want to delete "${item.name}"? This action cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          const response = await collectionService.remove(item.id)
          await loadItems(listFilters)
          clearSelection()
          toast.fromResponse(response, { fallback: 'Collection deleted successfully.' })
        },
      })
    } catch (err) {
      toast.fromError(err, 'Failed to delete collection.')
    }
  }

  const handleBulkDelete = async () => {
    const count = selectedList.length
    if (!count) return
    try {
      await confirm({
        title: 'Delete collections',
        message: `Delete ${count} selected collection${count === 1 ? '' : 's'}? This cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          setBulkBusy(true)
          try {
            for (const id of selectedList) {
              await collectionService.remove(id)
            }
            clearSelection()
            await loadItems(listFilters)
            toast.success(`Deleted ${count} collection${count === 1 ? '' : 's'}.`)
          } finally {
            setBulkBusy(false)
          }
        },
      })
    } catch (err) {
      setBulkBusy(false)
      toast.fromError(err, 'Failed to delete collections.')
    }
  }

  const tableColSpan = manager ? 6 : 5

  const activeFilterCount = [listFilters.status].filter(Boolean).length
  const hasActiveQuery = Boolean(listFilters.search || listFilters.status)
  const hasRows = items.length > 0
  const statusLabel = CATEGORY_STATUSES.find((s) => s.value === listFilters.status)?.label

  const activeFilterChips = [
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
        <Breadcrumb items={[{ label: 'Collections' }]} className="users-page-breadcrumb" />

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
                    disabled={loading}
                    onChange={(e) => setFilters({ status: e.target.value, page: 1 })}
                  >
                    <option value="">All statuses</option>
                    {CATEGORY_STATUSES.map((item) => (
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
                    setFilters({ status: '', page: 1 })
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
              to={ROUTES.COLLECTION_CREATE}
              className="btn btn-dark btn-sm inline-flex items-center gap-2"
            >
              <Icon icon="heroicons-outline:plus" />
              Add Collection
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
                            aria-label="Select all collections on this page"
                          />
                        </th>
                      ) : null}
                      <th className="table-th">Name</th>
                      <th className="table-th">Type</th>
                      <th className="table-th">Products</th>
                      <th className="table-th">Status</th>
                      <th className="table-th">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700">
                    {loading && !hasRows && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={tableColSpan}>
                          <LoadingBlock label="Loading collections..." />
                        </td>
                      </tr>
                    )}

                    {!hasRows && !loading && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={tableColSpan}>
                          {hasActiveQuery ? (
                            <TableEmptyState
                              title="No Collections With The Applied Filters"
                              description="Try changing the filters or search terms for this view."
                              actionLabel="View All Collections"
                              onAction={clearAllFilters}
                            />
                          ) : (
                            <TableEmptyState
                              icon="heroicons-outline:tag"
                              title="No Collections Found"
                              description="There are no collections to display yet."
                              actionLabel={canManageCatalog(user) ? 'Add Collection' : undefined}
                              actionTo={
                                canManageCatalog(user) ? ROUTES.COLLECTION_CREATE : undefined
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
                                to={ROUTES.COLLECTION_EDIT(item.id)}
                                className="table-row-link"
                              >
                                {item.name}
                              </Link>
                            </td>
                          <td className="table-td">
                            <span className="badge bg-slate-600 text-white">
                              {item.type === 'automated' ? 'Automated' : 'Manual'}
                            </span>
                          </td>
                          <td className="table-td">{item.products_count ?? 0}</td>
                          <td className="table-td">
                            <span
                              className={`badge ${
                                item.status === 'active'
                                  ? 'bg-success-500 text-white'
                                  : 'bg-danger-500 text-white'
                              }`}
                            >
                              {item.status_label || item.status}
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
                                        to: ROUTES.COLLECTION_EDIT(item.id),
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
          label={selectedCount === 1 ? 'collection selected' : 'collections selected'}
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

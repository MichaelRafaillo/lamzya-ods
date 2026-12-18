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
import productService from '../../services/productService'
import collectionService from '../../services/collectionService'
import { ROUTES } from '../../constants/routes'
import { canManageCatalog, PRODUCT_STATUSES } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useToast } from '../../contexts/ToastContext'

const SEARCH_DEBOUNCE_MS = 350
const VALID_STATUSES = new Set(PRODUCT_STATUSES.map((s) => s.value))

export default function ProductsIndexPage() {
  const { user } = useAuth()
  const confirm = useConfirm()
  const toast = useToast()
  const { filters, searchInput, setSearchInput, setFilters, clearFilters } =
    useQueryFilters({
      debounceMs: SEARCH_DEBOUNCE_MS,
      extraKeys: ['collection_id', 'status'],
    })

  const [items, setItems] = useState([])
  const [collections, setCollections] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [bulkBusy, setBulkBusy] = useState(false)
  const filterRef = useRef(null)
  const requestIdRef = useRef(0)
  const manager = canManageCatalog(user)

  useEffect(() => {
    collectionService.options().then(setCollections).catch(() => setCollections([]))
  }, [])

  const status = VALID_STATUSES.has(filters.status) ? filters.status : ''
  const listFilters = {
    search: filters.search,
    collection_id: filters.collection_id || '',
    status,
    page: filters.page,
  }

  const loadItems = async (nextFilters = listFilters) => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError('')

    try {
      const response = await productService.list({
        search: nextFilters.search || undefined,
        collection_id: nextFilters.collection_id || undefined,
        status: nextFilters.status || undefined,
        page: nextFilters.page,
      })

      if (requestId !== requestIdRef.current) return

      setItems(response.data || [])
      setMeta(response.meta || null)
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setError(err.response?.data?.message || 'Failed to load products.')
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }

  useEffect(() => {
    loadItems(listFilters)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listFilters.search, listFilters.collection_id, listFilters.status, listFilters.page])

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
    resetKey: `${listFilters.search}|${listFilters.collection_id}|${listFilters.status}|${listFilters.page}`,
  })

  const handleDelete = async (item) => {
    try {
      await confirm({
        title: 'Delete Product',
        message: `Are you sure you want to delete "${item.name}"? This action cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          const response = await productService.remove(item.id)
          await loadItems(listFilters)
          clearSelection()
          toast.fromResponse(response, { fallback: 'Product deleted successfully.' })
        },
      })
    } catch (err) {
      toast.fromError(err, 'Failed to delete product.')
    }
  }

  const handleBulkDelete = async () => {
    const count = selectedList.length
    if (!count) return
    try {
      await confirm({
        title: 'Delete products',
        message: `Delete ${count} selected product${count === 1 ? '' : 's'}? This cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          setBulkBusy(true)
          try {
            for (const id of selectedList) {
              await productService.remove(id)
            }
            clearSelection()
            await loadItems(listFilters)
            toast.success(`Deleted ${count} product${count === 1 ? '' : 's'}.`)
          } finally {
            setBulkBusy(false)
          }
        },
      })
    } catch (err) {
      setBulkBusy(false)
      toast.fromError(err, 'Failed to delete products.')
    }
  }

  const tableColSpan = manager ? 7 : 6

  const activeFilterCount = [listFilters.collection_id, listFilters.status].filter(Boolean).length
  const hasActiveQuery = Boolean(
    listFilters.search || listFilters.collection_id || listFilters.status,
  )
  const hasRows = items.length > 0
  const statusLabel = PRODUCT_STATUSES.find((s) => s.value === listFilters.status)?.label
  const collectionLabel = collections.find(
    (c) => String(c.id) === String(listFilters.collection_id),
  )?.name

  const activeFilterChips = [
    listFilters.collection_id
      ? {
          key: 'collection_id',
          label: 'Collection',
          value: collectionLabel || listFilters.collection_id,
          onRemove: () => setFilters({ collection_id: '', page: 1 }),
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
        <Breadcrumb items={[{ label: 'Products' }]} className="users-page-breadcrumb" />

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
                  <label className="block capitalize form-label">Collection</label>
                  <select
                    className="form-control py-2"
                    value={listFilters.collection_id}
                    disabled={loading}
                    onChange={(e) => setFilters({ collection_id: e.target.value, page: 1 })}
                  >
                    <option value="">All collections</option>
                    {collections.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="fromGroup mb-3">
                  <label className="block capitalize form-label">Status</label>
                  <select
                    className="form-control py-2"
                    value={listFilters.status}
                    disabled={loading}
                    onChange={(e) => setFilters({ status: e.target.value, page: 1 })}
                  >
                    <option value="">All statuses</option>
                    {PRODUCT_STATUSES.map((item) => (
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
                    setFilters({ collection_id: '', status: '', page: 1 })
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
              to={ROUTES.PRODUCT_CREATE}
              className="btn btn-dark btn-sm inline-flex items-center gap-2"
            >
              <Icon icon="heroicons-outline:plus" />
              Add Product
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
                            aria-label="Select all products on this page"
                          />
                        </th>
                      ) : null}
                      <th className="table-th">Name</th>
                      <th className="table-th">Collections</th>
                      <th className="table-th">Default SKU</th>
                      <th className="table-th">Price</th>
                      <th className="table-th">Status</th>
                      <th className="table-th">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700">
                    {loading && !hasRows && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={tableColSpan}>
                          <LoadingBlock label="Loading products..." />
                        </td>
                      </tr>
                    )}

                    {!hasRows && !loading && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={tableColSpan}>
                          {hasActiveQuery ? (
                            <TableEmptyState
                              title="No Products With The Applied Filters"
                              description="Try changing the filters or search terms for this view."
                              actionLabel="View All Products"
                              onAction={clearAllFilters}
                            />
                          ) : (
                            <TableEmptyState
                              icon="heroicons-outline:cube"
                              title="No Products Found"
                              description="There are no products to display yet."
                              actionLabel={manager ? 'Add Product' : undefined}
                              actionTo={manager ? ROUTES.PRODUCT_CREATE : undefined}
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
                              <Link to={ROUTES.PRODUCT_SHOW(item.id)} className="table-row-link">
                                {item.name}
                              </Link>
                            </td>
                            <td className="table-td">{item.collection_name || '—'}</td>
                            <td className="table-td">{item.default_variant?.sku || '—'}</td>
                            <td className="table-td">
                              {item.default_variant?.selling_price ?? '—'}
                            </td>
                            <td className="table-td">
                              <span
                                className={`badge ${
                                  item.status === 'active'
                                    ? 'bg-success-500 text-white'
                                    : item.status === 'draft'
                                      ? 'bg-warning-500 text-white'
                                      : 'bg-slate-500 text-white'
                                }`}
                              >
                                {item.status_label || item.status}
                              </span>
                            </td>
                            <td className="table-td">
                              <TableActionsDropdown
                                items={[
                                  {
                                    key: 'view',
                                    label: 'View',
                                    icon: 'heroicons-outline:eye',
                                    to: ROUTES.PRODUCT_SHOW(item.id),
                                  },
                                  ...(manager
                                    ? [
                                        {
                                          key: 'edit',
                                          label: 'Edit',
                                          icon: 'clarity:note-edit-line',
                                          to: ROUTES.PRODUCT_EDIT(item.id),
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
          label={selectedCount === 1 ? 'product selected' : 'products selected'}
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

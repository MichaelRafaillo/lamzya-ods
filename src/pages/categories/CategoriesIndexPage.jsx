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
import categoryService from '../../services/categoryService'
import { ROUTES } from '../../constants/routes'
import { canManageCatalog, CATEGORY_STATUSES } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useToast } from '../../contexts/ToastContext'

const SEARCH_DEBOUNCE_MS = 350
const VALID_STATUSES = new Set(CATEGORY_STATUSES.map((s) => s.value))

export default function CategoriesIndexPage() {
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
  const filterRef = useRef(null)
  const requestIdRef = useRef(0)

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
      const response = await categoryService.list({
        search: nextFilters.search || undefined,
        status: nextFilters.status || undefined,
        page: nextFilters.page,
      })

      if (requestId !== requestIdRef.current) return

      setItems(response.data || [])
      setMeta(response.meta || null)
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setError(err.response?.data?.message || 'Failed to load categories.')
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

  const handleDelete = async (item) => {
    try {
      await confirm({
        title: 'Delete Category',
        message: `Are you sure you want to delete "${item.name}"? This action cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          const response = await categoryService.remove(item.id)
          await loadItems(listFilters)
          toast.fromResponse(response, { fallback: 'Category deleted successfully.' })
        },
      })
    } catch (err) {
      toast.fromError(err, 'Failed to delete category.')
    }
  }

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
        <Breadcrumb items={[{ label: 'Categories' }]} className="users-page-breadcrumb" />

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
              to={ROUTES.CATEGORY_CREATE}
              className="btn btn-dark btn-sm inline-flex items-center gap-2"
            >
              <Icon icon="heroicons-outline:plus" />
              Add Category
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
                      <th className="table-th">Slug</th>
                      <th className="table-th">Sort</th>
                      <th className="table-th">Status</th>
                      <th className="table-th">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700">
                    {loading && !hasRows && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={5}>
                          <LoadingBlock label="Loading categories..." />
                        </td>
                      </tr>
                    )}

                    {!hasRows && !loading && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={5}>
                          {hasActiveQuery ? (
                            <TableEmptyState
                              title="No Categories With The Applied Filters"
                              description="Try changing the filters or search terms for this view."
                              actionLabel="View All Categories"
                              onAction={clearAllFilters}
                            />
                          ) : (
                            <TableEmptyState
                              icon="heroicons-outline:tag"
                              title="No Categories Found"
                              description="There are no categories to display yet."
                              actionLabel={canManageCatalog(user) ? 'Add Category' : undefined}
                              actionTo={
                                canManageCatalog(user) ? ROUTES.CATEGORY_CREATE : undefined
                              }
                            />
                          )}
                        </td>
                      </tr>
                    )}

                    {hasRows &&
                      items.map((item) => (
                        <tr key={item.id} className="even:bg-slate-50 dark:even:bg-slate-700">
                          <td className="table-td">{item.name}</td>
                          <td className="table-td">{item.slug}</td>
                          <td className="table-td">{item.sort_order}</td>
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
                                ...(canManageCatalog(user)
                                  ? [
                                      {
                                        key: 'edit',
                                        label: 'Edit',
                                        icon: 'clarity:note-edit-line',
                                        to: ROUTES.CATEGORY_EDIT(item.id),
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

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import BulkActionBar from '../../components/ui/BulkActionBar'
import TableActionsDropdown from '../../components/ui/TableActionsDropdown'
import ThemeCheckbox from '../../components/ui/ThemeCheckbox'
import Spinner, { LoadingBlock } from '../../components/ui/Spinner'
import TableEmptyState from '../../components/ui/TableEmptyState'
import Alert from '../../components/ui/Alert'
import useQueryFilters from '../../hooks/useQueryFilters'
import useRowSelection from '../../hooks/useRowSelection'
import cmsPageService from '../../services/cmsPageService'
import { ROUTES } from '../../constants/routes'
import { canManageCatalog } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useToast } from '../../contexts/ToastContext'
import { formatOrderDateTime } from '../../utils/orderUi'

const SEARCH_DEBOUNCE_MS = 350

export default function CmsPagesIndexPage() {
  const { user } = useAuth()
  const confirm = useConfirm()
  const toast = useToast()
  const { filters, searchInput, setSearchInput, setFilters, clearFilters } = useQueryFilters({
    debounceMs: SEARCH_DEBOUNCE_MS,
    extraKeys: ['status'],
  })

  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [bulkBusy, setBulkBusy] = useState(false)
  const requestIdRef = useRef(0)
  const manager = canManageCatalog(user)

  const listFilters = {
    search: filters.search,
    status: filters.status || undefined,
    page: filters.page,
  }

  const loadItems = async (nextFilters = listFilters) => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError('')

    try {
      const response = await cmsPageService.list({
        search: nextFilters.search || undefined,
        status: nextFilters.status || undefined,
        page: nextFilters.page,
      })

      if (requestId !== requestIdRef.current) return

      setItems(response.data || [])
      setMeta(response.meta || null)
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setError(err.response?.data?.message || 'Failed to load CMS pages.')
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }

  useEffect(() => {
    loadItems(listFilters)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listFilters.search, listFilters.status, listFilters.page])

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
    resetKey: `${listFilters.search}|${listFilters.status || ''}|${listFilters.page}`,
  })

  const hasRows = items.length > 0
  const tableColSpan = manager ? 7 : 6

  const handleDelete = async (item) => {
    try {
      await confirm({
        title: 'Delete page?',
        message: `Delete “${item.title}”? This cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          const response = await cmsPageService.remove(item.id)
          await loadItems(listFilters)
          clearSelection()
          toast.fromResponse(response, { fallback: 'CMS page deleted.' })
        },
      })
    } catch (err) {
      toast.fromError(err, 'Failed to delete CMS page.')
    }
  }

  const handleBulkDelete = async () => {
    const count = selectedList.length
    if (!count) return
    try {
      await confirm({
        title: 'Delete pages',
        message: `Delete ${count} selected page${count === 1 ? '' : 's'}? This cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          setBulkBusy(true)
          try {
            for (const id of selectedList) {
              await cmsPageService.remove(id)
            }
            clearSelection()
            await loadItems(listFilters)
            toast.success(`Deleted ${count} page${count === 1 ? '' : 's'}.`)
          } finally {
            setBulkBusy(false)
          }
        },
      })
    } catch (err) {
      setBulkBusy(false)
      toast.fromError(err, 'Failed to delete CMS pages.')
    }
  }

  return (
    <>
      <Breadcrumb items={[{ label: 'Storefront Pages' }]} />

      <div className="card">
        <header className="card-header noborder">
          <h4 className="card-title">Storefront Pages</h4>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <input
                type="search"
                className="form-control !pr-10"
                placeholder="Search pages"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
              />
              <Icon
                icon="heroicons-outline:magnifying-glass"
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
            </div>
            <select
              className="form-control !w-auto"
              value={filters.status || ''}
              onChange={(event) => setFilters({ status: event.target.value, page: 1 })}
            >
              <option value="">All statuses</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
            {(filters.search || filters.status) && (
              <button type="button" className="btn btn-outline-dark btn-sm" onClick={clearFilters}>
                Clear
              </button>
            )}
            {canManageCatalog(user) && (
              <Link to={ROUTES.CMS_PAGE_CREATE} className="btn btn-dark btn-sm">
                Add Page
              </Link>
            )}
          </div>
        </header>

        <div className="card-body px-6 pb-6">
          {error && (
            <div className="mb-4">
              <Alert type="danger" message={error} />
            </div>
          )}

          <div className="overflow-x-auto">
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
                        aria-label="Select all pages on this page"
                      />
                    </th>
                  ) : null}
                  <th className="table-th">Title</th>
                  <th className="table-th">Slug</th>
                  <th className="table-th">Sections</th>
                  <th className="table-th">Status</th>
                  <th className="table-th">Updated</th>
                  <th className="table-th">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700">
                {loading && !hasRows && (
                  <tr>
                    <td className="table-td table-empty-cell" colSpan={tableColSpan}>
                      <LoadingBlock label="Loading pages…" />
                    </td>
                  </tr>
                )}

                {!hasRows && !loading && (
                  <tr>
                    <td className="table-td table-empty-cell" colSpan={tableColSpan}>
                      <TableEmptyState
                        icon="heroicons-outline:document-text"
                        title="No Pages Found"
                        description='Create a page with slug “home” to compose the storefront homepage.'
                        actionLabel={manager ? 'Add Page' : undefined}
                        actionTo={manager ? ROUTES.CMS_PAGE_CREATE : undefined}
                      />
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
                              aria-label={`Select ${item.title}`}
                            />
                          </td>
                        ) : null}
                        <td className="table-td">
                          <Link to={ROUTES.CMS_PAGE_EDIT(item.id)} className="table-row-link">
                            {item.title}
                          </Link>
                        </td>
                        <td className="table-td font-mono text-sm">{item.slug}</td>
                        <td className="table-td">
                          {Array.isArray(item.blocks) ? item.blocks.length : 0}
                        </td>
                        <td className="table-td">
                          <span
                            className={`badge ${
                              item.status === 'published' ? 'bg-success-500' : 'bg-warning-500'
                            } text-white`}
                          >
                            {item.status_label || item.status}
                          </span>
                        </td>
                        <td className="table-td">{formatOrderDateTime(item.updated_at)}</td>
                        <td className="table-td">
                          {manager ? (
                            <TableActionsDropdown
                              items={[
                                {
                                  key: 'customize',
                                  label: 'Customize',
                                  icon: 'heroicons-outline:swatch',
                                  to: ROUTES.CMS_PAGE_CUSTOMIZE(item.id),
                                },
                                {
                                  key: 'edit',
                                  label: 'Page details',
                                  icon: 'clarity:note-edit-line',
                                  to: ROUTES.CMS_PAGE_EDIT(item.id),
                                },
                                {
                                  key: 'delete',
                                  label: 'Delete',
                                  icon: 'heroicons-outline:trash',
                                  danger: true,
                                  onClick: () => handleDelete(item),
                                },
                              ]}
                            />
                          ) : (
                            <Spinner size="sm" />
                          )}
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>

          {meta?.last_page > 1 && (
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                className="btn btn-outline-dark btn-sm"
                disabled={meta.current_page <= 1}
                onClick={() => setFilters({ page: meta.current_page - 1 })}
              >
                Previous
              </button>
              <span className="text-sm text-slate-500">
                Page {meta.current_page} of {meta.last_page}
              </span>
              <button
                type="button"
                className="btn btn-outline-dark btn-sm"
                disabled={meta.current_page >= meta.last_page}
                onClick={() => setFilters({ page: meta.current_page + 1 })}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {manager ? (
        <BulkActionBar
          count={selectedCount}
          label={selectedCount === 1 ? 'page selected' : 'pages selected'}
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

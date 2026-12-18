import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import TableActionsDropdown from '../../components/ui/TableActionsDropdown'
import Spinner, { LoadingBlock } from '../../components/ui/Spinner'
import TableEmptyState from '../../components/ui/TableEmptyState'
import Alert from '../../components/ui/Alert'
import useQueryFilters from '../../hooks/useQueryFilters'
import segmentService from '../../services/segmentService'
import { ROUTES } from '../../constants/routes'
import { canManageCustomers } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useToast } from '../../contexts/ToastContext'
import { formatFriendlyOrderDate } from '../../utils/orderUi'
import { formatSegmentPercent } from './segmentUi'

const SEARCH_DEBOUNCE_MS = 350

function createdByLabel(item) {
  if (item.is_system) return 'System'
  return item.creator?.name || '—'
}

export default function SegmentsIndexPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const confirm = useConfirm()
  const toast = useToast()
  const { filters, searchInput, setSearchInput, setFilters, clearFilters } = useQueryFilters({
    debounceMs: SEARCH_DEBOUNCE_MS,
  })

  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const requestIdRef = useRef(0)
  const manager = canManageCustomers(user)

  const listFilters = {
    search: filters.search,
    page: filters.page,
  }

  const loadItems = async (nextFilters = listFilters) => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError('')

    try {
      const response = await segmentService.list({
        search: nextFilters.search || undefined,
        page: nextFilters.page,
      })

      if (requestId !== requestIdRef.current) return

      setItems(response.data || [])
      setMeta(response.meta || null)
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setError(err.response?.data?.message || 'Failed to load segments.')
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }

  useEffect(() => {
    loadItems(listFilters)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listFilters.search, listFilters.page])

  const handleDelete = async (item) => {
    try {
      await confirm({
        title: 'Delete segment',
        message: `Delete "${item.name}"? This cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          const response = await segmentService.remove(item.id)
          await loadItems(listFilters)
          toast.fromResponse(response, { fallback: 'Segment deleted successfully.' })
        },
      })
    } catch (err) {
      toast.fromError(err, 'Failed to delete segment.')
    }
  }

  const hasActiveQuery = Boolean(listFilters.search)
  const hasRows = items.length > 0
  const tableColSpan = manager ? 5 : 4

  return (
    <>
      <div className="users-page-toolbar">
        <Breadcrumb items={[{ label: 'Segments' }]} className="users-page-breadcrumb" />

        <div className="users-page-toolbar-actions">
          {manager ? (
            <Link
              to={ROUTES.SEGMENT_CREATE}
              className="btn btn-dark btn-sm inline-flex items-center gap-2"
            >
              <Icon icon="heroicons-outline:plus" />
              Segment
            </Link>
          ) : null}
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
                placeholder="Search segments"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-busy={loading}
              />
              {loading ? (
                <span className="users-search-spinner">
                  <Spinner size="sm" label="Searching" />
                </span>
              ) : null}
            </div>
          </form>

          {error ? (
            <Alert variant="danger" className="mb-4" onClose={() => setError('')}>
              {error}
            </Alert>
          ) : null}

          <div className="overflow-x-auto -mx-6">
            <div className="inline-block min-w-full align-middle">
              <table className="admin-data-table min-w-full divide-y divide-slate-100 table-fixed dark:divide-slate-700">
                <thead className="bg-slate-200 dark:bg-slate-700">
                  <tr>
                    <th className="table-th">Name</th>
                    <th className="table-th">% of customers</th>
                    <th className="table-th">Last activity</th>
                    <th className="table-th">Created by</th>
                    {manager ? <th className="table-th">Actions</th> : null}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700">
                  {loading && !hasRows ? (
                    <tr>
                      <td className="table-td table-empty-cell" colSpan={tableColSpan}>
                        <LoadingBlock label="Loading segments..." />
                      </td>
                    </tr>
                  ) : null}

                  {!hasRows && !loading ? (
                    <tr>
                      <td className="table-td table-empty-cell" colSpan={tableColSpan}>
                        {hasActiveQuery ? (
                          <TableEmptyState
                            title="No Segments With The Applied Filters"
                            description="Try changing your search terms."
                            actionLabel="View All Segments"
                            onAction={clearFilters}
                          />
                        ) : (
                          <TableEmptyState
                            icon="heroicons-outline:user-group"
                            title="No Segments Found"
                            description="Create a segment to group customers by custom criteria."
                            actionLabel={manager ? 'Segment' : undefined}
                            actionTo={manager ? ROUTES.SEGMENT_CREATE : undefined}
                          />
                        )}
                      </td>
                    </tr>
                  ) : null}

                  {hasRows
                    ? items.map((item) => (
                        <tr
                          key={item.id}
                          className="even:bg-slate-50 dark:even:bg-slate-700 cursor-pointer"
                          onClick={() => navigate(ROUTES.SEGMENT_SHOW(item.id))}
                        >
                          <td className="table-td">
                            <Link
                              to={ROUTES.SEGMENT_SHOW(item.id)}
                              className="table-row-link"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {item.name}
                            </Link>
                          </td>
                          <td className="table-td">{formatSegmentPercent(item.percent_of_customers)}</td>
                          <td className="table-td">
                            {formatFriendlyOrderDate(item.updated_at, { includeTime: true })}
                          </td>
                          <td className="table-td">{createdByLabel(item)}</td>
                          {manager ? (
                            <td className="table-td" onClick={(e) => e.stopPropagation()}>
                              <TableActionsDropdown
                                items={[
                                  {
                                    key: 'view',
                                    label: 'View',
                                    icon: 'heroicons-outline:eye',
                                    to: ROUTES.SEGMENT_SHOW(item.id),
                                  },
                                  {
                                    key: 'edit',
                                    label: 'Edit',
                                    icon: 'clarity:note-edit-line',
                                    to: ROUTES.SEGMENT_EDIT(item.id),
                                  },
                                  ...(!item.is_system
                                    ? [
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
                          ) : null}
                        </tr>
                      ))
                    : null}
                </tbody>
              </table>
            </div>
          </div>

          {meta && meta.last_page > 1 ? (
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
          ) : null}
        </div>
      </div>
    </>
  )
}
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import BulkActionBar from '../../components/ui/BulkActionBar'
import ThemeCheckbox from '../../components/ui/ThemeCheckbox'
import Spinner, { LoadingBlock } from '../../components/ui/Spinner'
import TableEmptyState from '../../components/ui/TableEmptyState'
import Alert from '../../components/ui/Alert'
import useQueryFilters from '../../hooks/useQueryFilters'
import useRowSelection from '../../hooks/useRowSelection'
import abandonedCheckoutService from '../../services/abandonedCheckoutService'
import { ROUTES } from '../../constants/routes'
import { canAccessStaffOrders } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { formatOrderDateTime, formatOrderMoney } from '../../utils/orderUi'

const SEARCH_DEBOUNCE_MS = 350

function emailBadgeClass(status) {
  if (status === 'sent') return 'bg-success-100 text-success-700'
  return 'bg-warning-100 text-warning-700'
}

function recoveryBadgeClass(status) {
  if (status === 'recovered') return 'bg-success-100 text-success-700'
  return 'bg-warning-100 text-warning-700'
}

export default function AbandonedCheckoutsIndexPage() {
  const { user } = useAuth()
  const staff = canAccessStaffOrders(user)
  const { filters, searchInput, setSearchInput, setFilters } = useQueryFilters({
    debounceMs: SEARCH_DEBOUNCE_MS,
    extraKeys: ['email_status'],
  })

  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const requestIdRef = useRef(0)

  const listFilters = {
    search: filters.search,
    email_status: filters.email_status || '',
    page: filters.page,
  }

  const loadItems = async (nextFilters = listFilters) => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError('')

    try {
      const response = await abandonedCheckoutService.list({
        search: nextFilters.search || undefined,
        email_status: nextFilters.email_status || undefined,
        page: nextFilters.page,
      })

      if (requestId !== requestIdRef.current) return

      setItems(response.data || [])
      setMeta(response.meta || null)
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setError(err.response?.data?.message || 'Failed to load abandoned checkouts.')
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }

  useEffect(() => {
    if (!staff) return
    loadItems(listFilters)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listFilters.search, listFilters.email_status, listFilters.page, staff])

  const {
    selectedCount,
    allPageSelected,
    somePageSelected,
    toggleOne,
    toggleAll,
    clearSelection,
    isSelected,
  } = useRowSelection(items, {
    resetKey: `${listFilters.search}|${listFilters.email_status}|${listFilters.page}`,
  })

  const hasRows = items.length > 0
  const tableColSpan = 8

  if (!staff) {
    return (
      <Alert variant="danger">You do not have permission to view abandoned checkouts.</Alert>
    )
  }

  return (
    <>
      <div className="users-page-toolbar">
        <div>
          <Breadcrumb items={[{ label: 'Abandoned checkouts' }]} className="users-page-breadcrumb" />
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white mb-0 mt-1 inline-flex items-center gap-2">
            <Icon icon="heroicons-outline:shopping-cart" />
            Abandoned checkouts
          </h1>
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
                      <th className="table-th table-check-col">
                        <ThemeCheckbox
                          checked={allPageSelected}
                          indeterminate={somePageSelected && !allPageSelected}
                          onChange={toggleAll}
                          disabled={!hasRows}
                          aria-label="Select all abandoned checkouts on this page"
                        />
                      </th>
                      <th className="table-th">Checkout</th>
                      <th className="table-th">Date</th>
                      <th className="table-th">Customer</th>
                      <th className="table-th">Email status</th>
                      <th className="table-th">Region</th>
                      <th className="table-th">Recovery status</th>
                      <th className="table-th">Total</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700">
                    {loading && !hasRows && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={tableColSpan}>
                          <LoadingBlock label="Loading abandoned checkouts..." />
                        </td>
                      </tr>
                    )}

                    {!hasRows && !loading && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={tableColSpan}>
                          <TableEmptyState
                            icon="heroicons-outline:shopping-cart"
                            title="No abandoned checkouts"
                            description="Incomplete checkouts appear here once a customer enters an email or phone."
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
                            <td className="table-td table-check-col">
                              <ThemeCheckbox
                                checked={checked}
                                onChange={() => toggleOne(item.id)}
                                aria-label={`Select checkout ${item.name || item.id}`}
                              />
                            </td>
                            <td className="table-td">
                              <Link
                                to={ROUTES.ABANDONED_CHECKOUT_SHOW(item.id)}
                                className="table-row-link"
                              >
                                {item.name || `#${item.id}`}
                              </Link>
                            </td>
                            <td className="table-td text-sm">
                              {formatOrderDateTime(item.abandoned_at || item.created_at)}
                            </td>
                            <td className="table-td">
                              <Link
                                to={ROUTES.ABANDONED_CHECKOUT_SHOW(item.id)}
                                className="table-row-link"
                              >
                                {item.customer_name || item.email || item.phone || '—'}
                              </Link>
                            </td>
                            <td className="table-td">
                              <span
                                className={`badge ${emailBadgeClass(item.email_status)}`}
                              >
                                {item.email_status_label || item.email_status || 'Email not sent'}
                              </span>
                            </td>
                            <td className="table-td">{item.region || '—'}</td>
                            <td className="table-td">
                              <span
                                className={`badge ${recoveryBadgeClass(item.recovery_status)}`}
                              >
                                {item.recovery_status_label ||
                                  item.recovery_status ||
                                  'Not recovered'}
                              </span>
                            </td>
                            <td className="table-td">{formatOrderMoney(item.total_price)}</td>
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
                  onClick={() => setFilters({ page: listFilters.page - 1 })}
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

      <BulkActionBar
        count={selectedCount}
        label={selectedCount === 1 ? 'checkout selected' : 'checkouts selected'}
        onClear={clearSelection}
      />
    </>
  )
}

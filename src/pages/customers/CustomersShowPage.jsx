import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import StatusBadge from '../../components/ui/StatusBadge'
import OrderActivityTimeline from '../../components/ui/OrderActivityTimeline'
import { LoadingBlock } from '../../components/ui/Spinner'
import customerService from '../../services/customerService'
import { ROUTES } from '../../constants/routes'
import { canManageCustomers, canManageOrders } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import {
  formatOrderDateTime,
  formatOrderMoney,
} from '../../utils/orderUi'

function customerSinceLabel(createdAt) {
  if (!createdAt) return '—'
  const created = new Date(createdAt)
  if (Number.isNaN(created.getTime())) return '—'

  const now = new Date()
  let months =
    (now.getFullYear() - created.getFullYear()) * 12 +
    (now.getMonth() - created.getMonth())
  if (now.getDate() < created.getDate()) months -= 1
  months = Math.max(0, months)

  if (months < 1) {
    const days = Math.max(
      0,
      Math.floor((now.getTime() - created.getTime()) / (1000 * 60 * 60 * 24)),
    )
    if (days <= 0) return 'Today'
    return days === 1 ? '1 day' : `${days} days`
  }
  if (months < 12) return months === 1 ? '1 month' : `${months} months`

  const years = Math.floor(months / 12)
  return years === 1 ? '1 year' : `${years} years`
}

function addressLines(address) {
  if (!address) return []
  return [
    [address.first_name, address.last_name].filter(Boolean).join(' ') || address.name,
    address.company,
    address.address1,
    address.address2,
    address.formatted_area,
    address.zip,
    [address.territory_code, address.zone_code].filter(Boolean).join(' / '),
    address.phone_number || address.phone,
  ].filter(Boolean)
}

function SidebarSection({ title, action, children }) {
  return (
    <section className="card">
      <header className="card-header flex items-center justify-between gap-2">
        <h4 className="card-title mb-0">{title}</h4>
        {action || null}
      </header>
      <div className="card-body p-5 text-sm space-y-2">{children}</div>
    </section>
  )
}

export default function CustomersShowPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const manager = canManageCustomers(user)
  const canCreateOrder = canManageOrders(user)

  const [customer, setCustomer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [commenting, setCommenting] = useState(false)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await customerService.show(id)
      setCustomer(data)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load customer.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const submitComment = async (description) => {
    setCommenting(true)
    try {
      const response = await customerService.addComment(id, description)
      setCustomer(response.data)
      toast.fromResponse(response, { fallback: 'Comment added.' })
    } catch (err) {
      toast.fromError(err, 'Failed to add comment.')
      throw err
    } finally {
      setCommenting(false)
    }
  }

  const copyText = async (value) => {
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      toast.success('Copied.')
    } catch {
      toast.error('Could not copy.')
    }
  }

  if (loading) {
    return (
      <>
        <Breadcrumb items={[{ label: 'Customers', to: ROUTES.CUSTOMERS }, { label: 'Customer' }]} />
        <div className="card">
          <LoadingBlock label="Loading customer..." />
        </div>
      </>
    )
  }

  if (error) {
    return (
      <>
        <Breadcrumb items={[{ label: 'Customers', to: ROUTES.CUSTOMERS }, { label: 'Customer' }]} />
        <Alert variant="danger" onClose={() => setError('')}>
          {error}
        </Alert>
      </>
    )
  }

  if (!customer) return null

  const lastOrder = customer.last_order
  const addresses = customer.addresses || []
  const defaultAddress =
    customer.default_address || addresses.find((a) => a.is_default) || addresses[0] || null
  const tags = customer.tags || []

  return (
    <>
      <div className="users-page-toolbar items-start">
        <div className="min-w-0 flex-1">
          <Link
            to={ROUTES.CUSTOMERS}
            className="inline-flex items-center gap-1 text-sm text-slate-500 mb-2"
          >
            <Icon icon="heroicons-outline:arrow-left" />
            Customers
          </Link>
          <Breadcrumb
            items={[
              { label: 'Customers', to: ROUTES.CUSTOMERS },
              { label: customer.display_name },
            ]}
            className="users-page-breadcrumb"
          />
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white mb-0 mt-1">
            {customer.display_name}
          </h1>
          <div className="grid grid-cols-3 gap-4 mt-4 max-w-xl">
            <div className="min-w-0">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Amount spent
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                {formatOrderMoney(customer.amount_spent)}
              </div>
            </div>
            <div className="min-w-0 border-l border-slate-200 dark:border-slate-700 pl-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Orders
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                {customer.orders_count ?? 0}
              </div>
            </div>
            <div className="min-w-0 border-l border-slate-200 dark:border-slate-700 pl-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Customer since
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                {customerSinceLabel(customer.created_at)}
              </div>
            </div>
          </div>
        </div>

        <div className="users-page-toolbar-actions shrink-0">
          {canCreateOrder ? (
            <Link
              to={`${ROUTES.ORDER_CREATE}?customer_id=${customer.id}`}
              className="btn btn-outline-dark btn-sm"
            >
              Create order
            </Link>
          ) : null}
          {manager ? (
            <Link
              to={ROUTES.CUSTOMER_EDIT(customer.id)}
              className="btn btn-dark btn-sm inline-flex items-center gap-2"
            >
              <Icon icon="heroicons:pencil-square" />
              Edit
            </Link>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-12 gap-5">
        <div className="xl:col-span-8 col-span-12 space-y-5">
          <section className="card">
            <header className="card-header flex flex-wrap items-center justify-between gap-3 !py-3">
              <h4 className="card-title mb-0">Last order placed</h4>
              <Link
                to={`${ROUTES.ORDERS}?customer_id=${customer.id}`}
                className="text-sm text-primary-500 hover:underline"
              >
                View all orders
              </Link>
            </header>
            <div className="card-body px-5 pb-5 pt-3">
              {!lastOrder ? (
                <p className="text-sm text-slate-500 mb-0">No orders yet.</p>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1.5">
                      <Link
                        to={ROUTES.ORDER_SHOW(lastOrder.id)}
                        className="table-row-link text-base font-semibold"
                      >
                        {lastOrder.display_name || lastOrder.name || `#${lastOrder.number}`}
                      </Link>
                      <div className="flex flex-wrap gap-2">
                        {lastOrder.is_paid ? (
                          <StatusBadge type="boolean" value label="Paid" />
                        ) : (
                          <span className="badge bg-warning-100 text-warning-700">
                            Payment pending
                          </span>
                        )}
                        <StatusBadge
                          type="order_status"
                          value={lastOrder.status}
                          label={lastOrder.status_label || lastOrder.status}
                        />
                      </div>
                      <div className="text-sm text-slate-500">
                        {formatOrderDateTime(lastOrder.created_at)}
                      </div>
                    </div>
                    <div className="text-base font-semibold text-slate-900 dark:text-white whitespace-nowrap tabular-nums">
                      {formatOrderMoney(lastOrder.total_price)}
                    </div>
                  </div>

                  <div className="space-y-3 border-t border-slate-100 dark:border-slate-700 pt-3">
                    {(lastOrder.items || []).map((item) => (
                      <div key={item.id} className="flex items-center gap-3">
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt=""
                            className="w-12 h-12 rounded object-cover bg-slate-100 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded bg-slate-100 dark:bg-slate-700 shrink-0" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="font-medium text-slate-900 dark:text-white">
                            {item.title}
                            {item.variant_title ? ` (${item.variant_title})` : ''}
                          </div>
                          <div className="text-sm text-slate-500">× {item.quantity}</div>
                        </div>
                        <div className="text-sm font-medium whitespace-nowrap tabular-nums">
                          {formatOrderMoney(item.line_total)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="card">
            <header className="card-header">
              <h4 className="card-title mb-0">Timeline</h4>
            </header>
            <div className="card-body p-5">
              <OrderActivityTimeline
                logs={customer.app_logs || []}
                canComment={manager}
                submitting={commenting}
                onSubmitComment={submitComment}
                placeholder="Leave a comment..."
              />
            </div>
          </section>
        </div>

        <aside className="xl:col-span-4 col-span-12 space-y-5">
          <SidebarSection
            title="Contact information"
            action={
              manager ? (
                <Link to={ROUTES.CUSTOMER_EDIT(customer.id)} className="text-slate-400 hover:text-slate-700">
                  <Icon icon="heroicons:ellipsis-horizontal" className="text-lg" />
                </Link>
              ) : null
            }
          >
            <div className="flex items-center justify-between gap-2">
              <span className="break-all">{customer.email || 'No email provided.'}</span>
              {customer.email ? (
                <button
                  type="button"
                  className="text-slate-400 hover:text-slate-700"
                  onClick={() => copyText(customer.email)}
                  aria-label="Copy email"
                >
                  <Icon icon="heroicons-outline:clipboard" />
                </button>
              ) : null}
            </div>
            <div>{customer.phone || 'No phone provided.'}</div>
          </SidebarSection>

          <SidebarSection
            title="Default address"
            action={
              manager ? (
                <Link to={ROUTES.CUSTOMER_EDIT(customer.id)} className="text-slate-400 hover:text-slate-700">
                  <Icon icon="heroicons:pencil-square" />
                </Link>
              ) : null
            }
          >
            {defaultAddress ? (
              <div className="space-y-0.5 text-slate-700 dark:text-slate-200">
                {addressLines(defaultAddress).map((line) => (
                  <div key={line}>{line}</div>
                ))}
              </div>
            ) : (
              <div className="text-slate-500">No default address.</div>
            )}
          </SidebarSection>

          <SidebarSection title="Marketing">
            <StatusBadge
              type="email_marketing"
              value={customer.email_marketing_state}
              label={customer.email_marketing_state_label || customer.email_marketing_state}
            />
          </SidebarSection>

          <SidebarSection
            title="Tags"
            action={
              manager ? (
                <Link to={ROUTES.CUSTOMER_EDIT(customer.id)} className="text-sm text-primary-500 hover:underline">
                  Edit
                </Link>
              ) : null
            }
          >
            {tags.length ? (
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => (
                  <span key={tag} className="badge bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                    {tag}
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-slate-500">No tags.</div>
            )}
          </SidebarSection>
        </aside>
      </div>
    </>
  )
}

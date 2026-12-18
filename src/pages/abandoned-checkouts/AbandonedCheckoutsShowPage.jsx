import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import { LoadingBlock } from '../../components/ui/Spinner'
import abandonedCheckoutService from '../../services/abandonedCheckoutService'
import { ROUTES } from '../../constants/routes'
import { canAccessStaffOrders, canManageOrders } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { formatOrderDateTime, formatOrderMoney } from '../../utils/orderUi'
import { getFormErrorMessage } from '../../utils/userFormValidation'

function emailBadgeClass(status) {
  if (status === 'sent') return 'bg-success-100 text-success-700'
  return 'bg-warning-100 text-warning-700'
}

function recoveryBadgeClass(status) {
  if (status === 'recovered') return 'bg-success-100 text-success-700'
  return 'bg-warning-100 text-warning-700'
}

function addressBlock(address) {
  if (!address || typeof address !== 'object') return null
  const lines = [
    [address.first_name, address.last_name].filter(Boolean).join(' '),
    address.address1,
    address.address2,
    [address.city, address.postal_code || address.zip].filter(Boolean).join(' '),
    address.country || (address.territory_code === 'EG' ? 'Egypt' : address.territory_code),
    address.phone,
  ].filter(Boolean)

  if (!lines.length) return null

  return (
    <div className="text-sm text-slate-700 dark:text-slate-200 space-y-0.5">
      {lines.map((line) => (
        <div key={line}>{line}</div>
      ))}
    </div>
  )
}

export default function AbandonedCheckoutsShowPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const staff = canAccessStaffOrders(user)
  const manager = canManageOrders(user)

  const [checkout, setCheckout] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [note, setNote] = useState('')
  const [savingNote, setSavingNote] = useState(false)
  const [sendingRecovery, setSendingRecovery] = useState(false)

  const load = async () => {
    setLoading(true)
    setLoadError('')
    try {
      const item = await abandonedCheckoutService.show(id)
      setCheckout(item)
      setNote(item.admin_note || '')
    } catch (err) {
      setLoadError(getFormErrorMessage(err, 'Failed to load abandoned checkout.') || 'Failed to load abandoned checkout.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!staff) return
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, staff])

  const handleSaveNote = async () => {
    setSavingNote(true)
    try {
      const response = await abandonedCheckoutService.updateNote(id, note)
      setCheckout(response.data)
      toast.fromResponse(response, { fallback: 'Note saved.' })
    } catch (err) {
      toast.fromError(err, 'Failed to save note.')
    } finally {
      setSavingNote(false)
    }
  }

  const handleSendRecovery = async () => {
    setSendingRecovery(true)
    try {
      const response = await abandonedCheckoutService.sendRecovery(id)
      setCheckout(response.data)
      toast.fromResponse(response, { fallback: 'Recovery email queued.' })
    } catch (err) {
      toast.fromError(
        err,
        err.response?.data?.errors?.email?.[0] ||
          'Recovery email is not configured yet.',
      )
    } finally {
      setSendingRecovery(false)
    }
  }

  if (!staff) {
    return <Alert variant="danger">You do not have permission to view abandoned checkouts.</Alert>
  }

  if (loading) {
    return <LoadingBlock label="Loading abandoned checkout..." />
  }

  if (loadError) {
    return (
      <Alert variant="danger" className="mb-4">
        {loadError}
      </Alert>
    )
  }

  if (!checkout) return null

  const items = checkout.items || []
  const totals = checkout.totals || {}
  const noteDirty = (note || '') !== (checkout.admin_note || '')

  return (
    <>
      <div className="users-page-toolbar">
        <div>
          <Link
            to={ROUTES.ABANDONED_CHECKOUTS}
            className="inline-flex items-center gap-1 text-sm text-slate-500 mb-2"
          >
            <Icon icon="heroicons-outline:arrow-left" />
            Abandoned checkouts
          </Link>
          <Breadcrumb
            items={[
              { label: 'Abandoned checkouts', to: ROUTES.ABANDONED_CHECKOUTS },
              { label: checkout.name || `#${checkout.id}` },
            ]}
            className="users-page-breadcrumb"
          />
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <h1 className="text-xl font-semibold text-slate-900 dark:text-white mb-0">
              {checkout.name || `#${checkout.id}`}
            </h1>
            <span className={`badge ${recoveryBadgeClass(checkout.recovery_status)}`}>
              {checkout.recovery_status_label || 'Not recovered'}
            </span>
            <span className={`badge ${emailBadgeClass(checkout.email_status)}`}>
              {checkout.email_status_label || 'Email not sent'}
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1 mb-0">
            {[checkout.region, formatOrderDateTime(checkout.abandoned_at || checkout.created_at)]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>

        {manager ? (
          <div className="users-page-toolbar-actions">
            <button
              type="button"
              className="btn btn-outline-dark btn-sm"
              disabled={sendingRecovery || checkout.recovery_status === 'recovered'}
              onClick={handleSendRecovery}
            >
              {sendingRecovery ? 'Sending...' : 'Send recovery email'}
            </button>
          </div>
        ) : null}
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <section className="card">
            <header className="card-header flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="card-title mb-0">Checkout details</h4>
                <p className="text-sm text-slate-500 mb-0 mt-1">From {checkout.source || 'Online Store'}</p>
              </div>
            </header>
            <div className="card-body p-5 space-y-4">
              {items.length === 0 ? (
                <p className="text-sm text-slate-500 mb-0">No line items on this checkout.</p>
              ) : (
                items.map((line) => (
                  <div key={line.id || line.variant_id} className="flex gap-3 items-start">
                    {line.image_url ? (
                      <img
                        src={line.image_url}
                        alt=""
                        className="w-12 h-12 rounded object-cover bg-slate-100"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded bg-slate-100 dark:bg-slate-700" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="font-medium text-slate-900 dark:text-white">
                        {line.product_name || line.title || 'Item'}
                        {line.variant_title ? ` (${line.variant_title})` : ''}
                      </div>
                      <div className="text-sm text-slate-500">
                        {formatOrderMoney(line.unit_price)} × {line.quantity}
                      </div>
                    </div>
                    <div className="text-sm font-medium whitespace-nowrap">
                      {formatOrderMoney(line.line_total)}
                    </div>
                  </div>
                ))
              )}

              <div className="border-t border-slate-100 dark:border-slate-700 pt-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal · {totals.items_count ?? items.length} items</span>
                  <span>{formatOrderMoney(totals.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping{totals.shipping_label ? ` · ${totals.shipping_label}` : ''}</span>
                  <span>{formatOrderMoney(totals.shipping)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Estimated tax</span>
                  <span>{formatOrderMoney(totals.tax ?? 0)}</span>
                </div>
                <div className="flex justify-between font-semibold text-base pt-1">
                  <span>Total</span>
                  <span>{formatOrderMoney(totals.total || checkout.total_price)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>To be paid by customer</span>
                  <span>{formatOrderMoney(totals.total || checkout.total_price)}</span>
                </div>
              </div>
            </div>
          </section>

          <section className="card">
            <header className="card-header">
              <h4 className="card-title mb-0">Notes</h4>
            </header>
            <div className="card-body p-5 space-y-3">
              <textarea
                className="form-control"
                rows={3}
                placeholder="Add a note to this checkout."
                value={note}
                onChange={(e) => setNote(e.target.value)}
                disabled={!manager}
              />
              {manager ? (
                <div className="flex justify-end">
                  <button
                    type="button"
                    className="btn btn-dark btn-sm"
                    disabled={!noteDirty || savingNote}
                    onClick={handleSaveNote}
                  >
                    {savingNote ? 'Saving...' : 'Save'}
                  </button>
                </div>
              ) : null}
            </div>
          </section>
        </div>

        <aside className="space-y-5">
          <section className="card">
            <header className="card-header">
              <h4 className="card-title mb-0">Customer</h4>
            </header>
            <div className="card-body p-5 space-y-4 text-sm">
              <div>
                {checkout.customer_id ? (
                  <Link to={ROUTES.CUSTOMER_SHOW(checkout.customer_id)} className="table-row-link font-medium">
                    {checkout.customer_name}
                  </Link>
                ) : (
                  <div className="font-medium text-slate-900 dark:text-white">{checkout.customer_name}</div>
                )}
              </div>

              <div>
                <div className="text-xs uppercase tracking-wide text-slate-500 mb-1">Contact information</div>
                <div>{checkout.email || 'No email provided.'}</div>
                <div>{checkout.phone || 'No phone provided.'}</div>
                <div className="text-slate-500 mt-1">
                  {checkout.customer_id ? 'Has account.' : 'No account.'}
                </div>
              </div>

              <div>
                <div className="text-xs uppercase tracking-wide text-slate-500 mb-1">Shipping address</div>
                {addressBlock(checkout.shipping_address) || (
                  <div className="text-slate-500">No shipping address yet.</div>
                )}
              </div>

              <div>
                <div className="text-xs uppercase tracking-wide text-slate-500 mb-1">Billing address</div>
                <div className="text-slate-500">Same as shipping address.</div>
              </div>

              <div>
                <div className="text-xs uppercase tracking-wide text-slate-500 mb-1">Marketing</div>
                <div className="text-slate-500">
                  {checkout.marketing
                    ? String(checkout.marketing).replaceAll('_', ' ')
                    : 'Not subscribed to any channels.'}
                </div>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </>
  )
}

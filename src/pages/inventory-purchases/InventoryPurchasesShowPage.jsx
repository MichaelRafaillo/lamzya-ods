import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import InventoryDocumentStatusBadge from '../../components/inventory/InventoryDocumentStatusBadge'
import { LoadingBlock } from '../../components/ui/Spinner'
import inventoryPurchaseService from '../../services/inventoryPurchaseService'
import { ROUTES } from '../../constants/routes'
import { canManageInventory } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useToast } from '../../contexts/ToastContext'

export default function InventoryPurchasesShowPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const confirm = useConfirm()
  const toast = useToast()
  const manager = canManageInventory(user)

  const [purchase, setPurchase] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [acting, setActing] = useState(false)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await inventoryPurchaseService.show(id)
      setPurchase(data)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load purchase.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const handleReceive = async () => {
    try {
      await confirm({
        title: 'Receive stock',
        message:
          'This will increase on-hand quantities and create purchase transactions. Continue?',
        confirmText: 'Receive',
        variant: 'primary',
        onConfirm: async () => {
          setActing(true)
          try {
            const response = await inventoryPurchaseService.receive(id)
            toast.fromResponse(response, { fallback: 'Stock received.' })
            await load()
          } finally {
            setActing(false)
          }
        },
      })
    } catch (err) {
      toast.fromError(err, 'Failed to receive stock.')
    }
  }

  const handleCancel = async () => {
    try {
      await confirm({
        title: 'Cancel receipt',
        message: 'This draft will be marked cancelled.',
        confirmText: 'Cancel receipt',
        variant: 'danger',
        onConfirm: async () => {
          setActing(true)
          try {
            const response = await inventoryPurchaseService.cancel(id)
            toast.fromResponse(response, { fallback: 'Purchase cancelled.' })
            await load()
          } finally {
            setActing(false)
          }
        },
      })
    } catch (err) {
      toast.fromError(err, 'Failed to cancel purchase.')
    }
  }

  if (loading) {
    return (
      <>
        <Breadcrumb items={[{ label: 'Purchases', to: ROUTES.INVENTORY_PURCHASES }, { label: '…' }]} />
        <div className="card">
          <LoadingBlock label="Loading purchase..." />
        </div>
      </>
    )
  }

  if (error && !purchase) {
    return (
      <Alert variant="danger" onClose={() => setError('')}>
        {error}
      </Alert>
    )
  }

  if (!purchase) {
    return null
  }

  const isDraft = purchase.status === 'draft'

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Purchases', to: ROUTES.INVENTORY_PURCHASES },
          { label: purchase.reference ? purchase.reference : `#${purchase.id}` },
        ]}
      />

      <div className="card">
        <header className="card-header flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="card-title">
              Purchase receipt #{purchase.id}
              {purchase.reference ? ` · ${purchase.reference}` : ''}
            </h4>
            <p className="text-sm text-slate-500 mt-1 mb-0 font-normal">
              Into {purchase.inventory_name || '—'}
            </p>
          </div>
          <InventoryDocumentStatusBadge
            status={purchase.status}
            label={purchase.status_label || purchase.status}
          />
        </header>
        <div className="card-body p-6 space-y-4">
          {purchase.notes ? (
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-0">{purchase.notes}</p>
          ) : null}
          <p className="text-sm text-slate-500 mb-0">
            Created by {purchase.creator_name || '—'} ·{' '}
            {purchase.created_at ? new Date(purchase.created_at).toLocaleString() : '—'}
          </p>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700">
              <thead className="bg-slate-200 dark:bg-slate-700">
                <tr>
                  <th className="table-th text-left">Product</th>
                  <th className="table-th text-left">Variant</th>
                  <th className="table-th text-left">SKU</th>
                  <th className="table-th text-left">Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700">
                {(purchase.items || []).map((item) => (
                  <tr key={item.id}>
                    <td className="table-td">{item.variant?.product_name || '—'}</td>
                    <td className="table-td">{item.variant?.title || '—'}</td>
                    <td className="table-td">{item.variant?.sku || '—'}</td>
                    <td className="table-td">{item.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            {manager && isDraft && (
              <>
                <Link
                  to={ROUTES.INVENTORY_PURCHASE_EDIT(purchase.id)}
                  className="btn btn-outline-dark btn-sm inline-flex items-center gap-2"
                >
                  <Icon icon="heroicons:pencil-square" />
                  Edit
                </Link>
                <button
                  type="button"
                  className="btn btn-dark btn-sm"
                  disabled={acting}
                  onClick={handleReceive}
                >
                  Receive stock
                </button>
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm"
                  disabled={acting}
                  onClick={handleCancel}
                >
                  Cancel receipt
                </button>
              </>
            )}
            <Link to={ROUTES.INVENTORY_PURCHASES} className="btn btn-outline-dark btn-sm">
              Back to list
            </Link>
          </div>
        </div>
      </div>
    </>
  )
}

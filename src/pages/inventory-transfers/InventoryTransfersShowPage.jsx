import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import InventoryDocumentStatusBadge from '../../components/inventory/InventoryDocumentStatusBadge'
import { LoadingBlock } from '../../components/ui/Spinner'
import inventoryTransferService from '../../services/inventoryTransferService'
import { ROUTES } from '../../constants/routes'
import { canManageInventory } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useToast } from '../../contexts/ToastContext'

export default function InventoryTransfersShowPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const confirm = useConfirm()
  const toast = useToast()
  const manager = canManageInventory(user)

  const [transfer, setTransfer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [acting, setActing] = useState(false)

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await inventoryTransferService.show(id)
      setTransfer(data)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load transfer.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const handleApprove = async () => {
    try {
      await confirm({
        title: 'Approve transfer',
        message: 'Stock will move from the source to the destination. Continue?',
        confirmText: 'Approve',
        variant: 'primary',
        onConfirm: async () => {
          setActing(true)
          try {
            const response = await inventoryTransferService.approve(id)
            toast.fromResponse(response, { fallback: 'Transfer approved.' })
            await load()
          } finally {
            setActing(false)
          }
        },
      })
    } catch (err) {
      if (err?.message !== 'cancelled') {
        toast.fromError(err, 'Failed to approve transfer.')
      }
    }
  }

  const handleCancel = async () => {
    try {
      await confirm({
        title: 'Cancel transfer',
        message: 'This draft transfer will be marked cancelled.',
        confirmText: 'Cancel transfer',
        variant: 'danger',
        onConfirm: async () => {
          setActing(true)
          try {
            const response = await inventoryTransferService.cancel(id)
            toast.fromResponse(response, { fallback: 'Transfer cancelled.' })
            await load()
          } finally {
            setActing(false)
          }
        },
      })
    } catch (err) {
      if (err?.message !== 'cancelled') {
        toast.fromError(err, 'Failed to cancel transfer.')
      }
    }
  }

  if (loading) {
    return (
      <>
        <Breadcrumb items={[{ label: 'Transfers', to: ROUTES.INVENTORY_TRANSFERS }, { label: '…' }]} />
        <div className="card">
          <LoadingBlock label="Loading transfer..." />
        </div>
      </>
    )
  }

  if (error && !transfer) {
    return (
      <Alert variant="danger" onClose={() => setError('')}>
        {error}
      </Alert>
    )
  }

  if (!transfer) {
    return null
  }

  const isDraft = transfer.status === 'draft'

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Transfers', to: ROUTES.INVENTORY_TRANSFERS },
          { label: `#${transfer.id}` },
        ]}
      />

      <div className="space-y-5">
        <div className="card">
          <header className="card-header flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="card-title">Transfer #{transfer.id}</h4>
              <p className="text-sm text-slate-500 mt-1 mb-0 font-normal">
                {transfer.from_inventory_name} → {transfer.to_inventory_name}
              </p>
            </div>
            <InventoryDocumentStatusBadge
              status={transfer.status}
              label={transfer.status_label || transfer.status}
            />
          </header>
          <div className="card-body p-6 space-y-4">
            <p className="text-sm text-slate-500 mb-0">
              Created by {transfer.creator_name || '—'} ·{' '}
              {transfer.created_at ? new Date(transfer.created_at).toLocaleString() : '—'}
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
                  {(transfer.items || []).map((item) => (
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
                    to={ROUTES.INVENTORY_TRANSFER_EDIT(transfer.id)}
                    className="btn btn-outline-dark btn-sm inline-flex items-center gap-2"
                  >
                    <Icon icon="heroicons:pencil-square" />
                    Edit
                  </Link>
                  <button
                    type="button"
                    className="btn btn-dark btn-sm"
                    disabled={acting}
                    onClick={handleApprove}
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-dark btn-sm"
                    disabled={acting}
                    onClick={handleCancel}
                  >
                    Cancel transfer
                  </button>
                </>
              )}
              <Link to={ROUTES.INVENTORY_TRANSFERS} className="btn btn-outline-dark btn-sm">
                Back to list
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

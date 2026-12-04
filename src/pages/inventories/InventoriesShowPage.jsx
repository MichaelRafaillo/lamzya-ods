import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import { LoadingBlock } from '../../components/ui/Spinner'
import inventoryService from '../../services/inventoryService'
import inventoryStockService from '../../services/inventoryStockService'
import inventoryTransactionService from '../../services/inventoryTransactionService'
import { ROUTES } from '../../constants/routes'
import { canManageInventory } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'

function formatDateTime(value) {
  if (!value) return '—'
  try {
    return new Date(value).toLocaleString()
  } catch {
    return value
  }
}

export default function InventoriesShowPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const manager = canManageInventory(user)

  const [inventory, setInventory] = useState(null)
  const [stock, setStock] = useState([])
  const [transactions, setTransactions] = useState([])
  const [txMeta, setTxMeta] = useState(null)
  const [txPage, setTxPage] = useState(1)

  const [loading, setLoading] = useState(true)
  const [txLoading, setTxLoading] = useState(false)
  const [error, setError] = useState('')

  const [editingVariantId, setEditingVariantId] = useState(null)
  const [editQty, setEditQty] = useState('')
  const [editingReservedVariantId, setEditingReservedVariantId] = useState(null)
  const [editReserved, setEditReserved] = useState('')
  const [adjustingVariantId, setAdjustingVariantId] = useState(null)
  const [adjustDelta, setAdjustDelta] = useState('')
  const [saving, setSaving] = useState(false)

  const loadStock = useCallback(async () => {
    const stockRows = await inventoryStockService.list(id)
    setStock(stockRows || [])
  }, [id])

  const loadTransactions = useCallback(
    async (page = 1) => {
      setTxLoading(true)
      try {
        const result = await inventoryTransactionService.list(id, { page, per_page: 10 })
        setTransactions(result.data || [])
        setTxMeta(result.meta || null)
        setTxPage(page)
      } catch (err) {
        toast.fromError(err, 'Failed to load transactions.')
      } finally {
        setTxLoading(false)
      }
    },
    [id, toast],
  )

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const inv = await inventoryService.show(id)
      setInventory(inv)
      await Promise.all([loadStock(), loadTransactions(1)])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load inventory.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const cancelEdit = () => {
    setEditingVariantId(null)
    setEditQty('')
    setEditingReservedVariantId(null)
    setEditReserved('')
    setAdjustingVariantId(null)
    setAdjustDelta('')
  }

  const saveQty = async (variantId) => {
    setSaving(true)
    try {
      const response = await inventoryStockService.update(id, variantId, {
        quantity: Number(editQty) || 0,
      })
      toast.fromResponse(response, { fallback: 'Stock updated successfully.' })
      cancelEdit()
      await loadStock()
      await loadTransactions(txPage)
    } catch (err) {
      toast.fromError(err, 'Failed to update stock.')
    } finally {
      setSaving(false)
    }
  }

  const saveReserved = async (variantId) => {
    setSaving(true)
    try {
      const response = await inventoryStockService.updateReserved(id, variantId, {
        reserved_quantity: Number(editReserved) || 0,
      })
      toast.fromResponse(response, { fallback: 'Reserved quantity updated.' })
      cancelEdit()
      await loadStock()
      await loadTransactions(txPage)
    } catch (err) {
      toast.fromError(err, 'Failed to update reserved quantity.')
    } finally {
      setSaving(false)
    }
  }

  const saveAdjust = async (variantId) => {
    const delta = Number(adjustDelta)
    if (!delta || Number.isNaN(delta)) {
      toast.fromError({ message: 'Enter a non-zero adjustment.' }, 'Invalid adjustment.')
      return
    }

    setSaving(true)
    try {
      const response = await inventoryStockService.adjust(id, variantId, {
        quantity_delta: delta,
      })
      toast.fromResponse(response, { fallback: 'Stock adjusted successfully.' })
      cancelEdit()
      await loadStock()
      await loadTransactions(txPage)
    } catch (err) {
      toast.fromError(err, 'Failed to adjust stock.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <>
        <Breadcrumb items={[{ label: 'Inventories', to: ROUTES.INVENTORIES }, { label: '…' }]} />
        <div className="card">
          <LoadingBlock label="Loading inventory..." />
        </div>
      </>
    )
  }

  if (error && !inventory) {
    return (
      <Alert variant="danger" onClose={() => setError('')}>
        {error}
      </Alert>
    )
  }

  if (!inventory) {
    return null
  }

  const stockColSpan = manager ? 8 : 7

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Inventories', to: ROUTES.INVENTORIES },
          { label: inventory.name },
        ]}
      />

      <div className="space-y-5 profile-page">
        <div className="user-show-hero">
          <div className="user-show-hero-banner" />

          <div className="user-show-hero-content">
            <div className="user-show-identity">
              <div className="user-show-avatar">
                <Icon
                  icon="heroicons-outline:building-storefront"
                  className="user-show-avatar-icon"
                />
              </div>
              <div className="user-show-meta">
                <div className="user-show-name">{inventory.name}</div>
                <div className="user-show-role">{inventory.code}</div>
              </div>
            </div>

            <div className="user-show-actions">
              {manager && (
                <>
                  <Link
                    to={ROUTES.INVENTORY_PURCHASE_CREATE}
                    className="btn btn-outline-dark btn-sm inline-flex items-center gap-2"
                  >
                    <Icon icon="heroicons-outline:truck" />
                    Purchase receipt
                  </Link>
                  <Link
                    to={ROUTES.INVENTORY_TRANSFER_CREATE}
                    className="btn btn-outline-dark btn-sm inline-flex items-center gap-2"
                  >
                    <Icon icon="heroicons-outline:arrow-path" />
                    New transfer
                  </Link>
                  <Link
                    to={ROUTES.INVENTORY_EDIT(inventory.id)}
                    className="btn btn-dark btn-sm inline-flex items-center gap-2"
                  >
                    <Icon icon="heroicons:pencil-square" />
                    Edit
                  </Link>
                </>
              )}
              <Link to={ROUTES.INVENTORIES} className="btn btn-outline-dark btn-sm">
                Back
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-6">
          <div className="lg:col-span-4 col-span-12">
            <div className="card h-full">
              <header className="card-header">
                <h4 className="card-title">Info</h4>
              </header>
              <div className="card-body p-6">
                <ul className="list space-y-8">
                  <li className="flex space-x-3 rtl:space-x-reverse">
                    <div className="user-show-info-icon">
                      <Icon icon="heroicons:hashtag" />
                    </div>
                    <div className="flex-1">
                      <div className="user-show-info-label">Code</div>
                      <div className="user-show-info-value">{inventory.code}</div>
                    </div>
                  </li>
                  <li className="flex space-x-3 rtl:space-x-reverse">
                    <div className="user-show-info-icon">
                      <Icon icon="heroicons:map-pin" />
                    </div>
                    <div className="flex-1">
                      <div className="user-show-info-label">Address</div>
                      <div className="user-show-info-value">{inventory.address || '—'}</div>
                    </div>
                  </li>
                  <li className="flex space-x-3 rtl:space-x-reverse">
                    <div className="user-show-info-icon">
                      <Icon icon="heroicons:check-circle" />
                    </div>
                    <div className="flex-1">
                      <div className="user-show-info-label">Status</div>
                      <div className="user-show-info-value">
                        <span
                          className={`user-show-status ${
                            inventory.is_active ? 'is-active' : 'is-inactive'
                          }`}
                        >
                          {inventory.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 col-span-12">
            <div className="card h-full">
              <header className="card-header">
                <h4 className="card-title">Stock levels</h4>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-0 font-normal">
                  On-hand, reserved, and available quantities per variant.
                </p>
              </header>
              <div className="card-body px-6 pb-6 pt-6">
                {error && (
                  <Alert variant="danger" className="mb-4" onClose={() => setError('')}>
                    {error}
                  </Alert>
                )}

                <div className="overflow-x-auto -mx-6">
                  <div className="inline-block min-w-full align-middle">
                    <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700">
                      <thead className="bg-slate-200 dark:bg-slate-700">
                        <tr>
                          <th className="table-th text-left">Product</th>
                          <th className="table-th text-left">Variant</th>
                          <th className="table-th text-left">SKU</th>
                          <th className="table-th text-left">Qty</th>
                          <th className="table-th text-left">Reserved</th>
                          <th className="table-th text-left">Available</th>
                          {manager && <th className="table-th text-left">Actions</th>}
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700">
                        {stock.length === 0 && (
                          <tr>
                            <td className="table-td table-empty-cell" colSpan={stockColSpan}>
                              <div className="text-center py-8 text-slate-500 text-sm">
                                No stock rows yet. Create products with variants to see stock here.
                              </div>
                            </td>
                          </tr>
                        )}

                        {stock.map((row) => {
                          const variantId = row.variant_id
                          const isEditingQty = editingVariantId === variantId
                          const isEditingReserved = editingReservedVariantId === variantId
                          const isAdjusting = adjustingVariantId === variantId

                          return (
                            <tr key={row.id} className="even:bg-slate-50 dark:even:bg-slate-700/50">
                              <td className="table-td">{row.variant?.product_name || '—'}</td>
                              <td className="table-td">{row.variant?.title || '—'}</td>
                              <td className="table-td">{row.variant?.sku || '—'}</td>
                              <td className="table-td">
                                {isEditingQty ? (
                                  <input
                                    type="number"
                                    min={0}
                                    className="form-control py-1 w-20 text-sm"
                                    value={editQty}
                                    onChange={(e) => setEditQty(e.target.value)}
                                  />
                                ) : (
                                  row.quantity
                                )}
                              </td>
                              <td className="table-td">
                                {isEditingReserved ? (
                                  <input
                                    type="number"
                                    min={0}
                                    className="form-control py-1 w-20 text-sm"
                                    value={editReserved}
                                    onChange={(e) => setEditReserved(e.target.value)}
                                  />
                                ) : (
                                  row.reserved_quantity
                                )}
                              </td>
                              <td className="table-td">{row.available_quantity}</td>
                              {manager && (
                                <td className="table-td">
                                  {isEditingQty ? (
                                    <div className="flex flex-wrap gap-1">
                                      <button
                                        type="button"
                                        className="btn btn-dark btn-sm"
                                        disabled={saving}
                                        onClick={() => saveQty(variantId)}
                                      >
                                        Save
                                      </button>
                                      <button
                                        type="button"
                                        className="btn btn-outline-dark btn-sm"
                                        onClick={cancelEdit}
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ) : isEditingReserved ? (
                                    <div className="flex flex-wrap gap-1">
                                      <button
                                        type="button"
                                        className="btn btn-dark btn-sm"
                                        disabled={saving}
                                        onClick={() => saveReserved(variantId)}
                                      >
                                        Save
                                      </button>
                                      <button
                                        type="button"
                                        className="btn btn-outline-dark btn-sm"
                                        onClick={cancelEdit}
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ) : isAdjusting ? (
                                    <div className="flex flex-wrap items-center gap-1">
                                      <input
                                        type="number"
                                        className="form-control py-1 w-20 text-sm"
                                        placeholder="±"
                                        value={adjustDelta}
                                        onChange={(e) => setAdjustDelta(e.target.value)}
                                      />
                                      <button
                                        type="button"
                                        className="btn btn-dark btn-sm"
                                        disabled={saving}
                                        onClick={() => saveAdjust(variantId)}
                                      >
                                        Apply
                                      </button>
                                      <button
                                        type="button"
                                        className="btn btn-outline-dark btn-sm"
                                        onClick={cancelEdit}
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex flex-wrap gap-1">
                                      <button
                                        type="button"
                                        className="btn btn-outline-dark btn-sm"
                                        onClick={() => {
                                          cancelEdit()
                                          setEditingVariantId(variantId)
                                          setEditQty(String(row.quantity))
                                        }}
                                      >
                                        Set qty
                                      </button>
                                      <button
                                        type="button"
                                        className="btn btn-outline-dark btn-sm"
                                        onClick={() => {
                                          cancelEdit()
                                          setAdjustingVariantId(variantId)
                                          setAdjustDelta('')
                                        }}
                                      >
                                        Adjust
                                      </button>
                                      <button
                                        type="button"
                                        className="btn btn-outline-dark btn-sm"
                                        onClick={() => {
                                          cancelEdit()
                                          setEditingReservedVariantId(variantId)
                                          setEditReserved(String(row.reserved_quantity))
                                        }}
                                      >
                                        Reserve
                                      </button>
                                    </div>
                                  )}
                                </td>
                              )}
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="col-span-12">
            <div className="card">
              <header className="card-header flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="card-title">Transaction history</h4>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-0 font-normal">
                    Immutable audit log for stock and reservation changes.
                  </p>
                </div>
                {txMeta?.total != null && (
                  <span className="badge bg-slate-900 dark:bg-slate-600 text-white">
                    {txMeta.total} total
                  </span>
                )}
              </header>
              <div className="card-body px-6 pb-6 pt-0">
                {txLoading && transactions.length === 0 ? (
                  <LoadingBlock label="Loading transactions..." />
                ) : transactions.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 mb-0 text-center">
                    No transactions yet. Changes to stock will appear here.
                  </p>
                ) : (
                  <>
                    <div className="overflow-x-auto -mx-6">
                      <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700">
                        <thead className="bg-slate-200 dark:bg-slate-700">
                          <tr>
                            <th className="table-th text-left">When</th>
                            <th className="table-th text-left">Type</th>
                            <th className="table-th text-left">Variant</th>
                            <th className="table-th text-left">Qty</th>
                            <th className="table-th text-left">Balance after</th>
                            <th className="table-th text-left">User</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700 bg-white dark:bg-slate-800">
                          {transactions.map((tx) => (
                            <tr key={tx.id} className="even:bg-slate-50 dark:even:bg-slate-700/50">
                              <td className="table-td whitespace-nowrap">
                                {formatDateTime(tx.created_at)}
                              </td>
                              <td className="table-td">{tx.type_label || tx.type}</td>
                              <td className="table-td">
                                {tx.variant?.title || tx.variant?.sku || '—'}
                              </td>
                              <td className="table-td font-medium">
                                {tx.quantity > 0 ? `+${tx.quantity}` : tx.quantity}
                              </td>
                              <td className="table-td">{tx.balance_after}</td>
                              <td className="table-td">{tx.user_name || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {txMeta && txMeta.last_page > 1 && (
                      <div className="flex justify-end gap-2 mt-4">
                        <button
                          type="button"
                          className="btn btn-outline-dark btn-sm"
                          disabled={txLoading || txPage <= 1}
                          onClick={() => loadTransactions(txPage - 1)}
                        >
                          Previous
                        </button>
                        <span className="text-sm text-slate-500 self-center">
                          Page {txMeta.current_page} of {txMeta.last_page}
                        </span>
                        <button
                          type="button"
                          className="btn btn-outline-dark btn-sm"
                          disabled={txLoading || txPage >= txMeta.last_page}
                          onClick={() => loadTransactions(txPage + 1)}
                        >
                          Next
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

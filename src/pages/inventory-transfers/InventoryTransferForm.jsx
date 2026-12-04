import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Breadcrumb from '../../components/layout/Breadcrumb'
import { LoadingBlock } from '../../components/ui/Spinner'
import FormField, { fieldControlClass } from '../../components/ui/FormField'
import InventoryLineItemsEditor from '../../components/inventory/InventoryLineItemsEditor'
import inventoryService from '../../services/inventoryService'
import inventoryStockService from '../../services/inventoryStockService'
import inventoryTransferService from '../../services/inventoryTransferService'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'
import { lineItemsFromApiItems, lineItemsToPayload } from '../../utils/inventoryLineItems'

export default function InventoryTransferForm({ mode = 'create', transferId = null }) {
  const navigate = useNavigate()
  const toast = useToast()

  const [inventories, setInventories] = useState([])
  const [sourceStock, setSourceStock] = useState([])
  const [lineItems, setLineItems] = useState([])
  const [form, setForm] = useState({
    from_inventory_id: '',
    to_inventory_id: '',
  })
  const [loading, setLoading] = useState(mode === 'edit')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    inventoryService.options().then(setInventories).catch(() => setInventories([]))
  }, [])

  useEffect(() => {
    if (!form.from_inventory_id) {
      setSourceStock([])
      return undefined
    }

    let active = true
    inventoryStockService
      .list(form.from_inventory_id)
      .then((rows) => {
        if (active) setSourceStock(rows || [])
      })
      .catch(() => {
        if (active) setSourceStock([])
      })

    return () => {
      active = false
    }
  }, [form.from_inventory_id])

  const availableByVariantId = useMemo(() => {
    const map = new Map()
    sourceStock.forEach((row) => {
      map.set(Number(row.variant_id), Number(row.available_quantity) || 0)
    })
    return map
  }, [sourceStock])

  useEffect(() => {
    if (mode !== 'edit' || !transferId) return undefined

    let active = true

    async function load() {
      setLoading(true)
      try {
        const data = await inventoryTransferService.show(transferId)
        if (!active) return
        setForm({
          from_inventory_id: String(data.from_inventory_id),
          to_inventory_id: String(data.to_inventory_id),
        })
        setLineItems(lineItemsFromApiItems(data.items))
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load transfer.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [mode, transferId])

  const totalUnits = lineItems.reduce((s, r) => s + (Number(r.quantity) || 0), 0)

  const hasOverAvailable = lineItems.some((row) => {
    const avail = availableByVariantId.get(Number(row.variant_id))
    return avail != null && Number(row.quantity) > avail
  })

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')

    const payload = {
      from_inventory_id: Number(form.from_inventory_id),
      to_inventory_id: Number(form.to_inventory_id),
      items: lineItemsToPayload(lineItems),
    }

    if (!payload.from_inventory_id || !payload.to_inventory_id) {
      setError('Select both source and destination locations.')
      setSubmitting(false)
      return
    }

    if (payload.items.length === 0) {
      setError('Add at least one variant to the line items table.')
      setSubmitting(false)
      return
    }

    if (hasOverAvailable) {
      setError('One or more lines exceed available quantity at the source.')
      setSubmitting(false)
      return
    }

    try {
      const response =
        mode === 'edit'
          ? await inventoryTransferService.update(transferId, payload)
          : await inventoryTransferService.create(payload)

      toast.fromResponse(response, {
        fallback: mode === 'edit' ? 'Transfer updated.' : 'Transfer created.',
      })
      const savedId = response.data?.id || transferId
      navigate(savedId ? ROUTES.INVENTORY_TRANSFER_SHOW(savedId) : ROUTES.INVENTORY_TRANSFERS)
    } catch (err) {
      toast.fromError(err, 'Failed to save transfer.')
    } finally {
      setSubmitting(false)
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

  const fromName = inventories.find((i) => String(i.id) === form.from_inventory_id)?.name
  const toName = inventories.find((i) => String(i.id) === form.to_inventory_id)?.name

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Transfers', to: ROUTES.INVENTORY_TRANSFERS },
          { label: mode === 'edit' ? 'Edit transfer' : 'Create transfer' },
        ]}
      />

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {error ? <p className="text-danger-500 text-sm mb-0">{error}</p> : null}

        <div className="inv-doc-form-layout has-sidebar">
          <div className="space-y-5">
            <div className="card">
              <header className="card-header">
                <h4 className="card-title">{mode === 'edit' ? 'Edit transfer' : 'New transfer'}</h4>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-0 font-normal">
                  Move stock between locations. Search products, add variants, then save as draft.
                </p>
              </header>
              <div className="card-body p-6">
                <div className="grid md:grid-cols-2 grid-cols-1 gap-5">
                  <FormField id="from_inventory_id" label="From location">
                    <select
                      id="from_inventory_id"
                      className={fieldControlClass()}
                      value={form.from_inventory_id}
                      onChange={(e) => {
                        setForm((p) => ({
                          ...p,
                          from_inventory_id: e.target.value,
                        }))
                        if (mode === 'create') setLineItems([])
                      }}
                    >
                      <option value="">Select source</option>
                      {inventories.map((inv) => (
                        <option key={inv.id} value={inv.id}>
                          {inv.name}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField id="to_inventory_id" label="To location">
                    <select
                      id="to_inventory_id"
                      className={fieldControlClass()}
                      value={form.to_inventory_id}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, to_inventory_id: e.target.value }))
                      }
                    >
                      <option value="">Select destination</option>
                      {inventories
                        .filter((inv) => String(inv.id) !== form.from_inventory_id)
                        .map((inv) => (
                          <option key={inv.id} value={inv.id}>
                            {inv.name}
                          </option>
                        ))}
                    </select>
                  </FormField>
                </div>
              </div>
            </div>

            <InventoryLineItemsEditor
              mode="transfer"
              items={lineItems}
              onChange={setLineItems}
              pickerEnabled={Boolean(form.from_inventory_id)}
              pickerDisabledHint="Select a source location first — variants are limited to available stock there."
              availableByVariantId={availableByVariantId}
            />
          </div>

          <aside className="space-y-4 product-form-sidebar-sticky">
            <div className="inv-doc-summary-card">
              <p className="product-form-band-label mb-3">Summary</p>
              <div className="inv-doc-summary-row">
                <span className="text-slate-500">From</span>
                <strong>{fromName || '—'}</strong>
              </div>
              <div className="inv-doc-summary-row">
                <span className="text-slate-500">To</span>
                <strong>{toName || '—'}</strong>
              </div>
              <div className="inv-doc-summary-row">
                <span className="text-slate-500">Lines</span>
                <strong>{lineItems.length}</strong>
              </div>
              <div className="inv-doc-summary-row">
                <span className="text-slate-500">Total units</span>
                <strong>{totalUnits}</strong>
              </div>
            </div>

            <div className="card overflow-hidden">
              <div className="product-form-actions-bar flex-col !items-stretch">
                <button type="submit" className="btn btn-dark btn-sm w-full" disabled={submitting}>
                  {submitting
                    ? 'Saving...'
                    : mode === 'edit'
                      ? 'Save changes'
                      : 'Save draft transfer'}
                </button>
                <Link
                  to={ROUTES.INVENTORY_TRANSFERS}
                  className="btn btn-outline-dark btn-sm w-full text-center"
                >
                  Cancel
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </form>
    </>
  )
}

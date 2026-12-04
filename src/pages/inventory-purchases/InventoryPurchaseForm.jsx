import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Breadcrumb from '../../components/layout/Breadcrumb'
import { LoadingBlock } from '../../components/ui/Spinner'
import FormField, { fieldControlClass } from '../../components/ui/FormField'
import InventoryLineItemsEditor from '../../components/inventory/InventoryLineItemsEditor'
import inventoryService from '../../services/inventoryService'
import inventoryPurchaseService from '../../services/inventoryPurchaseService'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'
import { lineItemsFromApiItems, lineItemsToPayload } from '../../utils/inventoryLineItems'

export default function InventoryPurchaseForm({ mode = 'create', purchaseId = null }) {
  const navigate = useNavigate()
  const toast = useToast()

  const [inventories, setInventories] = useState([])
  const [lineItems, setLineItems] = useState([])
  const [form, setForm] = useState({
    inventory_id: '',
    reference: '',
    notes: '',
  })
  const [loading, setLoading] = useState(mode === 'edit')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    inventoryService.options().then(setInventories).catch(() => setInventories([]))
  }, [])

  useEffect(() => {
    if (mode !== 'edit' || !purchaseId) return undefined

    let active = true

    async function load() {
      setLoading(true)
      try {
        const data = await inventoryPurchaseService.show(purchaseId)
        if (!active) return
        setForm({
          inventory_id: String(data.inventory_id),
          reference: data.reference || '',
          notes: data.notes || '',
        })
        setLineItems(lineItemsFromApiItems(data.items))
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load purchase.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [mode, purchaseId])

  const totalUnits = lineItems.reduce((s, r) => s + (Number(r.quantity) || 0), 0)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')

    const payload = {
      inventory_id: Number(form.inventory_id),
      reference: form.reference.trim() || null,
      notes: form.notes.trim() || null,
      items: lineItemsToPayload(lineItems),
    }

    if (!payload.inventory_id) {
      setError('Select a receiving location.')
      setSubmitting(false)
      return
    }

    if (payload.items.length === 0) {
      setError('Add at least one variant to the line items table.')
      setSubmitting(false)
      return
    }

    try {
      const response =
        mode === 'edit'
          ? await inventoryPurchaseService.update(purchaseId, payload)
          : await inventoryPurchaseService.create(payload)

      toast.fromResponse(response, {
        fallback: mode === 'edit' ? 'Purchase updated.' : 'Purchase created.',
      })
      const savedId = response.data?.id || purchaseId
      navigate(savedId ? ROUTES.INVENTORY_PURCHASE_SHOW(savedId) : ROUTES.INVENTORY_PURCHASES)
    } catch (err) {
      toast.fromError(err, 'Failed to save purchase.')
    } finally {
      setSubmitting(false)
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

  const locationName = inventories.find((i) => String(i.id) === form.inventory_id)?.name

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Purchases', to: ROUTES.INVENTORY_PURCHASES },
          { label: mode === 'edit' ? 'Edit purchase' : 'New purchase receipt' },
        ]}
      />

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {error ? <p className="text-danger-500 text-sm mb-0">{error}</p> : null}

        <div className="inv-doc-form-layout has-sidebar">
          <div className="space-y-5">
            <div className="card">
              <header className="card-header">
                <h4 className="card-title">
                  {mode === 'edit' ? 'Edit purchase receipt' : 'New purchase receipt'}
                </h4>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-0 font-normal">
                  Receive stock in bulk. Search products, add variants, save draft, then receive.
                </p>
              </header>
              <div className="card-body p-6 space-y-5">
                <div className="grid md:grid-cols-2 grid-cols-1 gap-5">
                  <FormField id="inventory_id" label="Receive into location">
                    <select
                      id="inventory_id"
                      className={fieldControlClass()}
                      value={form.inventory_id}
                      onChange={(e) => setForm((p) => ({ ...p, inventory_id: e.target.value }))}
                    >
                      <option value="">Select warehouse / shop</option>
                      {inventories.map((inv) => (
                        <option key={inv.id} value={inv.id}>
                          {inv.name}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  <FormField id="reference" label="Reference (PO / supplier)" hint="Optional">
                    <input
                      id="reference"
                      className={fieldControlClass()}
                      placeholder="e.g. PO-2026-001"
                      value={form.reference}
                      onChange={(e) => setForm((p) => ({ ...p, reference: e.target.value }))}
                    />
                  </FormField>
                </div>

                <FormField id="notes" label="Notes">
                  <textarea
                    id="notes"
                    rows={2}
                    className={fieldControlClass()}
                    placeholder="Optional notes for this receipt…"
                    value={form.notes}
                    onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  />
                </FormField>
              </div>
            </div>

            <InventoryLineItemsEditor
              mode="purchase"
              items={lineItems}
              onChange={setLineItems}
              pickerEnabled={Boolean(form.inventory_id)}
              pickerDisabledHint="Select a receiving location before adding products."
            />
          </div>

          <aside className="space-y-4 product-form-sidebar-sticky">
            <div className="inv-doc-summary-card">
              <p className="product-form-band-label mb-3">Summary</p>
              <div className="inv-doc-summary-row">
                <span className="text-slate-500">Location</span>
                <strong>{locationName || '—'}</strong>
              </div>
              <div className="inv-doc-summary-row">
                <span className="text-slate-500">Reference</span>
                <strong>{form.reference.trim() || '—'}</strong>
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
                  {submitting ? 'Saving...' : mode === 'edit' ? 'Save changes' : 'Save draft'}
                </button>
                <Link
                  to={ROUTES.INVENTORY_PURCHASES}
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

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '@iconify/react'
import Spinner from './Spinner'
import OptionRadioCard from './OptionRadioCard'
import ThemeCheckbox from './ThemeCheckbox'
import DriverPickerField from './DriverPickerField'
import { ORDER_SHIPMENT_METHODS } from '../../constants/roles'
import inventoryService from '../../services/inventoryService'

const SHIPMENT_CARD_META = {
  in_house: {
    icon: 'heroicons-outline:home',
    hint: 'Assign a driver for local delivery',
  },
  bosta: {
    icon: 'heroicons-outline:truck',
    hint: 'Hand off to Bosta courier',
  },
}

const EMPTY_FORM = {
  delivery_date: '',
  inventory_id: '',
  packaging_note: '',
  shipment_note: '',
  set_shipment: false,
  shipment_method: '',
  driver_user_id: '',
  bosta_delivery_id: '',
  bosta_tracking_number: '',
}

function defaultDeliveryDate(order) {
  if (order?.delivery_date) return order.delivery_date
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  return tomorrow.toISOString().slice(0, 10)
}

export default function ConfirmOrderModal({
  open,
  order = null,
  title = 'Confirm order',
  message = 'Set delivery details before confirming this order.',
  confirmText = 'Confirm',
  loading = false,
  onCancel,
  onSubmit,
}) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [inventories, setInventories] = useState([])

  useEffect(() => {
    if (!open) return

    let active = true
    inventoryService
      .options()
      .then((rows) => {
        if (!active) return
        const list = rows || []
        setInventories(list)
        setForm((prev) => {
          if (prev.inventory_id) return prev
          if (order?.inventory_id) return { ...prev, inventory_id: String(order.inventory_id) }
          if (list.length === 1) return { ...prev, inventory_id: String(list[0].id) }
          return prev
        })
      })
      .catch(() => {
        if (active) setInventories([])
      })

    setForm({
      delivery_date: defaultDeliveryDate(order),
      inventory_id: order?.inventory_id ? String(order.inventory_id) : '',
      packaging_note: order?.packaging_note || '',
      shipment_note: order?.shipment_note || '',
      set_shipment: Boolean(order?.shipment_method),
      shipment_method: order?.shipment_method || '',
      driver_user_id: order?.driver_user_id ? String(order.driver_user_id) : '',
      bosta_delivery_id: order?.bosta_delivery_id || '',
      bosta_tracking_number: order?.bosta_tracking_number || '',
    })

    return () => {
      active = false
    }
  }, [open, order])

  if (!open) return null

  const setField = (name, value) => {
    setForm((prev) => {
      const next = { ...prev, [name]: value }
      if (name === 'set_shipment' && !value) {
        next.shipment_method = ''
        next.driver_user_id = ''
        next.bosta_delivery_id = ''
        next.bosta_tracking_number = ''
      }
      if (name === 'shipment_method' && value !== 'in_house') {
        next.driver_user_id = ''
      }
      if (name === 'shipment_method' && value !== 'bosta') {
        next.bosta_delivery_id = ''
        next.bosta_tracking_number = ''
      }
      return next
    })
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setField(name, value)
  }

  const canSubmit =
    Boolean(form.delivery_date) &&
    Boolean(form.inventory_id) &&
    (!form.set_shipment ||
      (Boolean(form.shipment_method) &&
        (form.shipment_method !== 'in_house' || Boolean(form.driver_user_id))))

  const handleConfirm = () => {
    if (!canSubmit) return

    const payload = {
      delivery_date: form.delivery_date,
      inventory_id: Number(form.inventory_id),
      packaging_note: form.packaging_note || null,
      shipment_note: form.shipment_note || null,
    }

    if (form.set_shipment && form.shipment_method) {
      payload.shipment_method = form.shipment_method
      if (form.shipment_method === 'in_house') {
        payload.driver_user_id = Number(form.driver_user_id)
      }
      if (form.shipment_method === 'bosta') {
        payload.bosta_delivery_id = form.bosta_delivery_id || null
        payload.bosta_tracking_number = form.bosta_tracking_number || null
      }
    }

    onSubmit?.(payload)
  }

  return createPortal(
    <div
      className="confirm-modal-root"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-order-modal-title"
      aria-busy={loading}
    >
      <div
        className="confirm-modal-backdrop"
        onClick={loading ? undefined : onCancel}
      />

      <div className="confirm-modal-panel confirm-modal-panel-form">
        <div className="confirm-modal-header">
          <div className="confirm-modal-header-main">
            <div className="confirm-modal-icon confirm-modal-icon-default">
              <Icon icon="heroicons-outline:check-circle" className="text-xl" />
            </div>
            <div>
              <h4 id="confirm-order-modal-title" className="confirm-modal-title">
                {title}
              </h4>
              {message ? <p className="confirm-modal-message">{message}</p> : null}
            </div>
          </div>

          <button
            type="button"
            className="confirm-modal-close"
            onClick={onCancel}
            disabled={loading}
            aria-label="Close"
          >
            <Icon icon="heroicons-outline:x" className="text-xl" />
          </button>
        </div>

        <div className="confirm-modal-body space-y-4">
          <div>
            <label className="form-label" htmlFor="confirm_order_delivery_date">
              Delivery date
            </label>
            <input
              id="confirm_order_delivery_date"
              type="date"
              name="delivery_date"
              className="form-control py-2"
              value={form.delivery_date}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <div>
            <label className="form-label" htmlFor="confirm_order_inventory_id">
              Inventory / Warehouse
            </label>
            <select
              id="confirm_order_inventory_id"
              name="inventory_id"
              className="form-control py-2"
              value={form.inventory_id}
              onChange={handleChange}
              required
              disabled={loading}
            >
              <option value="">Select inventory</option>
              {inventories.map((inventory) => (
                <option key={inventory.id} value={inventory.id}>
                  {inventory.name}
                  {inventory.code ? ` (${inventory.code})` : ''}
                </option>
              ))}
            </select>
            <p className="text-xs text-slate-500 mt-1 mb-0">
              Confirming reserves item quantities from this warehouse.
            </p>
          </div>

          <div>
            <label className="form-label" htmlFor="confirm_packaging_note">
              Packaging note
            </label>
            <textarea
              id="confirm_packaging_note"
              name="packaging_note"
              rows={2}
              className="form-control py-2"
              value={form.packaging_note}
              onChange={handleChange}
              disabled={loading}
              placeholder="How to pack this order…"
            />
          </div>

          <div>
            <label className="form-label" htmlFor="confirm_shipment_note">
              Shipment note
            </label>
            <textarea
              id="confirm_shipment_note"
              name="shipment_note"
              rows={2}
              className="form-control py-2"
              value={form.shipment_note}
              onChange={handleChange}
              disabled={loading}
              placeholder="Delivery / courier instructions…"
            />
          </div>

          <div className="pt-1 border-t border-slate-100 dark:border-slate-700">
            <div className="flex items-start gap-2">
              <ThemeCheckbox
                checked={form.set_shipment}
                disabled={loading}
                onChange={(event) => setField('set_shipment', event.target.checked)}
                aria-label="Set shipment now"
              />
              <div className="min-w-0">
                <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  Set shipment now
                </div>
                <div className="text-xs text-slate-500">
                  Optional — can be completed later at fulfill
                </div>
              </div>
            </div>
          </div>

          {form.set_shipment ? (
            <>
              <div>
                <div className="form-label">Shipment method</div>
                <div
                  className="option-radio-grid"
                  role="radiogroup"
                  aria-label="Shipment method"
                >
                  {ORDER_SHIPMENT_METHODS.map((item) => {
                    const meta = SHIPMENT_CARD_META[item.value] || {}
                    return (
                      <OptionRadioCard
                        key={item.value}
                        name="shipment_method"
                        value={item.value}
                        checked={form.shipment_method === item.value}
                        disabled={loading}
                        onChange={handleChange}
                        icon={meta.icon}
                        title={item.label}
                        hint={meta.hint}
                      />
                    )
                  })}
                </div>
              </div>

              {form.shipment_method === 'in_house' ? (
                <div>
                  <div className="form-label">Driver</div>
                  <DriverPickerField
                    name="driver_user_id"
                    value={form.driver_user_id}
                    disabled={loading}
                    onChange={handleChange}
                    selectedDriver={order?.driver || null}
                  />
                </div>
              ) : null}

              {form.shipment_method === 'bosta' ? (
                <>
                  <div>
                    <label className="form-label" htmlFor="confirm_bosta_delivery_id">
                      Bosta delivery ID
                    </label>
                    <input
                      id="confirm_bosta_delivery_id"
                      name="bosta_delivery_id"
                      className="form-control py-2"
                      value={form.bosta_delivery_id}
                      onChange={handleChange}
                      disabled={loading}
                    />
                  </div>
                  <div>
                    <label className="form-label" htmlFor="confirm_bosta_tracking_number">
                      Bosta tracking number
                    </label>
                    <input
                      id="confirm_bosta_tracking_number"
                      name="bosta_tracking_number"
                      className="form-control py-2"
                      value={form.bosta_tracking_number}
                      onChange={handleChange}
                      disabled={loading}
                    />
                  </div>
                </>
              ) : null}
            </>
          ) : null}
        </div>

        <div className="confirm-modal-footer">
          <button
            type="button"
            className="btn btn-outline-dark btn-sm confirm-modal-cancel"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-dark btn-sm confirm-modal-confirm-btn"
            onClick={handleConfirm}
            disabled={loading || !canSubmit}
            aria-busy={loading}
          >
            {loading ? (
              <Spinner
                size="sm"
                label={confirmText}
                className="confirm-modal-btn-spinner"
              />
            ) : (
              confirmText
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

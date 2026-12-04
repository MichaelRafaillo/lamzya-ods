import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '@iconify/react'
import Spinner from './Spinner'
import OptionRadioCard from './OptionRadioCard'
import DriverPickerField from './DriverPickerField'
import { ORDER_SHIPMENT_METHODS } from '../../constants/roles'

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

export default function FulfillOrderModal({
  open,
  order,
  loading = false,
  onCancel,
  onSubmit,
}) {
  const [form, setForm] = useState({
    shipment_method: '',
    delivery_date: '',
    driver_user_id: '',
    bosta_delivery_id: '',
    bosta_tracking_number: '',
  })

  useEffect(() => {
    if (!open || !order) return

    setForm({
      shipment_method: order.shipment_method || '',
      delivery_date: order.delivery_date || '',
      driver_user_id: order.driver_user_id ? String(order.driver_user_id) : '',
      bosta_delivery_id: order.bosta_delivery_id || '',
      bosta_tracking_number: order.bosta_tracking_number || '',
    })
  }, [open, order])

  if (!open) return null

  const setField = (name, value) => {
    setForm((prev) => {
      const next = { ...prev, [name]: value }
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

  const handleConfirm = () => {
    if (!form.shipment_method || !form.delivery_date) return
    if (form.shipment_method === 'in_house' && !form.driver_user_id) return

    const payload = {
      shipment_method: form.shipment_method,
      delivery_date: form.delivery_date,
    }
    if (form.shipment_method === 'in_house') {
      payload.driver_user_id = Number(form.driver_user_id)
    }
    if (form.shipment_method === 'bosta') {
      payload.bosta_delivery_id = form.bosta_delivery_id || null
      payload.bosta_tracking_number = form.bosta_tracking_number || null
    }
    onSubmit?.(payload)
  }

  return createPortal(
    <div
      className="confirm-modal-root"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fulfill-order-modal-title"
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
              <Icon icon="heroicons-outline:truck" className="text-xl" />
            </div>
            <div>
              <h4 id="fulfill-order-modal-title" className="confirm-modal-title">
                Fulfill order
              </h4>
              <p className="confirm-modal-message">
                Set shipment details before marking this order fulfilled.
              </p>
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

          <div>
            <label className="form-label" htmlFor="fulfill_delivery_date">
              Delivery date
            </label>
            <input
              id="fulfill_delivery_date"
              type="date"
              name="delivery_date"
              className="form-control py-2"
              value={form.delivery_date}
              onChange={handleChange}
              required
              disabled={loading}
            />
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
                <label className="form-label" htmlFor="fulfill_bosta_delivery_id">
                  Bosta delivery ID
                </label>
                <input
                  id="fulfill_bosta_delivery_id"
                  name="bosta_delivery_id"
                  className="form-control py-2"
                  value={form.bosta_delivery_id}
                  onChange={handleChange}
                  disabled={loading}
                />
              </div>
              <div>
                <label className="form-label" htmlFor="fulfill_bosta_tracking_number">
                  Bosta tracking number
                </label>
                <input
                  id="fulfill_bosta_tracking_number"
                  name="bosta_tracking_number"
                  className="form-control py-2"
                  value={form.bosta_tracking_number}
                  onChange={handleChange}
                  disabled={loading}
                />
              </div>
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
            className="btn btn-sm btn-dark confirm-modal-confirm-btn"
            onClick={handleConfirm}
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? (
              <Spinner
                size="sm"
                label="Fulfill"
                className="confirm-modal-btn-spinner"
              />
            ) : (
              'Fulfill'
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}

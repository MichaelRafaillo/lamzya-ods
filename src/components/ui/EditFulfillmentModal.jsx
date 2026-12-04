import { useEffect, useState } from 'react'
import SectionModal from './SectionModal'
import OptionRadioCard from './OptionRadioCard'
import DriverPickerField from './DriverPickerField'
import { ORDER_SHIPMENT_METHODS, paymentMethodsForShipment } from '../../constants/roles'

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

export default function EditFulfillmentModal({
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
    packaging_note: '',
    shipment_note: '',
    total_shipping: '',
  })

  useEffect(() => {
    if (!open || !order) return
    setForm({
      shipment_method: order.shipment_method || '',
      delivery_date: order.delivery_date || '',
      driver_user_id: order.driver_user_id ? String(order.driver_user_id) : '',
      bosta_delivery_id: order.bosta_delivery_id || '',
      bosta_tracking_number: order.bosta_tracking_number || '',
      packaging_note: order.packaging_note || '',
      shipment_note: order.shipment_note || '',
      total_shipping: order.total_shipping ?? '',
    })
  }, [open, order])

  if (!open || !order) return null

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => {
      const next = { ...prev, [name]: value }
      if (name === 'shipment_method' && value !== 'in_house') next.driver_user_id = ''
      if (name === 'shipment_method' && value !== 'bosta') {
        next.bosta_delivery_id = ''
        next.bosta_tracking_number = ''
      }
      return next
    })
  }

  const handleConfirm = () => {
    if (form.shipment_method === 'in_house' && !form.driver_user_id) return

    const payload = {
      shipment_method: form.shipment_method || null,
      delivery_date: form.delivery_date || null,
      packaging_note: form.packaging_note || null,
      shipment_note: form.shipment_note || null,
      total_shipping: form.total_shipping === '' ? 0 : Number(form.total_shipping),
      driver_user_id:
        form.shipment_method === 'in_house' && form.driver_user_id
          ? Number(form.driver_user_id)
          : null,
      bosta_delivery_id:
        form.shipment_method === 'bosta' ? form.bosta_delivery_id || null : null,
      bosta_tracking_number:
        form.shipment_method === 'bosta' ? form.bosta_tracking_number || null : null,
    }

    const allowed = paymentMethodsForShipment(form.shipment_method || null).map(
      (item) => item.value,
    )
    if (order.payment_method && !allowed.includes(order.payment_method)) {
      payload.payment_method = null
      payload.bosta_cod_collected = null
      payload.is_paid = false
    }

    onSubmit?.(payload)
  }

  return (
    <SectionModal
      open={open}
      title="Edit fulfillment"
      message="Update shipment method, delivery date, and courier details."
      icon="heroicons-outline:truck"
      loading={loading}
      onCancel={onCancel}
      onConfirm={handleConfirm}
      confirmDisabled={form.shipment_method === 'in_house' && !form.driver_user_id}
    >
      <div>
        <div className="form-label">Shipment method</div>
        <div className="option-radio-grid" role="radiogroup" aria-label="Shipment method">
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
        <label className="form-label" htmlFor="edit_fulfill_delivery_date">
          Delivery date
        </label>
        <input
          id="edit_fulfill_delivery_date"
          type="date"
          name="delivery_date"
          className="form-control py-2"
          value={form.delivery_date}
          onChange={handleChange}
          disabled={loading}
        />
      </div>

      <div>
        <label className="form-label" htmlFor="edit_fulfill_shipping">
          Shipping fee (EGP)
        </label>
        <input
          id="edit_fulfill_shipping"
          type="number"
          min={0}
          step="0.01"
          name="total_shipping"
          className="form-control py-2"
          value={form.total_shipping}
          onChange={handleChange}
          disabled={loading}
        />
      </div>

      <div>
        <label className="form-label" htmlFor="edit_fulfill_packaging_note">
          Packaging note
        </label>
        <textarea
          id="edit_fulfill_packaging_note"
          name="packaging_note"
          rows={2}
          className="form-control py-2"
          value={form.packaging_note}
          onChange={handleChange}
          disabled={loading}
        />
      </div>

      <div>
        <label className="form-label" htmlFor="edit_fulfill_shipment_note">
          Shipment note
        </label>
        <textarea
          id="edit_fulfill_shipment_note"
          name="shipment_note"
          rows={2}
          className="form-control py-2"
          value={form.shipment_note}
          onChange={handleChange}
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
            <label className="form-label" htmlFor="edit_fulfill_bosta_id">
              Bosta delivery ID
            </label>
            <input
              id="edit_fulfill_bosta_id"
              name="bosta_delivery_id"
              className="form-control py-2"
              value={form.bosta_delivery_id}
              onChange={handleChange}
              disabled={loading}
            />
          </div>
          <div>
            <label className="form-label" htmlFor="edit_fulfill_bosta_tracking">
              Bosta tracking number
            </label>
            <input
              id="edit_fulfill_bosta_tracking"
              name="bosta_tracking_number"
              className="form-control py-2"
              value={form.bosta_tracking_number}
              onChange={handleChange}
              disabled={loading}
            />
          </div>
        </>
      ) : null}
    </SectionModal>
  )
}

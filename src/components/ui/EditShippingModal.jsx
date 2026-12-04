import { useEffect, useState } from 'react'
import SectionModal from './SectionModal'
import customerService from '../../services/customerService'

const emptyAddress = {
  first_name: '',
  last_name: '',
  company: '',
  address1: '',
  address2: '',
  city: '',
  province: '',
  zip: '',
  territory_code: 'EG',
  country: 'Egypt',
  phone: '',
}

export default function EditShippingModal({
  open,
  order,
  loading = false,
  onCancel,
  onSubmit,
}) {
  const [customers, setCustomers] = useState([])
  const [customerId, setCustomerId] = useState('')
  const [address, setAddress] = useState(emptyAddress)

  useEffect(() => {
    if (!open || !order) return
    setCustomerId(order.customer_id ? String(order.customer_id) : '')
    setAddress({
      ...emptyAddress,
      ...(order.shipping_address_snapshot || {}),
    })
  }, [open, order])

  useEffect(() => {
    if (!open) return
    let active = true
    customerService
      .options()
      .then((list) => {
        if (active) setCustomers(list || [])
      })
      .catch(() => {
        if (active) setCustomers([])
      })
    return () => {
      active = false
    }
  }, [open])

  if (!open || !order) return null

  const handleCustomerChange = (event) => {
    const nextId = event.target.value
    setCustomerId(nextId)
    const selected = customers.find((c) => String(c.id) === String(nextId))
    if (!selected) return
    setAddress((prev) => ({
      ...prev,
      first_name: selected.first_name || prev.first_name,
      last_name: selected.last_name || prev.last_name,
      phone: selected.phone || prev.phone,
    }))
  }

  const handleAddressChange = (event) => {
    const { name, value } = event.target
    setAddress((prev) => ({ ...prev, [name]: value }))
  }

  const handleConfirm = () => {
    onSubmit?.({
      customer_id: customerId ? Number(customerId) : null,
      shipping_address: {
        first_name: address.first_name || null,
        last_name: address.last_name || null,
        company: address.company || null,
        address1: address.address1 || null,
        address2: address.address2 || null,
        city: address.city || null,
        province: address.province || null,
        zip: address.zip || null,
        territory_code: address.territory_code || null,
        country: address.country || null,
        phone: address.phone || null,
      },
    })
  }

  return (
    <SectionModal
      open={open}
      title="Edit shipping"
      message="Update customer and shipping address for this order."
      icon="heroicons-outline:map-pin"
      loading={loading}
      onCancel={onCancel}
      onConfirm={handleConfirm}
    >
      <div>
        <label className="form-label" htmlFor="edit_ship_customer">
          Customer
        </label>
        <select
          id="edit_ship_customer"
          className="form-control py-2"
          value={customerId}
          onChange={handleCustomerChange}
          disabled={loading}
        >
          <option value="">No linked customer</option>
          {customers.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.display_name}
              {customer.email ? ` (${customer.email})` : ''}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label" htmlFor="edit_ship_first_name">
            First name
          </label>
          <input
            id="edit_ship_first_name"
            name="first_name"
            className="form-control py-2"
            value={address.first_name || ''}
            onChange={handleAddressChange}
            disabled={loading}
          />
        </div>
        <div>
          <label className="form-label" htmlFor="edit_ship_last_name">
            Last name
          </label>
          <input
            id="edit_ship_last_name"
            name="last_name"
            className="form-control py-2"
            value={address.last_name || ''}
            onChange={handleAddressChange}
            disabled={loading}
          />
        </div>
      </div>

      <div>
        <label className="form-label" htmlFor="edit_ship_phone">
          Phone
        </label>
        <input
          id="edit_ship_phone"
          name="phone"
          className="form-control py-2"
          value={address.phone || ''}
          onChange={handleAddressChange}
          disabled={loading}
        />
      </div>

      <div>
        <label className="form-label" htmlFor="edit_ship_address1">
          Address
        </label>
        <input
          id="edit_ship_address1"
          name="address1"
          className="form-control py-2"
          value={address.address1 || ''}
          onChange={handleAddressChange}
          disabled={loading}
        />
      </div>

      <div>
        <label className="form-label" htmlFor="edit_ship_address2">
          Address line 2
        </label>
        <input
          id="edit_ship_address2"
          name="address2"
          className="form-control py-2"
          value={address.address2 || ''}
          onChange={handleAddressChange}
          disabled={loading}
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label" htmlFor="edit_ship_city">
            City
          </label>
          <input
            id="edit_ship_city"
            name="city"
            className="form-control py-2"
            value={address.city || ''}
            onChange={handleAddressChange}
            disabled={loading}
          />
        </div>
        <div>
          <label className="form-label" htmlFor="edit_ship_province">
            Province
          </label>
          <input
            id="edit_ship_province"
            name="province"
            className="form-control py-2"
            value={address.province || ''}
            onChange={handleAddressChange}
            disabled={loading}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label" htmlFor="edit_ship_country">
            Country
          </label>
          <input
            id="edit_ship_country"
            name="country"
            className="form-control py-2"
            value={address.country || ''}
            onChange={handleAddressChange}
            disabled={loading}
          />
        </div>
        <div>
          <label className="form-label" htmlFor="edit_ship_zip">
            ZIP
          </label>
          <input
            id="edit_ship_zip"
            name="zip"
            className="form-control py-2"
            value={address.zip || ''}
            onChange={handleAddressChange}
            disabled={loading}
          />
        </div>
      </div>
    </SectionModal>
  )
}

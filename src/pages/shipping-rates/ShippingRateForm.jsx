import { useState } from 'react'
import { Link } from 'react-router-dom'
import FormField, { fieldControlClass } from '../../components/ui/FormField'
import { ORDER_SHIPMENT_METHODS } from '../../constants/roles'
import { ROUTES } from '../../constants/routes'

export const EMPTY_SHIPPING_RATE_FORM = {
  name: '',
  code: '',
  territory_code: 'EG',
  zone_codes: '',
  shipment_method: 'in_house',
  price: '0',
  free_shipping_threshold: '',
  estimated_days_min: '',
  estimated_days_max: '',
  sort_order: '0',
  is_active: true,
}

/** API resource -> editable form state. */
export function shippingRateToForm(rate) {
  return {
    name: rate.name || '',
    code: rate.code || '',
    territory_code: rate.territory_code || 'EG',
    zone_codes: (rate.zone_codes || []).join(', '),
    shipment_method: rate.shipment_method || 'in_house',
    price: rate.price != null ? String(rate.price) : '0',
    free_shipping_threshold:
      rate.free_shipping_threshold != null ? String(rate.free_shipping_threshold) : '',
    estimated_days_min: rate.estimated_days_min != null ? String(rate.estimated_days_min) : '',
    estimated_days_max: rate.estimated_days_max != null ? String(rate.estimated_days_max) : '',
    sort_order: String(rate.sort_order ?? 0),
    is_active: Boolean(rate.is_active),
  }
}

function toNullableNumber(value) {
  if (value === '' || value == null) return null
  const num = Number(value)

  return Number.isNaN(num) ? null : num
}

/** Form state -> API payload (zones as array, blanks as null). */
export function shippingRateFormToPayload(form) {
  return {
    name: form.name.trim(),
    code: form.code.trim().toLowerCase(),
    territory_code: (form.territory_code || 'EG').trim().toUpperCase(),
    zone_codes: form.zone_codes
      .split(',')
      .map((zone) => zone.trim().toUpperCase())
      .filter(Boolean),
    shipment_method: form.shipment_method,
    price: Number(form.price || 0),
    free_shipping_threshold: toNullableNumber(form.free_shipping_threshold),
    estimated_days_min: toNullableNumber(form.estimated_days_min),
    estimated_days_max: toNullableNumber(form.estimated_days_max),
    sort_order: Number(form.sort_order || 0),
    is_active: form.is_active,
  }
}

export function validateShippingRateForm(form) {
  const errors = {}
  const price = Number(form.price)
  const minDays = toNullableNumber(form.estimated_days_min)
  const maxDays = toNullableNumber(form.estimated_days_max)

  if (!form.name.trim()) errors.name = 'The name field is required.'
  if (!form.code.trim()) errors.code = 'The code field is required.'
  if (!form.shipment_method) errors.shipment_method = 'The shipment method field is required.'
  if (form.price === '' || Number.isNaN(price) || price < 0) {
    errors.price = 'The price must be 0 or more.'
  }
  if (minDays !== null && maxDays !== null && maxDays < minDays) {
    errors.estimated_days_max = 'The maximum days must be at least the minimum days.'
  }

  return errors
}

export default function ShippingRateForm({
  initialValues = EMPTY_SHIPPING_RATE_FORM,
  submitLabel,
  submittingLabel,
  submitting = false,
  serverErrors = {},
  onSubmit,
}) {
  const [form, setForm] = useState(initialValues)
  const [clientErrors, setClientErrors] = useState({})

  const errorFor = (name) => clientErrors[name] || serverErrors[name]

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target

    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))

    setClientErrors((prev) => {
      if (!prev[name]) return prev
      const next = { ...prev }
      delete next[name]

      return next
    })
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    const errors = validateShippingRateForm(form)
    setClientErrors(errors)

    if (Object.keys(errors).length > 0) return

    onSubmit(shippingRateFormToPayload(form))
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      <div className="grid md:grid-cols-2 grid-cols-1 gap-5">
        <FormField id="name" label="Name" error={errorFor('name')}>
          <input
            id="name"
            name="name"
            className={fieldControlClass(errorFor('name'))}
            value={form.name}
            onChange={handleChange}
          />
        </FormField>

        <FormField
          id="code"
          label="Code"
          error={errorFor('code')}
          hint="Unique identifier, e.g. cairo-express. Stored in lowercase."
        >
          <input
            id="code"
            name="code"
            className={fieldControlClass(errorFor('code'))}
            value={form.code}
            onChange={handleChange}
          />
        </FormField>

        <FormField id="shipment_method" label="Shipment Method" error={errorFor('shipment_method')}>
          <select
            id="shipment_method"
            name="shipment_method"
            className={fieldControlClass(errorFor('shipment_method'))}
            value={form.shipment_method}
            onChange={handleChange}
          >
            {ORDER_SHIPMENT_METHODS.map((method) => (
              <option key={method.value} value={method.value}>
                {method.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="territory_code" label="Territory Code" error={errorFor('territory_code')}>
          <input
            id="territory_code"
            name="territory_code"
            maxLength={3}
            className={fieldControlClass(errorFor('territory_code'))}
            value={form.territory_code}
            onChange={handleChange}
          />
        </FormField>

        <FormField
          id="zone_codes"
          label="Zone Codes"
          error={errorFor('zone_codes')}
          hint="Comma-separated, e.g. CAI, GIZ. Leave empty to make this the fallback rate for the territory."
          className="md:col-span-2"
        >
          <input
            id="zone_codes"
            name="zone_codes"
            className={fieldControlClass(errorFor('zone_codes'))}
            value={form.zone_codes}
            onChange={handleChange}
          />
        </FormField>

        <FormField id="price" label="Price (EGP)" error={errorFor('price')}>
          <input
            id="price"
            type="number"
            min={0}
            step="0.01"
            name="price"
            className={fieldControlClass(errorFor('price'))}
            value={form.price}
            onChange={handleChange}
          />
        </FormField>

        <FormField
          id="free_shipping_threshold"
          label="Free Shipping Over (EGP)"
          error={errorFor('free_shipping_threshold')}
          hint="Leave empty to never offer free shipping with this rate."
        >
          <input
            id="free_shipping_threshold"
            type="number"
            min={0}
            step="0.01"
            name="free_shipping_threshold"
            className={fieldControlClass(errorFor('free_shipping_threshold'))}
            value={form.free_shipping_threshold}
            onChange={handleChange}
          />
        </FormField>

        <FormField id="estimated_days_min" label="Min Delivery Days" error={errorFor('estimated_days_min')}>
          <input
            id="estimated_days_min"
            type="number"
            min={0}
            name="estimated_days_min"
            className={fieldControlClass(errorFor('estimated_days_min'))}
            value={form.estimated_days_min}
            onChange={handleChange}
          />
        </FormField>

        <FormField id="estimated_days_max" label="Max Delivery Days" error={errorFor('estimated_days_max')}>
          <input
            id="estimated_days_max"
            type="number"
            min={0}
            name="estimated_days_max"
            className={fieldControlClass(errorFor('estimated_days_max'))}
            value={form.estimated_days_max}
            onChange={handleChange}
          />
        </FormField>

        <FormField id="sort_order" label="Sort Order" error={errorFor('sort_order')}>
          <input
            id="sort_order"
            type="number"
            min={0}
            name="sort_order"
            className={fieldControlClass(errorFor('sort_order'))}
            value={form.sort_order}
            onChange={handleChange}
          />
        </FormField>

        <FormField id="is_active" label="Availability">
          <label className="flex items-center gap-2 cursor-pointer pt-2">
            <input
              id="is_active"
              type="checkbox"
              name="is_active"
              checked={form.is_active}
              onChange={handleChange}
            />
            <span className="text-sm text-slate-700 dark:text-slate-200">Active at checkout</span>
          </label>
        </FormField>
      </div>

      <div className="flex gap-3">
        <button type="submit" className="btn btn-dark btn-sm" disabled={submitting}>
          {submitting ? submittingLabel : submitLabel}
        </button>
        <Link to={ROUTES.SHIPPING_RATES} className="btn btn-outline-dark btn-sm">
          Cancel
        </Link>
      </div>
    </form>
  )
}

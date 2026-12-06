import { useState } from 'react'
import { Link } from 'react-router-dom'
import moment from 'moment'
import FormField, { fieldControlClass } from '../../components/ui/FormField'
import { DISCOUNT_TYPES } from '../../constants/roles'
import { ROUTES } from '../../constants/routes'

export const EMPTY_DISCOUNT_FORM = {
  code: '',
  type: 'percentage',
  value: '',
  min_subtotal: '',
  max_discount_amount: '',
  usage_limit: '',
  starts_at: '',
  ends_at: '',
  is_active: true,
}

/** API ISO datetime -> `<input type="datetime-local">` value (local time). */
function toDatetimeLocal(value) {
  return value ? moment(value).format('YYYY-MM-DDTHH:mm') : ''
}

/** API resource -> editable form state. */
export function discountToForm(discount) {
  return {
    code: discount.code || '',
    type: discount.type || 'percentage',
    value: discount.value != null ? String(discount.value) : '',
    min_subtotal: discount.min_subtotal != null ? String(discount.min_subtotal) : '',
    max_discount_amount:
      discount.max_discount_amount != null ? String(discount.max_discount_amount) : '',
    usage_limit: discount.usage_limit != null ? String(discount.usage_limit) : '',
    starts_at: toDatetimeLocal(discount.starts_at),
    ends_at: toDatetimeLocal(discount.ends_at),
    is_active: Boolean(discount.is_active),
  }
}

function toNullableNumber(value) {
  if (value === '' || value == null) return null
  const num = Number(value)

  return Number.isNaN(num) ? null : num
}

function toNullableString(value) {
  return value === '' || value == null ? null : value
}

/** Form state -> API payload (uppercase code, blanks as null). */
export function discountFormToPayload(form) {
  return {
    code: form.code.trim().toUpperCase(),
    type: form.type,
    value: Number(form.value),
    min_subtotal: toNullableNumber(form.min_subtotal),
    // The backend applies this cap to fixed amounts too, so never send a hidden value.
    max_discount_amount:
      form.type === 'percentage' ? toNullableNumber(form.max_discount_amount) : null,
    usage_limit: toNullableNumber(form.usage_limit),
    starts_at: toNullableString(form.starts_at),
    ends_at: toNullableString(form.ends_at),
    is_active: form.is_active,
  }
}

export function validateDiscountForm(form) {
  const errors = {}
  const value = Number(form.value)

  if (!form.code.trim()) {
    errors.code = 'The code field is required.'
  }

  if (form.value === '' || Number.isNaN(value) || value <= 0) {
    errors.value = 'The value must be greater than 0.'
  } else if (form.type === 'percentage' && value > 100) {
    errors.value = 'A percentage discount cannot exceed 100.'
  }

  const minSubtotal = toNullableNumber(form.min_subtotal)
  if (minSubtotal !== null && minSubtotal < 0) {
    errors.min_subtotal = 'The minimum subtotal must be 0 or more.'
  }

  const usageLimit = toNullableNumber(form.usage_limit)
  if (usageLimit !== null && (usageLimit < 1 || !Number.isInteger(usageLimit))) {
    errors.usage_limit = 'The usage limit must be a whole number of at least 1.'
  }

  if (form.starts_at && form.ends_at && moment(form.ends_at).isBefore(moment(form.starts_at))) {
    errors.ends_at = 'The end date must be after the start date.'
  }

  return errors
}

export default function DiscountForm({
  initialValues = EMPTY_DISCOUNT_FORM,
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

    const errors = validateDiscountForm(form)
    setClientErrors(errors)

    if (Object.keys(errors).length > 0) return

    onSubmit(discountFormToPayload(form))
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit} noValidate>
      <div className="grid md:grid-cols-2 grid-cols-1 gap-5">
        <FormField
          id="code"
          label="Code"
          error={errorFor('code')}
          hint="Customers type this at checkout. Stored in uppercase."
        >
          <input
            id="code"
            name="code"
            className={fieldControlClass(errorFor('code'), 'uppercase')}
            value={form.code}
            onChange={handleChange}
          />
        </FormField>

        <FormField id="type" label="Type" error={errorFor('type')}>
          <select
            id="type"
            name="type"
            className={fieldControlClass(errorFor('type'))}
            value={form.type}
            onChange={handleChange}
          >
            {DISCOUNT_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          id="value"
          label={form.type === 'percentage' ? 'Percent Off' : 'Amount Off (EGP)'}
          error={errorFor('value')}
        >
          <input
            id="value"
            type="number"
            min={0}
            step="0.01"
            name="value"
            className={fieldControlClass(errorFor('value'))}
            value={form.value}
            onChange={handleChange}
          />
        </FormField>

        <FormField
          id="min_subtotal"
          label="Minimum Subtotal (EGP)"
          error={errorFor('min_subtotal')}
          hint="Leave empty for no minimum."
        >
          <input
            id="min_subtotal"
            type="number"
            min={0}
            step="0.01"
            name="min_subtotal"
            className={fieldControlClass(errorFor('min_subtotal'))}
            value={form.min_subtotal}
            onChange={handleChange}
          />
        </FormField>

        {form.type === 'percentage' && (
          <FormField
            id="max_discount_amount"
            label="Maximum Discount (EGP)"
            error={errorFor('max_discount_amount')}
            hint="Caps the discount amount. Leave empty for no cap."
          >
            <input
              id="max_discount_amount"
              type="number"
              min={0}
              step="0.01"
              name="max_discount_amount"
              className={fieldControlClass(errorFor('max_discount_amount'))}
              value={form.max_discount_amount}
              onChange={handleChange}
            />
          </FormField>
        )}

        <FormField
          id="usage_limit"
          label="Usage Limit"
          error={errorFor('usage_limit')}
          hint="Total redemptions allowed. Leave empty for unlimited."
        >
          <input
            id="usage_limit"
            type="number"
            min={1}
            step={1}
            name="usage_limit"
            className={fieldControlClass(errorFor('usage_limit'))}
            value={form.usage_limit}
            onChange={handleChange}
          />
        </FormField>

        <FormField id="starts_at" label="Valid From" error={errorFor('starts_at')}>
          <input
            id="starts_at"
            type="datetime-local"
            name="starts_at"
            className={fieldControlClass(errorFor('starts_at'))}
            value={form.starts_at}
            onChange={handleChange}
          />
        </FormField>

        <FormField id="ends_at" label="Valid Until" error={errorFor('ends_at')}>
          <input
            id="ends_at"
            type="datetime-local"
            name="ends_at"
            className={fieldControlClass(errorFor('ends_at'))}
            value={form.ends_at}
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
            <span className="text-sm text-slate-700 dark:text-slate-200">Active</span>
          </label>
        </FormField>
      </div>

      <div className="flex gap-3">
        <button type="submit" className="btn btn-dark btn-sm" disabled={submitting}>
          {submitting ? submittingLabel : submitLabel}
        </button>
        <Link to={ROUTES.DISCOUNTS} className="btn btn-outline-dark btn-sm">
          Cancel
        </Link>
      </div>
    </form>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import moment from 'moment'
import { Icon } from '@iconify/react'
import FormField, { fieldControlClass } from '../../components/ui/FormField'
import ThemeCheckbox from '../../components/ui/ThemeCheckbox'
import {
  DISCOUNT_APPLIES_TO,
  DISCOUNT_CLASSES,
  DISCOUNT_CUSTOMER_ELIGIBILITY,
  DISCOUNT_METHODS,
  DISCOUNT_TYPES,
} from '../../constants/roles'
import { ROUTES } from '../../constants/routes'
import collectionService from '../../services/collectionService'
import productService from '../../services/productService'
import segmentService from '../../services/segmentService'
import { formatOrderMoney } from '../../utils/orderUi'

export const EMPTY_DISCOUNT_FORM = {
  title: '',
  method: 'code',
  class: 'order',
  code: '',
  type: 'percentage',
  applies_to: 'all',
  value: '',
  min_subtotal: '',
  max_discount_amount: '',
  once_per_order: true,
  combines_with_product: false,
  combines_with_order: false,
  combines_with_shipping: false,
  bxgy_buy_quantity: '1',
  bxgy_get_quantity: '1',
  bxgy_get_value_type: 'percentage',
  bxgy_get_value: '100',
  usage_limit: '',
  starts_at: '',
  ends_at: '',
  is_active: true,
  collection_ids: [],
  product_ids: [],
  collections: [],
  products: [],
  customer_eligibility: 'all',
  customer_segment_ids: [],
  customer_segments: [],
}

function toDatetimeLocal(value) {
  return value ? moment(value).format('YYYY-MM-DDTHH:mm') : ''
}

function toNullableNumber(value) {
  if (value === '' || value == null) return null
  const num = Number(value)
  return Number.isNaN(num) ? null : num
}

function toNullableString(value) {
  return value === '' || value == null ? null : value
}

function randomCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let out = ''
  for (let i = 0; i < 8; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)]
  }
  return out
}

export function discountToForm(discount) {
  return {
    title: discount.title || '',
    method: discount.method || 'code',
    class: discount.class || 'order',
    code: discount.code || '',
    type: discount.type || 'percentage',
    applies_to: discount.applies_to || 'all',
    value: discount.value != null ? String(discount.value) : '',
    min_subtotal: discount.min_subtotal != null ? String(discount.min_subtotal) : '',
    max_discount_amount:
      discount.max_discount_amount != null ? String(discount.max_discount_amount) : '',
    once_per_order: discount.once_per_order !== false,
    combines_with_product: Boolean(discount.combines_with_product),
    combines_with_order: Boolean(discount.combines_with_order),
    combines_with_shipping: Boolean(discount.combines_with_shipping),
    bxgy_buy_quantity: discount.bxgy_buy_quantity != null ? String(discount.bxgy_buy_quantity) : '1',
    bxgy_get_quantity: discount.bxgy_get_quantity != null ? String(discount.bxgy_get_quantity) : '1',
    bxgy_get_value_type: discount.bxgy_get_value_type || 'percentage',
    bxgy_get_value: discount.bxgy_get_value != null ? String(discount.bxgy_get_value) : '100',
    usage_limit: discount.usage_limit != null ? String(discount.usage_limit) : '',
    starts_at: toDatetimeLocal(discount.starts_at),
    ends_at: toDatetimeLocal(discount.ends_at),
    is_active: Boolean(discount.is_active),
    collection_ids: discount.collection_ids || [],
    product_ids: discount.product_ids || [],
    collections: discount.collections || [],
    products: discount.products || [],
    customer_eligibility: discount.customer_eligibility || 'all',
    customer_segment_ids: discount.customer_segment_ids || [],
    customer_segments: discount.customer_segments || [],
  }
}

export function discountFormToPayload(form) {
  const payload = {
    title: form.title.trim() || null,
    method: form.method,
    class: form.class,
    code: form.method === 'code' ? form.code.trim().toUpperCase() : null,
    type: form.class === 'shipping' ? form.type || 'percentage' : form.type,
    applies_to: form.class === 'shipping' || form.class === 'order' ? form.applies_to || 'all' : form.applies_to,
    value: form.class === 'shipping' && (form.value === '' || form.value == null) ? 100 : Number(form.value),
    min_subtotal: toNullableNumber(form.min_subtotal),
    max_discount_amount:
      form.type === 'percentage' ? toNullableNumber(form.max_discount_amount) : null,
    once_per_order: Boolean(form.once_per_order),
    combines_with_product: Boolean(form.combines_with_product),
    combines_with_order: Boolean(form.combines_with_order),
    combines_with_shipping: Boolean(form.combines_with_shipping),
    usage_limit: toNullableNumber(form.usage_limit),
    starts_at: toNullableString(form.starts_at),
    ends_at: toNullableString(form.ends_at),
    is_active: form.is_active,
    collection_ids: form.applies_to === 'specific_collections' ? form.collection_ids : [],
    product_ids: form.applies_to === 'specific_products' ? form.product_ids : [],
    customer_eligibility: form.customer_eligibility || 'all',
    customer_segment_ids:
      form.customer_eligibility === 'specific_segments' ? form.customer_segment_ids : [],
  }

  if (form.class === 'bxgy') {
    payload.bxgy_buy_quantity = Number(form.bxgy_buy_quantity) || 1
    payload.bxgy_get_quantity = Number(form.bxgy_get_quantity) || 1
    payload.bxgy_get_value_type = form.bxgy_get_value_type
    payload.bxgy_get_value = Number(form.bxgy_get_value) || 100
  } else {
    payload.bxgy_buy_quantity = null
    payload.bxgy_get_quantity = null
    payload.bxgy_get_value_type = null
    payload.bxgy_get_value = null
  }

  if (form.class === 'order' || form.class === 'shipping') {
    payload.applies_to = 'all'
    payload.collection_ids = []
    payload.product_ids = []
  }

  return payload
}

export function validateDiscountForm(form) {
  const errors = {}
  const value = Number(form.value)

  if (form.method === 'code' && !form.code.trim()) {
    errors.code = 'The code field is required.'
  }

  if (form.class !== 'shipping' && (form.value === '' || Number.isNaN(value) || value <= 0)) {
    errors.value = 'The value must be greater than 0.'
  } else if (form.type === 'percentage' && value > 100) {
    errors.value = 'A percentage discount cannot be greater than 100.'
  }

  if (form.class === 'bxgy') {
    if (!Number(form.bxgy_buy_quantity) || Number(form.bxgy_buy_quantity) < 1) {
      errors.bxgy_buy_quantity = 'Buy quantity must be at least 1.'
    }
    if (!Number(form.bxgy_get_quantity) || Number(form.bxgy_get_quantity) < 1) {
      errors.bxgy_get_quantity = 'Get quantity must be at least 1.'
    }
  }

  if (
    (form.class === 'product' || form.class === 'bxgy') &&
    form.applies_to === 'specific_collections' &&
    form.collection_ids.length === 0
  ) {
    errors.collection_ids = 'Select at least one collection.'
  }

  if (
    (form.class === 'product' || form.class === 'bxgy') &&
    form.applies_to === 'specific_products' &&
    form.product_ids.length === 0
  ) {
    errors.product_ids = 'Select at least one product.'
  }

  if (
    form.customer_eligibility === 'specific_segments' &&
    form.customer_segment_ids.length === 0
  ) {
    errors.customer_segment_ids = 'Select at least one customer segment.'
  }

  return errors
}

function SegmentPicker({ selected, selectedItems, onChange, error }) {
  const [query, setQuery] = useState('')
  const [options, setOptions] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    segmentService
      .options()
      .then((items) => {
        if (active) setOptions(items || [])
      })
      .catch(() => {
        if (active) setOptions([])
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const results = (options || []).filter((item) => {
    if (selected.includes(item.id)) return false
    if (!query.trim()) return false
    return item.name.toLowerCase().includes(query.trim().toLowerCase())
  }).slice(0, 8)

  const addItem = (item) => {
    if (selected.includes(item.id)) return
    onChange({
      ids: [...selected, item.id],
      items: [...selectedItems, item],
    })
    setQuery('')
  }

  const removeItem = (id) => {
    onChange({
      ids: selected.filter((value) => value !== id),
      items: selectedItems.filter((item) => item.id !== id),
    })
  }

  return (
    <div className="space-y-3">
      <div className="relative flex-1">
        <Icon
          icon="heroicons-outline:magnifying-glass"
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
        />
        <input
          className={`${fieldControlClass(error)} pl-9`}
          placeholder="Search customer segments"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      {loading ? <p className="text-xs text-slate-500">Loading segments…</p> : null}
      {results.length > 0 ? (
        <ul className="discount-target-results">
          {results.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => addItem(item)}>
                <span>{item.name}</span>
                <Icon icon="heroicons-outline:plus" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {selectedItems.length > 0 ? (
        <ul className="discount-target-selected">
          {selectedItems.map((item) => (
            <li key={item.id}>
              <span className="discount-target-thumb" />
              <div className="min-w-0 flex-1">
                <div className="font-medium truncate">{item.name}</div>
              </div>
              <button
                type="button"
                className="btn btn-outline-dark btn-sm"
                onClick={() => removeItem(item.id)}
              >
                <Icon icon="heroicons-outline:x-mark" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {error ? <span className="text-sm text-danger-500">{error}</span> : null}
    </div>
  )
}

function TargetPicker({
  mode,
  selected,
  selectedItems,
  onChange,
  error,
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    let active = true
    const timer = window.setTimeout(async () => {
      if (!query.trim()) {
        setResults([])
        return
      }
      setLoading(true)
      try {
        if (mode === 'collections') {
          const options = await collectionService.options()
          const filtered = (options || []).filter((item) =>
            item.name.toLowerCase().includes(query.trim().toLowerCase()),
          )
          if (active) setResults(filtered.slice(0, 8))
        } else {
          const response = await productService.list({ search: query.trim(), per_page: 8 })
          if (active) setResults(response.data || [])
        }
      } catch {
        if (active) setResults([])
      } finally {
        if (active) setLoading(false)
      }
    }, 250)

    return () => {
      active = false
      window.clearTimeout(timer)
    }
  }, [mode, query])

  const addItem = (item) => {
    const id = item.id
    if (selected.includes(id)) return
    onChange({
      ids: [...selected, id],
      items: [...selectedItems, item],
    })
    setQuery('')
    setResults([])
  }

  const removeItem = (id) => {
    onChange({
      ids: selected.filter((value) => value !== id),
      items: selectedItems.filter((item) => item.id !== id),
    })
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Icon
            icon="heroicons-outline:magnifying-glass"
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            className={`${fieldControlClass(error)} pl-9`}
            placeholder={mode === 'collections' ? 'Search collections' : 'Search products'}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>
      {loading ? <p className="text-xs text-slate-500">Searching…</p> : null}
      {results.length > 0 ? (
        <ul className="discount-target-results">
          {results.map((item) => (
            <li key={item.id}>
              <button type="button" onClick={() => addItem(item)}>
                <span>{item.name || item.title}</span>
                <Icon icon="heroicons-outline:plus" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {selectedItems.length > 0 ? (
        <ul className="discount-target-selected">
          {selectedItems.map((item) => (
            <li key={item.id}>
              {item.image_url ? <img src={item.image_url} alt="" /> : <span className="discount-target-thumb" />}
              <div className="min-w-0 flex-1">
                <div className="font-medium truncate">{item.name || item.title}</div>
              </div>
              <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => removeItem(item.id)}>
                <Icon icon="heroicons-outline:x-mark" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {error ? <span className="text-sm text-danger-500">{error}</span> : null}
    </div>
  )
}

export default function DiscountForm({
  initialValues = EMPTY_DISCOUNT_FORM,
  submitLabel = 'Save',
  submittingLabel = 'Saving...',
  submitting = false,
  serverErrors = {},
  usedCount = 0,
  onSubmit,
}) {
  const [form, setForm] = useState(initialValues)
  const [fieldErrors, setFieldErrors] = useState({})

  useEffect(() => {
    setForm(initialValues)
  }, [initialValues])

  useEffect(() => {
    setFieldErrors(serverErrors || {})
  }, [serverErrors])

  const classMeta = useMemo(
    () => DISCOUNT_CLASSES.find((item) => item.value === form.class) || DISCOUNT_CLASSES[2],
    [form.class],
  )

  const summaryLines = useMemo(() => {
    const customerLine =
      form.customer_eligibility === 'specific_segments'
        ? `${form.customer_segment_ids.length || 0} customer segment${form.customer_segment_ids.length === 1 ? '' : 's'}`
        : 'All customers'
    const lines = [customerLine, 'For Online Store']
    if (form.class === 'shipping') {
      lines.push('Free shipping')
    } else if (form.class === 'bxgy') {
      lines.push(`Buy ${form.bxgy_buy_quantity || 1} get ${form.bxgy_get_quantity || 1}`)
    } else if (form.type === 'percentage' && form.value !== '') {
      lines.push(`${form.value}% off${form.class === 'order' ? ' entire order' : ''}`)
    } else if (form.value !== '') {
      lines.push(`${formatOrderMoney(form.value)} off${form.class === 'order' ? ' entire order' : ''}`)
    }
    if (form.applies_to === 'specific_collections') {
      lines.push(`${form.collection_ids.length || 0} collections`)
    }
    if (form.applies_to === 'specific_products') {
      lines.push(`${form.product_ids.length || 0} products`)
    }
    if (form.min_subtotal) {
      lines.push(`Minimum purchase of ${formatOrderMoney(form.min_subtotal)}`)
    } else {
      lines.push('No minimum purchase requirement')
    }
    lines.push(form.usage_limit ? `Limit of ${form.usage_limit} uses` : 'No usage limits')
    const combines = [
      form.combines_with_product ? 'product' : null,
      form.combines_with_order ? 'order' : null,
      form.combines_with_shipping ? 'shipping' : null,
    ].filter(Boolean)
    lines.push(combines.length ? `Combines with ${combines.join(', ')}` : "Can't combine with other discounts")
    lines.push(form.is_active ? 'Active' : 'Disabled')
    return lines
  }, [form])

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
    setFieldErrors((prev) => {
      if (!prev[name]) return prev
      const next = { ...prev }
      delete next[name]
      return next
    })
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const errors = validateDiscountForm(form)
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }
    onSubmit(discountFormToPayload(form))
  }

  const showAppliesTo = form.class === 'product' || form.class === 'bxgy'
  const showValue = form.class !== 'shipping'

  return (
    <form onSubmit={handleSubmit} className="discount-editor-layout">
      <div className="discount-editor-main space-y-5">
        <section className="card">
          <header className="card-header">
            <h4 className="card-title mb-0">{classMeta.label}</h4>
          </header>
          <div className="card-body p-5 space-y-4">
            <div className="inline-flex rounded-md border border-slate-200 dark:border-slate-600 overflow-hidden">
              {DISCOUNT_METHODS.map((method) => (
                <button
                  key={method.value}
                  type="button"
                  className={`px-3 py-1.5 text-sm ${
                    form.method === method.value
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'text-slate-600'
                  }`}
                  onClick={() => setForm((prev) => ({ ...prev, method: method.value }))}
                >
                  {method.label}
                </button>
              ))}
            </div>

            {form.method === 'code' ? (
              <FormField
                id="code"
                label="Discount code"
                error={fieldErrors.code}
                hint="Customers must enter this code at checkout."
              >
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    id="code"
                    name="code"
                    className={fieldControlClass(fieldErrors.code)}
                    value={form.code}
                    onChange={handleChange}
                  />
                  <button
                    type="button"
                    className="btn btn-outline-primary btn-sm"
                    onClick={() => setForm((prev) => ({ ...prev, code: randomCode() }))}
                  >
                    Generate random code
                  </button>
                </div>
              </FormField>
            ) : (
              <FormField id="title" label="Title" error={fieldErrors.title} hint="Shown on the storefront cart as an automatic discount.">
                <input
                  id="title"
                  name="title"
                  className={fieldControlClass(fieldErrors.title)}
                  value={form.title}
                  onChange={handleChange}
                  placeholder={classMeta.label}
                />
              </FormField>
            )}
          </div>
        </section>

        {showValue ? (
          <section className="card">
            <header className="card-header">
              <h4 className="card-title mb-0">Discount value</h4>
            </header>
            <div className="card-body p-5 space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <FormField id="type" label="Value type" error={fieldErrors.type}>
                  <select
                    id="type"
                    name="type"
                    className={fieldControlClass(fieldErrors.type)}
                    value={form.type}
                    onChange={handleChange}
                  >
                    {DISCOUNT_TYPES.map((type) => (
                      <option key={type.value} value={type.value}>
                        {type.label}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField
                  id="value"
                  label={form.type === 'percentage' ? 'Percentage' : 'Amount (EGP)'}
                  error={fieldErrors.value}
                >
                  <input
                    id="value"
                    name="value"
                    type="number"
                    min="0"
                    step="0.01"
                    className={fieldControlClass(fieldErrors.value)}
                    value={form.value}
                    onChange={handleChange}
                  />
                </FormField>
              </div>

              {form.type === 'percentage' ? (
                <FormField id="max_discount_amount" label="Maximum discount amount" error={fieldErrors.max_discount_amount}>
                  <input
                    id="max_discount_amount"
                    name="max_discount_amount"
                    type="number"
                    min="0"
                    step="0.01"
                    className={fieldControlClass(fieldErrors.max_discount_amount)}
                    value={form.max_discount_amount}
                    onChange={handleChange}
                  />
                </FormField>
              ) : null}

              {showAppliesTo ? (
                <>
                  <FormField id="applies_to" label="Applies to" error={fieldErrors.applies_to}>
                    <select
                      id="applies_to"
                      name="applies_to"
                      className={fieldControlClass(fieldErrors.applies_to)}
                      value={form.applies_to}
                      onChange={handleChange}
                    >
                      {DISCOUNT_APPLIES_TO.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </FormField>

                  {form.applies_to === 'specific_collections' ? (
                    <TargetPicker
                      mode="collections"
                      selected={form.collection_ids}
                      selectedItems={form.collections}
                      error={fieldErrors.collection_ids}
                      onChange={({ ids, items }) =>
                        setForm((prev) => ({ ...prev, collection_ids: ids, collections: items }))
                      }
                    />
                  ) : null}

                  {form.applies_to === 'specific_products' ? (
                    <TargetPicker
                      mode="products"
                      selected={form.product_ids}
                      selectedItems={form.products}
                      error={fieldErrors.product_ids}
                      onChange={({ ids, items }) =>
                        setForm((prev) => ({ ...prev, product_ids: ids, products: items }))
                      }
                    />
                  ) : null}
                </>
              ) : null}

              {form.class === 'bxgy' ? (
                <div className="grid md:grid-cols-2 gap-4">
                  <FormField id="bxgy_buy_quantity" label="Customer buys" error={fieldErrors.bxgy_buy_quantity}>
                    <input
                      id="bxgy_buy_quantity"
                      name="bxgy_buy_quantity"
                      type="number"
                      min="1"
                      className={fieldControlClass(fieldErrors.bxgy_buy_quantity)}
                      value={form.bxgy_buy_quantity}
                      onChange={handleChange}
                    />
                  </FormField>
                  <FormField id="bxgy_get_quantity" label="Customer gets" error={fieldErrors.bxgy_get_quantity}>
                    <input
                      id="bxgy_get_quantity"
                      name="bxgy_get_quantity"
                      type="number"
                      min="1"
                      className={fieldControlClass(fieldErrors.bxgy_get_quantity)}
                      value={form.bxgy_get_quantity}
                      onChange={handleChange}
                    />
                  </FormField>
                  <FormField id="bxgy_get_value_type" label="Get discount type">
                    <select
                      id="bxgy_get_value_type"
                      name="bxgy_get_value_type"
                      className={fieldControlClass()}
                      value={form.bxgy_get_value_type}
                      onChange={handleChange}
                    >
                      {DISCOUNT_TYPES.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <FormField id="bxgy_get_value" label="Get discount value">
                    <input
                      id="bxgy_get_value"
                      name="bxgy_get_value"
                      type="number"
                      min="0"
                      step="0.01"
                      className={fieldControlClass()}
                      value={form.bxgy_get_value}
                      onChange={handleChange}
                    />
                  </FormField>
                </div>
              ) : null}
            </div>
          </section>
        ) : (
          <section className="card">
            <header className="card-header">
              <h4 className="card-title mb-0">Free shipping</h4>
            </header>
            <div className="card-body p-5">
              <p className="text-sm text-slate-500 mb-0">
                Eligible orders receive free shipping when this discount applies.
              </p>
            </div>
          </section>
        )}

        <section className="card">
          <header className="card-header">
            <h4 className="card-title mb-0">Customer eligibility</h4>
          </header>
          <div className="card-body p-5 space-y-4">
            <FormField id="customer_eligibility" label="Available to" error={fieldErrors.customer_eligibility}>
              <select
                id="customer_eligibility"
                name="customer_eligibility"
                className={fieldControlClass(fieldErrors.customer_eligibility)}
                value={form.customer_eligibility}
                onChange={handleChange}
              >
                {DISCOUNT_CUSTOMER_ELIGIBILITY.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>

            {form.customer_eligibility === 'specific_segments' ? (
              <SegmentPicker
                selected={form.customer_segment_ids}
                selectedItems={form.customer_segments}
                error={fieldErrors.customer_segment_ids}
                onChange={({ ids, items }) =>
                  setForm((prev) => ({
                    ...prev,
                    customer_segment_ids: ids,
                    customer_segments: items,
                  }))
                }
              />
            ) : null}
          </div>
        </section>

        <section className="card">
          <header className="card-header">
            <h4 className="card-title mb-0">Minimum purchase requirements</h4>
          </header>
          <div className="card-body p-5 space-y-4">
            <FormField id="min_subtotal" label="Minimum purchase amount (EGP)" error={fieldErrors.min_subtotal}>
              <input
                id="min_subtotal"
                name="min_subtotal"
                type="number"
                min="0"
                step="0.01"
                className={fieldControlClass(fieldErrors.min_subtotal)}
                value={form.min_subtotal}
                onChange={handleChange}
              />
            </FormField>
            <FormField id="usage_limit" label="Total usage limit" error={fieldErrors.usage_limit}>
              <input
                id="usage_limit"
                name="usage_limit"
                type="number"
                min="1"
                className={fieldControlClass(fieldErrors.usage_limit)}
                value={form.usage_limit}
                onChange={handleChange}
              />
            </FormField>
            <div className="grid md:grid-cols-2 gap-4">
              <FormField id="starts_at" label="Starts at" error={fieldErrors.starts_at}>
                <input
                  id="starts_at"
                  name="starts_at"
                  type="datetime-local"
                  className={fieldControlClass(fieldErrors.starts_at)}
                  value={form.starts_at}
                  onChange={handleChange}
                />
              </FormField>
              <FormField id="ends_at" label="Ends at" error={fieldErrors.ends_at}>
                <input
                  id="ends_at"
                  name="ends_at"
                  type="datetime-local"
                  className={fieldControlClass(fieldErrors.ends_at)}
                  value={form.ends_at}
                  onChange={handleChange}
                />
              </FormField>
            </div>
          </div>
        </section>

        <section className="card">
          <header className="card-header">
            <h4 className="card-title mb-0">Status</h4>
          </header>
          <div className="card-body p-5 space-y-2">
            <ThemeCheckbox
              name="is_active"
              checked={form.is_active}
              onChange={handleChange}
              label="Active"
            />
            <p className="text-sm text-slate-500 mb-0">
              When active, availability still follows the start and end dates above. When off, the
              discount is disabled even if those dates would otherwise allow it.
            </p>
          </div>
        </section>

        <section className="card">
          <header className="card-header">
            <h4 className="card-title mb-0">Combinations</h4>
          </header>
          <div className="card-body p-5 space-y-3">
            <ThemeCheckbox
              name="combines_with_product"
              checked={form.combines_with_product}
              onChange={handleChange}
              label="Product discounts"
            />
            <ThemeCheckbox
              name="combines_with_order"
              checked={form.combines_with_order}
              onChange={handleChange}
              label="Order discounts"
            />
            <ThemeCheckbox
              name="combines_with_shipping"
              checked={form.combines_with_shipping}
              onChange={handleChange}
              label="Shipping discounts"
            />
          </div>
        </section>

        <div className="flex gap-3">
          <button type="submit" className="btn btn-dark btn-sm" disabled={submitting}>
            {submitting ? submittingLabel : submitLabel}
          </button>
          <Link to={ROUTES.DISCOUNTS} className="btn btn-outline-dark btn-sm">
            Cancel
          </Link>
        </div>
      </div>

      <aside className="discount-editor-summary space-y-5">
        <section className="card">
          <div className="card-body p-5 space-y-3">
            <div>
              <div className="text-lg font-semibold text-slate-900 dark:text-white">
                {form.method === 'code' ? form.code || 'No discount code yet' : form.title || classMeta.label}
              </div>
              <div className="text-sm text-slate-500 mt-1">
                {form.method === 'code' ? 'Code' : 'Automatic'} · {classMeta.label}
              </div>
            </div>
            <ul className="discount-summary-list">
              {summaryLines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        </section>
        <section className="card">
          <header className="card-header">
            <h4 className="card-title mb-0">Performance</h4>
          </header>
          <div className="card-body p-5">
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-0">{usedCount} used</p>
          </div>
        </section>
      </aside>
    </form>
  )
}

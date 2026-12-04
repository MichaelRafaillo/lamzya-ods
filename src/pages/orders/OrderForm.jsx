import { useEffect, useState } from 'react'
import { Icon } from '@iconify/react'
import FormField, { fieldControlClass } from '../../components/ui/FormField'
import {
  ORDER_FEEDBACK_STATUSES,
  ORDER_SHIPMENT_METHODS,
  paymentMethodsForShipment,
} from '../../constants/roles'
import customerService from '../../services/customerService'
import inventoryService from '../../services/inventoryService'
import productVariantService from '../../services/productVariantService'
import userService from '../../services/userService'

export function emptyLineItem() {
  return {
    variant_id: '',
    title: '',
    variant_title: '',
    sku: '',
    quantity: 1,
    unit_price: '',
    line_discount: 0,
  }
}

/** Convert API ISO/datetime to `<input type="datetime-local">` value. */
function toDatetimeLocalValue(value) {
  if (!value) return ''
  try {
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return ''
    const pad = (n) => String(n).padStart(2, '0')
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
  } catch {
    return ''
  }
}

export function orderToForm(order) {
  return {
    customer_id: order?.customer_id || '',
    inventory_id: order?.inventory_id || '',
    delivery_date: order?.delivery_date || '',
    total_shipping: order?.total_shipping ?? 0,
    total_tax: order?.total_tax ?? 0,
    total_discounts: order?.total_discounts ?? 0,
    shipment_method: order?.shipment_method || '',
    driver_user_id: order?.driver_user_id || '',
    bosta_delivery_id: order?.bosta_delivery_id || '',
    bosta_tracking_number: order?.bosta_tracking_number || '',
    payment_method: order?.payment_method || '',
    bosta_cod_collected:
      order?.bosta_cod_collected === true
        ? 'true'
        : order?.bosta_cod_collected === false
          ? 'false'
          : '',
    shopify_gid: order?.shopify_gid || '',
    shopify_order_number: order?.shopify_order_number || '',
    shopify_ordered_at: toDatetimeLocalValue(order?.shopify_ordered_at),
    note: order?.note || '',
    tags: Array.isArray(order?.tags) ? order.tags.join(', ') : '',
    feedback_status: order?.feedback_status || '',
    feedback_note: order?.feedback_note || '',
    shipping_address: {
      first_name: order?.shipping_address_snapshot?.first_name || '',
      last_name: order?.shipping_address_snapshot?.last_name || '',
      company: order?.shipping_address_snapshot?.company || '',
      address1: order?.shipping_address_snapshot?.address1 || '',
      address2: order?.shipping_address_snapshot?.address2 || '',
      city: order?.shipping_address_snapshot?.city || '',
      province: order?.shipping_address_snapshot?.province || '',
      zip: order?.shipping_address_snapshot?.zip || '',
      territory_code: order?.shipping_address_snapshot?.territory_code || 'EG',
      zone_code: order?.shipping_address_snapshot?.zone_code || '',
      country: order?.shipping_address_snapshot?.country || 'Egypt',
      phone: order?.shipping_address_snapshot?.phone || '',
    },
    items:
      order?.items?.length > 0
        ? order.items.map((item) => ({
            variant_id: item.variant_id || '',
            title: item.title || '',
            variant_title: item.variant_title || '',
            sku: item.sku || '',
            quantity: item.quantity || 1,
            unit_price: item.unit_price ?? '',
            line_discount: item.line_discount ?? 0,
          }))
        : [emptyLineItem()],
  }
}

export function formToPayload(form, { includeFeedback = false } = {}) {
  const tags = String(form.tags || '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)

  const payload = {
    customer_id: form.customer_id ? Number(form.customer_id) : null,
    inventory_id: form.inventory_id ? Number(form.inventory_id) : null,
    delivery_date: form.delivery_date || null,
    total_shipping: Number(form.total_shipping || 0),
    total_tax: Number(form.total_tax || 0),
    total_discounts: Number(form.total_discounts || 0),
    shipment_method: form.shipment_method || null,
    driver_user_id:
      form.shipment_method === 'in_house' && form.driver_user_id
        ? Number(form.driver_user_id)
        : null,
    bosta_delivery_id: form.bosta_delivery_id || null,
    bosta_tracking_number: form.bosta_tracking_number || null,
    payment_method: form.payment_method || null,
    is_paid:
      form.payment_method === 'shopify_prepaid'
        ? true
        : form.payment_method === 'bosta_cod'
          ? form.bosta_cod_collected === 'true'
          : false,
    bosta_cod_collected:
      form.payment_method === 'bosta_cod'
        ? form.bosta_cod_collected === 'true'
          ? true
          : form.bosta_cod_collected === 'false'
            ? false
            : null
        : null,
    shopify_gid: form.shopify_gid || null,
    shopify_order_number: form.shopify_order_number || null,
    shopify_ordered_at: form.shopify_ordered_at || null,
    note: form.note || null,
    tags,
    shipping_address: {
      first_name: form.shipping_address?.first_name || null,
      last_name: form.shipping_address?.last_name || null,
      company: form.shipping_address?.company || null,
      address1: form.shipping_address?.address1 || null,
      address2: form.shipping_address?.address2 || null,
      city: form.shipping_address?.city || null,
      province: form.shipping_address?.province || null,
      zip: form.shipping_address?.zip || null,
      territory_code: form.shipping_address?.territory_code || null,
      zone_code: form.shipping_address?.zone_code || null,
      country: form.shipping_address?.country || null,
      phone: form.shipping_address?.phone || null,
    },
    items: (form.items || [])
      .filter((item) => item.variant_id || item.title)
      .map((item) => ({
        variant_id: item.variant_id ? Number(item.variant_id) : null,
        title: item.title || null,
        variant_title: item.variant_title || null,
        sku: item.sku || null,
        quantity: Number(item.quantity || 1),
        unit_price: item.unit_price === '' ? undefined : Number(item.unit_price),
        line_discount: Number(item.line_discount || 0),
      })),
  }

  if (includeFeedback) {
    payload.feedback_status = form.feedback_status || null
    payload.feedback_note = form.feedback_note || null
  }

  return payload
}

export default function OrderForm({
  form,
  setForm,
  fieldErrors,
  clearFieldError,
  onSubmit,
  submitting,
  submitLabel,
  cancelTo,
  CancelLink,
  allowFeedback = false,
}) {
  const [customers, setCustomers] = useState([])
  const [inventories, setInventories] = useState([])
  const [variants, setVariants] = useState([])
  const [drivers, setDrivers] = useState([])

  useEffect(() => {
    let active = true
    async function loadOptions() {
      try {
        const [customerOptions, inventoryOptions, variantOptions, usersResponse] = await Promise.all([
          customerService.options().catch(() => []),
          inventoryService.options().catch(() => []),
          productVariantService.options().catch(() => []),
          userService.list({ role: 'driver', per_page: 100 }).catch(() => ({ data: [] })),
        ])
        if (!active) return
        setCustomers(customerOptions || [])
        setInventories(inventoryOptions || [])
        setVariants(variantOptions || [])
        setDrivers(usersResponse.data || [])
        if ((inventoryOptions || []).length === 1) {
          setForm((prev) =>
            prev.inventory_id ? prev : { ...prev, inventory_id: String(inventoryOptions[0].id) },
          )
        }
      } catch {
        // options are best-effort
      }
    }
    loadOptions()
    return () => {
      active = false
    }
  }, [])

  const paymentOptions = paymentMethodsForShipment(form.shipment_method)

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => {
      const next = { ...prev, [name]: value }
      if (name === 'shipment_method') {
        if (value !== 'in_house') next.driver_user_id = ''
        if (!paymentMethodsForShipment(value).some((m) => m.value === prev.payment_method)) {
          next.payment_method = ''
          next.bosta_cod_collected = ''
        }
      }
      if (name === 'payment_method' && value !== 'bosta_cod') {
        next.bosta_cod_collected = ''
      }
      return next
    })
    clearFieldError?.(name)
  }

  const handleAddressChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({
      ...prev,
      shipping_address: { ...prev.shipping_address, [name]: value },
    }))
    clearFieldError?.(`shipping_address.${name}`)
  }

  const handleCustomerChange = (event) => {
    const customerId = event.target.value
    const selected = customers.find((c) => String(c.id) === String(customerId))
    setForm((prev) => ({
      ...prev,
      customer_id: customerId,
      shipping_address: {
        ...prev.shipping_address,
        ...(selected
          ? {
              // keep address fields; display name lives on snapshot via customer_id
            }
          : {}),
      },
    }))
    clearFieldError?.('customer_id')
  }

  const updateItem = (index, patch) => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item, i) => (i === index ? { ...item, ...patch } : item)),
    }))
  }

  const handleVariantPick = (index, variantId) => {
    const variant = variants.find((v) => String(v.id) === String(variantId))
    updateItem(index, {
      variant_id: variantId,
      title: variant?.product_name || variant?.title || '',
      variant_title: variant?.title || '',
      sku: variant?.sku || '',
      unit_price: variant?.selling_price ?? '',
    })
    clearFieldError?.(`items.${index}.variant_id`)
  }

  return (
    <form className="space-y-6" onSubmit={onSubmit} noValidate>
      <div className="grid md:grid-cols-2 grid-cols-1 gap-5">
        <FormField id="customer_id" label="Customer" error={fieldErrors.customer_id}>
          <select
            id="customer_id"
            name="customer_id"
            className={fieldControlClass(fieldErrors.customer_id)}
            value={form.customer_id}
            onChange={handleCustomerChange}
          >
            <option value="">Select customer</option>
            {customers.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.display_name}
                {customer.email ? ` (${customer.email})` : ''}
              </option>
            ))}
          </select>
        </FormField>

        <FormField
          id="inventory_id"
          label="Inventory / Warehouse"
          error={fieldErrors.inventory_id}
        >
          <select
            id="inventory_id"
            name="inventory_id"
            className={fieldControlClass(fieldErrors.inventory_id)}
            value={form.inventory_id}
            onChange={handleChange}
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
            Stock is reserved from this warehouse when the order is confirmed.
          </p>
        </FormField>

        <FormField id="delivery_date" label="Delivery Date" error={fieldErrors.delivery_date}>
          <input
            id="delivery_date"
            type="date"
            name="delivery_date"
            className={fieldControlClass(fieldErrors.delivery_date)}
            value={form.delivery_date}
            onChange={handleChange}
          />
        </FormField>

        <FormField id="shipment_method" label="Shipment Method" error={fieldErrors.shipment_method}>
          <select
            id="shipment_method"
            name="shipment_method"
            className={fieldControlClass(fieldErrors.shipment_method)}
            value={form.shipment_method}
            onChange={handleChange}
          >
            <option value="">Not set</option>
            {ORDER_SHIPMENT_METHODS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </FormField>

        {form.shipment_method === 'in_house' && (
          <FormField id="driver_user_id" label="Driver" error={fieldErrors.driver_user_id}>
            <select
              id="driver_user_id"
              name="driver_user_id"
              className={fieldControlClass(fieldErrors.driver_user_id)}
              value={form.driver_user_id}
              onChange={handleChange}
            >
              <option value="">Select driver</option>
              {drivers.map((driver) => (
                <option key={driver.id} value={driver.id}>
                  {driver.name}
                </option>
              ))}
            </select>
          </FormField>
        )}

        <FormField id="payment_method" label="Payment Method" error={fieldErrors.payment_method}>
          <select
            id="payment_method"
            name="payment_method"
            className={fieldControlClass(fieldErrors.payment_method)}
            value={form.payment_method}
            onChange={handleChange}
          >
            <option value="">Not set</option>
            {paymentOptions.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
                {item.value === 'shopify_prepaid' && form.shipment_method === 'bosta'
                  ? ' (ok with Bosta delivery)'
                  : ''}
              </option>
            ))}
          </select>
          {form.payment_method === 'shopify_prepaid' ? (
            <p className="text-xs text-success-600 dark:text-success-400 mt-1 mb-0">
              Shopify prepaid automatically marks this order as paid.
            </p>
          ) : null}
        </FormField>

        {form.payment_method === 'bosta_cod' && (
          <FormField
            id="bosta_cod_collected"
            label="Bosta COD Collected"
            error={fieldErrors.bosta_cod_collected}
          >
            <select
              id="bosta_cod_collected"
              name="bosta_cod_collected"
              className={fieldControlClass(fieldErrors.bosta_cod_collected)}
              value={form.bosta_cod_collected}
              onChange={handleChange}
            >
              <option value="">Not set</option>
              <option value="true">Collected</option>
              <option value="false">Not collected</option>
            </select>
          </FormField>
        )}

        {form.shipment_method === 'bosta' && (
          <>
            <FormField
              id="bosta_delivery_id"
              label="Bosta Delivery ID"
              error={fieldErrors.bosta_delivery_id}
            >
              <input
                id="bosta_delivery_id"
                name="bosta_delivery_id"
                className={fieldControlClass(fieldErrors.bosta_delivery_id)}
                value={form.bosta_delivery_id}
                onChange={handleChange}
              />
            </FormField>
            <FormField
              id="bosta_tracking_number"
              label="Bosta Tracking"
              error={fieldErrors.bosta_tracking_number}
            >
              <input
                id="bosta_tracking_number"
                name="bosta_tracking_number"
                className={fieldControlClass(fieldErrors.bosta_tracking_number)}
                value={form.bosta_tracking_number}
                onChange={handleChange}
              />
            </FormField>
          </>
        )}

        <FormField id="shopify_gid" label="Shopify GID" error={fieldErrors.shopify_gid}>
          <input
            id="shopify_gid"
            name="shopify_gid"
            className={fieldControlClass(fieldErrors.shopify_gid)}
            value={form.shopify_gid}
            onChange={handleChange}
          />
        </FormField>

        <FormField
          id="shopify_order_number"
          label="Shopify order #"
          error={fieldErrors.shopify_order_number}
          hint="Primary order identifier (shown as #1001)"
        >
          <input
            id="shopify_order_number"
            name="shopify_order_number"
            className={fieldControlClass(fieldErrors.shopify_order_number)}
            value={form.shopify_order_number}
            onChange={handleChange}
            placeholder="1001"
          />
        </FormField>

        <FormField
          id="shopify_ordered_at"
          label="Order date"
          error={fieldErrors.shopify_ordered_at}
        >
          <input
            id="shopify_ordered_at"
            type="datetime-local"
            name="shopify_ordered_at"
            className={fieldControlClass(fieldErrors.shopify_ordered_at)}
            value={form.shopify_ordered_at}
            onChange={handleChange}
          />
        </FormField>

        <FormField id="total_shipping" label="Shipping" error={fieldErrors.total_shipping}>
          <input
            id="total_shipping"
            type="number"
            min={0}
            step="0.01"
            name="total_shipping"
            className={fieldControlClass(fieldErrors.total_shipping)}
            value={form.total_shipping}
            onChange={handleChange}
          />
        </FormField>

        <FormField id="tags" label="Tags" error={fieldErrors.tags}>
          <input
            id="tags"
            name="tags"
            className={fieldControlClass(fieldErrors.tags)}
            value={form.tags}
            onChange={handleChange}
          />
        </FormField>

        {allowFeedback ? (
          <FormField id="feedback_status" label="Feedback" error={fieldErrors.feedback_status}>
            <select
              id="feedback_status"
              name="feedback_status"
              className={fieldControlClass(fieldErrors.feedback_status)}
              value={form.feedback_status}
              onChange={handleChange}
            >
              <option value="">Not set</option>
              {ORDER_FEEDBACK_STATUSES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </FormField>
        ) : null}
      </div>

      {allowFeedback ? (
        <FormField id="feedback_note" label="Feedback Note" error={fieldErrors.feedback_note}>
          <textarea
            id="feedback_note"
            name="feedback_note"
            rows={2}
            className={fieldControlClass(fieldErrors.feedback_note)}
            value={form.feedback_note}
            onChange={handleChange}
          />
        </FormField>
      ) : null}

      <FormField id="note" label="Merchant Note" error={fieldErrors.note}>
        <textarea
          id="note"
          name="note"
          rows={2}
          className={fieldControlClass(fieldErrors.note)}
          value={form.note}
          onChange={handleChange}
        />
      </FormField>

      <div className="border-t border-slate-100 dark:border-slate-700 pt-5">
        <h5 className="text-base font-medium text-slate-900 dark:text-white mb-4">
          Shipping Address
        </h5>
        <div className="grid md:grid-cols-2 grid-cols-1 gap-4">
          {[
            ['first_name', 'First Name'],
            ['last_name', 'Last Name'],
            ['phone', 'Phone'],
            ['company', 'Company'],
            ['address1', 'Address 1'],
            ['address2', 'Address 2'],
            ['city', 'City'],
            ['province', 'Province'],
            ['zip', 'ZIP'],
            ['country', 'Country'],
            ['territory_code', 'Territory Code'],
            ['zone_code', 'Zone Code'],
          ].map(([name, label]) => (
            <FormField
              key={name}
              id={`shipping_${name}`}
              label={label}
              error={fieldErrors[`shipping_address.${name}`]}
            >
              <input
                id={`shipping_${name}`}
                name={name}
                className={fieldControlClass(fieldErrors[`shipping_address.${name}`])}
                value={form.shipping_address[name]}
                onChange={handleAddressChange}
              />
            </FormField>
          ))}
        </div>
      </div>

      <div className="border-t border-slate-100 dark:border-slate-700 pt-5">
        <div className="flex items-center justify-between mb-4">
          <h5 className="text-base font-medium text-slate-900 dark:text-white">Line Items</h5>
          <button
            type="button"
            className="btn btn-outline-dark btn-sm inline-flex items-center gap-2"
            onClick={() =>
              setForm((prev) => ({ ...prev, items: [...prev.items, emptyLineItem()] }))
            }
          >
            <Icon icon="heroicons-outline:plus" />
            Add Item
          </button>
        </div>

        {fieldErrors.items && (
          <div className="text-sm text-danger-500 mb-3">{fieldErrors.items}</div>
        )}

        <div className="space-y-4">
          {form.items.map((item, index) => (
            <div
              key={`item-${index}`}
              className="rounded border border-slate-200 dark:border-slate-700 p-4 space-y-4"
            >
              <div className="flex justify-between">
                <div className="font-medium text-slate-800 dark:text-slate-100">
                  Item {index + 1}
                </div>
                {form.items.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-outline-danger btn-sm"
                    onClick={() =>
                      setForm((prev) => ({
                        ...prev,
                        items: prev.items.filter((_, i) => i !== index),
                      }))
                    }
                  >
                    Remove
                  </button>
                )}
              </div>
              <div className="grid md:grid-cols-2 grid-cols-1 gap-4">
                <FormField
                  id={`item_${index}_variant`}
                  label="Variant"
                  error={fieldErrors[`items.${index}.variant_id`]}
                >
                  <select
                    id={`item_${index}_variant`}
                    className={fieldControlClass(fieldErrors[`items.${index}.variant_id`])}
                    value={item.variant_id}
                    onChange={(e) => handleVariantPick(index, e.target.value)}
                  >
                    <option value="">Select variant</option>
                    {variants.map((variant) => (
                      <option key={variant.id} value={variant.id}>
                        {variant.product_name || variant.title} — {variant.sku}
                      </option>
                    ))}
                  </select>
                </FormField>
                <FormField id={`item_${index}_qty`} label="Quantity">
                  <input
                    type="number"
                    min={1}
                    className={fieldControlClass()}
                    value={item.quantity}
                    onChange={(e) => updateItem(index, { quantity: Number(e.target.value) })}
                  />
                </FormField>
                <FormField id={`item_${index}_price`} label="Unit Price">
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    className={fieldControlClass()}
                    value={item.unit_price}
                    onChange={(e) => updateItem(index, { unit_price: e.target.value })}
                  />
                </FormField>
                <FormField id={`item_${index}_discount`} label="Line Discount">
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    className={fieldControlClass()}
                    value={item.line_discount}
                    onChange={(e) => updateItem(index, { line_discount: e.target.value })}
                  />
                </FormField>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex gap-3">
        <button type="submit" className="btn btn-dark btn-sm" disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </button>
        <CancelLink to={cancelTo} className="btn btn-outline-dark btn-sm">
          Cancel
        </CancelLink>
      </div>
    </form>
  )
}

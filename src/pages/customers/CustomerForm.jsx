import { Icon } from '@iconify/react'
import FormField, { fieldControlClass } from '../../components/ui/FormField'
import { EMAIL_MARKETING_STATES } from '../../constants/roles'

export function emptyAddress(isDefault = false) {
  return {
    id: undefined,
    first_name: '',
    last_name: '',
    company: '',
    address1: '',
    address2: '',
    city: '',
    province: '',
    zip: '',
    territory_code: '',
    zone_code: '',
    country: '',
    phone_number: '',
    is_default: isDefault,
  }
}

export function customerToForm(customer) {
  const addresses =
    customer?.addresses?.length > 0
      ? customer.addresses.map((address) => ({
          id: address.id,
          first_name: address.first_name || '',
          last_name: address.last_name || '',
          company: address.company || '',
          address1: address.address1 || '',
          address2: address.address2 || '',
          city: address.city || '',
          province: address.province || '',
          zip: address.zip || '',
          territory_code: address.territory_code || '',
          zone_code: address.zone_code || '',
          country: address.country || '',
          phone_number: address.phone_number || '',
          is_default: Boolean(address.is_default),
        }))
      : []

  return {
    first_name: customer?.first_name || '',
    last_name: customer?.last_name || '',
    email: customer?.email || '',
    email_marketing_state: customer?.email_marketing_state || 'not_subscribed',
    phone: customer?.phone || '',
    image_url: customer?.image_url || '',
    tags: Array.isArray(customer?.tags) ? customer.tags.join(', ') : '',
    shopify_gid: customer?.shopify_gid || '',
    addresses,
  }
}

export function formToPayload(form) {
  const tags = String(form.tags || '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)

  return {
    first_name: form.first_name || null,
    last_name: form.last_name || null,
    email: form.email || null,
    email_marketing_state: form.email_marketing_state || 'not_subscribed',
    phone: form.phone || null,
    image_url: form.image_url || null,
    tags,
    shopify_gid: form.shopify_gid || null,
    addresses: (form.addresses || []).map((address) => ({
      ...(address.id ? { id: address.id } : {}),
      first_name: address.first_name || null,
      last_name: address.last_name || null,
      company: address.company || null,
      address1: address.address1 || null,
      address2: address.address2 || null,
      city: address.city || null,
      province: address.province || null,
      zip: address.zip || null,
      territory_code: address.territory_code
        ? String(address.territory_code).toUpperCase()
        : null,
      zone_code: address.zone_code ? String(address.zone_code).toUpperCase() : null,
      country: address.country || null,
      phone_number: address.phone_number || null,
      is_default: Boolean(address.is_default),
    })),
  }
}

export default function CustomerForm({
  form,
  setForm,
  fieldErrors,
  clearFieldError,
  onSubmit,
  submitting,
  submitLabel,
  cancelTo,
  CancelLink,
}) {
  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
    clearFieldError?.(name)
  }

  const updateAddress = (index, patch) => {
    setForm((prev) => {
      const addresses = prev.addresses.map((address, i) =>
        i === index ? { ...address, ...patch } : address,
      )
      return { ...prev, addresses }
    })
  }

  const handleAddressChange = (index, event) => {
    const { name, value, type, checked } = event.target
    if (type === 'checkbox' && name === 'is_default') {
      setForm((prev) => ({
        ...prev,
        addresses: prev.addresses.map((address, i) => ({
          ...address,
          is_default: i === index ? checked : false,
        })),
      }))
      return
    }
    updateAddress(index, { [name]: value })
    clearFieldError?.(`addresses.${index}.${name}`)
  }

  const addAddress = () => {
    setForm((prev) => ({
      ...prev,
      addresses: [...prev.addresses, emptyAddress(prev.addresses.length === 0)],
    }))
  }

  const removeAddress = (index) => {
    setForm((prev) => {
      const addresses = prev.addresses.filter((_, i) => i !== index)
      if (addresses.length > 0 && !addresses.some((address) => address.is_default)) {
        addresses[0] = { ...addresses[0], is_default: true }
      }
      return { ...prev, addresses }
    })
  }

  return (
    <form className="space-y-5" onSubmit={onSubmit} noValidate>
      <div className="grid md:grid-cols-2 grid-cols-1 gap-5">
        <FormField id="first_name" label="First Name" error={fieldErrors.first_name}>
          <input
            id="first_name"
            name="first_name"
            className={fieldControlClass(fieldErrors.first_name)}
            value={form.first_name}
            onChange={handleChange}
          />
        </FormField>

        <FormField id="last_name" label="Last Name" error={fieldErrors.last_name}>
          <input
            id="last_name"
            name="last_name"
            className={fieldControlClass(fieldErrors.last_name)}
            value={form.last_name}
            onChange={handleChange}
          />
        </FormField>

        <FormField id="email" label="Email" error={fieldErrors.email}>
          <input
            id="email"
            type="email"
            name="email"
            className={fieldControlClass(fieldErrors.email)}
            value={form.email}
            onChange={handleChange}
          />
        </FormField>

        <FormField id="phone" label="Phone" error={fieldErrors.phone}>
          <input
            id="phone"
            name="phone"
            placeholder="+16135551111"
            className={fieldControlClass(fieldErrors.phone)}
            value={form.phone}
            onChange={handleChange}
          />
        </FormField>

        <FormField
          id="email_marketing_state"
          label="Email Marketing"
          error={fieldErrors.email_marketing_state}
        >
          <select
            id="email_marketing_state"
            name="email_marketing_state"
            className={fieldControlClass(fieldErrors.email_marketing_state)}
            value={form.email_marketing_state}
            onChange={handleChange}
          >
            {EMAIL_MARKETING_STATES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </FormField>

        <FormField id="tags" label="Tags" error={fieldErrors.tags}>
          <input
            id="tags"
            name="tags"
            placeholder="vip, newsletter"
            className={fieldControlClass(fieldErrors.tags)}
            value={form.tags}
            onChange={handleChange}
          />
        </FormField>

        <FormField id="image_url" label="Image URL" error={fieldErrors.image_url}>
          <input
            id="image_url"
            name="image_url"
            className={fieldControlClass(fieldErrors.image_url)}
            value={form.image_url}
            onChange={handleChange}
          />
        </FormField>

        <FormField
          id="shopify_gid"
          label="Shopify GID"
          error={fieldErrors.shopify_gid}
        >
          <input
            id="shopify_gid"
            name="shopify_gid"
            placeholder="gid://shopify/Customer/…"
            className={fieldControlClass(fieldErrors.shopify_gid)}
            value={form.shopify_gid}
            onChange={handleChange}
          />
        </FormField>
      </div>

      <div className="border-t border-slate-100 dark:border-slate-700 pt-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h5 className="text-base font-medium text-slate-900 dark:text-white">Addresses</h5>
            <p className="text-sm text-slate-500 mb-0">
              Shopify-compatible mailing addresses for this customer.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline-dark btn-sm inline-flex items-center gap-2"
            onClick={addAddress}
          >
            <Icon icon="heroicons-outline:plus" />
            Add Address
          </button>
        </div>

        {form.addresses.length === 0 && (
          <div className="text-sm text-slate-500 mb-2">No addresses added yet.</div>
        )}

        <div className="space-y-4">
          {form.addresses.map((address, index) => (
            <div
              key={address.id || `new-${index}`}
              className="rounded border border-slate-200 dark:border-slate-700 p-4 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
                  <input
                    type="checkbox"
                    name="is_default"
                    checked={Boolean(address.is_default)}
                    onChange={(event) => handleAddressChange(index, event)}
                  />
                  Default address
                </label>
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm"
                  onClick={() => removeAddress(index)}
                >
                  Remove
                </button>
              </div>

              <div className="grid md:grid-cols-2 grid-cols-1 gap-4">
                <FormField
                  id={`address_${index}_first_name`}
                  label="First Name"
                  error={fieldErrors[`addresses.${index}.first_name`]}
                >
                  <input
                    id={`address_${index}_first_name`}
                    name="first_name"
                    className={fieldControlClass(fieldErrors[`addresses.${index}.first_name`])}
                    value={address.first_name}
                    onChange={(event) => handleAddressChange(index, event)}
                  />
                </FormField>
                <FormField
                  id={`address_${index}_last_name`}
                  label="Last Name"
                  error={fieldErrors[`addresses.${index}.last_name`]}
                >
                  <input
                    id={`address_${index}_last_name`}
                    name="last_name"
                    className={fieldControlClass(fieldErrors[`addresses.${index}.last_name`])}
                    value={address.last_name}
                    onChange={(event) => handleAddressChange(index, event)}
                  />
                </FormField>
                <FormField
                  id={`address_${index}_company`}
                  label="Company"
                  error={fieldErrors[`addresses.${index}.company`]}
                >
                  <input
                    id={`address_${index}_company`}
                    name="company"
                    className={fieldControlClass(fieldErrors[`addresses.${index}.company`])}
                    value={address.company}
                    onChange={(event) => handleAddressChange(index, event)}
                  />
                </FormField>
                <FormField
                  id={`address_${index}_phone_number`}
                  label="Phone"
                  error={fieldErrors[`addresses.${index}.phone_number`]}
                >
                  <input
                    id={`address_${index}_phone_number`}
                    name="phone_number"
                    className={fieldControlClass(fieldErrors[`addresses.${index}.phone_number`])}
                    value={address.phone_number}
                    onChange={(event) => handleAddressChange(index, event)}
                  />
                </FormField>
                <FormField
                  id={`address_${index}_address1`}
                  label="Address 1"
                  error={fieldErrors[`addresses.${index}.address1`]}
                >
                  <input
                    id={`address_${index}_address1`}
                    name="address1"
                    className={fieldControlClass(fieldErrors[`addresses.${index}.address1`])}
                    value={address.address1}
                    onChange={(event) => handleAddressChange(index, event)}
                  />
                </FormField>
                <FormField
                  id={`address_${index}_address2`}
                  label="Address 2"
                  error={fieldErrors[`addresses.${index}.address2`]}
                >
                  <input
                    id={`address_${index}_address2`}
                    name="address2"
                    className={fieldControlClass(fieldErrors[`addresses.${index}.address2`])}
                    value={address.address2}
                    onChange={(event) => handleAddressChange(index, event)}
                  />
                </FormField>
                <FormField
                  id={`address_${index}_city`}
                  label="City"
                  error={fieldErrors[`addresses.${index}.city`]}
                >
                  <input
                    id={`address_${index}_city`}
                    name="city"
                    className={fieldControlClass(fieldErrors[`addresses.${index}.city`])}
                    value={address.city}
                    onChange={(event) => handleAddressChange(index, event)}
                  />
                </FormField>
                <FormField
                  id={`address_${index}_province`}
                  label="Province / State"
                  error={fieldErrors[`addresses.${index}.province`]}
                >
                  <input
                    id={`address_${index}_province`}
                    name="province"
                    className={fieldControlClass(fieldErrors[`addresses.${index}.province`])}
                    value={address.province}
                    onChange={(event) => handleAddressChange(index, event)}
                  />
                </FormField>
                <FormField
                  id={`address_${index}_zip`}
                  label="ZIP / Postal"
                  error={fieldErrors[`addresses.${index}.zip`]}
                >
                  <input
                    id={`address_${index}_zip`}
                    name="zip"
                    className={fieldControlClass(fieldErrors[`addresses.${index}.zip`])}
                    value={address.zip}
                    onChange={(event) => handleAddressChange(index, event)}
                  />
                </FormField>
                <FormField
                  id={`address_${index}_country`}
                  label="Country"
                  error={fieldErrors[`addresses.${index}.country`]}
                >
                  <input
                    id={`address_${index}_country`}
                    name="country"
                    className={fieldControlClass(fieldErrors[`addresses.${index}.country`])}
                    value={address.country}
                    onChange={(event) => handleAddressChange(index, event)}
                  />
                </FormField>
                <FormField
                  id={`address_${index}_territory_code`}
                  label="Territory Code"
                  error={fieldErrors[`addresses.${index}.territory_code`]}
                >
                  <input
                    id={`address_${index}_territory_code`}
                    name="territory_code"
                    maxLength={3}
                    placeholder="US"
                    className={fieldControlClass(fieldErrors[`addresses.${index}.territory_code`])}
                    value={address.territory_code}
                    onChange={(event) => handleAddressChange(index, event)}
                  />
                </FormField>
                <FormField
                  id={`address_${index}_zone_code`}
                  label="Zone Code"
                  error={fieldErrors[`addresses.${index}.zone_code`]}
                >
                  <input
                    id={`address_${index}_zone_code`}
                    name="zone_code"
                    maxLength={10}
                    placeholder="CA"
                    className={fieldControlClass(fieldErrors[`addresses.${index}.zone_code`])}
                    value={address.zone_code}
                    onChange={(event) => handleAddressChange(index, event)}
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

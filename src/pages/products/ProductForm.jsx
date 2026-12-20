import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import FormField, { fieldControlClass } from '../../components/ui/FormField'
import ImageDropzone from '../../components/ui/ImageDropzone'
import Spinner, { LoadingBlock } from '../../components/ui/Spinner'
import ThemeCheckbox from '../../components/ui/ThemeCheckbox'
import collectionService from '../../services/collectionService'
import productService from '../../services/productService'
import salesChannelsService from '../../services/salesChannelsService'
import { PRODUCT_STATUSES, VARIANT_STATUSES } from '../../constants/roles'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors } from '../../utils/userFormValidation'
import {
  applyOptionsToVariants,
  buildProductPayload,
  emptyOption,
  emptyOptionValue,
  emptyProductForm,
  expectedVariantCount,
  generateVariantTitle,
  getConfiguredOptions,
  productFromApi,
  usesVariantMatrix,
  validateProductForm,
} from '../../utils/productFormHelpers'

function CardSectionHeader({ title, subtitle, action }) {
  return (
    <header className="card-header flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h4 className="card-title">{title}</h4>
        {subtitle ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-0 font-normal">
            {subtitle}
          </p>
        ) : null}
      </div>
      {action || null}
    </header>
  )
}

function ProductSalesChannelsPanel({ productId }) {
  const toast = useToast()
  const [links, setLinks] = useState({ meta: null, google: null, tiktok: null })
  const [loading, setLoading] = useState(true)
  const [toggling, setToggling] = useState('')
  const [overrideOpen, setOverrideOpen] = useState(false)
  const [override, setOverride] = useState({ title: '', description: '', brand: '' })
  const [savingOverride, setSavingOverride] = useState(false)

  const findLink = (products) => {
    const list = Array.isArray(products) ? products : []
    return (
      list.find(
        (p) => String(p.product_id) === String(productId) || String(p.id) === String(productId),
      ) || null
    )
  }

  const loadLink = useCallback(async () => {
    setLoading(true)
    try {
      const [metaProducts, googleProducts, tiktokProducts] = await Promise.all([
        salesChannelsService.getProducts('meta').catch(() => []),
        salesChannelsService.getProducts('google').catch(() => []),
        salesChannelsService.getProducts('tiktok').catch(() => []),
      ])
      setLinks({
        meta: findLink(metaProducts),
        google: findLink(googleProducts),
        tiktok: findLink(tiktokProducts),
      })
    } catch {
      setLinks({ meta: null, google: null, tiktok: null })
    } finally {
      setLoading(false)
    }
  }, [productId])

  useEffect(() => {
    if (productId) loadLink()
  }, [productId, loadLink])

  const isPublished = (link) =>
    Boolean(link?.is_published) ||
    link?.sync_status === 'published' ||
    link?.sync_status === 'synced' ||
    link?.status === 'published'

  const handleToggle = async (providerKey, label) => {
    const published = isPublished(links[providerKey])
    setToggling(providerKey)
    try {
      const response = published
        ? await salesChannelsService.bulkExclude(providerKey, [productId])
        : await salesChannelsService.bulkPublish(providerKey, [productId])
      toast.fromResponse(response, {
        fallback: published ? `Product excluded from ${label}.` : `Product published to ${label}.`,
      })
      await loadLink()
    } catch (err) {
      toast.fromError(err, `Failed to update ${label} publish status.`)
    } finally {
      setToggling('')
    }
  }

  const handleSaveOverride = async (e) => {
    e.preventDefault()
    setSavingOverride(true)
    try {
      const response = await salesChannelsService.saveProductOverride('meta', productId, override)
      toast.fromResponse(response, { fallback: 'Meta override saved.' })
      setOverrideOpen(false)
    } catch (err) {
      toast.fromError(err, 'Failed to save Meta override.')
    } finally {
      setSavingOverride(false)
    }
  }

  const handleOpenOverride = async () => {
    setOverrideOpen(true)
    try {
      const data = await salesChannelsService.getProductOverride('meta', productId)
      if (data) {
        setOverride({
          title: data.title || '',
          description: data.description || '',
          brand: data.brand || '',
        })
      }
    } catch {
      /* non-fatal */
    }
  }

  if (loading) {
    return (
      <div className="card">
        <div className="card-body p-6">
          <LoadingBlock label="Loading channel status…" />
        </div>
      </div>
    )
  }

  return (
    <div className="card">
      <CardSectionHeader title="Sales channels" subtitle="Publish this product to external channels." />
      <div className="card-body p-6 space-y-4">
        {[
          { key: 'meta', label: 'Meta', icon: 'logos:meta' },
          { key: 'google', label: 'Google & YouTube', icon: 'logos:google' },
          { key: 'tiktok', label: 'TikTok', icon: 'simple-icons:tiktok' },
        ].map((channel) => {
          const link = links[channel.key]
          const published = isPublished(link)
          return (
            <div key={channel.key} className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Icon icon={channel.icon} className="text-xl shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-medium">{channel.label}</div>
                  {link ? (
                    <div className="text-xs text-slate-400 capitalize">
                      {link.sync_status || link.status || 'unknown'}
                    </div>
                  ) : (
                    <div className="text-xs text-slate-400">Not published</div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <ThemeCheckbox
                  id={`${channel.key}_publish_${productId}`}
                  checked={published}
                  onChange={() => handleToggle(channel.key, channel.label)}
                  label=""
                  disabled={Boolean(toggling)}
                />
                {toggling === channel.key ? <Spinner size="sm" label="Updating" /> : null}
              </div>
            </div>
          )
        })}

        {/* Override form toggle */}
        <button
          type="button"
          className="text-xs text-slate-500 hover:text-slate-700 flex items-center gap-1"
          onClick={overrideOpen ? () => setOverrideOpen(false) : handleOpenOverride}
        >
          <Icon
            icon={
              overrideOpen ? 'heroicons-outline:chevron-up' : 'heroicons-outline:chevron-down'
            }
            className="text-sm"
          />
          {overrideOpen ? 'Hide Meta overrides' : 'Edit Meta overrides'}
        </button>

        {overrideOpen ? (
          <form onSubmit={handleSaveOverride} className="space-y-3 border-t border-slate-100 dark:border-slate-700 pt-3">
            <FormField id={`meta_title_${productId}`} label="Override title">
              <input
                id={`meta_title_${productId}`}
                className={fieldControlClass()}
                value={override.title}
                onChange={(e) => setOverride((p) => ({ ...p, title: e.target.value }))}
                placeholder="Leave blank to use product name"
              />
            </FormField>
            <FormField id={`meta_description_${productId}`} label="Override description">
              <textarea
                id={`meta_description_${productId}`}
                rows={3}
                className={fieldControlClass()}
                value={override.description}
                onChange={(e) => setOverride((p) => ({ ...p, description: e.target.value }))}
                placeholder="Leave blank to use product description"
              />
            </FormField>
            <FormField id={`meta_brand_${productId}`} label="Override brand">
              <input
                id={`meta_brand_${productId}`}
                className={fieldControlClass()}
                value={override.brand}
                onChange={(e) => setOverride((p) => ({ ...p, brand: e.target.value }))}
                placeholder="Leave blank to use product brand"
              />
            </FormField>
            <button
              type="submit"
              className="btn btn-dark btn-sm inline-flex items-center gap-1"
              disabled={savingOverride}
            >
              {savingOverride ? (
                <>
                  <Spinner size="sm" label="Saving" />
                  Saving…
                </>
              ) : (
                'Save overrides'
              )}
            </button>
          </form>
        ) : null}
      </div>
    </div>
  )
}

export default function ProductForm({ mode = 'create', productId = null }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState(emptyProductForm())
  const [collections, setCollections] = useState([])
  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(mode === 'edit')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [imagePreviews, setImagePreviews] = useState([])

  const syncForm = (updater) => {
    setForm((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater
      return applyOptionsToVariants(next)
    })
  }

  useEffect(() => {
    collectionService.options().then(setCollections).catch(() => setCollections([]))
  }, [])

  useEffect(() => {
    if (mode !== 'edit' || !productId) return undefined

    let active = true

    async function load() {
      setLoading(true)
      setError('')
      try {
        const data = await productService.show(productId)
        if (active) setForm(productFromApi(data))
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load product.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [mode, productId])

  useEffect(() => {
    const urls = (form.images || []).map((file) => URL.createObjectURL(file))
    setImagePreviews(urls)
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [form.images])

  const clearError = (key) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const updateVariant = (index, patch) => {
    setForm((prev) => {
      const variants = [...prev.variants]
      variants[index] = { ...variants[index], ...patch }
      return { ...prev, variants }
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')

    const clientErrors = validateProductForm(form)
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      setSubmitting(false)
      return
    }

    setFieldErrors({})

    try {
      const payload = buildProductPayload(form)
      const response =
        mode === 'edit'
          ? await productService.update(productId, payload)
          : await productService.create(payload)

      toast.fromResponse(response, {
        fallback: mode === 'edit' ? 'Product updated successfully.' : 'Product created successfully.',
      })
      const savedId = response.data?.id || productId
      navigate(savedId ? ROUTES.PRODUCT_SHOW(savedId) : ROUTES.PRODUCTS)
    } catch (err) {
      const apiFieldErrors = getFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) {
        setFieldErrors(apiFieldErrors)
      } else {
        toast.fromError(err, 'Failed to save product.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const matrixMode = usesVariantMatrix(form)
  const configuredOptions = getConfiguredOptions(form.options)
  const simpleVariant = form.variants?.[0] || emptyProductForm().variants[0]
  const simpleVariantIndex = 0
  const variantTotal = expectedVariantCount(form)

  const updateSimpleVariant = (patch) => updateVariant(simpleVariantIndex, patch)

  const pageTitle = mode === 'edit' ? 'Edit Product' : 'Create Product'
  const saveLabel =
    mode === 'edit' ? (submitting ? 'Saving...' : 'Save changes') : submitting ? 'Creating...' : 'Create product'

  if (loading) {
    return (
      <>
        <Breadcrumb items={[{ label: 'Products', to: ROUTES.PRODUCTS }, { label: pageTitle }]} />
        <div className="card">
          <LoadingBlock label="Loading product..." />
        </div>
      </>
    )
  }

  return (
    <>
      <Breadcrumb items={[{ label: 'Products', to: ROUTES.PRODUCTS }, { label: pageTitle }]} />

      <form onSubmit={handleSubmit} noValidate>
        {error ? (
          <div className="mb-5">
            <Alert variant="danger" onClose={() => setError('')}>
              {error}
            </Alert>
          </div>
        ) : null}

        <div className="grid lg:grid-cols-3 grid-cols-1 gap-5 items-start">
          <div className="lg:col-span-2 space-y-5">
            <div className="card">
              <CardSectionHeader
                title="Product details"
                subtitle="Name and description shown in the catalog."
              />
              <div className="card-body p-6 space-y-5">
                <FormField id="name" label="Name" error={fieldErrors.name}>
                  <input
                    id="name"
                    className={fieldControlClass(fieldErrors.name)}
                    placeholder="Product name"
                    value={form.name}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, name: e.target.value }))
                      clearError('name')
                    }}
                  />
                </FormField>

                <FormField
                  id="description"
                  label="Description"
                  error={fieldErrors.description}
                  hint="Optional. Supports plain text for now."
                >
                  <textarea
                    id="description"
                    rows={4}
                    className={fieldControlClass(fieldErrors.description)}
                    placeholder="Describe this product..."
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  />
                </FormField>

                <FormField
                  id="brand"
                  label="Brand"
                  error={fieldErrors.brand}
                  hint="Optional. Used for channel catalog exports (e.g. Meta, Google)."
                >
                  <input
                    id="brand"
                    className={fieldControlClass(fieldErrors.brand)}
                    placeholder="e.g. Nike"
                    value={form.brand || ''}
                    onChange={(e) => setForm((p) => ({ ...p, brand: e.target.value }))}
                  />
                </FormField>
              </div>
            </div>

            {!matrixMode && (
              <div className="card">
                <CardSectionHeader
                  title="Pricing & inventory"
                  subtitle="Single SKU — no options on this product."
                />
                <div className="card-body p-6">
                  <Alert variant="info" className="mb-5" onClose={undefined}>
                    This product is sold as one item. SKU and pricing are set here; no separate
                    variant name is required.
                  </Alert>

                  <div className="grid md:grid-cols-2 grid-cols-1 gap-5">
                    <FormField
                      id="simple_sku"
                      label="SKU"
                      error={fieldErrors.simple_sku || fieldErrors['variants.0.sku']}
                    >
                      <input
                        id="simple_sku"
                        className={fieldControlClass(
                          fieldErrors.simple_sku || fieldErrors['variants.0.sku'],
                        )}
                        placeholder="e.g. SHIRT-001"
                        value={simpleVariant.sku}
                        onChange={(e) => {
                          updateSimpleVariant({ sku: e.target.value })
                          clearError('simple_sku')
                          clearError('variants.0.sku')
                        }}
                      />
                    </FormField>
                    <FormField id="simple_barcode" label="Barcode">
                      <input
                        id="simple_barcode"
                        className={fieldControlClass()}
                        placeholder="Optional"
                        value={simpleVariant.barcode}
                        onChange={(e) => updateSimpleVariant({ barcode: e.target.value })}
                      />
                    </FormField>
                    <FormField id="simple_selling" label="Selling price">
                      <input
                        id="simple_selling"
                        type="number"
                        min={0}
                        step="0.01"
                        className={fieldControlClass()}
                        placeholder="0.00"
                        value={simpleVariant.selling_price}
                        onChange={(e) =>
                          updateSimpleVariant({ selling_price: e.target.value })
                        }
                      />
                    </FormField>
                    <FormField id="simple_cost" label="Cost price">
                      <input
                        id="simple_cost"
                        type="number"
                        min={0}
                        step="0.01"
                        className={fieldControlClass()}
                        placeholder="0.00"
                        value={simpleVariant.cost_price}
                        onChange={(e) => updateSimpleVariant({ cost_price: e.target.value })}
                      />
                    </FormField>
                    <FormField id="simple_weight" label="Weight (kg)">
                      <input
                        id="simple_weight"
                        type="number"
                        min={0}
                        step="0.001"
                        className={fieldControlClass()}
                        placeholder="Optional"
                        value={simpleVariant.weight}
                        onChange={(e) => updateSimpleVariant({ weight: e.target.value })}
                      />
                    </FormField>
                  </div>
                </div>
              </div>
            )}

            {!matrixMode && form.options.length === 0 && (
              <div className="card">
                <div className="card-body p-6 flex flex-wrap items-center justify-between gap-4">
                  <div className="min-w-0">
                    <h4 className="card-title mb-1">Need multiple versions?</h4>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
                      Add options such as Size or Color. Variants are created automatically for
                      every combination.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-dark btn-sm inline-flex items-center gap-2 shrink-0"
                    onClick={() => syncForm((p) => ({ ...p, options: [emptyOption()] }))}
                  >
                    <Icon icon="heroicons-outline:plus" />
                    Add options
                  </button>
                </div>
              </div>
            )}

            {(form.options.length > 0 || matrixMode) && (
              <div className="card">
                <CardSectionHeader
                  title="Options"
                  subtitle="Define option names and values. Variants update when you save or change values."
                  action={
                    <button
                      type="button"
                      className="btn btn-outline-dark btn-sm inline-flex items-center gap-2"
                      onClick={() =>
                        syncForm((p) => ({ ...p, options: [...p.options, emptyOption()] }))
                      }
                    >
                      <Icon icon="heroicons-outline:plus" />
                      Add option
                    </button>
                  }
                />
                <div className="card-body p-6">
                  {form.options.length === 0 ? (
                    <p className="text-sm text-slate-500 mb-0">No options yet.</p>
                  ) : (
                    <div className="product-form-section-band">
                      <p className="product-form-band-label">Option sets</p>

                      {form.options.map((option, oi) => (
                        <div key={option.client_key} className="product-form-option-block">
                          <div className="flex flex-wrap items-end gap-3 mb-4">
                            <FormField
                              id={`option-name-${oi}`}
                              label={`Option ${oi + 1}`}
                              className="flex-1 min-w-[12rem]"
                            >
                              <input
                                id={`option-name-${oi}`}
                                className={fieldControlClass()}
                                placeholder="e.g. Color, Size"
                                value={option.name}
                                onChange={(e) => {
                                  const options = [...form.options]
                                  options[oi] = { ...option, name: e.target.value }
                                  syncForm((p) => ({ ...p, options }))
                                }}
                              />
                            </FormField>
                            <button
                              type="button"
                              className="product-form-icon-btn product-form-icon-btn--danger mb-1"
                              title="Remove option"
                              aria-label={`Remove option ${oi + 1}`}
                              onClick={() => {
                                const options = form.options.filter((_, i) => i !== oi)
                                syncForm((p) => ({ ...p, options }))
                              }}
                            >
                              <Icon icon="fluent:delete-20-regular" className="text-xl" />
                            </button>
                          </div>

                          <p className="text-xs text-slate-500 dark:text-slate-400 mb-2 uppercase tracking-wide font-medium">
                            Values
                          </p>
                          <div className="space-y-3">
                            {option.values.map((val, vi) => (
                              <div key={val.client_key} className="product-form-value-row">
                                <FormField
                                  id={`option-${oi}-value-${vi}`}
                                  label={vi === 0 ? 'Value' : undefined}
                                >
                                  <input
                                    id={`option-${oi}-value-${vi}`}
                                    className={fieldControlClass()}
                                    placeholder="e.g. Red, Medium"
                                    value={val.value}
                                    onChange={(e) => {
                                      const options = [...form.options]
                                      const values = [...option.values]
                                      values[vi] = { ...val, value: e.target.value }
                                      options[oi] = { ...option, values }
                                      syncForm((p) => ({ ...p, options }))
                                    }}
                                  />
                                </FormField>
                                <button
                                  type="button"
                                  className="product-form-icon-btn product-form-icon-btn--danger self-end"
                                  title="Remove value"
                                  aria-label="Remove value"
                                  onClick={() => {
                                    const options = [...form.options]
                                    const values = option.values.filter((_, i) => i !== vi)
                                    options[oi] = {
                                      ...option,
                                      values: values.length ? values : [emptyOptionValue()],
                                    }
                                    syncForm((p) => ({ ...p, options }))
                                  }}
                                >
                                  <Icon icon="fluent:delete-20-regular" className="text-xl" />
                                </button>
                              </div>
                            ))}
                          </div>

                          <button
                            type="button"
                            className="btn inline-flex justify-center text-slate-600 dark:text-slate-300 p-0 mt-4"
                            onClick={() => {
                              const options = [...form.options]
                              options[oi] = {
                                ...option,
                                values: [...option.values, emptyOptionValue()],
                              }
                              syncForm((p) => ({ ...p, options }))
                            }}
                          >
                            <span className="flex items-center gap-2 text-sm">
                              <Icon icon="heroicons-outline:plus" className="text-lg" />
                              Add value
                            </span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {form.options.length > 0 && (
              <div className="card">
                <CardSectionHeader
                  title="Variants"
                  subtitle={
                    configuredOptions.length > 0
                      ? `${variantTotal} combination${variantTotal === 1 ? '' : 's'} from your options. Edit SKU and pricing only.`
                      : 'Complete each option with a name and at least one value.'
                  }
                  action={
                    configuredOptions.length > 0 ? (
                      <span className="badge bg-slate-900 dark:bg-slate-600 text-white">
                        {form.variants.length} variant{form.variants.length === 1 ? '' : 's'}
                      </span>
                    ) : null
                  }
                />
                <div className="card-body p-6">
                  {fieldErrors.options && (
                    <p className="text-danger-500 text-sm mb-4">{fieldErrors.options}</p>
                  )}
                  {fieldErrors.variants && (
                    <p className="text-danger-500 text-sm mb-4">{fieldErrors.variants}</p>
                  )}

                  {configuredOptions.length === 0 ? (
                    <p className="text-sm text-slate-500 mb-0">
                      Variants will appear here automatically once options are complete.
                    </p>
                  ) : (
                    <div className="product-form-variant-table-wrap">
                      <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700 product-form-variant-table">
                        <thead className="bg-slate-200 dark:bg-slate-700">
                          <tr>
                            <th className="table-th text-left">Variant</th>
                            <th className="table-th text-left">SKU</th>
                            <th className="table-th text-left">Selling</th>
                            <th className="table-th text-left">Cost</th>
                            <th className="table-th text-left">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-700 bg-white dark:bg-slate-800">
                          {form.variants.map((variant, vi) => {
                            const autoTitle = generateVariantTitle(
                              configuredOptions,
                              variant,
                              form.name,
                            )
                            const skuError = fieldErrors[`variants.${vi}.sku`]

                            return (
                              <tr key={variant.client_key}>
                                <td className="table-td align-middle">
                                  <span className="product-form-variant-name">
                                    {autoTitle || '—'}
                                  </span>
                                  {variant.is_default ? (
                                    <span className="badge bg-primary-500 text-white ml-2">
                                      Default
                                    </span>
                                  ) : null}
                                </td>
                                <td className="table-td align-middle">
                                  <input
                                    aria-label={`SKU for ${autoTitle}`}
                                    className={fieldControlClass(skuError, 'py-1.5 text-sm')}
                                    value={variant.sku}
                                    onChange={(e) => updateVariant(vi, { sku: e.target.value })}
                                  />
                                  {skuError ? (
                                    <span className="text-danger-500 text-xs block mt-0.5">
                                      {skuError}
                                    </span>
                                  ) : null}
                                </td>
                                <td className="table-td align-middle">
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    aria-label={`Selling price for ${autoTitle}`}
                                    className={fieldControlClass('', 'py-1.5 text-sm')}
                                    value={variant.selling_price}
                                    onChange={(e) =>
                                      updateVariant(vi, { selling_price: e.target.value })
                                    }
                                  />
                                </td>
                                <td className="table-td align-middle">
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    aria-label={`Cost for ${autoTitle}`}
                                    className={fieldControlClass('', 'py-1.5 text-sm')}
                                    value={variant.cost_price}
                                    onChange={(e) =>
                                      updateVariant(vi, { cost_price: e.target.value })
                                    }
                                  />
                                </td>
                                <td className="table-td align-middle">
                                  <select
                                    aria-label={`Status for ${autoTitle}`}
                                    className={fieldControlClass('', 'py-1.5 text-sm')}
                                    value={variant.status}
                                    onChange={(e) =>
                                      updateVariant(vi, { status: e.target.value })
                                    }
                                  >
                                    {VARIANT_STATUSES.map((s) => (
                                      <option key={s.value} value={s.value}>
                                        {s.label}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-5 product-form-sidebar-sticky">
            <div className="card">
              <CardSectionHeader title="Organization" subtitle="Collections and visibility." />
              <div className="card-body p-6 space-y-5">
                <FormField id="collection_ids" label="Collections" error={fieldErrors.collection_ids}>
                  <div className="max-h-48 space-y-2 overflow-y-auto rounded border border-slate-200 p-3 dark:border-slate-700">
                    {collections.filter((item) => item.type !== 'automated').length === 0 ? (
                      <p className="text-sm text-slate-500">No manual collections yet.</p>
                    ) : (
                      collections
                        .filter((item) => item.type !== 'automated')
                        .map((item) => {
                          const checked = (form.collection_ids || []).includes(item.id)
                          return (
                            <ThemeCheckbox
                              key={item.id}
                              checked={checked}
                              label={item.name}
                              onChange={(event) => {
                                setForm((previous) => {
                                  const current = previous.collection_ids || []
                                  const next = event.target.checked
                                    ? [...current, item.id]
                                    : current.filter((id) => id !== item.id)
                                  return { ...previous, collection_ids: next }
                                })
                                clearError('collection_ids')
                              }}
                            />
                          )
                        })
                    )}
                  </div>
                </FormField>

                <FormField id="status" label="Status" error={fieldErrors.status}>
                  <select
                    id="status"
                    className={fieldControlClass(fieldErrors.status)}
                    value={form.status}
                    onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                  >
                    {PRODUCT_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>
            </div>

            <div className="card">
              <CardSectionHeader title="Media" subtitle="Product images for listings." />
              <div className="card-body p-6 space-y-4">
                {(form.existing_images?.length > 0 || imagePreviews.length > 0) && (
                  <div className="product-form-image-grid">
                    {form.existing_images.map((img) => (
                      <div key={img.id} className="product-form-image-thumb">
                        <img src={img.url} alt="" />
                        <button
                          type="button"
                          className="product-form-image-remove"
                          aria-label="Remove image"
                          onClick={() => {
                            setForm((p) => ({
                              ...p,
                              existing_images: p.existing_images.filter((i) => i.id !== img.id),
                              remove_image_ids: [...p.remove_image_ids, img.id],
                            }))
                          }}
                        >
                          <Icon icon="heroicons-outline:x-mark" />
                        </button>
                      </div>
                    ))}
                    {imagePreviews.map((url) => (
                      <div key={url} className="product-form-image-thumb relative">
                        <img src={url} alt="" />
                        <span className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-[10px] text-center py-0.5">
                          New
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <FormField id="images" label="Upload images">
                  <ImageDropzone
                    id="images"
                    multiple
                    emptyTitle="Drag and drop product images here"
                    hint="PNG, JPEG, WebP, or GIF. You can drop multiple files."
                    valueLabel={
                      form.images?.length
                        ? `${form.images.length} new file${form.images.length === 1 ? '' : 's'} selected`
                        : undefined
                    }
                    onFiles={(files) => setForm((p) => ({ ...p, images: files }))}
                    onClear={
                      form.images?.length
                        ? () => setForm((p) => ({ ...p, images: [] }))
                        : undefined
                    }
                  />
                </FormField>
              </div>
            </div>

            {mode === 'edit' && productId ? (
              <ProductSalesChannelsPanel productId={productId} />
            ) : null}

            <div className="card overflow-hidden">
              <div className="product-form-actions-bar">
                <Link to={ROUTES.PRODUCTS} className="btn btn-outline-dark btn-sm">
                  Cancel
                </Link>
                <button type="submit" className="btn btn-dark btn-sm" disabled={submitting}>
                  {saveLabel}
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>
    </>
  )
}

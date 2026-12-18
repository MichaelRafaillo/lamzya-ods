import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Alert from '../../components/ui/Alert'
import { fieldControlClass } from '../../components/ui/FormField'
import ImageDropzone from '../../components/ui/ImageDropzone'
import collectionService from '../../services/collectionService'
import productService from '../../services/productService'
import { CATEGORY_STATUSES } from '../../constants/roles'
import { ROUTES } from '../../constants/routes'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors } from '../../utils/userFormValidation'

const MATCH_OPTIONS = [
  { value: 'all', label: 'all conditions' },
  { value: 'any', label: 'any condition' },
]

const SORT_OPTIONS = [
  { value: 'manual', label: 'Manual' },
  { value: 'title_asc', label: 'Product title A–Z' },
  { value: 'title_desc', label: 'Product title Z–A' },
  { value: 'price_asc', label: 'Price, low to high' },
  { value: 'price_desc', label: 'Price, high to low' },
  { value: 'newest', label: 'Newest' },
]

const RULE_COLUMNS = [
  { value: 'product_title', label: 'Product title', operators: ['equals', 'not_equals', 'contains', 'starts_with'] },
  { value: 'product_price', label: 'Product price', operators: ['equals', 'greater_than', 'less_than'] },
  { value: 'compare_at_price', label: 'Compare-at price', operators: ['equals', 'greater_than', 'less_than'] },
  { value: 'inventory_stock', label: 'Inventory stock', operators: ['equals', 'greater_than', 'less_than'] },
  { value: 'product_status', label: 'Product status', operators: ['equals', 'not_equals'] },
]

const OPERATOR_LABELS = {
  equals: 'is equal to',
  not_equals: 'is not equal to',
  contains: 'contains',
  starts_with: 'starts with',
  greater_than: 'is greater than',
  less_than: 'is less than',
}

const emptyForm = {
  name: '',
  slug: '',
  subtitle: '',
  description: '',
  sort_order: 0,
  status: 'active',
  type: 'manual',
  match: 'all',
  sort: 'manual',
  meta_title: '',
  meta_description: '',
  products: [],
  rules: [],
}

const STOREFRONT_BASE = (import.meta.env.VITE_STOREFRONT_URL || 'http://localhost:3000').replace(/\/$/, '')

export default function CollectionForm({ mode = 'create', collectionId = null }) {
  const navigate = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const [form, setForm] = useState(emptyForm)
  const [image, setImage] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [removeImage, setRemoveImage] = useState(false)
  const [productQuery, setProductQuery] = useState('')
  const [productResults, setProductResults] = useState([])
  const [itemsView, setItemsView] = useState('grid')
  const [seoOpen, setSeoOpen] = useState(false)
  const [previewCount, setPreviewCount] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(mode === 'edit')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (mode !== 'edit' || !collectionId) return undefined
    let active = true

    async function load() {
      setLoading(true)
      try {
        const item = await collectionService.show(collectionId)
        if (!active) return
        setForm({
          name: item.name || '',
          slug: item.slug || '',
          subtitle: item.subtitle || '',
          description: item.description || '',
          sort_order: item.sort_order ?? 0,
          status: item.status || 'active',
          type: item.type || 'manual',
          match: item.match || 'all',
          sort: item.sort || 'manual',
          meta_title: item.meta_title || '',
          meta_description: item.meta_description || '',
          products: Array.isArray(item.products) ? item.products : [],
          rules: Array.isArray(item.rules) ? item.rules : [],
        })
        setImageUrl(item.image_url || '')
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load collection.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [mode, collectionId])

  useEffect(() => {
    if (form.type !== 'automated') {
      setPreviewCount(null)
      return undefined
    }
    const filledRules = form.rules.filter((rule) => String(rule.value || '').trim() !== '')
    if (filledRules.length === 0) {
      setPreviewCount(0)
      return undefined
    }
    const timer = window.setTimeout(() => {
      collectionService
        .previewCount({ match: form.match, rules: filledRules })
        .then((data) => setPreviewCount(data.count))
        .catch(() => setPreviewCount(null))
    }, 400)
    return () => window.clearTimeout(timer)
  }, [form.type, form.match, form.rules])

  useEffect(() => {
    if (!image) {
      setImagePreview('')
      return undefined
    }
    const url = URL.createObjectURL(image)
    setImagePreview(url)
    return () => URL.revokeObjectURL(url)
  }, [image])

  const coverSrc = removeImage ? '' : imagePreview || imageUrl
  const itemCount = form.type === 'automated' ? previewCount ?? form.products.length : form.products.length
  const seoTitle = form.meta_title || form.name || 'Collection title'
  const seoSlug = form.slug || 'collection-handle'
  const storefrontUrl = form.slug ? `${STOREFRONT_BASE}/collections/${form.slug}` : null

  async function searchProducts() {
    if (!productQuery.trim()) {
      setProductResults([])
      return
    }
    try {
      const response = await productService.list({ search: productQuery.trim(), per_page: 8 })
      setProductResults(response.data || [])
    } catch {
      setProductResults([])
    }
  }

  function addProduct(product) {
    setForm((previous) => {
      if (previous.products.some((item) => item.id === product.id)) return previous
      return {
        ...previous,
        products: [...previous.products, { id: product.id, name: product.name, slug: product.slug }],
      }
    })
    setProductQuery('')
    setProductResults([])
  }

  function removeProduct(id) {
    setForm((previous) => ({
      ...previous,
      products: previous.products.filter((item) => item.id !== id),
    }))
  }

  function moveProduct(index, direction) {
    setForm((previous) => {
      const next = [...previous.products]
      const target = index + direction
      if (target < 0 || target >= next.length) return previous
      ;[next[index], next[target]] = [next[target], next[index]]
      return { ...previous, products: next }
    })
  }

  function addCondition() {
    setForm((previous) => ({
      ...previous,
      type: 'automated',
      rules: [...previous.rules, { column: 'product_title', operator: 'contains', value: '' }],
    }))
  }

  function updateRule(index, patch) {
    setForm((previous) => {
      const rules = [...previous.rules]
      rules[index] = { ...rules[index], ...patch }
      return { ...previous, rules }
    })
  }

  function removeRule(index) {
    setForm((previous) => ({
      ...previous,
      rules: previous.rules.filter((_, i) => i !== index),
    }))
  }

  const payload = useMemo(() => {
    const data = {
      name: form.name,
      slug: form.slug || undefined,
      subtitle: form.subtitle,
      description: form.description,
      sort_order: form.sort_order,
      status: form.status,
      type: form.type,
      match: form.match,
      sort: form.sort,
      meta_title: form.meta_title,
      meta_description: form.meta_description,
      image,
      remove_image: removeImage,
    }

    if (form.type === 'manual') {
      data.products = form.products.map((product, index) => ({
        id: product.id,
        position: index,
      }))
    } else {
      data.rules = form.rules.filter((rule) => String(rule.value || '').trim() !== '')
    }

    return data
  }, [form, image, removeImage])

  async function handleSubmit(event) {
    event.preventDefault()
    if (!form.name.trim()) {
      setFieldErrors({ name: 'The name field is required.' })
      return
    }

    setSubmitting(true)
    setFieldErrors({})
    setError('')

    try {
      const response =
        mode === 'edit'
          ? await collectionService.update(collectionId, payload)
          : await collectionService.create(payload)
      toast.fromResponse(response, {
        fallback: mode === 'edit' ? 'Collection updated.' : 'Collection created.',
      })
      navigate(ROUTES.COLLECTIONS)
    } catch (err) {
      const apiFieldErrors = getFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) {
        setFieldErrors(apiFieldErrors)
      } else {
        toast.fromError(err, 'Failed to save collection.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete() {
    if (mode !== 'edit' || !collectionId) return
    try {
      await confirm({
        title: 'Delete collection',
        message: `Delete "${form.name}"? This cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          const response = await collectionService.remove(collectionId)
          toast.fromResponse(response, { fallback: 'Collection deleted.' })
          navigate(ROUTES.COLLECTIONS)
        },
      })
    } catch (err) {
      toast.fromError(err, 'Failed to delete collection.')
    }
  }

  if (loading) {
    return <p className="text-slate-500">Loading collection…</p>
  }

  return (
    <form className="collection-editor" onSubmit={handleSubmit} noValidate>
      <div className="collection-editor-topbar">
        <div className="collection-editor-topbar-left">
          <Link to={ROUTES.COLLECTIONS} className="collection-editor-back" aria-label="Back to collections">
            <Icon icon="heroicons-outline:chevron-left" />
          </Link>
          <nav className="collection-editor-crumb" aria-label="Breadcrumb">
            <Link to={ROUTES.COLLECTIONS}>Collections</Link>
            <span>/</span>
            <span>{form.name || (mode === 'edit' ? 'Edit collection' : 'Create collection')}</span>
          </nav>
        </div>

        <div className="collection-editor-topbar-actions">
          {storefrontUrl ? (
            <a
              href={storefrontUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline-dark btn-sm inline-flex items-center gap-2"
              title="View on storefront"
            >
              <Icon icon="heroicons-outline:eye" />
              <span className="hidden sm:inline">View</span>
            </a>
          ) : null}
          {mode === 'edit' ? (
            <button
              type="button"
              className="btn btn-outline-danger btn-sm inline-flex items-center gap-2"
              onClick={handleDelete}
            >
              <Icon icon="heroicons-outline:trash" />
              <span className="hidden sm:inline">Delete</span>
            </button>
          ) : null}
          <button type="submit" className="btn btn-dark btn-sm" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      {error ? (
        <Alert variant="danger" onClose={() => setError('')}>
          {error}
        </Alert>
      ) : null}

      <div className="collection-editor-layout">
        <div className="collection-editor-main space-y-5">
          <section className="card collection-editor-card">
            <div className="card-body p-5 space-y-4">
              <div className="collection-editor-title-row">
                <div className="collection-editor-cover-picker">
                  <ImageDropzone
                    id="collection-cover-inline"
                    emptyTitle="Add cover"
                    emptySubtitle="Drop or click"
                    hint=""
                    previewUrl={coverSrc || undefined}
                    onFiles={(files) => {
                      setImage(files[0] || null)
                      setRemoveImage(false)
                    }}
                    className="collection-editor-cover-dropzone"
                  />
                </div>

                <div className="min-w-0 flex-1 space-y-3">
                  <div>
                    <label className="block text-xs font-medium uppercase tracking-wide text-slate-500 mb-1" htmlFor="name">
                      Collection title
                    </label>
                    <input
                      id="name"
                      className={`${fieldControlClass(fieldErrors.name)} text-lg font-semibold`}
                      value={form.name}
                      placeholder="e.g. Everyday silver for her"
                      onChange={(event) => setForm((p) => ({ ...p, name: event.target.value }))}
                    />
                    {fieldErrors.name ? (
                      <span className="font-Inter text-sm text-danger-500 pt-1 block">{fieldErrors.name}</span>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 dark:bg-slate-700">
                      <Icon icon="heroicons-outline:tag" />
                      {form.type === 'automated' ? 'Automated collection' : 'Manual collection'}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-1 dark:bg-slate-700">
                      <Icon icon="heroicons-outline:status-online" />
                      {CATEGORY_STATUSES.find((item) => item.value === form.status)?.label || form.status}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm text-slate-600 mb-1" htmlFor="subtitle">
                  Subtitle
                </label>
                <input
                  id="subtitle"
                  className={fieldControlClass()}
                  value={form.subtitle}
                  placeholder="Shown under the title on the collection page"
                  onChange={(event) => setForm((p) => ({ ...p, subtitle: event.target.value }))}
                />
              </div>

              <div>
                <label className="block text-sm text-slate-600 mb-1" htmlFor="description">
                  Description
                </label>
                <textarea
                  id="description"
                  rows={5}
                  className={fieldControlClass()}
                  value={form.description}
                  placeholder="Add a collection description"
                  onChange={(event) => setForm((p) => ({ ...p, description: event.target.value }))}
                />
              </div>
            </div>
          </section>

          <section className="card collection-editor-card">
            <header className="card-header flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="card-title mb-0">Collection items</h4>
                <p className="text-sm text-slate-500 mt-1 mb-0">{itemCount ?? 0} products</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded border border-slate-200 dark:border-slate-700 overflow-hidden">
                  <button
                    type="button"
                    className={`collection-editor-view-btn ${itemsView === 'grid' ? 'is-active' : ''}`}
                    onClick={() => setItemsView('grid')}
                    aria-label="Grid view"
                  >
                    <Icon icon="heroicons-outline:view-grid" />
                  </button>
                  <button
                    type="button"
                    className={`collection-editor-view-btn ${itemsView === 'list' ? 'is-active' : ''}`}
                    onClick={() => setItemsView('list')}
                    aria-label="List view"
                  >
                    <Icon icon="heroicons-outline:view-list" />
                  </button>
                </div>
                <select
                  className="form-control py-2 w-auto"
                  value={form.sort}
                  onChange={(event) => setForm((p) => ({ ...p, sort: event.target.value }))}
                >
                  {SORT_OPTIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </header>

            <div className="card-body p-5 space-y-4">
              {form.type === 'manual' ? (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <input
                      className={fieldControlClass()}
                      placeholder="Search products to add"
                      value={productQuery}
                      onChange={(event) => setProductQuery(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          searchProducts()
                        }
                      }}
                    />
                    <button type="button" className="btn btn-outline-dark btn-sm" onClick={searchProducts}>
                      Search
                    </button>
                  </div>

                  {productResults.length > 0 ? (
                    <ul className="rounded border border-slate-200 divide-y dark:border-slate-700">
                      {productResults.map((product) => (
                        <li key={product.id}>
                          <button
                            type="button"
                            className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-700"
                            onClick={() => addProduct(product)}
                          >
                            {product.name}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : (
                <p className="text-sm text-slate-500">
                  Products below are matched by your conditions. Save to refresh membership.
                </p>
              )}

              {form.products.length === 0 ? (
                <div className="collection-editor-empty">
                  <Icon icon="heroicons-outline:cube" className="text-3xl text-slate-400" />
                  <p className="mt-2 text-sm text-slate-500">
                    {form.type === 'manual'
                      ? 'No products yet. Search and add products to this collection.'
                      : 'No matching products yet. Add conditions in the Products panel.'}
                  </p>
                </div>
              ) : itemsView === 'grid' ? (
                <ul className="collection-editor-grid">
                  {form.products.map((product, index) => (
                    <li key={product.id} className="collection-editor-grid-item">
                      <div className="collection-editor-grid-thumb">
                        <Icon icon="heroicons-outline:photograph" className="text-2xl text-slate-400" />
                      </div>
                      <div className="px-3 py-2">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-100 line-clamp-2">
                          {product.name}
                        </p>
                        {form.type === 'manual' ? (
                          <div className="mt-2 flex gap-1">
                            <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => moveProduct(index, -1)}>
                              <Icon icon="heroicons-outline:chevron-up" />
                            </button>
                            <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => moveProduct(index, 1)}>
                              <Icon icon="heroicons-outline:chevron-down" />
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline-danger btn-sm"
                              onClick={() => removeProduct(product.id)}
                            >
                              Remove
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="space-y-2">
                  {form.products.map((product, index) => (
                    <li
                      key={product.id}
                      className="flex items-center justify-between gap-3 rounded border border-slate-200 px-3 py-2 dark:border-slate-700"
                    >
                      <span className="text-sm">{product.name}</span>
                      {form.type === 'manual' ? (
                        <span className="flex items-center gap-1">
                          <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => moveProduct(index, -1)}>
                            <Icon icon="heroicons-outline:chevron-up" />
                          </button>
                          <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => moveProduct(index, 1)}>
                            <Icon icon="heroicons-outline:chevron-down" />
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => removeProduct(product.id)}
                          >
                            Remove
                          </button>
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="card collection-editor-card">
            <header className="card-header flex items-center justify-between gap-3">
              <h4 className="card-title mb-0">Cover</h4>
              {(imageUrl || image) && !removeImage ? (
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm"
                  onClick={() => {
                    setRemoveImage(true)
                    setImage(null)
                  }}
                >
                  Remove
                </button>
              ) : null}
            </header>
            <div className="card-body p-5">
              <p className="text-sm text-slate-500 mb-3">
                Used as the collection page background on the storefront.
              </p>
              <ImageDropzone
                id="collection-cover"
                emptyTitle="Drag and drop a cover image"
                emptySubtitle="or click to browse"
                hint="Used as the collection page background on the storefront."
                previewUrl={coverSrc || undefined}
                onFiles={(files) => {
                  setImage(files[0] || null)
                  setRemoveImage(false)
                }}
                onClear={
                  coverSrc
                    ? () => {
                        setRemoveImage(true)
                        setImage(null)
                      }
                    : undefined
                }
              />
            </div>
          </section>

          <section className="card collection-editor-card">
            <header className="card-header flex items-center justify-between gap-3">
              <h4 className="card-title mb-0">Search engine listing</h4>
              <button type="button" className="btn btn-outline-dark btn-sm" onClick={() => setSeoOpen((open) => !open)}>
                <Icon icon="heroicons-outline:pencil" />
                {seoOpen ? 'Done' : 'Edit'}
              </button>
            </header>
            <div className="card-body p-5 space-y-4">
              <div className="collection-editor-seo-preview">
                {coverSrc ? <img src={coverSrc} alt="" /> : <div className="collection-editor-seo-thumb" />}
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 truncate">
                    {STOREFRONT_BASE.replace(/^https?:\/\//, '')}/collections/{seoSlug}
                  </p>
                  <p className="text-base text-sky-700 font-medium truncate">{seoTitle}</p>
                  <p className="text-sm text-slate-500 line-clamp-2">
                    {form.meta_description || form.subtitle || form.description || 'Add a meta description for search results.'}
                  </p>
                </div>
              </div>

              {seoOpen ? (
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="block text-sm text-slate-600 mb-1" htmlFor="slug">
                      Handle
                    </label>
                    <input
                      id="slug"
                      className={fieldControlClass(fieldErrors.slug)}
                      value={form.slug}
                      onChange={(event) => setForm((p) => ({ ...p, slug: event.target.value }))}
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-slate-600 mb-1" htmlFor="meta_title">
                      Page title
                    </label>
                    <input
                      id="meta_title"
                      className={fieldControlClass()}
                      value={form.meta_title}
                      onChange={(event) => setForm((p) => ({ ...p, meta_title: event.target.value }))}
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-sm text-slate-600 mb-1" htmlFor="meta_description">
                      Meta description
                    </label>
                    <textarea
                      id="meta_description"
                      rows={3}
                      className={fieldControlClass()}
                      value={form.meta_description}
                      onChange={(event) => setForm((p) => ({ ...p, meta_description: event.target.value }))}
                    />
                  </div>
                </div>
              ) : null}
            </div>
          </section>
        </div>

        <aside className="collection-editor-sidebar space-y-5">
          <section className="card collection-editor-card">
            <header className="card-header">
              <h4 className="card-title mb-0">Publishing</h4>
            </header>
            <div className="card-body p-5 space-y-4">
              <div>
                <label className="block text-sm text-slate-600 mb-1" htmlFor="status">
                  Status
                </label>
                <select
                  id="status"
                  className={fieldControlClass()}
                  value={form.status}
                  onChange={(event) => setForm((p) => ({ ...p, status: event.target.value }))}
                >
                  {CATEGORY_STATUSES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1" htmlFor="sort_order">
                  Sort order
                </label>
                <input
                  id="sort_order"
                  type="number"
                  min={0}
                  className={fieldControlClass()}
                  value={form.sort_order}
                  onChange={(event) => setForm((p) => ({ ...p, sort_order: Number(event.target.value) }))}
                />
              </div>
            </div>
          </section>

          <section className="card collection-editor-card">
            <header className="card-header flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2">
                <Icon icon="heroicons-outline:tag" className="text-slate-500" />
                <h4 className="card-title mb-0">Products</h4>
              </div>
            </header>
            <div className="card-body p-5 space-y-4">
              <div className="collection-editor-type-toggle">
                <button
                  type="button"
                  className={form.type === 'manual' ? 'is-active' : ''}
                  onClick={() => setForm((p) => ({ ...p, type: 'manual' }))}
                >
                  Manual
                </button>
                <button
                  type="button"
                  className={form.type === 'automated' ? 'is-active' : ''}
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      type: 'automated',
                      rules:
                        p.rules.length > 0
                          ? p.rules
                          : [{ column: 'product_title', operator: 'contains', value: '' }],
                    }))
                  }
                >
                  Automated
                </button>
              </div>

              {form.type === 'automated' ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-slate-600 mb-0">
                      Products must match{' '}
                      <select
                        className="form-control py-1 inline-block w-auto"
                        value={form.match}
                        onChange={(event) => setForm((p) => ({ ...p, match: event.target.value }))}
                      >
                        {MATCH_OPTIONS.map((item) => (
                          <option key={item.value} value={item.value}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </p>
                    {previewCount !== null ? (
                      <span className="collection-editor-match-pill">{previewCount}</span>
                    ) : null}
                  </div>

                  <div className="space-y-3">
                    {form.rules.map((rule, index) => {
                      const column = RULE_COLUMNS.find((item) => item.value === rule.column) || RULE_COLUMNS[0]
                      return (
                        <div key={index} className="collection-editor-condition">
                          <select
                            className={fieldControlClass()}
                            value={rule.column}
                            onChange={(event) => {
                              const nextColumn = RULE_COLUMNS.find((item) => item.value === event.target.value)
                              updateRule(index, {
                                column: event.target.value,
                                operator: nextColumn?.operators[0] || 'equals',
                              })
                            }}
                          >
                            {RULE_COLUMNS.map((item) => (
                              <option key={item.value} value={item.value}>
                                {item.label}
                              </option>
                            ))}
                          </select>
                          <select
                            className={fieldControlClass()}
                            value={rule.operator}
                            onChange={(event) => updateRule(index, { operator: event.target.value })}
                          >
                            {column.operators.map((operator) => (
                              <option key={operator} value={operator}>
                                {OPERATOR_LABELS[operator]}
                              </option>
                            ))}
                          </select>
                          <input
                            className={fieldControlClass()}
                            value={rule.value}
                            placeholder="Value"
                            onChange={(event) => updateRule(index, { value: event.target.value })}
                          />
                          <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => removeRule(index)}>
                            <Icon icon="heroicons-outline:x" />
                          </button>
                        </div>
                      )
                    })}
                  </div>

                  <button type="button" className="btn btn-outline-dark btn-sm w-full" onClick={addCondition}>
                    + Add condition
                  </button>
                </>
              ) : (
                <p className="text-sm text-slate-500 mb-0">
                  Add products from the Collection items section. Switch to Automated to build conditions.
                </p>
              )}
            </div>
          </section>

          <div className="product-form-actions-bar flex-col !items-stretch">
            <button type="submit" className="btn btn-dark btn-sm" disabled={submitting}>
              {submitting ? 'Saving…' : 'Save'}
            </button>
            <Link to={ROUTES.COLLECTIONS} className="btn btn-outline-dark btn-sm text-center">
              Cancel
            </Link>
          </div>
        </aside>
      </div>
    </form>
  )
}

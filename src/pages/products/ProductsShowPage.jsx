import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import { LoadingBlock } from '../../components/ui/Spinner'
import TableEmptyState from '../../components/ui/TableEmptyState'
import productService from '../../services/productService'
import { isSimpleProductFromApi } from '../../utils/productFormHelpers'
import { ROUTES } from '../../constants/routes'
import { canManageCatalog } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'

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

function InfoRow({ icon, label, children }) {
  return (
    <li className="flex space-x-3 rtl:space-x-reverse">
      <div className="user-show-info-icon">
        <Icon icon={icon} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="user-show-info-label">{label}</div>
        <div className="user-show-info-value">{children}</div>
      </div>
    </li>
  )
}

function formatMoney(value) {
  if (value === null || value === undefined || value === '') {
    return '—'
  }
  const num = Number(value)
  if (Number.isNaN(num)) {
    return String(value)
  }
  return num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export default function ProductsShowPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [product, setProduct] = useState(null)
  const [stockSummary, setStockSummary] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setError('')

      try {
        const [prod, summary] = await Promise.all([
          productService.show(id),
          productService.stockSummary(id).catch(() => []),
        ])
        if (active) {
          setProduct(prod)
          setStockSummary(summary || [])
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load product.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    load()

    return () => {
      active = false
    }
  }, [id])

  if (loading) {
    return (
      <>
        <Breadcrumb items={[{ label: 'Products', to: ROUTES.PRODUCTS }, { label: 'Product' }]} />
        <div className="card">
          <LoadingBlock label="Loading product..." />
        </div>
      </>
    )
  }

  if (error) {
    return (
      <>
        <Breadcrumb items={[{ label: 'Products', to: ROUTES.PRODUCTS }, { label: 'Product' }]} />
        <Alert variant="danger" onClose={() => setError('')}>
          {error}
        </Alert>
      </>
    )
  }

  if (!product) {
    return null
  }

  const simpleProduct = isSimpleProductFromApi(product)
  const primaryVariant =
    product.variants?.find((v) => v.is_default) || product.variants?.[0]
  const variantCount = product.variants?.length || 0
  const optionCount = product.options?.length || 0
  const images = product.images || []
  const statusActive = product.status === 'active'

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Products', to: ROUTES.PRODUCTS },
          { label: product.name },
        ]}
      />

      <div className="space-y-5 profile-page">
        <div className="user-show-hero">
          <div className="user-show-hero-banner" />

          <div className="user-show-hero-content">
            <div className="user-show-identity">
              <div className="user-show-avatar">
                {images[0]?.url ? (
                  <img
                    src={images[0].url}
                    alt={product.name}
                    className="user-show-avatar-img"
                  />
                ) : (
                  <Icon icon="heroicons-outline:cube" className="user-show-avatar-icon" />
                )}
              </div>
              <div className="user-show-meta">
                <div className="user-show-name">{product.name}</div>
                <div className="user-show-role flex flex-wrap items-center gap-2">
                  <span>{product.collection_name || 'Uncollected'}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={`badge ${
                      statusActive ? 'bg-success-500 text-white' : 'bg-slate-500 text-white'
                    }`}
                  >
                    {product.status_label || product.status}
                  </span>
                  {!simpleProduct && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>
                        {variantCount} variant{variantCount === 1 ? '' : 's'}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="user-show-actions">
              {canManageCatalog(user) && (
                <Link
                  to={ROUTES.PRODUCT_EDIT(product.id)}
                  className="btn btn-dark btn-sm inline-flex items-center gap-2"
                >
                  <Icon icon="heroicons:pencil-square" />
                  Edit product
                </Link>
              )}
              <Link to={ROUTES.PRODUCTS} className="btn btn-outline-dark btn-sm">
                Back to list
              </Link>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 grid-cols-1 gap-5 items-start">
          <div className="lg:col-span-2 space-y-5">
            <div className="card">
              <CardSectionHeader
                title="Overview"
                subtitle="Catalog details and pricing for this product."
              />
              <div className="card-body p-6">
                <ul className="list space-y-8">
                  <InfoRow icon="heroicons:document-text" label="Description">
                    {product.description?.trim() ? product.description : '—'}
                  </InfoRow>

                  {simpleProduct && primaryVariant && (
                    <>
                      <InfoRow icon="heroicons:qr-code" label="SKU">
                        {primaryVariant.sku || '—'}
                      </InfoRow>
                      {primaryVariant.barcode ? (
                        <InfoRow icon="heroicons:bars-3-bottom-left" label="Barcode">
                          {primaryVariant.barcode}
                        </InfoRow>
                      ) : null}
                      <InfoRow icon="heroicons:currency-dollar" label="Selling price">
                        {formatMoney(primaryVariant.selling_price)}
                      </InfoRow>
                      <InfoRow icon="heroicons:banknotes" label="Cost price">
                        {formatMoney(primaryVariant.cost_price)}
                      </InfoRow>
                      {primaryVariant.weight != null && primaryVariant.weight !== '' ? (
                        <InfoRow icon="heroicons:scale" label="Weight (kg)">
                          {primaryVariant.weight}
                        </InfoRow>
                      ) : null}
                    </>
                  )}
                </ul>
              </div>
            </div>

            {!simpleProduct && optionCount > 0 && (
              <div className="card">
                <CardSectionHeader
                  title="Options"
                  subtitle="Option values used to generate variants."
                  action={
                    <span className="badge bg-slate-900 dark:bg-slate-600 text-white">
                      {optionCount} option{optionCount === 1 ? '' : 's'}
                    </span>
                  }
                />
                <div className="card-body p-6">
                  <div className="product-form-section-band">
                    {(product.options || []).map((option) => (
                      <div key={option.id} className="product-show-option-block">
                        <p className="product-show-option-name">{option.name}</p>
                        <div className="product-show-chip-list">
                          {(option.values || []).map((val) => (
                            <span key={val.id} className="product-show-chip">
                              {val.value}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {!simpleProduct && variantCount > 0 && (
              <div className="card">
                <CardSectionHeader
                  title="Variants"
                  subtitle="SKUs and pricing per combination."
                  action={
                    <span className="badge bg-primary-500 text-white">
                      {variantCount} total
                    </span>
                  }
                />
                <div className="card-body p-6 pt-0">
                  <div className="product-form-variant-table-wrap -mx-1">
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
                        {(product.variants || []).map((v) => (
                          <tr key={v.id} className="even:bg-slate-50 dark:even:bg-slate-700/50">
                            <td className="table-td align-middle">
                              <span className="product-form-variant-name">{v.title}</span>
                              {v.is_default ? (
                                <span className="badge bg-slate-800 dark:bg-slate-600 text-white ml-2">
                                  Default
                                </span>
                              ) : null}
                            </td>
                            <td className="table-td">{v.sku || '—'}</td>
                            <td className="table-td">{formatMoney(v.selling_price)}</td>
                            <td className="table-td">{formatMoney(v.cost_price)}</td>
                            <td className="table-td">
                              <span
                                className={`badge ${
                                  v.status === 'active'
                                    ? 'bg-success-500 text-white'
                                    : 'bg-slate-500 text-white'
                                }`}
                              >
                                {v.status_label || v.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            <div className="card">
              <CardSectionHeader
                title="Stock summary"
                subtitle="Quantities aggregated across inventories."
              />
              <div className="card-body p-6 pt-0">
                {stockSummary.length === 0 ? (
                  <TableEmptyState
                    icon="heroicons-outline:archive-box"
                    title="No stock yet"
                    description="Stock rows appear when variants exist and quantities are set in an inventory."
                  />
                ) : (
                  <div className="product-form-variant-table-wrap -mx-1">
                    <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700">
                      <thead className="bg-slate-200 dark:bg-slate-700">
                        <tr>
                          {!simpleProduct && <th className="table-th text-left">Variant</th>}
                          <th className="table-th text-left">SKU</th>
                          <th className="table-th text-left">Total qty</th>
                          <th className="table-th text-left">By inventory</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-700 bg-white dark:bg-slate-800">
                        {stockSummary.map((row) => (
                          <tr
                            key={row.variant_id}
                            className="even:bg-slate-50 dark:even:bg-slate-700/50"
                          >
                            {!simpleProduct && (
                              <td className="table-td">{row.variant_title || '—'}</td>
                            )}
                            <td className="table-td">{row.sku || '—'}</td>
                            <td className="table-td font-medium">{row.total_quantity ?? 0}</td>
                            <td className="table-td">
                              {(row.by_inventory || []).length === 0 ? (
                                '—'
                              ) : (
                                <div className="product-show-stock-inv">
                                  {row.by_inventory.map((inv) => (
                                    <div
                                      key={`${row.variant_id}-${inv.inventory_id}`}
                                      className="product-show-stock-inv-row"
                                    >
                                      <Link to={ROUTES.INVENTORY_SHOW(inv.inventory_id)}>
                                        {inv.inventory_name}
                                      </Link>
                                      {': '}
                                      <span className="font-medium text-slate-800 dark:text-slate-100">
                                        {inv.quantity}
                                      </span>
                                      {inv.reserved_quantity > 0 ? (
                                        <span className="text-slate-500">
                                          {' '}
                                          ({inv.reserved_quantity} reserved)
                                        </span>
                                      ) : null}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-5 product-form-sidebar-sticky">
            <div className="card">
              <CardSectionHeader title="Organization" />
              <div className="card-body p-6 pt-2">
                <div className="product-show-metric">
                  <span className="product-show-metric-label">Collections</span>
                  <span className="product-show-metric-value">
                    {product.collection_name || '—'}
                  </span>
                </div>
                <div className="product-show-metric">
                  <span className="product-show-metric-label">Status</span>
                  <span className="product-show-metric-value">
                    <span
                      className={`badge ${
                        statusActive ? 'bg-success-500 text-white' : 'bg-slate-500 text-white'
                      }`}
                    >
                      {product.status_label || product.status}
                    </span>
                  </span>
                </div>
                <div className="product-show-metric">
                  <span className="product-show-metric-label">Type</span>
                  <span className="product-show-metric-value">
                    {simpleProduct ? 'Simple' : 'With options'}
                  </span>
                </div>
                {!simpleProduct && (
                  <div className="product-show-metric">
                    <span className="product-show-metric-label">Variants</span>
                    <span className="product-show-metric-value">{variantCount}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="card">
              <CardSectionHeader
                title="Media"
                subtitle={
                  images.length > 0
                    ? `${images.length} image${images.length === 1 ? '' : 's'}`
                    : 'No images uploaded'
                }
              />
              <div className="card-body p-6">
                {images.length === 0 ? (
                  <div className="text-center py-8 px-4 rounded-md border border-dashed border-slate-200 dark:border-slate-600">
                    <Icon
                      icon="heroicons-outline:photo"
                      className="text-3xl text-slate-400 mx-auto mb-2"
                    />
                    <p className="text-sm text-slate-500 mb-0">No product images</p>
                  </div>
                ) : (
                  <div className="product-show-gallery">
                    {images.map((img, index) => (
                      <a
                        key={img.id}
                        href={img.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`product-show-gallery-item ${
                          index === 0 ? 'is-primary' : ''
                        }`}
                      >
                        <img src={img.url} alt="" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {canManageCatalog(user) && (
              <div className="card overflow-hidden">
                <div className="product-form-actions-bar justify-stretch">
                  <Link
                    to={ROUTES.PRODUCT_EDIT(product.id)}
                    className="btn btn-dark btn-sm w-full inline-flex items-center justify-center gap-2"
                  >
                    <Icon icon="heroicons:pencil-square" />
                    Edit product
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

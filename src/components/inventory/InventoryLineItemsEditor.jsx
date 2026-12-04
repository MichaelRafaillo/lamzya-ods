import { useEffect, useRef, useState } from 'react'
import { Icon } from '@iconify/react'
import Spinner from '../ui/Spinner'
import FormField, { fieldControlClass } from '../ui/FormField'
import productService from '../../services/productService'
import { useToast } from '../../contexts/ToastContext'
import { addVariantToLineItems, removeLineItem, updateLineQuantity } from '../../utils/inventoryLineItems'

const SEARCH_DEBOUNCE_MS = 320

/**
 * @param {object} props
 * @param {import('../../utils/inventoryLineItems').InventoryLineItem[]} props.items
 * @param {(items: import('../../utils/inventoryLineItems').InventoryLineItem[]) => void} props.onChange
 * @param {'purchase'|'transfer'} props.mode
 * @param {boolean} [props.pickerEnabled]
 * @param {string} [props.pickerDisabledHint]
 * @param {Map<number, number>|Record<number, number>} [props.availableByVariantId]
 */
export default function InventoryLineItemsEditor({
  items,
  onChange,
  mode = 'purchase',
  pickerEnabled = true,
  pickerDisabledHint = 'Complete the fields above before adding products.',
  availableByVariantId = {},
}) {
  const toast = useToast()
  const [searchInput, setSearchInput] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [searchLoading, setSearchLoading] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  const [selectedProduct, setSelectedProduct] = useState(null)
  const [productLoading, setProductLoading] = useState(false)

  const searchWrapRef = useRef(null)
  const requestIdRef = useRef(0)

  const getAvailable = (variantId) => {
    if (availableByVariantId instanceof Map) {
      return availableByVariantId.get(Number(variantId))
    }
    return availableByVariantId[variantId] ?? availableByVariantId[Number(variantId)]
  }

  useEffect(() => {
    if (!pickerEnabled) {
      setSearchResults([])
      setSearchOpen(false)
      return undefined
    }

    const q = searchInput.trim()
    if (q.length < 2) {
      setSearchResults([])
      setSearchLoading(false)
      return undefined
    }

    const timer = setTimeout(async () => {
      const requestId = ++requestIdRef.current
      setSearchLoading(true)
      try {
        const response = await productService.list({
          search: q,
          status: 'active',
          per_page: 10,
        })
        if (requestId !== requestIdRef.current) return
        setSearchResults(response.data || [])
        setSearchOpen(true)
      } catch {
        if (requestId === requestIdRef.current) setSearchResults([])
      } finally {
        if (requestId === requestIdRef.current) setSearchLoading(false)
      }
    }, SEARCH_DEBOUNCE_MS)

    return () => clearTimeout(timer)
  }, [searchInput, pickerEnabled])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(event.target)) {
        setSearchOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const selectProduct = async (productSummary) => {
    setSearchOpen(false)
    setSearchInput('')
    setProductLoading(true)
    try {
      const full = await productService.show(productSummary.id)
      setSelectedProduct(full)
    } catch {
      setSelectedProduct(null)
    } finally {
      setProductLoading(false)
    }
  }

  const handleAddVariant = (variant) => {
    if (!selectedProduct) return

    const available = getAvailable(variant.id)

    if (mode === 'transfer') {
      const avail = available ?? 0
      if (avail <= 0) return
    }

    addVariantToLineItems(
      (updater) => {
        const next = typeof updater === 'function' ? updater(items) : updater
        onChange(next)
      },
      variant,
      selectedProduct.name,
      available,
      (msg) => toast.info(msg),
    )
  }

  const variantsForPicker = (() => {
    if (!selectedProduct?.variants?.length) return []

    return selectedProduct.variants.filter((v) => {
      if (mode !== 'transfer') return true
      const avail = getAvailable(v.id)
      return avail != null && avail > 0
    })
  })()

  const totalQty = items.reduce((sum, row) => sum + (Number(row.quantity) || 0), 0)

  return (
    <div className="inv-line-items-editor">
      <div className="product-form-section-band inv-line-picker-band">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <p className="product-form-band-label mb-1">Add products</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
              Search by product name or SKU, pick variants, then set quantities in the table.
            </p>
          </div>
          {items.length > 0 && (
            <span className="badge bg-slate-900 dark:bg-slate-600 text-white">
              {items.length} line{items.length === 1 ? '' : 's'} · {totalQty} units
            </span>
          )}
        </div>

        {!pickerEnabled ? (
          <div className="inv-line-picker-hint">
            <Icon icon="heroicons-outline:information-circle" className="text-lg shrink-0" />
            <span>{pickerDisabledHint}</span>
          </div>
        ) : (
          <>
            <div className="inv-line-search-wrap" ref={searchWrapRef}>
              <div className="users-search-wrap">
                <input
                  type="search"
                  className={`form-control py-2 ${searchLoading ? 'pr-10' : ''}`}
                  placeholder="Search products (min. 2 characters)..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onFocus={() => searchResults.length > 0 && setSearchOpen(true)}
                  autoComplete="off"
                />
                {searchLoading ? (
                  <span className="users-search-spinner">
                    <Spinner size="sm" announce={false} />
                  </span>
                ) : null}
              </div>

              {searchOpen && searchResults.length > 0 && (
                <ul className="inv-line-search-results" role="listbox">
                  {searchResults.map((product) => (
                    <li key={product.id}>
                      <button
                        type="button"
                        className="inv-line-search-result"
                        onClick={() => selectProduct(product)}
                      >
                        <span className="font-medium text-slate-800 dark:text-slate-100">
                          {product.name}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {product.category_name || 'Uncategorized'}
                          {product.default_variant?.sku
                            ? ` · SKU ${product.default_variant.sku}`
                            : ''}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {productLoading && (
              <p className="text-sm text-slate-500 mt-3 mb-0 flex items-center gap-2">
                <Spinner size="sm" announce={false} />
                Loading variants…
              </p>
            )}

            {selectedProduct && !productLoading && (
              <div className="inv-line-variant-panel">
                <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-0">
                      {selectedProduct.name}
                    </p>
                    <p className="text-xs text-slate-500 mb-0">Select variants to add</p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline-dark btn-sm"
                    onClick={() => setSelectedProduct(null)}
                  >
                    Clear
                  </button>
                </div>

                {variantsForPicker.length === 0 ? (
                  <p className="text-sm text-slate-500 mb-0">
                    {mode === 'transfer'
                      ? 'No variants with available stock at the source for this product.'
                      : 'This product has no variants.'}
                  </p>
                ) : (
                  <div className="inv-line-variant-grid">
                    {variantsForPicker.map((variant) => {
                      const avail = getAvailable(variant.id)
                      const inTable = items.some(
                        (i) => Number(i.variant_id) === Number(variant.id),
                      )

                      return (
                        <button
                          key={variant.id}
                          type="button"
                          className={`inv-line-variant-card ${inTable ? 'is-added' : ''}`}
                          onClick={() => handleAddVariant(variant)}
                        >
                          <span className="inv-line-variant-card-title">
                            {variant.title || variant.sku || 'Variant'}
                          </span>
                          <span className="inv-line-variant-card-meta">SKU {variant.sku || '—'}</span>
                          {mode === 'transfer' && avail != null && (
                            <span className="inv-line-variant-card-avail">Avail. {avail}</span>
                          )}
                          {inTable && (
                            <span className="inv-line-variant-card-badge">
                              <Icon icon="heroicons-outline:check" />
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <div className="card border border-slate-200 dark:border-slate-700 mt-4 overflow-hidden">
        <header className="card-header py-3 px-4 border-b border-slate-100 dark:border-slate-700">
          <h5 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-0">
            Line items
          </h5>
        </header>

        {items.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No lines yet. Use product search above to add variants.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 dark:divide-slate-700 inv-line-table">
              <thead className="bg-slate-200 dark:bg-slate-700">
                <tr>
                  <th className="table-th text-left">Product</th>
                  <th className="table-th text-left">Variant</th>
                  <th className="table-th text-left">SKU</th>
                  {mode === 'transfer' && <th className="table-th text-left">Available</th>}
                  <th className="table-th text-left w-28">Quantity</th>
                  <th className="table-th text-right w-16">
                    <span className="sr-only">Remove</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700 bg-white dark:bg-slate-800">
                {items.map((row) => {
                  const avail = getAvailable(row.variant_id) ?? row.available
                  const qty = Number(row.quantity) || 0
                  const overAvail = mode === 'transfer' && avail != null && qty > avail

                  return (
                    <tr key={row.variant_id} className="even:bg-slate-50 dark:even:bg-slate-700/40">
                      <td className="table-td">{row.product_name || '—'}</td>
                      <td className="table-td">{row.variant_title || '—'}</td>
                      <td className="table-td font-mono text-xs">{row.sku || '—'}</td>
                      {mode === 'transfer' && <td className="table-td">{avail ?? '—'}</td>}
                      <td className="table-td">
                        <input
                          type="number"
                          min={1}
                          max={mode === 'transfer' && avail != null ? avail : undefined}
                          aria-label={`Quantity for ${row.sku}`}
                          className={fieldControlClass(
                            overAvail ? 'is-invalid border-danger-500' : '',
                            'py-1.5 text-sm w-full max-w-[6rem]',
                          )}
                          value={row.quantity}
                          onChange={(e) =>
                            onChange(updateLineQuantity(items, row.variant_id, e.target.value))
                          }
                        />
                        {overAvail && (
                          <span className="text-danger-500 text-xs block mt-0.5">
                            Exceeds available
                          </span>
                        )}
                      </td>
                      <td className="table-td text-right">
                        <button
                          type="button"
                          className="product-form-icon-btn product-form-icon-btn--danger inline-flex"
                          aria-label="Remove line"
                          onClick={() => onChange(removeLineItem(items, row.variant_id))}
                        >
                          <Icon icon="fluent:delete-20-regular" className="text-xl" />
                        </button>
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
  )
}

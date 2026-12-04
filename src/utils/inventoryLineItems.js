/**
 * Line item with display metadata for the inventory document table.
 * @typedef {Object} InventoryLineItem
 * @property {number|string} variant_id
 * @property {number|string} quantity
 * @property {string} [product_name]
 * @property {string} [variant_title]
 * @property {string} [sku]
 * @property {number} [available]
 */

/**
 * @param {InventoryLineItem[]} items
 * @returns {{ variant_id: number, quantity: number }[]}
 */
export function lineItemsToPayload(items) {
  return (items || [])
    .filter((row) => row.variant_id && Number(row.quantity) > 0)
    .map((row) => ({
      variant_id: Number(row.variant_id),
      quantity: Number(row.quantity),
    }))
}

/**
 * @param {Array<{ variant_id: number, quantity: number, variant?: object }>} apiItems
 * @returns {InventoryLineItem[]}
 */
export function lineItemsFromApiItems(apiItems) {
  return (apiItems || []).map((item) => ({
    variant_id: item.variant_id,
    quantity: item.quantity,
    product_name: item.variant?.product_name || '',
    variant_title: item.variant?.title || '',
    sku: item.variant?.sku || '',
  }))
}

/**
 * @param {InventoryLineItem[]} items
 * @param {InventoryLineItem} row
 * @returns {InventoryLineItem[]}
 */
export function upsertLineItem(items, row) {
  const id = Number(row.variant_id)
  const existingIndex = items.findIndex((i) => Number(i.variant_id) === id)

  if (existingIndex >= 0) {
    const next = [...items]
    const current = next[existingIndex]
    next[existingIndex] = {
      ...current,
      quantity: Number(current.quantity || 0) + Number(row.quantity || 1),
    }
    return next
  }

  return [...items, { ...row, quantity: row.quantity ?? 1 }]
}

export function removeLineItem(items, variantId) {
  return items.filter((i) => Number(i.variant_id) !== Number(variantId))
}

export function updateLineQuantity(items, variantId, quantity) {
  return items.map((i) =>
    Number(i.variant_id) === Number(variantId) ? { ...i, quantity } : i,
  )
}

/**
 * @param {import('react').Dispatch<import('react').SetStateAction<InventoryLineItem[]>>} setItems
 * @param {object} variant
 * @param {string} productName
 * @param {number} [available]
 * @param {(msg: string) => void} [onDuplicateNote]
 */
export function addVariantToLineItems(setItems, variant, productName, available, onDuplicateNote) {
  const variantId = variant.id
  setItems((prev) => {
    const exists = prev.some((i) => Number(i.variant_id) === Number(variantId))
    if (exists && onDuplicateNote) {
      onDuplicateNote('Quantity increased for an existing line.')
    }
    return upsertLineItem(prev, {
      variant_id: variantId,
      quantity: 1,
      product_name: productName,
      variant_title: variant.title || variant.sku || '',
      sku: variant.sku || '',
      available,
    })
  })
}

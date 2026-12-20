let clientKeyCounter = 0

export function nextClientKey(prefix = 'tmp') {
  clientKeyCounter += 1
  return `${prefix}_${clientKeyCounter}`
}

export function emptyOption() {
  return {
    client_key: nextClientKey('opt'),
    id: null,
    name: '',
    sort_order: 0,
    values: [emptyOptionValue()],
  }
}

export function emptyOptionValue() {
  return {
    client_key: nextClientKey('val'),
    id: null,
    value: '',
    sort_order: 0,
  }
}

export function emptyVariant(overrides = {}) {
  return {
    client_key: nextClientKey('var'),
    id: null,
    title: '',
    sku: '',
    barcode: '',
    selling_price: '',
    cost_price: '',
    weight: '',
    is_default: true,
    status: 'active',
    option_value_client_keys: [],
    option_value_ids: [],
    ...overrides,
  }
}

export function emptyProductForm() {
  return {
    name: '',
    description: '',
    brand: '',
    collection_ids: [],
    status: 'draft',
    options: [],
    variants: [emptyVariant({ is_default: true })],
    images: [],
    remove_image_ids: [],
    existing_images: [],
  }
}

/** Option is configured when it has a name and at least one non-empty value. */
export function getConfiguredOptions(options = []) {
  return options
    .map((option, index) => ({
      ...option,
      sort_order: option.sort_order ?? index,
      values: (option.values || [])
        .map((value, vi) => ({ ...value, sort_order: value.sort_order ?? vi }))
        .filter((v) => String(v.value || '').trim() !== ''),
    }))
    .filter(
      (option) =>
        String(option.name || '').trim() !== '' && (option.values || []).length > 0,
    )
    .sort((a, b) => a.sort_order - b.sort_order)
}

export function hasConfigurableOptions(form) {
  return getConfiguredOptions(form.options).length > 0
}

/** Show option-driven variant UI when at least one complete option exists. */
export function usesVariantMatrix(form) {
  return getConfiguredOptions(form.options).length > 0
}

export function expectedVariantCount(form) {
  return cartesianOptionCombos(getConfiguredOptions(form.options)).length
}

/**
 * Keep variants in sync with options: cartesian product only.
 */
export function applyOptionsToVariants(form) {
  const configuredOptions = getConfiguredOptions(form.options)

  if (configuredOptions.length === 0) {
    if ((form.options || []).length === 0) {
      const current = getDefaultVariant(form)
      return {
        ...form,
        variants: [
          {
            ...current,
            is_default: true,
            option_value_client_keys: [],
            option_value_ids: [],
          },
        ],
      }
    }

    return { ...form, variants: [] }
  }

  return {
    ...form,
    variants: generateVariantsFromOptions(form),
  }
}

export function getDefaultVariant(form) {
  if (!form.variants?.length) {
    return emptyVariant({ is_default: true })
  }

  return form.variants.find((v) => v.is_default) || form.variants[0]
}

/**
 * Variant title: option values in option order, joined with " / " (e.g. "Red / M").
 */
export function generateVariantTitle(configuredOptions, variant, productName = '') {
  const selectedKeys = new Set([
    ...(variant.option_value_client_keys || []),
    ...(variant.option_value_ids || []).map(String),
  ])

  const labels = []

  configuredOptions.forEach((option) => {
    const match = option.values.find(
      (value) =>
        selectedKeys.has(value.client_key) ||
        (value.id != null && selectedKeys.has(String(value.id))),
    )
    if (match) {
      labels.push(String(match.value).trim())
    }
  })

  if (labels.length > 0) {
    return labels.join(' / ')
  }

  const fallback = String(productName || '').trim()

  return fallback || 'Default'
}

/** Stable key for matching variants by option combination. */
export function variantOptionSignature(variant) {
  const idParts = (variant.option_value_ids || [])
    .filter((id) => id != null && id !== '')
    .map(String)
    .sort()
  if (idParts.length > 0) {
    return `id:${idParts.join('|')}`
  }

  const keys = [...(variant.option_value_client_keys || [])].sort()
  return `key:${keys.join('|')}`
}

function cartesianOptionCombos(configuredOptions) {
  if (configuredOptions.length === 0) {
    return []
  }

  let combos = [[]]

  configuredOptions.forEach((option) => {
    const next = []
    combos.forEach((combo) => {
      option.values.forEach((value) => {
        next.push([...combo, { option, value }])
      })
    })
    combos = next
  })

  return combos
}

/**
 * Build one variant row per option combination after defining options.
 */
export function generateVariantsFromOptions(form) {
  const configuredOptions = getConfiguredOptions(form.options)
  const combos = cartesianOptionCombos(configuredOptions)

  if (combos.length === 0) {
    return []
  }

  const existingBySignature = new Map()
  const valueKeyById = {}
  ;(form.options || []).forEach((opt) => {
    ;(opt.values || []).forEach((val) => {
      if (val.id) valueKeyById[val.id] = val.client_key
    })
  })

  ;(form.variants || []).forEach((variant) => {
    const keys = new Set(variant.option_value_client_keys || [])
    ;(variant.option_value_ids || []).forEach((id) => {
      if (valueKeyById[id]) keys.add(valueKeyById[id])
    })
    existingBySignature.set(
      `key:${[...keys].sort().join('|')}`,
      variant,
    )
  })

  return combos.map((combo, index) => {
    const option_value_client_keys = combo.map((item) => item.value.client_key)
    const signature = `key:${[...option_value_client_keys].sort().join('|')}`
    const existing = existingBySignature.get(signature)
    const title = combo.map((item) => item.value.value).join(' / ')

    if (existing) {
      return {
        ...existing,
        title,
        option_value_client_keys,
        option_value_ids: combo.map((item) => item.value.id).filter(Boolean),
        is_default: index === 0,
      }
    }

    return emptyVariant({
      title,
      option_value_client_keys,
      option_value_ids: combo.map((item) => item.value.id).filter(Boolean),
      is_default: index === 0,
    })
  })
}

export function findOptionValueMeta(configuredOptions, valueClientKey) {
  for (const option of configuredOptions) {
    const value = option.values.find((v) => v.client_key === valueClientKey)
    if (value) {
      return { option, value }
    }
  }

  return null
}

export function productFromApi(data) {
  const options = (data.options || []).map((option, oi) => ({
    client_key: nextClientKey('opt'),
    id: option.id,
    name: option.name,
    sort_order: option.sort_order ?? oi,
    values: (option.values || []).map((value, vi) => ({
      client_key: nextClientKey('val'),
      id: value.id,
      value: value.value,
      sort_order: value.sort_order ?? vi,
    })),
  }))

  const valueKeyById = {}
  options.forEach((opt) => {
    opt.values.forEach((val) => {
      if (val.id) valueKeyById[val.id] = val.client_key
    })
  })

  const configuredOptions = getConfiguredOptions(options)

  const variants = (data.variants || []).map((variant) => {
    const option_value_client_keys = (variant.option_value_ids || [])
      .map((vid) => valueKeyById[vid])
      .filter(Boolean)

    const draft = {
      option_value_client_keys,
      option_value_ids: variant.option_value_ids || [],
    }

    return {
      client_key: nextClientKey('var'),
      id: variant.id,
      title: generateVariantTitle(configuredOptions, draft, data.name) || variant.title,
      sku: variant.sku,
      barcode: variant.barcode || '',
      selling_price: variant.selling_price ?? '',
      cost_price: variant.cost_price ?? '',
      weight: variant.weight ?? '',
      is_default: Boolean(variant.is_default),
      status: variant.status || 'active',
      option_value_ids: variant.option_value_ids || [],
      option_value_client_keys,
    }
  })

  if (variants.length === 0) {
    variants.push(emptyVariant({ is_default: true }))
  }

  return applyOptionsToVariants({
    name: data.name || '',
    description: data.description || '',
    brand: data.brand || '',
    collection_ids: Array.isArray(data.collection_ids)
      ? data.collection_ids.map((id) => Number(id))
      : [],
    status: data.status || 'draft',
    options,
    variants,
    images: [],
    remove_image_ids: [],
    existing_images: data.images || [],
  })
}

export function buildProductPayload(form) {
  const synced = applyOptionsToVariants(form)
  const productName = String(synced.name || '').trim()
  const configuredOptions = getConfiguredOptions(synced.options)

  const options = configuredOptions.map((option, oi) => ({
    id: option.id || undefined,
    name: option.name.trim(),
    sort_order: oi,
    values: option.values.map((value, vi) => ({
      id: value.id || undefined,
      client_key: value.client_key,
      value: value.value.trim(),
      sort_order: vi,
    })),
  }))

  const matrixMode = usesVariantMatrix({ ...synced, options: configuredOptions })

  let variantsSource = synced.variants || []

  if (!matrixMode) {
    const base = getDefaultVariant(synced)
    variantsSource = [
      {
        ...base,
        is_default: true,
        title: productName || 'Default',
      },
    ]
  }

  const variants = variantsSource.map((variant, index) => ({
    id: variant.id || undefined,
    title: matrixMode
      ? generateVariantTitle(configuredOptions, variant, productName)
      : productName || 'Default',
    sku: variant.sku,
    barcode: variant.barcode || null,
    selling_price: Number(variant.selling_price) || 0,
    cost_price: Number(variant.cost_price) || 0,
    weight: variant.weight === '' ? null : Number(variant.weight),
    is_default: matrixMode ? index === 0 && !variantsSource.some((v) => v.is_default) : true,
    status: variant.status,
    option_value_ids: variant.option_value_ids || [],
    option_value_client_keys: variant.option_value_client_keys || [],
  }))

  if (variants.length > 0) {
    const defaultIndex = Math.max(0, variantsSource.findIndex((v) => v.is_default))
    variants.forEach((v, i) => {
      v.is_default = i === defaultIndex
    })
  }

  return {
    collection_ids: (synced.collection_ids || []).map((id) => Number(id)),
    name: productName,
    description: synced.description || null,
    brand: synced.brand ? String(synced.brand).trim() || null : null,
    status: synced.status,
    options,
    variants,
    remove_image_ids: synced.remove_image_ids,
    images: synced.images,
  }
}

export function validateProductForm(form) {
  const synced = applyOptionsToVariants(form)
  const errors = {}
  const productName = String(synced.name || '').trim()
  const configuredOptions = getConfiguredOptions(synced.options)

  if (!productName) {
    errors.name = 'Product name is required.'
  }

  const matrixMode = usesVariantMatrix(synced)
  const variantsToCheck = matrixMode ? synced.variants || [] : [getDefaultVariant(synced)]

  if (matrixMode) {
    const expected = expectedVariantCount(synced)
    if (expected === 0) {
      errors.options = 'Complete each option with a name and at least one value.'
    } else if (variantsToCheck.length !== expected) {
      errors.variants = 'Variants are out of sync with options. Review option values.'
    }
  } else if (!variantsToCheck.length) {
    errors.variants = 'At least one sellable item is required.'
  }

  const skus = new Set()

  variantsToCheck.forEach((variant, index) => {
    const sku = String(variant.sku || '').trim()
    if (!sku) {
      const key = matrixMode ? `variants.${index}.sku` : 'simple_sku'
      errors[key] = 'SKU is required.'
    } else if (skus.has(sku)) {
      const key = matrixMode ? `variants.${index}.sku` : 'simple_sku'
      errors[key] = 'SKU must be unique within this product.'
    } else {
      skus.add(sku)
    }
  })

  return errors
}

/** Product has a single sellable SKU and no option-driven variants. */
export function isSimpleProductFromApi(product) {
  const options = product?.options || []
  const variants = product?.variants || []

  if (options.length > 0) {
    return false
  }

  if (variants.length !== 1) {
    return false
  }

  const variant = variants[0]
  const optionLinks = variant.option_value_ids?.length || variant.option_values?.length || 0

  return optionLinks === 0
}

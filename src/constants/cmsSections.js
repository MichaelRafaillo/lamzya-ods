/** Fallback section definitions when the API schema is unavailable. */
export const CMS_SECTION_TYPES = [
  {
    type: 'hero',
    label: 'Hero',
    settings: [
      { type: 'text', key: 'heading', label: 'Heading', required: true },
      { type: 'textarea', key: 'subheading', label: 'Subheading', required: false },
      { type: 'image', key: 'image_url', label: 'Background image', required: false },
      { type: 'color', key: 'overlay_color', label: 'Overlay color', required: false, default: '#1c1f24' },
      {
        type: 'range',
        key: 'overlay_opacity',
        label: 'Overlay opacity',
        required: false,
        min: 0,
        max: 90,
        step: 5,
        default: 45,
        unit: '%',
      },
      { type: 'text', key: 'cta_label', label: 'CTA label', required: false },
      { type: 'url', key: 'cta_url', label: 'CTA URL', required: false },
    ],
    blocks: [],
  },
  {
    type: 'image_with_text',
    label: 'Image with text',
    settings: [
      { type: 'image', key: 'image_url', label: 'Image', required: true },
      {
        type: 'select',
        key: 'image_position',
        label: 'Image position',
        required: false,
        options: ['left', 'right'],
        default: 'left',
      },
      { type: 'text', key: 'heading', label: 'Heading', required: true },
      { type: 'textarea', key: 'body', label: 'Body', required: false },
      { type: 'text', key: 'cta_label', label: 'CTA label', required: false },
      { type: 'url', key: 'cta_url', label: 'CTA URL', required: false },
    ],
    blocks: [],
  },
  {
    type: 'slideshow',
    label: 'Slideshow',
    max_blocks: 8,
    settings: [
      { type: 'checkbox', key: 'autoplay', label: 'Autoplay', required: false, default: true },
      {
        type: 'range',
        key: 'height',
        label: 'Min height (vh)',
        required: false,
        min: 40,
        max: 90,
        step: 5,
        default: 70,
        unit: 'vh',
      },
    ],
    blocks: [
      {
        type: 'slide',
        label: 'Slide',
        settings: [
          { type: 'image', key: 'image_url', label: 'Image', required: true },
          { type: 'text', key: 'heading', label: 'Heading', required: false },
          { type: 'textarea', key: 'subheading', label: 'Subheading', required: false },
          { type: 'text', key: 'cta_label', label: 'CTA label', required: false },
          { type: 'url', key: 'cta_url', label: 'CTA URL', required: false },
        ],
      },
    ],
  },
  {
    type: 'rich_text',
    label: 'Rich text',
    settings: [
      { type: 'text', key: 'heading', label: 'Heading', required: false },
      { type: 'textarea', key: 'body', label: 'Body', required: true },
      {
        type: 'select',
        key: 'align',
        label: 'Alignment',
        required: false,
        options: ['left', 'center'],
        default: 'left',
      },
    ],
    blocks: [],
  },
  {
    type: 'featured_products',
    label: 'Featured products',
    settings: [
      { type: 'text', key: 'heading', label: 'Heading', required: false },
      {
        type: 'select',
        key: 'sort',
        label: 'Sort',
        required: false,
        options: ['newest', 'price_asc', 'price_desc'],
        default: 'newest',
      },
      {
        type: 'range',
        key: 'limit',
        label: 'Products to show',
        required: false,
        min: 2,
        max: 24,
        step: 1,
        default: 8,
      },
      { type: 'text', key: 'collection', label: 'Collection slug', required: false },
    ],
    blocks: [],
  },
  {
    type: 'featured_collections',
    label: 'Featured collections',
    settings: [
      { type: 'text', key: 'heading', label: 'Heading', required: false },
      {
        type: 'range',
        key: 'limit',
        label: 'Collections to show',
        required: false,
        min: 2,
        max: 12,
        step: 1,
        default: 6,
      },
    ],
    blocks: [],
  },
  {
    type: 'cta',
    label: 'Call to action',
    settings: [
      { type: 'text', key: 'heading', label: 'Heading', required: true },
      { type: 'textarea', key: 'body', label: 'Body', required: false },
      { type: 'image', key: 'image_url', label: 'Background image', required: false },
      {
        type: 'color',
        key: 'background_color',
        label: 'Background color',
        required: false,
        default: '#1c1f24',
      },
      { type: 'text', key: 'cta_label', label: 'CTA label', required: false },
      { type: 'url', key: 'cta_url', label: 'CTA URL', required: false },
    ],
    blocks: [],
  },
]

export const CMS_PAGE_STATUSES = [
  { value: 'draft', label: 'Draft' },
  { value: 'published', label: 'Published' },
]

export function createSectionId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }

  return `sec_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

export function defaultSettingsForFields(fields = []) {
  const settings = {}
  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(field, 'default')) {
      settings[field.key] = field.default
      continue
    }
    if (field.type === 'checkbox') settings[field.key] = false
    else if (field.type === 'range') settings[field.key] = field.min ?? 0
    else settings[field.key] = ''
  }
  return settings
}

export function defaultSettingsForType(definition) {
  return defaultSettingsForFields(definition?.settings || [])
}

export function createSectionFromDefinition(definition) {
  return {
    id: createSectionId(),
    type: definition.type,
    name: null,
    disabled: false,
    settings: defaultSettingsForType(definition),
    blocks: [],
  }
}

export function sectionDisplayLabel(section, definition) {
  if (section?.name && String(section.name).trim()) {
    return String(section.name).trim()
  }
  return definition?.label || section?.type || 'Section'
}

export function createNestedBlock(blockDefinition) {
  return {
    id: createSectionId(),
    type: blockDefinition.type,
    settings: defaultSettingsForFields(blockDefinition.settings || []),
  }
}

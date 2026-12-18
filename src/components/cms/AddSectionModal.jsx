import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '@iconify/react'

const SECTION_ICONS = {
  hero: 'heroicons-outline:photo',
  image_with_text: 'heroicons-outline:view-columns',
  slideshow: 'heroicons-outline:rectangle-stack',
  rich_text: 'heroicons-outline:document-text',
  featured_products: 'heroicons-outline:shopping-bag',
  featured_collections: 'heroicons-outline:squares-2x2',
  featured_categories: 'heroicons-outline:squares-2x2',
  cta: 'heroicons-outline:megaphone',
}

export default function AddSectionModal({ open, definitions = [], onClose, onSelect }) {
  useEffect(() => {
    if (!open) return undefined
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div className="confirm-modal-root" role="dialog" aria-modal="true" aria-labelledby="add-section-title">
      <div className="confirm-modal-backdrop" onClick={onClose} />
      <div className="confirm-modal-panel confirm-modal-panel-form max-w-2xl">
        <div className="confirm-modal-header">
          <div className="confirm-modal-header-main">
            <div className="confirm-modal-icon confirm-modal-icon-default">
              <Icon icon="heroicons-outline:plus-circle" className="text-xl" />
            </div>
            <div>
              <h4 id="add-section-title" className="confirm-modal-title">
                Add section
              </h4>
              <p className="confirm-modal-message">Choose a section type for this page template.</p>
            </div>
          </div>
          <button type="button" className="confirm-modal-close" onClick={onClose} aria-label="Close">
            <Icon icon="heroicons-outline:x" className="text-xl" />
          </button>
        </div>

        <div className="confirm-modal-body">
          <div className="grid gap-3 sm:grid-cols-2">
            {definitions.map((definition) => (
              <button
                key={definition.type}
                type="button"
                className="flex items-start gap-3 rounded-md border border-slate-200 bg-white p-3 text-left transition hover:border-slate-900 hover:shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:hover:border-white"
                onClick={() => onSelect(definition.type)}
              >
                <span className="mt-0.5 rounded bg-slate-100 p-2 text-slate-700 dark:bg-slate-700 dark:text-slate-100">
                  <Icon
                    icon={SECTION_ICONS[definition.type] || 'heroicons-outline:cube'}
                    className="text-xl"
                  />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-slate-900 dark:text-white">
                    {definition.label}
                  </span>
                  <span className="mt-1 block text-xs text-slate-500">
                    {(definition.blocks || []).length > 0
                      ? 'Supports nested blocks'
                      : 'Section settings only'}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

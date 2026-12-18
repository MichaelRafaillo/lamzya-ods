import { Icon } from '@iconify/react'
import { createPortal } from 'react-dom'
import { DISCOUNT_CLASSES } from '../../constants/roles'

export default function DiscountTypeModal({ open, onClose, onSelect }) {
  if (!open) return null

  return createPortal(
    <div className="confirm-modal-root" role="dialog" aria-modal="true" aria-labelledby="discount-type-title">
      <div className="confirm-modal-backdrop" onClick={onClose} />
      <div className="confirm-modal-panel confirm-modal-panel-form discount-type-modal">
        <div className="confirm-modal-header">
          <div className="confirm-modal-header-main">
            <div>
              <h4 id="discount-type-title" className="confirm-modal-title">
                Select discount type
              </h4>
            </div>
          </div>
          <button type="button" className="confirm-modal-close" onClick={onClose} aria-label="Close">
            <Icon icon="heroicons-outline:x-mark" />
          </button>
        </div>
        <div className="confirm-modal-body p-0">
          <ul className="discount-type-list">
            {DISCOUNT_CLASSES.map((item) => (
              <li key={item.value}>
                <button type="button" className="discount-type-option" onClick={() => onSelect(item.value)}>
                  <span className="discount-type-icon">
                    <Icon icon={item.icon} />
                  </span>
                  <span className="min-w-0 text-left">
                    <span className="block font-semibold text-slate-900 dark:text-white">{item.label}</span>
                    <span className="block text-sm text-slate-500 mt-0.5">{item.description}</span>
                  </span>
                  <Icon icon="heroicons-outline:chevron-right" className="text-slate-400 shrink-0" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>,
    document.body,
  )
}

import { inventoryDocumentStatusBadgeClass } from '../../utils/inventoryDocumentStatus'

/**
 * @param {{ status?: string, label?: string, className?: string }} props
 */
export default function InventoryDocumentStatusBadge({ status, label, className = '' }) {
  const text = label || status || '—'

  return (
    <span className={`${inventoryDocumentStatusBadgeClass(status)} ${className}`.trim()}>
      {text}
    </span>
  )
}

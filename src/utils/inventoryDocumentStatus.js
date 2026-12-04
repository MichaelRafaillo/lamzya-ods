/**
 * Shared draft / approved / cancelled styling for transfers and purchase receipts.
 * Uses DashCode theme `.badge` sizing.
 * @param {string} [status]
 * @returns {string}
 */
export function inventoryDocumentStatusBadgeClass(status) {
  switch (status) {
    case 'approved':
      return 'badge bg-success-500 text-white'
    case 'cancelled':
      return 'badge bg-danger-500 text-white'
    case 'draft':
      return 'badge bg-warning-500 text-white'
    default:
      return 'badge bg-slate-200 text-slate-700 dark:bg-slate-600 dark:text-slate-100'
  }
}

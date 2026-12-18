import { useCallback, useEffect, useMemo, useState } from 'react'

/**
 * Page-scoped row selection for admin tables.
 */
export default function useRowSelection(items = [], { resetKey } = {}) {
  const [selectedIds, setSelectedIds] = useState(() => new Set())

  useEffect(() => {
    setSelectedIds(new Set())
  }, [resetKey])

  const pageIds = useMemo(() => items.map((item) => item.id).filter((id) => id != null), [items])

  const selectedCount = selectedIds.size
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id))
  const somePageSelected = pageIds.some((id) => selectedIds.has(id))

  const toggleOne = useCallback((id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const toggleAll = useCallback(() => {
    setSelectedIds((prev) => {
      if (pageIds.length === 0) return prev
      const allSelected = pageIds.every((id) => prev.has(id))
      if (allSelected) {
        const next = new Set(prev)
        pageIds.forEach((id) => next.delete(id))
        return next
      }
      const next = new Set(prev)
      pageIds.forEach((id) => next.add(id))
      return next
    })
  }, [pageIds])

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set())
  }, [])

  const isSelected = useCallback((id) => selectedIds.has(id), [selectedIds])

  return {
    selectedIds,
    selectedCount,
    allPageSelected,
    somePageSelected,
    toggleOne,
    toggleAll,
    clearSelection,
    isSelected,
    selectedList: [...selectedIds],
  }
}

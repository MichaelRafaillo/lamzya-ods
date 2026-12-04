import { useEffect, useState } from 'react'
import SectionModal from './SectionModal'

export default function EditNotesModal({
  open,
  order,
  loading = false,
  onCancel,
  onSubmit,
}) {
  const [note, setNote] = useState('')
  const [tags, setTags] = useState('')

  useEffect(() => {
    if (!open || !order) return
    setNote(order.note || '')
    setTags(Array.isArray(order.tags) ? order.tags.join(', ') : '')
  }, [open, order])

  if (!open || !order) return null

  const handleConfirm = () => {
    onSubmit?.({
      note: note || null,
      tags: String(tags || '')
        .split(',')
        .map((tag) => tag.trim())
        .filter(Boolean),
    })
  }

  return (
    <SectionModal
      open={open}
      title="Edit notes"
      message="Update merchant notes and tags for this order."
      icon="heroicons-outline:document-text"
      loading={loading}
      onCancel={onCancel}
      onConfirm={handleConfirm}
    >
      <div>
        <label className="form-label" htmlFor="edit_order_note">
          Merchant note
        </label>
        <textarea
          id="edit_order_note"
          rows={3}
          className="form-control py-2"
          value={note}
          onChange={(event) => setNote(event.target.value)}
          disabled={loading}
        />
      </div>
      <div>
        <label className="form-label" htmlFor="edit_order_tags">
          Tags
        </label>
        <input
          id="edit_order_tags"
          className="form-control py-2"
          value={tags}
          onChange={(event) => setTags(event.target.value)}
          disabled={loading}
          placeholder="vip, rush, gift"
        />
        <p className="text-xs text-slate-500 mt-1 mb-0">Comma-separated</p>
      </div>
    </SectionModal>
  )
}

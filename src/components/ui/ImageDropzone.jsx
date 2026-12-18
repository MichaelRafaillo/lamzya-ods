import { useCallback, useId, useRef, useState } from 'react'
import { Icon } from '@iconify/react'

/**
 * DashCode-style image upload: drag-and-drop zone (no native "Choose file" UI).
 */
export default function ImageDropzone({
  id,
  accept = 'image/png,image/jpeg,image/jpg,image/webp,image/gif',
  multiple = false,
  disabled = false,
  busy = false,
  valueLabel,
  previewUrl,
  previewUrls = [],
  hint = 'PNG, JPEG, WebP, or GIF',
  emptyTitle = 'Drag and drop images here',
  emptySubtitle = 'or click to browse',
  onFiles,
  onClear,
  className = '',
}) {
  const generatedId = useId()
  const inputId = id || generatedId
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)

  const emitFiles = useCallback(
    (fileList) => {
      if (!onFiles || disabled || busy) return
      const files = [...(fileList || [])].filter(Boolean)
      if (files.length === 0) return
      onFiles(multiple ? files : files.slice(0, 1))
    },
    [busy, disabled, multiple, onFiles],
  )

  const handleInputChange = (event) => {
    emitFiles(event.target.files)
    event.target.value = ''
  }

  const handleDrop = (event) => {
    event.preventDefault()
    event.stopPropagation()
    setDragging(false)
    emitFiles(event.dataTransfer?.files)
  }

  const handleDragOver = (event) => {
    event.preventDefault()
    event.stopPropagation()
    if (!disabled && !busy) setDragging(true)
  }

  const handleDragLeave = (event) => {
    event.preventDefault()
    event.stopPropagation()
    setDragging(false)
  }

  const previews = previewUrls.length > 0 ? previewUrls : previewUrl ? [previewUrl] : []

  return (
    <div className={`image-dropzone ${className}`.trim()}>
      <label
        htmlFor={inputId}
        className={`image-dropzone-surface ${dragging ? 'is-dragging' : ''} ${
          disabled || busy ? 'is-disabled' : ''
        }`}
        onDragEnter={handleDragOver}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled || busy}
          className="sr-only"
          onChange={handleInputChange}
        />

        {previews.length > 0 ? (
          <div className="image-dropzone-previews">
            {previews.map((url) => (
              <img key={url} src={url} alt="" />
            ))}
          </div>
        ) : (
          <div className="image-dropzone-empty">
            <Icon icon="heroicons-outline:cloud-upload" className="image-dropzone-icon" />
            <p className="image-dropzone-title">{busy ? 'Uploading…' : emptyTitle}</p>
            <p className="image-dropzone-subtitle">{emptySubtitle}</p>
          </div>
        )}

        {previews.length > 0 ? (
          <div className="image-dropzone-overlay">
            <Icon icon="heroicons-outline:arrow-up-tray" />
            <span>{busy ? 'Uploading…' : multiple ? 'Drop to add more' : 'Drop to replace'}</span>
          </div>
        ) : null}
      </label>

      <div className="image-dropzone-meta">
        <p className="image-dropzone-hint">{valueLabel || hint}</p>
        {onClear && previews.length > 0 ? (
          <button type="button" className="btn btn-outline-danger btn-sm" onClick={onClear} disabled={disabled || busy}>
            Remove
          </button>
        ) : null}
      </div>
    </div>
  )
}

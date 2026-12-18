import { useState } from 'react'
import ImageDropzone from '../ui/ImageDropzone'
import cmsPageService from '../../services/cmsPageService'

export default function ImageSettingField({ label, value, onChange, required = false }) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const handleFiles = async (files) => {
    const file = files?.[0]
    if (!file) return

    setUploading(true)
    setError('')
    try {
      const uploaded = await cmsPageService.uploadImage(file)
      onChange(uploaded.url)
    } catch (err) {
      setError(err.response?.data?.message || 'Image upload failed.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="fromGroup input-area">
      <label className="block capitalize form-label">
        {label}
        {required ? ' *' : ''}
      </label>

      <ImageDropzone
        emptyTitle="Drag and drop an image here"
        emptySubtitle="or click to browse"
        hint="JPG, PNG, WEBP up to 5MB"
        busy={uploading}
        previewUrl={value || undefined}
        onFiles={handleFiles}
        onClear={value ? () => onChange('') : undefined}
      />

      {error ? <span className="font-Inter pt-1 block text-sm text-danger-500">{error}</span> : null}
    </div>
  )
}

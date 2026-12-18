import { useEffect, useMemo, useRef, useState } from 'react'

const PREVIEW_MESSAGE = 'lamzya-cms-preview'
const PREVIEW_READY = 'lamzya-cms-preview-ready'
const PREVIEW_SELECT = 'lamzya-cms-preview-select'

function storefrontPreviewUrl() {
  const base = (import.meta.env.VITE_STOREFRONT_URL || 'http://localhost:3000').replace(/\/$/, '')
  return `${base}/preview`
}

/**
 * Center preview pane — fills remaining column height.
 */
export default function LivePreviewFrame({
  title,
  sections,
  selectedId = null,
  viewport = 'desktop',
  onSelectSection,
}) {
  const iframeRef = useRef(null)
  const [ready, setReady] = useState(false)
  const previewSrc = useMemo(() => storefrontPreviewUrl(), [])

  useEffect(() => {
    function onMessage(event) {
      if (event.data?.type === PREVIEW_READY) {
        setReady(true)
        return
      }
      if (event.data?.type === PREVIEW_SELECT && event.data.sectionId) {
        onSelectSection?.(event.data.sectionId)
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [onSelectSection])

  useEffect(() => {
    if (!ready || !iframeRef.current?.contentWindow) return

    const timer = window.setTimeout(() => {
      iframeRef.current.contentWindow.postMessage(
        {
          type: PREVIEW_MESSAGE,
          title: title || 'Preview',
          sections: sections || [],
          selectedId: selectedId || null,
        },
        '*',
      )
    }, 120)

    return () => window.clearTimeout(timer)
  }, [ready, title, sections, selectedId])

  return (
    <div className="cms-theme-editor__preview">
      <div
        className={`cms-theme-editor__preview-stage${viewport === 'mobile' ? ' is-mobile' : ''}`}
      >
        <iframe
          ref={iframeRef}
          title="Storefront live preview"
          src={previewSrc}
          className="cms-theme-editor__preview-frame"
          onLoad={() => {
            setReady(false)
            iframeRef.current?.contentWindow?.postMessage({ type: 'lamzya-cms-preview-ping' }, '*')
          }}
        />
      </div>
    </div>
  )
}

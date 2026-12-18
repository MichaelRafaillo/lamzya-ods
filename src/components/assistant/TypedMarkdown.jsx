import { useEffect, useRef, useState } from 'react'
import ChatMarkdown from './ChatMarkdown'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion'

function chunkSizeForLength(length) {
  if (length <= 120) return 2
  if (length <= 400) return 4
  if (length <= 1200) return 8
  if (length <= 3000) return 14
  return 22
}

/**
 * Reveals assistant markdown with a ChatGPT-like typing feel.
 * Click the reply (or Skip) to finish early. Honors prefers-reduced-motion.
 */
export default function TypedMarkdown({
  content = '',
  animate = false,
  onComplete,
  onProgress,
}) {
  const reducedMotion = usePrefersReducedMotion()
  const shouldAnimate = Boolean(animate) && !reducedMotion && content.length > 0

  const [visibleLen, setVisibleLen] = useState(shouldAnimate ? 0 : content.length)
  const [done, setDone] = useState(!shouldAnimate)
  const frameRef = useRef(0)
  const completedRef = useRef(false)
  const onCompleteRef = useRef(onComplete)
  const onProgressRef = useRef(onProgress)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    onProgressRef.current = onProgress
  }, [onProgress])

  useEffect(() => {
    completedRef.current = false

    if (!shouldAnimate) {
      setVisibleLen(content.length)
      setDone(true)
      if (!completedRef.current) {
        completedRef.current = true
        // Defer so parent state updates (typingMessageId) settle before unlock.
        queueMicrotask(() => onCompleteRef.current?.())
      }
      return undefined
    }

    setVisibleLen(0)
    setDone(false)

    const total = content.length
    const step = chunkSizeForLength(total)
    let index = 0
    let lastTs = 0

    const tick = (ts) => {
      if (!lastTs) lastTs = ts
      if (ts - lastTs >= 14 || index === 0) {
        lastTs = ts
        index = Math.min(total, index + step)
        setVisibleLen(index)
        onProgressRef.current?.(index, total)

        if (index >= total) {
          setDone(true)
          if (!completedRef.current) {
            completedRef.current = true
            onCompleteRef.current?.()
          }
          return
        }
      }

      frameRef.current = window.requestAnimationFrame(tick)
    }

    frameRef.current = window.requestAnimationFrame(tick)

    return () => {
      window.cancelAnimationFrame(frameRef.current)
    }
  }, [content, shouldAnimate, animate])

  const skip = () => {
    if (done) return
    window.cancelAnimationFrame(frameRef.current)
    setVisibleLen(content.length)
    setDone(true)
    if (!completedRef.current) {
      completedRef.current = true
      onCompleteRef.current?.()
    }
  }

  const visible = content.slice(0, visibleLen)

  return (
    <div className="relative">
      <div
        role={done ? undefined : 'button'}
        tabIndex={done ? undefined : 0}
        onClick={done ? undefined : skip}
        onKeyDown={
          done
            ? undefined
            : (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  skip()
                }
              }
        }
        className={done ? undefined : 'cursor-pointer'}
        aria-label={done ? undefined : 'Assistant reply — click to show all'}
      >
        <ChatMarkdown content={visible} />
        {!done ? (
          <span
            className="inline-block w-[2px] h-[1.05em] align-[-0.15em] ml-0.5 bg-slate-700 dark:bg-slate-200 zyra-caret"
            aria-hidden="true"
          />
        ) : null}
      </div>

      {!done ? (
        <div className="mt-1.5 flex items-center gap-2">
          <button
            type="button"
            onClick={skip}
            className="text-[11px] font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline-offset-2 hover:underline"
          >
            Skip to end
          </button>
          <span className="text-[11px] text-slate-400 tabular-nums">
            {Math.min(100, Math.round((visibleLen / Math.max(content.length, 1)) * 100))}%
          </span>
        </div>
      ) : null}
    </div>
  )
}

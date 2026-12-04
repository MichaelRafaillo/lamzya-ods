import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import Toast from '../components/ui/Toast'
import { TOAST_DURATIONS_MS } from '../constants/alertVariants'
import {
  getApiMessage,
  getApiSuccessMessage,
  toastVariantForHttpStatus,
} from '../utils/apiFeedback'

const ToastContext = createContext(null)

const MAX_TOASTS = 5

function createToastId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }

  return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const show = useCallback((message, options = {}) => {
    if (!message) {
      return null
    }

    const variant = options.variant || 'info'
    const duration = options.duration ?? TOAST_DURATIONS_MS[variant] ?? TOAST_DURATIONS_MS.info
    const id = createToastId()

    setToasts((prev) => {
      const next = [...prev, { id, message, variant, duration }]
      return next.length > MAX_TOASTS ? next.slice(next.length - MAX_TOASTS) : next
    })

    return id
  }, [])

  const value = useMemo(() => {
    const success = (message, options) => show(message, { ...options, variant: 'success' })
    const danger = (message, options) => show(message, { ...options, variant: 'danger' })
    const warning = (message, options) => show(message, { ...options, variant: 'warning' })
    const info = (message, options) => show(message, { ...options, variant: 'info' })

    const fromError = (error, fallback = 'Something went wrong.') => {
      const message = getApiMessage(error, fallback)
      const variant = toastVariantForHttpStatus(error?.response?.status)
      return show(message, { variant })
    }

    const fromResponse = (response, options = {}) => {
      const { fallback = 'Action completed successfully.', variant = 'success' } = options
      return show(getApiSuccessMessage(response, fallback), { variant })
    }

    return {
      show,
      success,
      danger,
      warning,
      info,
      fromError,
      fromResponse,
      dismiss,
    }
  }, [dismiss, show])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-viewport" aria-label="Notifications">
        {toasts.map((toast) => (
          <Toast key={toast.id} {...toast} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)

  if (!context) {
    throw new Error('useToast must be used within ToastProvider')
  }

  return context
}

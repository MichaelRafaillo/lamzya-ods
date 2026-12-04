import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import ConfirmModal from '../components/ui/ConfirmModal'

const ConfirmContext = createContext(null)

const DEFAULT_OPTIONS = {
  title: 'Confirm',
  message: 'Are you sure you want to continue?',
  confirmText: 'Confirm',
  cancelText: 'Cancel',
  variant: 'danger',
  onConfirm: null,
}

export function ConfirmProvider({ children }) {
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [options, setOptions] = useState(DEFAULT_OPTIONS)
  const resolverRef = useRef(null)

  const finish = useCallback((result, error = null) => {
    setOpen(false)
    setLoading(false)

    if (resolverRef.current) {
      if (error) {
        resolverRef.current.reject(error)
      } else {
        resolverRef.current.resolve(result)
      }
      resolverRef.current = null
    }
  }, [])

  const confirm = useCallback((nextOptions = {}) => {
    setOptions({ ...DEFAULT_OPTIONS, ...nextOptions })
    setLoading(false)
    setOpen(true)

    return new Promise((resolve, reject) => {
      resolverRef.current = { resolve, reject }
    })
  }, [])

  const handleConfirm = useCallback(async () => {
    if (typeof options.onConfirm === 'function') {
      setLoading(true)

      try {
        await options.onConfirm()
        finish(true)
      } catch (error) {
        setLoading(false)
        finish(false, error)
      }

      return
    }

    finish(true)
  }, [finish, options.onConfirm])

  const handleCancel = useCallback(() => {
    if (loading) {
      return
    }

    finish(false)
  }, [finish, loading])

  const value = useMemo(() => ({ confirm }), [confirm])

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      <ConfirmModal
        open={open}
        title={options.title}
        message={options.message}
        confirmText={options.confirmText}
        cancelText={options.cancelText}
        variant={options.variant}
        loading={loading}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    </ConfirmContext.Provider>
  )
}

export function useConfirm() {
  const context = useContext(ConfirmContext)

  if (!context) {
    throw new Error('useConfirm must be used within ConfirmProvider')
  }

  return context.confirm
}

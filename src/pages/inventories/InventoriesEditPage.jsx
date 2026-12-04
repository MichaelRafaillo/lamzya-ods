import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import FormField, { fieldControlClass } from '../../components/ui/FormField'
import inventoryService from '../../services/inventoryService'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors, getFormErrorMessage } from '../../utils/userFormValidation'

export default function InventoriesEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState({
    name: '',
    code: '',
    address: '',
    is_active: true,
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setError('')
      setFieldErrors({})

      try {
        const item = await inventoryService.show(id)
        if (active) {
          setForm({
            name: item.name || '',
            code: item.code || '',
            address: item.address || '',
            is_active: Boolean(item.is_active),
          })
        }
      } catch (err) {
        if (active) {
          setError(
            getFormErrorMessage(err, 'Failed to load inventory.') || 'Failed to load inventory.',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    load()

    return () => {
      active = false
    }
  }, [id])

  const clearFieldError = (name) => {
    setFieldErrors((prev) => {
      if (!prev[name]) return prev
      const next = { ...prev }
      delete next[name]
      return next
    })
  }

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
    clearFieldError(name)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')

    const errors = {}
    if (!String(form.name || '').trim()) errors.name = 'The name field is required.'
    if (!String(form.code || '').trim()) errors.code = 'The code field is required.'
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      setSubmitting(false)
      return
    }

    setFieldErrors({})

    try {
      const response = await inventoryService.update(id, form)
      toast.fromResponse(response, { fallback: 'Inventory updated successfully.' })
      navigate(ROUTES.INVENTORY_SHOW(id))
    } catch (err) {
      const apiFieldErrors = getFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) {
        setFieldErrors(apiFieldErrors)
      } else {
        toast.fromError(err, 'Failed to update inventory.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="text-slate-500">Loading inventory...</div>
  }

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Inventories', to: ROUTES.INVENTORIES },
          { label: 'Edit Inventory' },
        ]}
      />

      <div className="card">
        <header className="card-header">
          <h4 className="card-title">Update Inventory</h4>
        </header>
        <div className="card-body p-6">
          {error ? (
            <Alert variant="danger" className="mb-4" onClose={() => setError('')}>
              {error}
            </Alert>
          ) : null}

          <form className="space-y-5" onSubmit={handleSubmit} noValidate>
            <div className="grid md:grid-cols-2 grid-cols-1 gap-5">
              <FormField id="name" label="Name" error={fieldErrors.name}>
                <input
                  id="name"
                  name="name"
                  className={fieldControlClass(fieldErrors.name)}
                  value={form.name}
                  onChange={handleChange}
                />
              </FormField>

              <FormField
                id="code"
                label="Code"
                error={fieldErrors.code}
                hint="Letters, numbers, dashes, and underscores only."
              >
                <input
                  id="code"
                  name="code"
                  className={fieldControlClass(fieldErrors.code)}
                  value={form.code}
                  onChange={handleChange}
                />
              </FormField>
            </div>

            <FormField id="address" label="Address" error={fieldErrors.address}>
              <textarea
                id="address"
                name="address"
                rows={3}
                className={fieldControlClass(fieldErrors.address)}
                value={form.address}
                onChange={handleChange}
              />
            </FormField>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                name="is_active"
                checked={form.is_active}
                onChange={handleChange}
              />
              <span className="text-slate-600 dark:text-slate-300 text-sm">Active location</span>
            </label>

            <div className="flex gap-3">
              <button type="submit" className="btn btn-dark btn-sm" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
              <Link to={ROUTES.INVENTORY_SHOW(id)} className="btn btn-outline-dark btn-sm">
                Cancel
              </Link>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}

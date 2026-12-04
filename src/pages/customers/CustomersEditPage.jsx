import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import customerService from '../../services/customerService'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors, getFormErrorMessage } from '../../utils/userFormValidation'
import CustomerForm, { customerToForm, formToPayload } from './CustomerForm'

export default function CustomersEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState(customerToForm())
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
        const customer = await customerService.show(id)
        if (active) {
          setForm(customerToForm(customer))
        }
      } catch (err) {
        if (active) {
          setError(
            getFormErrorMessage(err, 'Failed to load customer.') || 'Failed to load customer.',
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

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')

    const hasIdentity =
      String(form.first_name || '').trim() ||
      String(form.last_name || '').trim() ||
      String(form.email || '').trim() ||
      String(form.phone || '').trim()

    if (!hasIdentity) {
      setFieldErrors({ first_name: 'Provide at least a name, email, or phone number.' })
      setSubmitting(false)
      return
    }

    setFieldErrors({})

    try {
      const response = await customerService.update(id, formToPayload(form))
      toast.fromResponse(response, { fallback: 'Customer updated successfully.' })
      navigate(ROUTES.CUSTOMER_SHOW(id))
    } catch (err) {
      const apiFieldErrors = getFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) {
        setFieldErrors(apiFieldErrors)
      } else {
        toast.fromError(err, 'Failed to update customer.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="text-slate-500">Loading customer...</div>
  }

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Customers', to: ROUTES.CUSTOMERS },
          { label: 'Edit Customer' },
        ]}
      />

      <div className="card">
        <header className="card-header">
          <h4 className="card-title">Update Customer</h4>
        </header>
        <div className="card-body p-6">
          {error ? (
            <Alert variant="danger" className="mb-4" onClose={() => setError('')}>
              {error}
            </Alert>
          ) : null}

          <CustomerForm
            form={form}
            setForm={setForm}
            fieldErrors={fieldErrors}
            clearFieldError={clearFieldError}
            onSubmit={handleSubmit}
            submitting={submitting}
            submitLabel="Save Changes"
            cancelTo={ROUTES.CUSTOMER_SHOW(id)}
            CancelLink={Link}
          />
        </div>
      </div>
    </>
  )
}

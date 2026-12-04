import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Breadcrumb from '../../components/layout/Breadcrumb'
import customerService from '../../services/customerService'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors } from '../../utils/userFormValidation'
import CustomerForm, { customerToForm, formToPayload } from './CustomerForm'

export default function CustomersCreatePage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState(customerToForm())
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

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
      const response = await customerService.create(formToPayload(form))
      toast.fromResponse(response, { fallback: 'Customer created successfully.' })
      navigate(ROUTES.CUSTOMER_SHOW(response.data.id))
    } catch (err) {
      const apiFieldErrors = getFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) {
        setFieldErrors(apiFieldErrors)
      } else {
        toast.fromError(err, 'Failed to create customer.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Customers', to: ROUTES.CUSTOMERS },
          { label: 'Create Customer' },
        ]}
      />

      <div className="card">
        <header className="card-header">
          <h4 className="card-title">Create Customer</h4>
        </header>
        <div className="card-body p-6">
          <CustomerForm
            form={form}
            setForm={setForm}
            fieldErrors={fieldErrors}
            clearFieldError={clearFieldError}
            onSubmit={handleSubmit}
            submitting={submitting}
            submitLabel="Create Customer"
            cancelTo={ROUTES.CUSTOMERS}
            CancelLink={Link}
          />
        </div>
      </div>
    </>
  )
}

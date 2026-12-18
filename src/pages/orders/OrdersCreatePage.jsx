import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Breadcrumb from '../../components/layout/Breadcrumb'
import orderService from '../../services/orderService'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors } from '../../utils/userFormValidation'
import OrderForm, { formToPayload, orderToForm } from './OrderForm'

export default function OrdersCreatePage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [searchParams] = useSearchParams()
  const [form, setForm] = useState(orderToForm())
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const customerId = searchParams.get('customer_id')
    if (!customerId) return
    setForm((prev) => ({
      ...prev,
      customer_id: String(customerId),
    }))
  }, [searchParams])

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

    const payload = formToPayload(form)
    if (!payload.items.length) {
      setFieldErrors({ items: 'Add at least one line item.' })
      setSubmitting(false)
      return
    }

    setFieldErrors({})

    try {
      const response = await orderService.create(payload)
      toast.fromResponse(response, { fallback: 'Order created successfully.' })
      navigate(ROUTES.ORDER_SHOW(response.data.id))
    } catch (err) {
      const apiFieldErrors = getFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) {
        setFieldErrors(apiFieldErrors)
      } else {
        toast.fromError(err, 'Failed to create order.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Orders', to: ROUTES.ORDERS },
          { label: 'Create Order' },
        ]}
      />
      <div className="card">
        <header className="card-header">
          <h4 className="card-title">Create Order</h4>
        </header>
        <div className="card-body p-6">
          <OrderForm
            form={form}
            setForm={setForm}
            fieldErrors={fieldErrors}
            clearFieldError={clearFieldError}
            onSubmit={handleSubmit}
            submitting={submitting}
            submitLabel="Create Order"
            cancelTo={ROUTES.ORDERS}
            CancelLink={Link}
          />
        </div>
      </div>
    </>
  )
}

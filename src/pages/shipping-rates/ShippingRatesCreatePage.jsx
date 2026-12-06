import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Breadcrumb from '../../components/layout/Breadcrumb'
import shippingRateService from '../../services/shippingRateService'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors } from '../../utils/userFormValidation'
import ShippingRateForm, { EMPTY_SHIPPING_RATE_FORM } from './ShippingRateForm'

export default function ShippingRatesCreatePage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [serverErrors, setServerErrors] = useState({})

  const handleSubmit = async (payload) => {
    setSubmitting(true)
    setServerErrors({})

    try {
      const response = await shippingRateService.create(payload)
      toast.fromResponse(response, { fallback: 'Shipping rate created successfully.' })
      navigate(ROUTES.SHIPPING_RATES)
    } catch (err) {
      const apiFieldErrors = getFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) {
        setServerErrors(apiFieldErrors)
      } else {
        toast.fromError(err, 'Failed to create shipping rate.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Shipping Rates', to: ROUTES.SHIPPING_RATES },
          { label: 'Create Shipping Rate' },
        ]}
      />

      <div className="card">
        <header className="card-header">
          <h4 className="card-title">Create Shipping Rate</h4>
        </header>
        <div className="card-body p-6">
          <ShippingRateForm
            initialValues={EMPTY_SHIPPING_RATE_FORM}
            submitLabel="Create Shipping Rate"
            submittingLabel="Creating..."
            submitting={submitting}
            serverErrors={serverErrors}
            onSubmit={handleSubmit}
          />
        </div>
      </div>
    </>
  )
}

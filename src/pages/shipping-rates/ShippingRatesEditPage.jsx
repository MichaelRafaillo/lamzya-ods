import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import { LoadingBlock } from '../../components/ui/Spinner'
import shippingRateService from '../../services/shippingRateService'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors, getFormErrorMessage } from '../../utils/userFormValidation'
import ShippingRateForm, { shippingRateToForm } from './ShippingRateForm'

export default function ShippingRatesEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [rate, setRate] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [serverErrors, setServerErrors] = useState({})

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setLoadError('')

      try {
        const item = await shippingRateService.show(id)
        if (active) setRate(item)
      } catch (err) {
        if (active) {
          setLoadError(getFormErrorMessage(err, 'Failed to load shipping rate.') || 'Failed to load shipping rate.')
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

  const handleSubmit = async (payload) => {
    setSubmitting(true)
    setServerErrors({})

    try {
      const response = await shippingRateService.update(id, payload)
      toast.fromResponse(response, { fallback: 'Shipping rate updated successfully.' })
      navigate(ROUTES.SHIPPING_RATES)
    } catch (err) {
      const apiFieldErrors = getFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) {
        setServerErrors(apiFieldErrors)
      } else {
        toast.fromError(err, 'Failed to update shipping rate.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <LoadingBlock label="Loading shipping rate..." />
  }

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Shipping Rates', to: ROUTES.SHIPPING_RATES },
          { label: 'Edit Shipping Rate' },
        ]}
      />

      <div className="card">
        <header className="card-header">
          <h4 className="card-title">Update Shipping Rate</h4>
        </header>
        <div className="card-body p-6">
          {loadError ? (
            <Alert variant="danger" className="mb-4">
              {loadError}
            </Alert>
          ) : rate ? (
            <ShippingRateForm
              key={rate.id}
              initialValues={shippingRateToForm(rate)}
              submitLabel="Save Changes"
              submittingLabel="Saving..."
              submitting={submitting}
              serverErrors={serverErrors}
              onSubmit={handleSubmit}
            />
          ) : null}
        </div>
      </div>
    </>
  )
}

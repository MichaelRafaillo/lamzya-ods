import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import { LoadingBlock } from '../../components/ui/Spinner'
import discountService from '../../services/discountService'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors, getFormErrorMessage } from '../../utils/userFormValidation'
import DiscountForm, { discountToForm } from './DiscountForm'

export default function DiscountsEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [discount, setDiscount] = useState(null)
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
        const item = await discountService.show(id)
        if (active) setDiscount(item)
      } catch (err) {
        if (active) {
          setLoadError(getFormErrorMessage(err, 'Failed to load discount.') || 'Failed to load discount.')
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
      const response = await discountService.update(id, payload)
      toast.fromResponse(response, { fallback: 'Discount updated successfully.' })
      navigate(ROUTES.DISCOUNTS)
    } catch (err) {
      const apiFieldErrors = getFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) {
        setServerErrors(apiFieldErrors)
      } else {
        toast.fromError(err, 'Failed to update discount.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <LoadingBlock label="Loading discount..." />
  }

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Discounts', to: ROUTES.DISCOUNTS },
          { label: 'Edit Discount' },
        ]}
      />

      <div className="card">
        <header className="card-header">
          <h4 className="card-title">Update Discount</h4>
        </header>
        <div className="card-body p-6">
          {loadError ? (
            <Alert variant="danger" className="mb-4">
              {loadError}
            </Alert>
          ) : discount ? (
            <>
              <p className="text-sm text-slate-500 mb-5">
                Used {discount.used_count} time{discount.used_count === 1 ? '' : 's'}
                {discount.usage_limit ? ` of ${discount.usage_limit}` : ''}.
              </p>
              <DiscountForm
                key={discount.id}
                initialValues={discountToForm(discount)}
                submitLabel="Save Changes"
                submittingLabel="Saving..."
                submitting={submitting}
                serverErrors={serverErrors}
                onSubmit={handleSubmit}
              />
            </>
          ) : null}
        </div>
      </div>
    </>
  )
}

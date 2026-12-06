import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Breadcrumb from '../../components/layout/Breadcrumb'
import discountService from '../../services/discountService'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors } from '../../utils/userFormValidation'
import DiscountForm, { EMPTY_DISCOUNT_FORM } from './DiscountForm'

export default function DiscountsCreatePage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [submitting, setSubmitting] = useState(false)
  const [serverErrors, setServerErrors] = useState({})

  const handleSubmit = async (payload) => {
    setSubmitting(true)
    setServerErrors({})

    try {
      const response = await discountService.create(payload)
      toast.fromResponse(response, { fallback: 'Discount created successfully.' })
      navigate(ROUTES.DISCOUNTS)
    } catch (err) {
      const apiFieldErrors = getFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) {
        setServerErrors(apiFieldErrors)
      } else {
        toast.fromError(err, 'Failed to create discount.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Discounts', to: ROUTES.DISCOUNTS },
          { label: 'Create Discount' },
        ]}
      />

      <div className="card">
        <header className="card-header">
          <h4 className="card-title">Create Discount</h4>
        </header>
        <div className="card-body p-6">
          <DiscountForm
            initialValues={EMPTY_DISCOUNT_FORM}
            submitLabel="Create Discount"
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

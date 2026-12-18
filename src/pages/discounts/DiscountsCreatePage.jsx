import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import discountService from '../../services/discountService'
import { DISCOUNT_CLASSES } from '../../constants/roles'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors } from '../../utils/userFormValidation'
import segmentService from '../../services/segmentService'
import DiscountForm, { EMPTY_DISCOUNT_FORM } from './DiscountForm'

export default function DiscountsCreatePage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [searchParams] = useSearchParams()
  const [submitting, setSubmitting] = useState(false)
  const [serverErrors, setServerErrors] = useState({})

  const discountClass = DISCOUNT_CLASSES.some((item) => item.value === searchParams.get('class'))
    ? searchParams.get('class')
    : 'order'

  const segmentParam = searchParams.get('customer_segment_id')
  const [segmentPrefill, setSegmentPrefill] = useState(null)

  useEffect(() => {
    if (!segmentParam || !/^\d+$/.test(segmentParam)) {
      setSegmentPrefill(null)
      return undefined
    }

    let active = true
    const segmentId = Number(segmentParam)

    segmentService
      .options()
      .then((options) => {
        if (!active) return
        const match = (options || []).find((item) => item.id === segmentId)
        if (match) {
          setSegmentPrefill({
            customer_eligibility: 'specific_segments',
            customer_segment_ids: [match.id],
            customer_segments: [match],
          })
        } else {
          setSegmentPrefill({
            customer_eligibility: 'specific_segments',
            customer_segment_ids: [segmentId],
            customer_segments: [{ id: segmentId, name: `Segment #${segmentId}` }],
          })
        }
      })
      .catch(() => {
        if (!active) return
        setSegmentPrefill({
          customer_eligibility: 'specific_segments',
          customer_segment_ids: [segmentId],
          customer_segments: [{ id: segmentId, name: `Segment #${segmentId}` }],
        })
      })

    return () => {
      active = false
    }
  }, [segmentParam])

  const initialValues = useMemo(
    () => ({
      ...EMPTY_DISCOUNT_FORM,
      class: discountClass,
      type: discountClass === 'shipping' ? 'percentage' : 'percentage',
      value: discountClass === 'shipping' ? '100' : '',
      applies_to: discountClass === 'product' || discountClass === 'bxgy' ? 'all' : 'all',
      ...(segmentPrefill || {}),
    }),
    [discountClass, segmentPrefill],
  )

  const classMeta = DISCOUNT_CLASSES.find((item) => item.value === discountClass)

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
      <div className="users-page-toolbar">
        <div>
          <Link to={ROUTES.DISCOUNTS} className="inline-flex items-center gap-1 text-sm text-slate-500 mb-2">
            <Icon icon="heroicons-outline:arrow-left" />
            Discounts
          </Link>
          <Breadcrumb
            items={[
              { label: 'Discounts', to: ROUTES.DISCOUNTS },
              { label: 'Create discount' },
            ]}
            className="users-page-breadcrumb"
          />
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white mt-1">
            Create discount
            {classMeta ? <span className="text-slate-500 font-normal"> · {classMeta.label}</span> : null}
          </h1>
        </div>
      </div>

      <DiscountForm
        initialValues={initialValues}
        submitLabel="Save discount"
        submittingLabel="Saving..."
        submitting={submitting}
        serverErrors={serverErrors}
        onSubmit={handleSubmit}
      />
    </>
  )
}

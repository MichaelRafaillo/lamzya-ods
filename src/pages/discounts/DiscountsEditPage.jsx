import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import { LoadingBlock } from '../../components/ui/Spinner'
import discountService from '../../services/discountService'
import { ROUTES } from '../../constants/routes'
import { canManageCatalog } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors, getFormErrorMessage } from '../../utils/userFormValidation'
import DiscountForm, { discountToForm } from './DiscountForm'

function statusBadgeClass(status) {
  if (status === 'active') return 'bg-success-500 text-white'
  if (status === 'expired') return 'bg-slate-400 text-white'
  if (status === 'scheduled') return 'bg-warning-500 text-white'
  return 'bg-danger-500 text-white'
}

export default function DiscountsEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { user } = useAuth()
  const manager = canManageCatalog(user)
  const [discount, setDiscount] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [toggling, setToggling] = useState(false)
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

  const handleToggleActive = async () => {
    if (!discount || toggling) return

    const nextActive = !discount.is_active
    setToggling(true)

    try {
      const response = await discountService.update(id, { is_active: nextActive })
      const updated = response?.data ?? (await discountService.show(id))
      setDiscount(updated)
      toast.fromResponse(response, {
        fallback: nextActive ? 'Discount activated.' : 'Discount deactivated.',
      })
    } catch (err) {
      toast.fromError(err, nextActive ? 'Failed to activate discount.' : 'Failed to deactivate discount.')
    } finally {
      setToggling(false)
    }
  }

  if (loading) {
    return <LoadingBlock label="Loading discount..." />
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
              { label: discount?.title || discount?.code || 'Edit' },
            ]}
            className="users-page-breadcrumb"
          />
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <h1 className="text-xl font-semibold text-slate-900 dark:text-white mb-0">
              {discount?.title || discount?.code || 'Edit discount'}
            </h1>
            {discount?.status ? (
              <span className={`badge ${statusBadgeClass(discount.status)}`}>
                {discount.status}
              </span>
            ) : null}
          </div>
        </div>

        {manager && discount ? (
          <div className="users-page-toolbar-actions">
            <button
              type="button"
              className="btn btn-outline-dark btn-sm"
              disabled={toggling || submitting}
              onClick={handleToggleActive}
            >
              {toggling
                ? discount.is_active
                  ? 'Deactivating...'
                  : 'Activating...'
                : discount.is_active
                  ? 'Deactivate'
                  : 'Activate'}
            </button>
          </div>
        ) : null}
      </div>

      {loadError ? (
        <Alert variant="danger" className="mb-4">
          {loadError}
        </Alert>
      ) : discount ? (
        <DiscountForm
          key={`${discount.id}-${discount.is_active ? '1' : '0'}-${discount.updated_at || ''}`}
          initialValues={discountToForm(discount)}
          submitLabel="Save changes"
          submittingLabel="Saving..."
          submitting={submitting || toggling}
          serverErrors={serverErrors}
          usedCount={discount.used_count || 0}
          onSubmit={handleSubmit}
        />
      ) : null}
    </>
  )
}

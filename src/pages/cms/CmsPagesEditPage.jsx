import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Breadcrumb from '../../components/layout/Breadcrumb'
import { LoadingBlock } from '../../components/ui/Spinner'
import Alert from '../../components/ui/Alert'
import cmsPageService from '../../services/cmsPageService'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors } from '../../utils/userFormValidation'
import CmsPageForm, {
  cmsPageFormToPayload,
  cmsPageToForm,
  validateCmsPageForm,
} from './CmsPageForm'

export default function CmsPagesEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})

  useEffect(() => {
    let cancelled = false

    async function load() {
      setLoading(true)
      setError('')
      try {
        const page = await cmsPageService.show(id)
        if (cancelled) return
        setForm(cmsPageToForm(page))
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || 'Failed to load CMS page.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [id])

  const handleSubmit = async () => {
    const localErrors = validateCmsPageForm(form)
    if (Object.keys(localErrors).length) {
      setFieldErrors(localErrors)
      return
    }

    setSubmitting(true)
    setFieldErrors({})

    try {
      const response = await cmsPageService.update(id, cmsPageFormToPayload(form))
      toast.fromResponse(response, { fallback: 'CMS page updated.' })
      navigate(ROUTES.CMS_PAGES)
    } catch (err) {
      const apiFieldErrors = getFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) {
        setFieldErrors(apiFieldErrors)
      } else {
        toast.fromError(err, 'Failed to update CMS page.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Storefront Pages', to: ROUTES.CMS_PAGES },
          { label: 'Page details' },
        ]}
      />

      <div className="card">
        <header className="card-header flex flex-wrap items-center justify-between gap-3">
          <h4 className="card-title">Page details</h4>
          {form ? (
            <Link to={ROUTES.CMS_PAGE_CUSTOMIZE(id)} className="btn btn-dark btn-sm">
              Customize theme
            </Link>
          ) : null}
        </header>
        <div className="card-body p-6">
          {loading && <LoadingBlock label="Loading page…" />}
          {error && <Alert type="danger" message={error} />}
          {!loading && !error && form && (
            <CmsPageForm
              form={form}
              setForm={setForm}
              fieldErrors={fieldErrors}
              submitting={submitting}
              submitLabel="Save details"
              onSubmit={handleSubmit}
              customizeHref={ROUTES.CMS_PAGE_CUSTOMIZE(id)}
            />
          )}
        </div>
      </div>
    </>
  )
}

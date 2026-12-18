import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Breadcrumb from '../../components/layout/Breadcrumb'
import cmsPageService from '../../services/cmsPageService'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors } from '../../utils/userFormValidation'
import CmsPageForm, {
  EMPTY_CMS_PAGE_FORM,
  cmsPageFormToPayload,
  validateCmsPageForm,
} from './CmsPageForm'

export default function CmsPagesCreatePage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState(EMPTY_CMS_PAGE_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})

  const handleSubmit = async () => {
    const localErrors = validateCmsPageForm(form)
    if (Object.keys(localErrors).length) {
      setFieldErrors(localErrors)
      return
    }

    setSubmitting(true)
    setFieldErrors({})

    try {
      const response = await cmsPageService.create(cmsPageFormToPayload(form))
      toast.fromResponse(response, { fallback: 'CMS page created.' })
      const pageId = response.data?.id
      if (pageId) {
        navigate(ROUTES.CMS_PAGE_CUSTOMIZE(pageId))
      } else {
        navigate(ROUTES.CMS_PAGES)
      }
    } catch (err) {
      const apiFieldErrors = getFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) {
        setFieldErrors(apiFieldErrors)
      } else {
        toast.fromError(err, 'Failed to create CMS page.')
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
          { label: 'Create Page' },
        ]}
      />

      <div className="card">
        <header className="card-header">
          <h4 className="card-title">Create Storefront Page</h4>
        </header>
        <div className="card-body p-6">
          <CmsPageForm
            form={form}
            setForm={setForm}
            fieldErrors={fieldErrors}
            submitting={submitting}
            submitLabel="Create & customize"
            onSubmit={handleSubmit}
          />
        </div>
      </div>
    </>
  )
}

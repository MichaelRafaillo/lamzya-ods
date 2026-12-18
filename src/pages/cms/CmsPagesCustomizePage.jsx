import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ThemeCustomizer from '../../components/cms/ThemeCustomizer'
import { LoadingBlock } from '../../components/ui/Spinner'
import Alert from '../../components/ui/Alert'
import cmsPageService from '../../services/cmsPageService'
import { CMS_SECTION_TYPES } from '../../constants/cmsSections'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors } from '../../utils/userFormValidation'
import {
  cmsPageFormToPayload,
  cmsPageToForm,
  validateCmsPageForm,
} from './CmsPageForm'

/**
 * Full-screen theme builder (outside admin chrome).
 */
export default function CmsPagesCustomizePage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState(null)
  const [sectionTypes, setSectionTypes] = useState(CMS_SECTION_TYPES)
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
        const [page, types] = await Promise.all([
          cmsPageService.show(id),
          cmsPageService.sectionTypes().catch(() => CMS_SECTION_TYPES),
        ])
        if (cancelled) return
        setForm(cmsPageToForm(page))
        if (Array.isArray(types) && types.length) setSectionTypes(types)
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || 'Failed to load page.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [id])

  const storefrontPreviewHref = useMemo(() => {
    if (!form?.slug) return undefined
    const base = (import.meta.env.VITE_STOREFRONT_URL || 'http://localhost:3000').replace(/\/$/, '')
    const path = form.slug === 'home' ? '/' : `/pages/${form.slug}`
    return `${base}${path}`
  }, [form?.slug])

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
      toast.fromResponse(response, { fallback: 'Theme saved.' })
      setForm(cmsPageToForm(response.data || form))
    } catch (err) {
      const apiFieldErrors = getFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) {
        setFieldErrors(apiFieldErrors)
      } else {
        toast.fromError(err, 'Failed to save theme.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-100 dark:bg-slate-950">
        <LoadingBlock label="Opening theme editor…" />
      </div>
    )
  }

  if (error || !form) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-4 bg-slate-100 px-4 dark:bg-slate-950">
        <Alert type="danger" message={error || 'Page not found.'} />
        <Link to={ROUTES.CMS_PAGES} className="btn btn-dark btn-sm">
          Back to pages
        </Link>
      </div>
    )
  }

  return (
    <form
      style={{ height: '100vh', margin: 0, overflow: 'hidden' }}
      onSubmit={(event) => {
        event.preventDefault()
        handleSubmit()
      }}
    >
      <ThemeCustomizer
        form={form}
        setForm={setForm}
        sectionTypes={sectionTypes}
        fieldErrors={fieldErrors}
        submitting={submitting}
        submitLabel="Save"
        storefrontPreviewHref={storefrontPreviewHref}
        onExit={() => navigate(ROUTES.CMS_PAGES)}
      />
    </form>
  )
}

import { Link } from 'react-router-dom'
import FormField, { fieldControlClass } from '../../components/ui/FormField'
import { CMS_PAGE_STATUSES } from '../../constants/cmsSections'
import { ROUTES } from '../../constants/routes'

export const EMPTY_CMS_PAGE_FORM = {
  title: '',
  slug: '',
  meta_title: '',
  meta_description: '',
  status: 'draft',
  blocks: [],
}

export function cmsPageToForm(page) {
  return {
    title: page.title || '',
    slug: page.slug || '',
    meta_title: page.meta_title || '',
    meta_description: page.meta_description || '',
    status: page.status || 'draft',
    blocks: Array.isArray(page.blocks)
      ? page.blocks.map((section) => ({
          id: section.id,
          type: section.type,
          name: section.name || null,
          disabled: Boolean(section.disabled),
          settings: section.settings || {},
          blocks: Array.isArray(section.blocks) ? section.blocks : [],
        }))
      : [],
  }
}

export function cmsPageFormToPayload(form) {
  return {
    title: form.title.trim(),
    slug: form.slug.trim() || undefined,
    meta_title: form.meta_title.trim() || null,
    meta_description: form.meta_description.trim() || null,
    status: form.status,
    blocks: form.blocks.map((section) => ({
      id: section.id,
      type: section.type,
      name: section.name || null,
      disabled: Boolean(section.disabled),
      settings: section.settings || {},
      blocks: Array.isArray(section.blocks) ? section.blocks : [],
    })),
  }
}

export function validateCmsPageForm(form) {
  const errors = {}
  if (!form.title.trim()) errors.title = 'Title is required.'
  return errors
}

/** Meta / SEO form used on create & edit — sections are edited in the theme customizer. */
export default function CmsPageForm({
  form,
  setForm,
  fieldErrors = {},
  submitting = false,
  submitLabel = 'Save page',
  onSubmit,
  customizeHref,
}) {
  function update(key, value) {
    setForm((previous) => ({ ...previous, [key]: value }))
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <FormField label="Title" error={fieldErrors.title} required>
          <input
            className={fieldControlClass(fieldErrors.title)}
            value={form.title}
            onChange={(event) => update('title', event.target.value)}
          />
        </FormField>
        <FormField label="Slug" hint='Use "home" for the storefront homepage.' error={fieldErrors.slug}>
          <input
            className={fieldControlClass(fieldErrors.slug)}
            value={form.slug}
            onChange={(event) => update('slug', event.target.value)}
            placeholder="home"
          />
        </FormField>
        <FormField label="Meta title" error={fieldErrors.meta_title}>
          <input
            className={fieldControlClass(fieldErrors.meta_title)}
            value={form.meta_title}
            onChange={(event) => update('meta_title', event.target.value)}
          />
        </FormField>
        <FormField label="Status" error={fieldErrors.status}>
          <select
            className={fieldControlClass(fieldErrors.status)}
            value={form.status}
            onChange={(event) => update('status', event.target.value)}
          >
            {CMS_PAGE_STATUSES.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </FormField>
        <FormField className="lg:col-span-2" label="Meta description" error={fieldErrors.meta_description}>
          <textarea
            className={fieldControlClass(fieldErrors.meta_description)}
            rows={3}
            value={form.meta_description}
            onChange={(event) => update('meta_description', event.target.value)}
          />
        </FormField>
      </div>

      <p className="text-sm text-slate-500">
        Section layout and live preview live in the theme editor
        {customizeHref ? (
          <>
            {' '}
            — open <Link to={customizeHref} className="font-medium text-slate-900 underline dark:text-white">Customize</Link> after saving.
          </>
        ) : (
          '.'
        )}
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="btn btn-dark" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
        <Link to={ROUTES.CMS_PAGES} className="btn btn-outline-dark">
          Cancel
        </Link>
        {customizeHref ? (
          <Link to={customizeHref} className="btn btn-outline-dark">
            Customize theme
          </Link>
        ) : null}
      </div>
    </form>
  )
}

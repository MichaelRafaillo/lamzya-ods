import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import FormField, { fieldControlClass } from '../../components/ui/FormField'
import categoryService from '../../services/categoryService'
import { CATEGORY_STATUSES } from '../../constants/roles'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors, getFormErrorMessage } from '../../utils/userFormValidation'

export default function CategoriesEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState({
    name: '',
    description: '',
    sort_order: 0,
    status: 'active',
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setError('')
      setFieldErrors({})

      try {
        const item = await categoryService.show(id)
        if (active) {
          setForm({
            name: item.name || '',
            description: item.description || '',
            sort_order: item.sort_order ?? 0,
            status: item.status || 'active',
          })
        }
      } catch (err) {
        if (active) {
          setError(getFormErrorMessage(err, 'Failed to load category.') || 'Failed to load category.')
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

  const clearFieldError = (name) => {
    setFieldErrors((prev) => {
      if (!prev[name]) return prev
      const next = { ...prev }
      delete next[name]
      return next
    })
  }

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({
      ...prev,
      [name]: name === 'sort_order' ? Number(value) : value,
    }))
    clearFieldError(name)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')

    if (!String(form.name || '').trim()) {
      setFieldErrors({ name: 'The name field is required.' })
      setSubmitting(false)
      return
    }

    setFieldErrors({})

    try {
      const response = await categoryService.update(id, form)
      toast.fromResponse(response, { fallback: 'Category updated successfully.' })
      navigate(ROUTES.CATEGORIES)
    } catch (err) {
      const apiFieldErrors = getFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) {
        setFieldErrors(apiFieldErrors)
      } else {
        toast.fromError(err, 'Failed to update category.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="text-slate-500">Loading category...</div>
  }

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Categories', to: ROUTES.CATEGORIES },
          { label: 'Edit Category' },
        ]}
      />

      <div className="card">
        <header className="card-header">
          <h4 className="card-title">Update Category</h4>
        </header>
        <div className="card-body p-6">
          {error ? (
            <Alert variant="danger" className="mb-4" onClose={() => setError('')}>
              {error}
            </Alert>
          ) : null}

          <form className="space-y-5" onSubmit={handleSubmit} noValidate>
            <div className="grid md:grid-cols-2 grid-cols-1 gap-5">
              <FormField id="name" label="Name" error={fieldErrors.name}>
                <input
                  id="name"
                  name="name"
                  className={fieldControlClass(fieldErrors.name)}
                  value={form.name}
                  onChange={handleChange}
                />
              </FormField>

              <FormField id="sort_order" label="Sort Order" error={fieldErrors.sort_order}>
                <input
                  id="sort_order"
                  type="number"
                  min={0}
                  name="sort_order"
                  className={fieldControlClass(fieldErrors.sort_order)}
                  value={form.sort_order}
                  onChange={handleChange}
                />
              </FormField>

              <FormField id="status" label="Status" error={fieldErrors.status}>
                <select
                  id="status"
                  name="status"
                  className={fieldControlClass(fieldErrors.status)}
                  value={form.status}
                  onChange={handleChange}
                >
                  {CATEGORY_STATUSES.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <FormField id="description" label="Description" error={fieldErrors.description}>
              <textarea
                id="description"
                name="description"
                rows={3}
                className={fieldControlClass(fieldErrors.description)}
                value={form.description}
                onChange={handleChange}
              />
            </FormField>

            <div className="flex gap-3">
              <button type="submit" className="btn btn-dark btn-sm" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
              <Link to={ROUTES.CATEGORIES} className="btn btn-outline-dark btn-sm">
                Cancel
              </Link>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}

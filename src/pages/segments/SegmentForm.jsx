import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Alert from '../../components/ui/Alert'
import FormField, { fieldControlClass } from '../../components/ui/FormField'
import { LoadingBlock } from '../../components/ui/Spinner'
import segmentService from '../../services/segmentService'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'
import { getFieldErrors } from '../../utils/userFormValidation'
import { DEFAULT_SEGMENT_QUERY } from './segmentUi'

const emptyForm = {
  name: '',
  description: '',
  query_text: DEFAULT_SEGMENT_QUERY,
}

export default function SegmentForm({ mode = 'create', segmentId = null }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState(emptyForm)
  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(mode === 'edit')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (mode !== 'edit' || !segmentId) return undefined
    let active = true

    async function load() {
      setLoading(true)
      try {
        const data = await segmentService.show(segmentId)
        if (!active) return
        const segment = data.segment || data
        setForm({
          name: segment.name || '',
          description: segment.description || '',
          query_text: segment.query_text || DEFAULT_SEGMENT_QUERY,
        })
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load segment.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [mode, segmentId])

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setFieldErrors((prev) => {
      if (!prev[name]) return prev
      const next = { ...prev }
      delete next[name]
      return next
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setFieldErrors({})

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      query_text: form.query_text,
    }

    try {
      const response =
        mode === 'edit'
          ? await segmentService.update(segmentId, payload)
          : await segmentService.create(payload)
      toast.fromResponse(response, {
        fallback: mode === 'edit' ? 'Segment updated successfully.' : 'Segment created successfully.',
      })
      const id = response.data?.id || segmentId
      navigate(id ? ROUTES.SEGMENT_SHOW(id) : ROUTES.SEGMENTS)
    } catch (err) {
      const apiFieldErrors = getFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) {
        setFieldErrors(apiFieldErrors)
      } else {
        toast.fromError(err, mode === 'edit' ? 'Failed to update segment.' : 'Failed to create segment.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="card">
        <div className="card-body p-6">
          <LoadingBlock label="Loading segment..." />
        </div>
      </div>
    )
  }

  return (
    <>
      {error ? (
        <Alert variant="danger" className="mb-4" onClose={() => setError('')}>
          {error}
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} className="card">
        <div className="card-body p-6 space-y-4">
          <FormField id="name" label="Name" error={fieldErrors.name} required>
            <input
              id="name"
              name="name"
              className={fieldControlClass(fieldErrors.name)}
              value={form.name}
              onChange={handleChange}
              required
            />
          </FormField>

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

          <FormField
            id="query_text"
            label="Query"
            error={fieldErrors.query_text}
            hint="Use FROM customers, SHOW columns, and WHERE conditions."
          >
            <textarea
              id="query_text"
              name="query_text"
              rows={8}
              className={`${fieldControlClass(fieldErrors.query_text)} font-mono text-sm`}
              value={form.query_text}
              onChange={handleChange}
              spellCheck={false}
            />
          </FormField>

          <div className="flex gap-3 pt-2">
            <button type="submit" className="btn btn-dark btn-sm" disabled={submitting}>
              {submitting ? 'Saving...' : mode === 'edit' ? 'Save segment' : 'Create segment'}
            </button>
            <Link to={ROUTES.SEGMENTS} className="btn btn-outline-dark btn-sm">
              Cancel
            </Link>
          </div>
        </div>
      </form>
    </>
  )
}
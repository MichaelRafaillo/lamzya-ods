import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import { fieldControlClass } from '../../components/ui/FormField'
import { LoadingBlock } from '../../components/ui/Spinner'
import segmentService from '../../services/segmentService'
import { ROUTES } from '../../constants/routes'
import { canManageCustomers } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useToast } from '../../contexts/ToastContext'
import SegmentMembersTable from './SegmentMembersTable'
import { formatSegmentPercent } from './segmentUi'

const PREVIEW_DEBOUNCE_MS = 450

function UseSegmentDropdown({ segmentId }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const handleClickOutside = (event) => {
      if (ref.current && !ref.current.contains(event.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        className="btn btn-outline-dark btn-sm inline-flex items-center gap-2"
        onClick={() => setOpen((prev) => !prev)}
      >
        Use segment
        <Icon icon="heroicons-outline:chevron-down" />
      </button>
      {open ? (
        <ul className="users-filter-panel min-w-[220px] p-1 z-50">
          <li>
            <Link
              to={`${ROUTES.CUSTOMERS}?segment_id=${segmentId}`}
              className="block px-3 py-2 text-sm rounded hover:bg-slate-100 dark:hover:bg-slate-700"
              onClick={() => setOpen(false)}
            >
              View customers
            </Link>
          </li>
          <li>
            <Link
              to={`${ROUTES.DISCOUNT_CREATE}?customer_segment_id=${segmentId}`}
              className="block px-3 py-2 text-sm rounded hover:bg-slate-100 dark:hover:bg-slate-700"
              onClick={() => setOpen(false)}
            >
              Apply to discount
            </Link>
          </li>
        </ul>
      ) : null}
    </div>
  )
}

export default function SegmentsShowPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const confirm = useConfirm()
  const toast = useToast()
  const manager = canManageCustomers(user)

  const [segment, setSegment] = useState(null)
  const [queryText, setQueryText] = useState('')
  const savedQueryRef = useRef('')
  const [count, setCount] = useState(0)
  const [percent, setPercent] = useState(null)
  const [showColumns, setShowColumns] = useState([])
  const [customers, setCustomers] = useState([])
  const [customersMeta, setCustomersMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [error, setError] = useState('')
  const [actionBusy, setActionBusy] = useState(false)
  const previewRequestRef = useRef(0)

  const queryIsDirty = queryText.trim() !== savedQueryRef.current.trim()

  const applyMembersPayload = useCallback((payload) => {
    setCount(payload.count ?? 0)
    setPercent(payload.percent ?? null)
    setShowColumns(payload.show_columns || [])
    const customersBlock = payload.customers || {}
    setCustomers(customersBlock.data || [])
    setCustomersMeta(customersBlock.meta || null)
  }, [])

  const loadSaved = useCallback(
    async (nextPage = 1) => {
      setLoading(true)
      setError('')
      try {
        const data = await segmentService.show(id, { per_page: 25, page: nextPage })
        const loadedSegment = data.segment
        setSegment(loadedSegment)
        const savedQuery = loadedSegment?.query_text || ''
        savedQueryRef.current = savedQuery
        setQueryText(savedQuery)
        applyMembersPayload(data)
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load segment.')
      } finally {
        setLoading(false)
      }
    },
    [applyMembersPayload, id],
  )

  const runPreview = useCallback(
    async (text, nextPage = 1) => {
      const requestId = ++previewRequestRef.current
      setPreviewLoading(true)
      setError('')
      try {
        const data = await segmentService.preview({
          query_text: text,
          per_page: 25,
          page: nextPage,
        })
        if (requestId !== previewRequestRef.current) return
        applyMembersPayload(data)
      } catch (err) {
        if (requestId !== previewRequestRef.current) return
        setError(err.response?.data?.message || 'Failed to preview segment.')
      } finally {
        if (requestId === previewRequestRef.current) setPreviewLoading(false)
      }
    },
    [applyMembersPayload],
  )

  useEffect(() => {
    loadSaved(1)
  }, [id, loadSaved])

  useEffect(() => {
    if (loading || !segment) return undefined

    if (!queryIsDirty) {
      return undefined
    }

    const timer = window.setTimeout(() => {
      runPreview(queryText, 1)
    }, PREVIEW_DEBOUNCE_MS)

    return () => window.clearTimeout(timer)
  }, [loading, segment, queryText, queryIsDirty, runPreview])

  const handleQueryBlur = () => {
    if (!queryIsDirty || loading) return
    runPreview(queryText, 1)
  }

  const handleCustomersPage = (nextPage) => {
    if (queryIsDirty) {
      runPreview(queryText, nextPage)
    } else {
      loadSaved(nextPage)
    }
  }

  const handleDuplicate = async () => {
    setActionBusy(true)
    try {
      const response = await segmentService.duplicate(id)
      toast.fromResponse(response, { fallback: 'Segment duplicated successfully.' })
      const newId = response.data?.id
      if (newId) navigate(ROUTES.SEGMENT_SHOW(newId))
    } catch (err) {
      toast.fromError(err, 'Failed to duplicate segment.')
    } finally {
      setActionBusy(false)
    }
  }

  const handleSync = async () => {
    setActionBusy(true)
    try {
      const response = await segmentService.sync(id)
      toast.fromResponse(response, { fallback: 'Segment membership synced.' })
      await loadSaved(customersMeta?.current_page || 1)
    } catch (err) {
      toast.fromError(err, 'Failed to sync segment.')
    } finally {
      setActionBusy(false)
    }
  }

  const handleDelete = async () => {
    try {
      await confirm({
        title: 'Delete segment',
        message: `Delete "${segment?.name}"? This cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          setActionBusy(true)
          try {
            const response = await segmentService.remove(id)
            toast.fromResponse(response, { fallback: 'Segment deleted successfully.' })
            navigate(ROUTES.SEGMENTS)
          } finally {
            setActionBusy(false)
          }
        },
      })
    } catch (err) {
      toast.fromError(err, 'Failed to delete segment.')
    }
  }

  if (loading && !segment) {
    return (
      <div className="card">
        <div className="card-body p-6">
          <LoadingBlock label="Loading segment..." />
        </div>
      </div>
    )
  }

  if (!segment) {
    return error ? (
      <Alert variant="danger" onClose={() => setError('')}>
        {error}
      </Alert>
    ) : null
  }

  return (
    <>
      <div className="users-page-toolbar">
        <div>
          <Link
            to={ROUTES.SEGMENTS}
            className="inline-flex items-center gap-1 text-sm text-slate-500 mb-2"
          >
            <Icon icon="heroicons-outline:arrow-left" />
            Segments
          </Link>
          <Breadcrumb
            items={[
              { label: 'Segments', to: ROUTES.SEGMENTS },
              { label: segment.name },
            ]}
            className="users-page-breadcrumb"
          />
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white mt-1">{segment.name}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {count.toLocaleString()} customers · {formatSegmentPercent(percent)} of your customer base
            {queryIsDirty ? ' · Previewing unsaved query' : null}
          </p>
        </div>

        <div className="users-page-toolbar-actions flex flex-wrap gap-2">
          <UseSegmentDropdown segmentId={id} />
          {manager ? (
            <>
              <button
                type="button"
                className="btn btn-outline-dark btn-sm"
                disabled={actionBusy}
                onClick={handleDuplicate}
              >
                Duplicate
              </button>
              <button
                type="button"
                className="btn btn-outline-dark btn-sm"
                disabled={actionBusy}
                onClick={handleSync}
              >
                Sync
              </button>
              <Link to={ROUTES.SEGMENT_EDIT(id)} className="btn btn-outline-dark btn-sm">
                Edit
              </Link>
              {!segment.is_system ? (
                <button
                  type="button"
                  className="btn btn-outline-danger btn-sm"
                  disabled={actionBusy}
                  onClick={handleDelete}
                >
                  Delete
                </button>
              ) : null}
            </>
          ) : null}
        </div>
      </div>

      {error ? (
        <Alert variant="danger" className="mb-4" onClose={() => setError('')}>
          {error}
        </Alert>
      ) : null}

      {segment.description ? (
        <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">{segment.description}</p>
      ) : null}

      <div className="card mb-4">
        <div className="card-body p-6 space-y-4">
          <div>
            <label className="block capitalize form-label mb-2" htmlFor="segment_query">
              Segment query
            </label>
            <textarea
              id="segment_query"
              rows={8}
              className={`${fieldControlClass()} font-mono text-sm w-full`}
              value={queryText}
              onChange={(event) => setQueryText(event.target.value)}
              onBlur={handleQueryBlur}
              readOnly={!manager}
              spellCheck={false}
            />
            {manager && queryIsDirty ? (
              <p className="text-xs text-slate-500 mt-2">
                Preview updates as you edit. Save changes from{' '}
                <Link to={ROUTES.SEGMENT_EDIT(id)} className="text-primary-500">
                  Edit segment
                </Link>
                .
              </p>
            ) : null}
          </div>

          <SegmentMembersTable
            columns={showColumns}
            rows={customers}
            loading={previewLoading || loading}
          />

          {customersMeta && customersMeta.last_page > 1 ? (
            <div className="flex items-center justify-between pt-2">
              <div className="text-sm text-slate-500">
                Page {customersMeta.current_page} of {customersMeta.last_page}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm"
                  disabled={previewLoading || customersMeta.current_page <= 1}
                  onClick={() =>
                    handleCustomersPage(Math.max(1, (customersMeta.current_page || 1) - 1))
                  }
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm"
                  disabled={previewLoading || customersMeta.current_page >= customersMeta.last_page}
                  onClick={() => handleCustomersPage((customersMeta.current_page || 1) + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </>
  )
}
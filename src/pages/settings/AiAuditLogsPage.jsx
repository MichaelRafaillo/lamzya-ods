import { useEffect, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import Spinner, { LoadingBlock } from '../../components/ui/Spinner'
import TableEmptyState from '../../components/ui/TableEmptyState'
import { canManageAiSettings } from '../../constants/roles'
import { ROUTES } from '../../constants/routes'
import { useAuth } from '../../contexts/AuthContext'
import useQueryFilters from '../../hooks/useQueryFilters'
import aiAuditLogService from '../../services/aiAuditLogService'

const SEARCH_DEBOUNCE_MS = 350

const EVENT_LABELS = {
  message_sent: 'Message sent',
  message_blocked: 'Message blocked',
  injection_flagged: 'Injection flagged',
  moderation_flagged: 'Moderation flagged',
  tools_restricted: 'Tools restricted',
  tool_call: 'Tool call',
  tool_denied: 'Tool denied',
  guardrail_redaction: 'Secret redacted',
  rate_limited: 'Rate limited',
}

function eventBadgeClass(event) {
  if (event === 'message_blocked' || event === 'tool_denied' || event === 'rate_limited') {
    return 'bg-danger-100 text-danger-700'
  }
  if (event === 'injection_flagged' || event === 'moderation_flagged' || event === 'tools_restricted') {
    return 'bg-warning-100 text-warning-700'
  }
  if (event === 'guardrail_redaction') {
    return 'bg-warning-100 text-warning-800'
  }
  if (event === 'tool_call') {
    return 'bg-success-100 text-success-700'
  }
  return 'bg-slate-100 text-slate-700'
}

function formatWhen(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString()
  } catch {
    return iso
  }
}

function metaSummary(meta) {
  if (!meta || typeof meta !== 'object') return '—'
  const parts = []
  if (meta.tool) parts.push(`tool: ${meta.tool}`)
  if (meta.reason) parts.push(`reason: ${meta.reason}`)
  if (Array.isArray(meta.reasons) && meta.reasons.length) {
    parts.push(`reasons: ${meta.reasons.join(', ')}`)
  }
  if (meta.conversation_id) parts.push(`chat #${meta.conversation_id}`)
  if (meta.pattern_count != null) parts.push(`patterns: ${meta.pattern_count}`)
  if (meta.redactions != null) parts.push(`redactions: ${meta.redactions}`)
  if (meta.message) parts.push(String(meta.message).slice(0, 80))
  return parts.length ? parts.join(' · ') : JSON.stringify(meta).slice(0, 120)
}

export default function AiAuditLogsPage() {
  const { user } = useAuth()
  const { filters, searchInput, setSearchInput, setFilters } = useQueryFilters({
    debounceMs: SEARCH_DEBOUNCE_MS,
    extraKeys: ['event'],
  })

  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [events, setEvents] = useState(Object.keys(EVENT_LABELS))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const requestIdRef = useRef(0)

  const listFilters = {
    search: filters.search,
    event: filters.event || '',
    page: filters.page,
  }

  const loadItems = async (nextFilters = listFilters) => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError('')

    try {
      const response = await aiAuditLogService.list({
        search: nextFilters.search || undefined,
        event: nextFilters.event || undefined,
        page: nextFilters.page,
        per_page: 25,
      })

      if (requestId !== requestIdRef.current) return

      setItems(response.data || [])
      setMeta(response.meta || null)
      if (Array.isArray(response.meta?.events) && response.meta.events.length) {
        setEvents(response.meta.events)
      }
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setError(err.response?.data?.message || 'Failed to load AI audit logs.')
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }

  useEffect(() => {
    if (!canManageAiSettings(user)) return
    loadItems(listFilters)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listFilters.search, listFilters.event, listFilters.page, user])

  if (!canManageAiSettings(user)) {
    return <Navigate to={ROUTES.DASHBOARD} replace />
  }

  return (
    <>
      <div className="users-page-toolbar">
        <div>
          <Breadcrumb
            items={[
              { label: 'Settings' },
              { label: 'AI / OpenAI', to: ROUTES.AI_SETTINGS },
              { label: 'Audit logs' },
            ]}
            className="users-page-breadcrumb"
          />
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white mb-0 mt-1 inline-flex items-center gap-2">
            <Icon icon="heroicons-outline:clipboard-document-list" />
            Zyra audit logs
          </h1>
        </div>
        <div className="users-page-toolbar-actions">
          <Link to={ROUTES.AI_USAGE} className="btn btn-outline-dark btn-sm inline-flex items-center gap-1">
            <Icon icon="heroicons-outline:chart-bar" />
            Usage
          </Link>
          <Link to={ROUTES.AI_SETTINGS} className="btn btn-outline-dark btn-sm inline-flex items-center gap-1">
            <Icon icon="heroicons-outline:cog" />
            AI settings
          </Link>
        </div>
      </div>

      <div className="card">
        <div className="card-body px-6 pb-6 pt-6">
          <div className="flex flex-col md:flex-row gap-3 mb-4">
            <form
              className="flex-1"
              onSubmit={(event) => {
                event.preventDefault()
                setFilters({ search: searchInput, page: 1 }, { replace: true })
              }}
            >
              <div className="users-search-wrap">
                <input
                  type="text"
                  className="form-control py-2 w-full"
                  placeholder="Search event, tool, conversation id…"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  aria-busy={loading}
                />
                {loading && (
                  <span className="users-search-spinner">
                    <Spinner size="sm" label="Searching" />
                  </span>
                )}
              </div>
            </form>

            <select
              className="form-control py-2 md:w-56"
              value={listFilters.event}
              disabled={loading}
              onChange={(e) => setFilters({ event: e.target.value, page: 1 })}
            >
              <option value="">All events</option>
              {events.map((event) => (
                <option key={event} value={event}>
                  {EVENT_LABELS[event] || event}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <Alert variant="danger" className="mb-4" onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          {loading && items.length === 0 ? (
            <LoadingBlock label="Loading audit logs..." />
          ) : (
            <div className="overflow-x-auto -mx-6">
              <div className="inline-block min-w-full align-middle">
                <table className="admin-data-table min-w-full divide-y divide-slate-100 table-fixed dark:divide-slate-700">
                  <thead className="bg-slate-200 dark:bg-slate-700">
                    <tr>
                      <th className="table-th w-40">When</th>
                      <th className="table-th w-44">Event</th>
                      <th className="table-th w-48">User</th>
                      <th className="table-th w-28">Chat</th>
                      <th className="table-th">Details</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white dark:bg-slate-800 divide-y divide-slate-100 dark:divide-slate-700">
                    {!items.length ? (
                      <TableEmptyState colSpan={5} title="No audit events yet" />
                    ) : (
                      items.map((row) => (
                        <tr key={row.id}>
                          <td className="table-td text-sm whitespace-nowrap">{formatWhen(row.created_at)}</td>
                          <td className="table-td">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded text-xs font-medium ${eventBadgeClass(row.event)}`}
                            >
                              {EVENT_LABELS[row.event] || row.event}
                            </span>
                          </td>
                          <td className="table-td text-sm">
                            {row.user ? (
                              <div>
                                <div className="font-medium text-slate-800 dark:text-slate-100">
                                  {row.user.name || row.user.username}
                                </div>
                                <div className="text-xs text-slate-500">{row.user.role}</div>
                              </div>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="table-td text-sm">
                            {row.ai_conversation_id ? `#${row.ai_conversation_id}` : '—'}
                          </td>
                          <td className="table-td text-sm text-slate-600 dark:text-slate-300 break-words">
                            {metaSummary(row.meta)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {meta && meta.last_page > 1 && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100 dark:border-slate-700">
              <span className="text-sm text-slate-500">
                Page {meta.current_page} of {meta.last_page}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm"
                  disabled={loading || meta.current_page <= 1}
                  onClick={() => setFilters({ page: Math.max(1, listFilters.page - 1) })}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm"
                  disabled={loading || meta.current_page >= meta.last_page}
                  onClick={() => setFilters({ page: listFilters.page + 1 })}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

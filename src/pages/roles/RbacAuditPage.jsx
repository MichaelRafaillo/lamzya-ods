import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import Spinner, { LoadingBlock } from '../../components/ui/Spinner'
import TableEmptyState from '../../components/ui/TableEmptyState'
import useQueryFilters from '../../hooks/useQueryFilters'
import roleService from '../../services/roleService'
import { ROUTES } from '../../constants/routes'
import { canViewRoles } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'

const SEARCH_DEBOUNCE_MS = 350

const ACTION_META = {
  'role.created': { label: 'Role created', tone: 'success', icon: 'heroicons-outline:plus-circle', category: 'roles' },
  'role.updated': { label: 'Role updated', tone: 'info', icon: 'heroicons-outline:pencil-square', category: 'roles' },
  'role.duplicated': { label: 'Role duplicated', tone: 'info', icon: 'heroicons-outline:document-duplicate', category: 'roles' },
  'role.deleted': { label: 'Role deleted', tone: 'danger', icon: 'heroicons-outline:trash', category: 'roles' },
  'roles.assigned': { label: 'Roles assigned', tone: 'warning', icon: 'heroicons-outline:user-plus', category: 'users' },
  'user.created': { label: 'User created', tone: 'success', icon: 'heroicons-outline:user-plus', category: 'users' },
  'user.active_changed': { label: 'User status changed', tone: 'warning', icon: 'heroicons-outline:lock-open', category: 'users' },
  'user.deleted': { label: 'User deleted', tone: 'danger', icon: 'heroicons-outline:user-minus', category: 'users' },
  'system.legacy_role_column_deprecated': {
    label: 'Legacy role column deprecated',
    tone: 'slate',
    icon: 'heroicons-outline:cog-6-tooth',
    category: 'system',
  },
}

const CATEGORIES = [
  { value: '', label: 'All activity' },
  { value: 'roles', label: 'Roles' },
  { value: 'users', label: 'Staff access' },
  { value: 'system', label: 'System' },
]

function actionMeta(action) {
  return (
    ACTION_META[action] || {
      label: String(action || 'Unknown action')
        .replace(/[._]/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase()),
      tone: 'slate',
      icon: 'heroicons-outline:clipboard-document-check',
      category: 'system',
    }
  )
}

function formatWhen(iso) {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

function formatRelative(iso) {
  if (!iso) return ''
  const then = new Date(iso).getTime()
  if (Number.isNaN(then)) return ''
  const delta = Date.now() - then
  const minutes = Math.round(delta / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  if (days < 14) return `${days}d ago`
  return ''
}

function humanizeToken(value) {
  return String(value || '')
    .replace(/[._]/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .replace(/\bAi\b/g, 'AI')
    .replace(/\bCms\b/g, 'CMS')
}

function permissionParts(name) {
  const parts = String(name || '').split('.').filter(Boolean)
  if (parts.length < 2) {
    return { module: 'Access', action: humanizeToken(name) }
  }

  return {
    module: humanizeToken(parts[0]),
    action: humanizeToken(parts.slice(1).join(' ')),
  }
}

function groupPermissions(permissions) {
  const groups = []
  const index = new Map()

  permissions.forEach((permission) => {
    const { module, action } = permissionParts(permission)
    if (!index.has(module)) {
      index.set(module, groups.length)
      groups.push({ module, actions: [] })
    }
    groups[index.get(module)].actions.push(action)
  })

  return groups
}

function actorName(log) {
  return log.actor?.name || log.actor?.username || 'System'
}

function actorInitials(log) {
  const source = actorName(log)
  return source
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'S'
}

function subjectLabel(log) {
  if (log.subject?.label) return log.subject.label
  if (log.meta?.name) return humanizeToken(log.meta.name)
  if (log.meta?.username) return log.meta.username
  return null
}

function eventSummary(log) {
  const meta = log.meta || {}
  const target = subjectLabel(log)

  switch (log.action) {
    case 'role.created':
      return `Created the ${target || 'role'} role${Array.isArray(meta.permissions) ? ` with ${meta.permissions.length} permissions` : ''}.`
    case 'role.updated':
      return `Updated ${target || 'a role'}${Array.isArray(meta.permissions) ? ` and saved ${meta.permissions.length} permissions` : ''}.`
    case 'role.duplicated':
      return `Duplicated ${humanizeToken(meta.source_role) || 'a role'} into ${target || 'a new role'}.`
    case 'role.deleted':
      return `Deleted the ${target || humanizeToken(meta.name) || 'role'} role.`
    case 'roles.assigned': {
      const previous = Array.isArray(meta.previous) ? meta.previous.map(humanizeToken).join(', ') : 'none'
      const next = Array.isArray(meta.roles) ? meta.roles.map(humanizeToken).join(', ') : 'none'
      return `Changed ${target || 'a staff user'} from ${previous || 'no role'} to ${next || 'no role'}.`
    }
    case 'user.created':
      return `Created staff account ${target || ''}${Array.isArray(meta.roles) ? ` with ${meta.roles.map(humanizeToken).join(', ')}` : ''}.`.replace('  ', ' ')
    case 'user.active_changed':
      return `${target || 'A staff user'} was marked ${meta.is_active ? 'active' : 'inactive'}.`
    case 'user.deleted':
      return `Deleted staff account ${meta.username || target || ''}.`.trim()
    case 'system.legacy_role_column_deprecated':
      return 'Staff access now uses assigned roles as the source of truth.'
    default:
      return target ? `Updated ${target}.` : 'An access change was recorded.'
  }
}

function SummaryCard({ label, value, hint, icon }) {
  return (
    <div className="access-audit-stat">
      <div className="access-audit-stat-icon">
        <Icon icon={icon} />
      </div>
      <div>
        <div className="access-audit-stat-label">{label}</div>
        <div className="access-audit-stat-value">{value}</div>
        {hint ? <div className="access-audit-stat-hint">{hint}</div> : null}
      </div>
    </div>
  )
}

function PermissionList({ permissions }) {
  const [open, setOpen] = useState(false)
  const groups = useMemo(
    () => (Array.isArray(permissions) ? groupPermissions(permissions) : []),
    [permissions],
  )
  if (groups.length === 0) return null

  const visible = open ? groups : groups.slice(0, 6)

  return (
    <div className="access-audit-permissions">
      <div className="access-audit-perm-groups">
        {visible.map((group) => (
          <div key={group.module} className="access-audit-perm-group">
            <div className="access-audit-perm-module">{group.module}</div>
            <div className="access-audit-chip-row">
              {group.actions.map((action) => (
                <span key={`${group.module}-${action}`} className="access-audit-chip">
                  {action}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      {groups.length > 6 ? (
        <button
          type="button"
          className="access-audit-more"
          onClick={() => setOpen((value) => !value)}
        >
          {open
            ? 'Show fewer permission groups'
            : `Show all ${permissions.length} permissions across ${groups.length} areas`}
        </button>
      ) : null}
    </div>
  )
}

function EventDetails({ log }) {
  const meta = log.meta || {}

  return (
    <div className="access-audit-details">
      {log.subject ? (
        <div className="access-audit-detail-row">
          <span>Target</span>
          <strong>
            {log.subject.label}
            {log.subject.username ? ` · @${log.subject.username}` : ''}
          </strong>
        </div>
      ) : null}

      {Array.isArray(meta.previous) || Array.isArray(meta.roles) ? (
        <div className="access-audit-detail-row">
          <span>Roles</span>
          <div className="access-audit-role-flow">
            {Array.isArray(meta.previous) ? (
              <span className="access-audit-chip is-muted">
                {meta.previous.map(humanizeToken).join(', ') || 'None'}
              </span>
            ) : null}
            {Array.isArray(meta.previous) && Array.isArray(meta.roles) ? (
              <Icon icon="heroicons-outline:arrow-right" />
            ) : null}
            {Array.isArray(meta.roles) ? (
              <span className="access-audit-chip">
                {meta.roles.map(humanizeToken).join(', ') || 'None'}
              </span>
            ) : null}
          </div>
        </div>
      ) : null}

      {typeof meta.is_active === 'boolean' ? (
        <div className="access-audit-detail-row">
          <span>Status</span>
          <strong>{meta.is_active ? 'Active' : 'Inactive'}</strong>
        </div>
      ) : null}

      {meta.source_role ? (
        <div className="access-audit-detail-row">
          <span>Copied from</span>
          <strong>{humanizeToken(meta.source_role)}</strong>
        </div>
      ) : null}

      {meta.note && log.action !== 'system.legacy_role_column_deprecated' ? (
        <p className="access-audit-note">{meta.note}</p>
      ) : null}

      {log.action === 'system.legacy_role_column_deprecated' ? (
        <p className="access-audit-note">
          The old single-role field is kept only as a copy. Assigned roles decide what each person can do.
        </p>
      ) : null}

      <PermissionList permissions={meta.permissions} />
    </div>
  )
}

export default function RbacAuditPage() {
  const { user } = useAuth()
  const { filters, searchInput, setSearchInput, setFilters } = useQueryFilters({
    debounceMs: SEARCH_DEBOUNCE_MS,
    extraKeys: ['action', 'category'],
  })

  const [logs, setLogs] = useState([])
  const [meta, setMeta] = useState(null)
  const [summary, setSummary] = useState({
    total: 0,
    today: 0,
    role_changes: 0,
    access_changes: 0,
  })
  const [actions, setActions] = useState(Object.keys(ACTION_META))
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const requestIdRef = useRef(0)

  const listFilters = useMemo(
    () => ({
      search: filters.search,
      action: filters.action || '',
      category: filters.category || '',
      page: filters.page,
    }),
    [filters.search, filters.action, filters.category, filters.page],
  )

  useEffect(() => {
    if (!canViewRoles(user)) return

    const requestId = ++requestIdRef.current
    setLoading(true)
    setError('')

    roleService
      .auditLogs({
        search: listFilters.search || undefined,
        action: listFilters.action || undefined,
        category: listFilters.category || undefined,
        page: listFilters.page,
        per_page: 20,
      })
      .then((response) => {
        if (requestId !== requestIdRef.current) return
        setLogs(response.data || [])
        setMeta(response.meta || null)
        if (response.summary) setSummary(response.summary)
        if (Array.isArray(response.actions) && response.actions.length) {
          setActions(response.actions)
        }
      })
      .catch((err) => {
        if (requestId !== requestIdRef.current) return
        setError(err.response?.data?.message || 'Failed to load audit log.')
      })
      .finally(() => {
        if (requestId === requestIdRef.current) setLoading(false)
      })
  }, [user, listFilters.search, listFilters.action, listFilters.category, listFilters.page])

  if (!canViewRoles(user)) {
    return <Navigate to={ROUTES.DASHBOARD} replace />
  }

  return (
    <>
      <div className="users-page-toolbar">
        <div>
          <Breadcrumb
            items={[
              { label: 'Settings' },
              { label: 'Roles', to: ROUTES.ROLES },
              { label: 'Access audit' },
            ]}
            className="users-page-breadcrumb"
          />
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white mb-0 mt-1 inline-flex items-center gap-2">
            <Icon icon="heroicons-outline:clipboard-document-check" />
            Access audit
          </h1>
          <p className="text-sm text-slate-500 mt-1 mb-0">
            A readable history of role, permission, and staff access changes.
          </p>
        </div>
        <div className="users-page-toolbar-actions">
          <Link to={ROUTES.ROLES} className="btn btn-outline-dark btn-sm inline-flex items-center gap-1">
            <Icon icon="heroicons-outline:shield-check" />
            Roles
          </Link>
        </div>
      </div>

      <div className="access-audit-stats">
        <SummaryCard label="Total events" value={summary.total} hint="All recorded changes" icon="heroicons-outline:queue-list" />
        <SummaryCard label="Today" value={summary.today} hint="Changes since midnight" icon="heroicons-outline:clock" />
        <SummaryCard label="Role changes" value={summary.role_changes} hint="Created, edited, or removed" icon="heroicons-outline:shield-check" />
        <SummaryCard label="Staff access" value={summary.access_changes} hint="Users and role assignments" icon="heroicons-outline:users" />
      </div>

      <div className="card">
        <div className="card-body px-6 pb-6 pt-6">
          <div className="access-audit-toolbar">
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
                  placeholder="Search actor, role, user, or action…"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  aria-busy={loading}
                />
                {loading ? (
                  <span className="users-search-spinner">
                    <Spinner size="sm" label="Searching" />
                  </span>
                ) : null}
              </div>
            </form>

            <select
              className="form-control py-2 access-audit-select"
              value={listFilters.action}
              disabled={loading}
              onChange={(e) => setFilters({ action: e.target.value, page: 1 })}
            >
              <option value="">All actions</option>
              {actions.map((action) => (
                <option key={action} value={action}>
                  {actionMeta(action).label}
                </option>
              ))}
            </select>
          </div>

          <div className="access-audit-categories">
            {CATEGORIES.map((category) => (
              <button
                key={category.value || 'all'}
                type="button"
                className={`access-audit-category ${listFilters.category === category.value ? 'is-active' : ''}`}
                onClick={() => setFilters({ category: category.value, page: 1 })}
              >
                {category.label}
              </button>
            ))}
          </div>

          {error ? (
            <Alert variant="danger" className="mb-4" onClose={() => setError('')}>
              {error}
            </Alert>
          ) : null}

          {loading && logs.length === 0 ? (
            <LoadingBlock label="Loading audit log" />
          ) : logs.length === 0 ? (
            <TableEmptyState
              title="No matching audit entries"
              description="Try a different search or filter to see access changes."
            />
          ) : (
            <ol className="access-audit-timeline">
              {logs.map((log) => {
                const info = actionMeta(log.action)
                const relative = formatRelative(log.created_at)
                return (
                  <li key={log.id} className="access-audit-item">
                    <div className={`access-audit-marker is-${info.tone}`}>
                      <Icon icon={info.icon} />
                    </div>
                    <article className="access-audit-card">
                      <header className="access-audit-card-head">
                        <div>
                          <div className="access-audit-card-title-row">
                            <h2>{info.label}</h2>
                            <span className={`access-audit-badge is-${info.tone}`}>
                              {info.category === 'roles' ? 'Role' : info.category === 'users' ? 'Staff' : 'System'}
                            </span>
                          </div>
                          <p>{eventSummary(log)}</p>
                        </div>
                        <div className="access-audit-when">
                          <strong>{formatWhen(log.created_at)}</strong>
                          {relative ? <span>{relative}</span> : null}
                        </div>
                      </header>

                      <div className="access-audit-actor">
                        <span className="access-audit-avatar">{actorInitials(log)}</span>
                        <div>
                          <strong>{actorName(log)}</strong>
                          <span>{log.actor?.username ? `@${log.actor.username}` : 'Automated system event'}</span>
                        </div>
                      </div>

                      <EventDetails log={log} />
                    </article>
                  </li>
                )
              })}
            </ol>
          )}

          {meta && meta.last_page > 1 ? (
            <div className="flex items-center justify-between mt-5 pt-4 border-t border-slate-100 dark:border-slate-700">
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
          ) : null}
        </div>
      </div>
    </>
  )
}

import { useEffect, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import TableActionsDropdown from '../../components/ui/TableActionsDropdown'
import { LoadingBlock } from '../../components/ui/Spinner'
import TableEmptyState from '../../components/ui/TableEmptyState'
import Alert from '../../components/ui/Alert'
import useQueryFilters from '../../hooks/useQueryFilters'
import roleService from '../../services/roleService'
import { ROUTES } from '../../constants/routes'
import { canManageRoles, canViewRoles, hasPermission } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useToast } from '../../contexts/ToastContext'

const SEARCH_DEBOUNCE_MS = 350

export default function RolesIndexPage() {
  const { user } = useAuth()
  const confirm = useConfirm()
  const toast = useToast()
  const { filters, searchInput, setSearchInput, setFilters } = useQueryFilters({
    debounceMs: SEARCH_DEBOUNCE_MS,
  })

  const [roles, setRoles] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const requestIdRef = useRef(0)
  const canCreate = hasPermission(user, 'roles.create')
  const canUpdate = hasPermission(user, 'roles.update')
  const canDelete = hasPermission(user, 'roles.delete')
  const allowed = canViewRoles(user) || canManageRoles(user)

  const listFilters = {
    search: filters.search,
    page: filters.page,
  }

  const loadRoles = async (nextFilters = listFilters) => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError('')

    try {
      const response = await roleService.list({
        search: nextFilters.search || undefined,
        page: nextFilters.page,
        per_page: 50,
      })

      if (requestId !== requestIdRef.current) return

      setRoles(response.data || [])
      setMeta(response.meta || null)
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setError(err.response?.data?.message || 'Failed to load roles.')
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }

  useEffect(() => {
    if (!allowed) return
    loadRoles(listFilters)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allowed, listFilters.search, listFilters.page])

  if (!allowed) {
    return <Navigate to={ROUTES.DASHBOARD} replace />
  }

  const handleDuplicate = async (role) => {
    try {
      const response = await roleService.duplicate(role.id)
      toast.fromResponse(response, { fallback: 'Role duplicated.' })
      loadRoles(listFilters)
    } catch (err) {
      toast.fromError(err, 'Failed to duplicate role.')
    }
  }

  const handleDelete = async (role) => {
    try {
      await confirm({
        title: 'Delete role',
        message: `Delete “${role.label || role.name}”? This cannot be undone.`,
        confirmText: 'Delete',
        variant: 'danger',
        onConfirm: async () => {
          const response = await roleService.remove(role.id)
          toast.fromResponse(response, { fallback: 'Role deleted.' })
          loadRoles(listFilters)
        },
      })
    } catch (err) {
      if (err) {
        toast.fromError(err, 'Failed to delete role.')
      }
    }
  }

  return (
    <>
      <div className="users-page-toolbar">
        <Breadcrumb
          items={[{ label: 'Settings' }, { label: 'Roles' }]}
          className="users-page-breadcrumb"
        />

        <div className="users-page-toolbar-actions">
          {canCreate && (
            <Link
              to={ROUTES.ROLE_CREATE}
              className="btn btn-dark btn-sm inline-flex items-center gap-2"
            >
              <Icon icon="heroicons-outline:plus" />
              Create role
            </Link>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-body px-6 pb-6 pt-6">
          <form
            className="mb-4"
            onSubmit={(event) => {
              event.preventDefault()
              setFilters({ search: searchInput, page: 1 }, { replace: true })
            }}
          >
            <div className="users-search-wrap">
              <input
                type="text"
                className="form-control py-2 w-full"
                placeholder="Search roles…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                aria-busy={loading}
              />
            </div>
          </form>

          {error && <Alert type="danger" className="mb-4">{error}</Alert>}

          {loading ? (
            <LoadingBlock label="Loading roles" />
          ) : roles.length === 0 ? (
            <TableEmptyState title="No roles found" description="Create a custom role to get started." />
          ) : (
            <div className="overflow-x-auto -mx-6">
              <table className="min-w-full divide-y divide-slate-100 table-fixed dark:divide-slate-700">
                <thead>
                  <tr>
                    <th className="table-th">Role</th>
                    <th className="table-th">Permissions</th>
                    <th className="table-th">Users</th>
                    <th className="table-th">Status</th>
                    <th className="table-th text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700">
                  {roles.map((role) => (
                    <tr key={role.id}>
                      <td className="table-td">
                        <div className="font-medium text-slate-900 dark:text-white">
                          {role.label || role.name}
                        </div>
                        <div className="text-xs text-slate-500">{role.name}</div>
                        {role.description && (
                          <div className="text-xs text-slate-400 mt-1 max-w-md">{role.description}</div>
                        )}
                      </td>
                      <td className="table-td">{role.permissions_count ?? '—'}</td>
                      <td className="table-td">{role.users_count ?? '—'}</td>
                      <td className="table-td">
                        <span
                          className={`badge ${
                            role.is_active ? 'bg-success-500 text-white' : 'bg-slate-400 text-white'
                          }`}
                        >
                          {role.is_active ? 'Active' : 'Inactive'}
                        </span>
                        {role.is_system && (
                          <span className="badge bg-primary-500 text-white ml-2">System</span>
                        )}
                      </td>
                      <td className="table-td text-right">
                        <TableActionsDropdown
                          items={[
                            canUpdate && {
                              key: 'edit',
                              label: 'Edit',
                              to: ROUTES.ROLE_EDIT(role.id),
                            },
                            canCreate && {
                              key: 'duplicate',
                              label: 'Duplicate',
                              onClick: () => handleDuplicate(role),
                            },
                            canDelete &&
                              !role.is_system && {
                                key: 'delete',
                                label: 'Delete',
                                onClick: () => handleDelete(role),
                                danger: true,
                              },
                          ].filter(Boolean)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {meta && meta.last_page > 1 && (
            <div className="flex justify-end gap-2 mt-4">
              <button
                type="button"
                className="btn btn-outline-dark btn-sm"
                disabled={meta.current_page <= 1 || loading}
                onClick={() => setFilters({ page: String(meta.current_page - 1) })}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn btn-outline-dark btn-sm"
                disabled={meta.current_page >= meta.last_page || loading}
                onClick={() => setFilters({ page: String(meta.current_page + 1) })}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

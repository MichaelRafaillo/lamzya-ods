import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import BulkActionBar from '../../components/ui/BulkActionBar'
import TableActionsDropdown from '../../components/ui/TableActionsDropdown'
import ThemeCheckbox from '../../components/ui/ThemeCheckbox'
import Spinner, { LoadingBlock } from '../../components/ui/Spinner'
import TableEmptyState from '../../components/ui/TableEmptyState'
import FilterChips from '../../components/ui/FilterChips'
import UserAvatar from '../../components/ui/UserAvatar'
import Alert from '../../components/ui/Alert'
import useQueryFilters from '../../hooks/useQueryFilters'
import useRowSelection from '../../hooks/useRowSelection'
import userService from '../../services/userService'
import { ROUTES } from '../../constants/routes'
import { canCreateUsers, canDeleteUsers, canManageUsers } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useConfirm } from '../../contexts/ConfirmContext'
import { useToast } from '../../contexts/ToastContext'

const SEARCH_DEBOUNCE_MS = 350

export default function UsersIndexPage() {
  const { user } = useAuth()
  const confirm = useConfirm()
  const toast = useToast()
  const { filters, searchInput, setSearchInput, setFilters, clearFilters } =
    useQueryFilters({
      debounceMs: SEARCH_DEBOUNCE_MS,
      extraKeys: ['role', 'is_active'],
    })

  const [users, setUsers] = useState([])
  const [roleOptions, setRoleOptions] = useState([])
  const [meta, setMeta] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [bulkBusy, setBulkBusy] = useState(false)
  const filterRef = useRef(null)
  const requestIdRef = useRef(0)
  const manager = canManageUsers(user)
  const canBulkDelete = canDeleteUsers(user)

  useEffect(() => {
    let active = true
    userService.roles().then((roles) => {
      if (active) setRoleOptions(roles || [])
    }).catch(() => {})
    return () => {
      active = false
    }
  }, [])

  const validRoles = new Set(roleOptions.map((role) => role.value))
  const role = validRoles.has(filters.role) ? filters.role : ''
  const isActive =
    filters.is_active === 'true' || filters.is_active === 'false' ? filters.is_active : ''
  const listFilters = {
    search: filters.search,
    role,
    is_active: isActive,
    page: filters.page,
  }

  const loadUsers = async (nextFilters = listFilters) => {
    const requestId = ++requestIdRef.current
    setLoading(true)
    setError('')

    try {
      const response = await userService.list({
        search: nextFilters.search || undefined,
        role: nextFilters.role || undefined,
        is_active: nextFilters.is_active === '' ? undefined : nextFilters.is_active,
        page: nextFilters.page,
      })

      if (requestId !== requestIdRef.current) {
        return
      }

      setUsers(response.data || [])
      setMeta(response.meta || null)
    } catch (err) {
      if (requestId !== requestIdRef.current) {
        return
      }
      setError(err.response?.data?.message || 'Failed to load users.')
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false)
      }
    }
  }

  useEffect(() => {
    loadUsers(listFilters)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listFilters.search, listFilters.role, listFilters.is_active, listFilters.page])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filterRef.current && !filterRef.current.contains(event.target)) {
        setFilterOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const {
    selectedCount,
    allPageSelected,
    somePageSelected,
    toggleOne,
    toggleAll,
    clearSelection,
    isSelected,
    selectedList,
  } = useRowSelection(users, {
    resetKey: `${listFilters.search}|${listFilters.role}|${listFilters.is_active}|${listFilters.page}`,
  })

  const handleDelete = async (item) => {
    try {
      await confirm({
        title: 'Delete User',
        message: `Are you sure you want to delete "${item.name}"? This action cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          const response = await userService.remove(item.id)
          await loadUsers(listFilters)
          clearSelection()
          toast.fromResponse(response, { fallback: 'User deleted successfully.' })
        },
      })
    } catch (err) {
      toast.fromError(err, 'Failed to delete user.')
    }
  }

  const handleBulkDelete = async () => {
    const ids = selectedList.filter((id) => id !== user?.id)
    const count = ids.length
    if (!count) return
    try {
      await confirm({
        title: 'Delete users',
        message: `Delete ${count} selected user${count === 1 ? '' : 's'}? This cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel',
        variant: 'danger',
        onConfirm: async () => {
          setBulkBusy(true)
          try {
            for (const id of ids) {
              await userService.remove(id)
            }
            clearSelection()
            await loadUsers(listFilters)
            toast.success(`Deleted ${count} user${count === 1 ? '' : 's'}.`)
          } finally {
            setBulkBusy(false)
          }
        },
      })
    } catch (err) {
      setBulkBusy(false)
      toast.fromError(err, 'Failed to delete users.')
    }
  }

  const tableColSpan = manager ? 7 : 6

  const activeFilterCount = [listFilters.role, listFilters.is_active].filter(Boolean).length
  const hasActiveQuery = Boolean(
    listFilters.search || listFilters.role || listFilters.is_active,
  )
  const hasRows = users.length > 0

  const roleLabel = roleOptions.find((item) => item.value === listFilters.role)?.label
  const statusLabel =
    listFilters.is_active === 'true'
      ? 'Active'
      : listFilters.is_active === 'false'
        ? 'Inactive'
        : ''

  const activeFilterChips = [
    listFilters.role
      ? {
          key: 'role',
          label: 'Role',
          value: roleLabel || listFilters.role,
          onRemove: () => setFilters({ role: '', page: 1 }),
        }
      : null,
    listFilters.is_active !== ''
      ? {
          key: 'status',
          label: 'Status',
          value: statusLabel,
          onRemove: () => setFilters({ is_active: '', page: 1 }),
        }
      : null,
  ].filter(Boolean)

  const clearAllFilters = () => {
    clearFilters()
    setFilterOpen(false)
  }

  return (
    <>
      <div className="users-page-toolbar">
        <Breadcrumb items={[{ label: 'Users' }]} className="users-page-breadcrumb" />

        <div className="users-page-toolbar-actions">
          <div className="relative" ref={filterRef}>
            <button
              type="button"
              className="btn btn-dark btn-sm inline-flex items-center gap-2"
              onClick={() => setFilterOpen((prev) => !prev)}
            >
              <Icon icon="heroicons-outline:filter" />
              Filter
              {activeFilterCount > 0 && (
                <span className="users-filter-badge">{activeFilterCount}</span>
              )}
              <Icon icon="heroicons-outline:chevron-down" />
            </button>

            {filterOpen && (
              <div className="users-filter-panel">
                <div className="fromGroup mb-3">
                  <label className="block capitalize form-label">Role</label>
                  <select
                    className="form-control py-2"
                    value={listFilters.role}
                    disabled={loading}
                    onChange={(e) => setFilters({ role: e.target.value, page: 1 })}
                  >
                    <option value="">All roles</option>
                    {roleOptions.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="fromGroup mb-3">
                  <label className="block capitalize form-label">Status</label>
                  <select
                    className="form-control py-2"
                    value={listFilters.is_active}
                    disabled={loading}
                    onChange={(e) => setFilters({ is_active: e.target.value, page: 1 })}
                  >
                    <option value="">All statuses</option>
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>

                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm w-full"
                  disabled={loading}
                  onClick={() => {
                    setFilters({ role: '', is_active: '', page: 1 })
                    setFilterOpen(false)
                  }}
                >
                  Clear filters
                </button>
              </div>
            )}
          </div>

          {canCreateUsers(user) && (
            <Link
              to={ROUTES.USER_CREATE}
              className="btn btn-dark btn-sm inline-flex items-center gap-2"
            >
              <Icon icon="heroicons-outline:plus" />
              Add User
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
                placeholder="Search"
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

          <FilterChips items={activeFilterChips} />

          {error && (
            <Alert variant="danger" className="mb-4" onClose={() => setError('')}>
              {error}
            </Alert>
          )}

          <div className="overflow-x-auto -mx-6">
            <div className="inline-block min-w-full align-middle">
              <div className="overflow-visible">
                <table className="admin-data-table min-w-full divide-y divide-slate-100 table-fixed dark:divide-slate-700">
                  <thead className="bg-slate-200 dark:bg-slate-700">
                    <tr>
                      {manager ? (
                        <th className="table-th table-check-col">
                          <ThemeCheckbox
                            checked={allPageSelected}
                            indeterminate={somePageSelected && !allPageSelected}
                            onChange={toggleAll}
                            disabled={!hasRows || bulkBusy}
                            aria-label="Select all users on this page"
                          />
                        </th>
                      ) : null}
                      <th className="table-th">Name</th>
                      <th className="table-th">Username</th>
                      <th className="table-th">Email</th>
                      <th className="table-th">Role</th>
                      <th className="table-th">Status</th>
                      <th className="table-th">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700">
                    {loading && !hasRows && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={tableColSpan}>
                          <LoadingBlock label="Loading users..." />
                        </td>
                      </tr>
                    )}

                    {!hasRows && !loading && (
                      <tr>
                        <td className="table-td table-empty-cell" colSpan={tableColSpan}>
                          {hasActiveQuery ? (
                            <TableEmptyState
                              title="No Users With The Applied Filters"
                              description="Try changing the filters or search terms for this view."
                              actionLabel="View All Users"
                              onAction={clearAllFilters}
                            />
                          ) : (
                            <TableEmptyState
                              icon="heroicons-outline:users"
                              title="No Users Found"
                              description="There are no users to display yet."
                              actionLabel={canCreateUsers(user) ? 'Add User' : undefined}
                              actionTo={canCreateUsers(user) ? ROUTES.USER_CREATE : undefined}
                            />
                          )}
                        </td>
                      </tr>
                    )}

                    {hasRows &&
                      users.map((item) => {
                        const checked = isSelected(item.id)
                        return (
                          <tr
                            key={item.id}
                            className={`even:bg-slate-50 dark:even:bg-slate-700 ${checked ? 'is-selected' : ''}`}
                          >
                            {manager ? (
                              <td className="table-td table-check-col">
                                <ThemeCheckbox
                                  checked={checked}
                                  onChange={() => toggleOne(item.id)}
                                  disabled={bulkBusy}
                                  aria-label={`Select ${item.name}`}
                                />
                              </td>
                            ) : null}
                          <td className="table-td">
                            <Link to={ROUTES.USER_SHOW(item.id)} className="table-row-link">
                              <span className="user-name-cell">
                                <UserAvatar src={item.avatar_url} name={item.name} size="sm" />
                                <span className="user-name-cell-text">{item.name}</span>
                              </span>
                            </Link>
                          </td>
                          <td className="table-td">{item.username}</td>
                          <td className="table-td">{item.email}</td>
                          <td className="table-td">
                            {Array.isArray(item.roles) && item.roles.length > 0
                              ? item.roles.map((role) => role.label || role.name).join(', ')
                              : item.role_label}
                          </td>
                          <td className="table-td">
                            <span
                              className={`badge ${
                                item.is_active
                                  ? 'bg-success-500 text-white'
                                  : 'bg-danger-500 text-white'
                              }`}
                            >
                              {item.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          <td className="table-td">
                            <TableActionsDropdown
                              items={[
                                {
                                  key: 'view',
                                  label: 'View',
                                  icon: 'heroicons-outline:eye',
                                  to: ROUTES.USER_SHOW(item.id),
                                },
                                {
                                  key: 'edit',
                                  label: 'Edit',
                                  icon: 'clarity:note-edit-line',
                                  to: ROUTES.USER_EDIT(item.id),
                                },
                                ...(canDeleteUsers(user) && user?.id !== item.id
                                  ? [
                                      {
                                        key: 'delete',
                                        label: 'Delete',
                                        icon: 'fluent:delete-28-regular',
                                        danger: true,
                                        onClick: () => handleDelete(item),
                                      },
                                    ]
                                  : []),
                              ]}
                            />
                          </td>
                          </tr>
                        )
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {meta && meta.last_page > 1 && (
            <div className="flex items-center justify-between mt-6">
              <div className="text-sm text-slate-500">
                Page {meta.current_page} of {meta.last_page}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="btn btn-outline-dark btn-sm"
                  disabled={loading || meta.current_page <= 1}
                  onClick={() =>
                    setFilters({ page: Math.max(1, listFilters.page - 1) })
                  }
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

      {canBulkDelete ? (
        <BulkActionBar
          count={selectedCount}
          label={selectedCount === 1 ? 'user selected' : 'users selected'}
          disabled={bulkBusy}
          onClear={clearSelection}
        >
          <button
            type="button"
            className="btn btn-outline-danger btn-sm btn-with-icon"
            disabled={bulkBusy}
            onClick={handleBulkDelete}
          >
            <Icon icon="fluent:delete-28-regular" className="text-base" />
            Delete
          </button>
        </BulkActionBar>
      ) : null}
    </>
  )
}

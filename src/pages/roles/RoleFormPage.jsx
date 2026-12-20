import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import FormField, { fieldControlClass } from '../../components/ui/FormField'
import ThemeCheckbox from '../../components/ui/ThemeCheckbox'
import { LoadingBlock } from '../../components/ui/Spinner'
import roleService from '../../services/roleService'
import { ROUTES } from '../../constants/routes'
import { hasPermission } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'

export default function RoleFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const toast = useToast()
  const { user } = useAuth()

  const allowed = isEdit
    ? hasPermission(user, 'roles.update')
    : hasPermission(user, 'roles.create')

  const [catalog, setCatalog] = useState([])
  const [form, setForm] = useState({
    label: '',
    description: '',
    is_active: true,
    permissions: [],
  })
  const [isSystem, setIsSystem] = useState(false)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const selectedCount = form.permissions.length
  const allPermissionNames = useMemo(
    () => catalog.flatMap((group) => group.permissions.map((p) => p.name)),
    [catalog],
  )

  useEffect(() => {
    if (!allowed) return

    let active = true

    async function load() {
      setLoading(true)
      setError('')
      try {
        const modules = await roleService.permissions()
        if (!active) return
        setCatalog(modules || [])

        if (isEdit) {
          const role = await roleService.show(id)
          if (!active) return
          setIsSystem(Boolean(role.is_system))
          setForm({
            label: role.label || role.name || '',
            description: role.description || '',
            is_active: Boolean(role.is_active),
            permissions: role.permissions || [],
          })
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load role editor.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [allowed, id, isEdit])

  if (!allowed) {
    return <Navigate to={ROUTES.ROLES} replace />
  }

  const togglePermission = (name) => {
    setForm((prev) => {
      const has = prev.permissions.includes(name)
      return {
        ...prev,
        permissions: has
          ? prev.permissions.filter((p) => p !== name)
          : [...prev.permissions, name],
      }
    })
  }

  const toggleModule = (modulePermissions) => {
    const names = modulePermissions.map((p) => p.name)
    const allSelected = names.every((name) => form.permissions.includes(name))
    setForm((prev) => ({
      ...prev,
      permissions: allSelected
        ? prev.permissions.filter((name) => !names.includes(name))
        : Array.from(new Set([...prev.permissions, ...names])),
    }))
  }

  const selectAll = () => {
    setForm((prev) => ({ ...prev, permissions: [...allPermissionNames] }))
  }

  const clearAll = () => {
    setForm((prev) => ({ ...prev, permissions: [] }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setFieldErrors({})

    try {
      const payload = {
        label: form.label,
        description: form.description || null,
        is_active: form.is_active,
        permissions: form.permissions,
      }

      const response = isEdit
        ? await roleService.update(id, payload)
        : await roleService.create(payload)

      toast.fromResponse(response, {
        fallback: isEdit ? 'Role updated.' : 'Role created.',
      })
      navigate(ROUTES.ROLES)
    } catch (err) {
      const errors = err.response?.data?.errors || {}
      if (Object.keys(errors).length > 0) {
        setFieldErrors(
          Object.fromEntries(
            Object.entries(errors).map(([key, messages]) => [
              key,
              Array.isArray(messages) ? messages[0] : String(messages),
            ]),
          ),
        )
      } else {
        toast.fromError(err, isEdit ? 'Failed to update role.' : 'Failed to create role.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Settings' },
          { label: 'Roles', to: ROUTES.ROLES },
          { label: isEdit ? 'Edit role' : 'Create role' },
        ]}
      />

      <div className="card">
        <header className="card-header">
          <h4 className="card-title">{isEdit ? 'Edit role' : 'Create role'}</h4>
          <div className="text-sm text-slate-500">
            {selectedCount} permission{selectedCount === 1 ? '' : 's'} selected
          </div>
        </header>

        <div className="card-body p-6">
          {error && <Alert type="danger" className="mb-4">{error}</Alert>}
          {loading ? (
            <LoadingBlock label="Loading permissions" />
          ) : (
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="grid md:grid-cols-2 grid-cols-1 gap-5">
                <FormField id="label" label="Label" error={fieldErrors.label}>
                  <input
                    id="label"
                    className={fieldControlClass(fieldErrors.label)}
                    value={form.label}
                    onChange={(e) => setForm((prev) => ({ ...prev, label: e.target.value }))}
                    required
                  />
                </FormField>
                <FormField id="is_active" label="Status">
                  <ThemeCheckbox
                    checked={form.is_active}
                    disabled={isSystem}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, is_active: e.target.checked }))
                    }
                    label={form.is_active ? 'Active' : 'Inactive'}
                  />
                  {isSystem && (
                    <p className="text-xs text-slate-500 mt-1">System roles stay active.</p>
                  )}
                </FormField>
              </div>

              <FormField id="description" label="Description" error={fieldErrors.description}>
                <textarea
                  id="description"
                  className={fieldControlClass(fieldErrors.description)}
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                />
              </FormField>

              <div className="flex items-center justify-between gap-3 flex-wrap">
                <h5 className="text-base font-semibold text-slate-900 dark:text-white">
                  Permissions
                </h5>
                <div className="flex gap-2">
                  <button type="button" className="btn btn-outline-dark btn-sm" onClick={selectAll}>
                    Select all
                  </button>
                  <button type="button" className="btn btn-outline-dark btn-sm" onClick={clearAll}>
                    Clear
                  </button>
                </div>
              </div>

              {fieldErrors.permissions && (
                <Alert type="danger">{fieldErrors.permissions}</Alert>
              )}

              <div className="space-y-4">
                {catalog.map((group) => {
                  const names = group.permissions.map((p) => p.name)
                  const selectedInGroup = names.filter((name) =>
                    form.permissions.includes(name),
                  ).length
                  const allSelected = selectedInGroup === names.length && names.length > 0

                  return (
                    <div
                      key={group.module}
                      className="border border-slate-200 dark:border-slate-700 rounded-md p-4"
                    >
                      <div className="flex items-center justify-between gap-3 mb-3">
                        <div>
                          <div className="font-medium text-slate-900 dark:text-white">
                            {group.label}
                          </div>
                          <div className="text-xs text-slate-500">
                            {selectedInGroup}/{names.length} selected
                          </div>
                        </div>
                        <ThemeCheckbox
                          checked={allSelected}
                          onChange={() => toggleModule(group.permissions)}
                          label="Select module"
                        />
                      </div>
                      <div className="grid md:grid-cols-2 gap-2">
                        {group.permissions.map((permission) => (
                          <label
                            key={permission.name}
                            className="flex items-start gap-2 text-sm text-slate-700 dark:text-slate-200"
                          >
                            <input
                              type="checkbox"
                              className="mt-1"
                              checked={form.permissions.includes(permission.name)}
                              onChange={() => togglePermission(permission.name)}
                            />
                            <span>
                              <span className="font-medium">{permission.label}</span>
                              {permission.is_sensitive && (
                                <span className="ml-2 text-[10px] uppercase tracking-wide text-danger-500">
                                  Sensitive
                                </span>
                              )}
                              <span className="block text-xs text-slate-400">{permission.name}</span>
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <Link to={ROUTES.ROLES} className="btn btn-outline-dark">
                  Cancel
                </Link>
                <button type="submit" className="btn btn-dark" disabled={submitting}>
                  {submitting ? 'Saving…' : isEdit ? 'Save role' : 'Create role'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </>
  )
}

import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import FormField, { fieldControlClass } from '../../components/ui/FormField'
import ImageDropzone from '../../components/ui/ImageDropzone'
import ThemeCheckbox from '../../components/ui/ThemeCheckbox'
import RoleMultiSelect from '../../components/users/RoleMultiSelect'
import userService from '../../services/userService'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'
import {
  getFieldErrors,
  getFormErrorMessage,
  validateUserForm,
} from '../../utils/userFormValidation'

const emptyForm = {
  name: '',
  username: '',
  email: '',
  password: '',
  password_confirmation: '',
  roles: ['editor'],
  is_active: true,
  avatar: null,
}

export default function UsersEditPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const [roleOptions, setRoleOptions] = useState([])
  const [effectivePermissions, setEffectivePermissions] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [avatarPreview, setAvatarPreview] = useState('')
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
        const [user, roles, permissionsPayload] = await Promise.all([
          userService.show(id),
          userService.roles(),
          userService.effectivePermissions(id).catch(() => ({ permissions: [] })),
        ])
        if (active) {
          const roleNames = Array.isArray(user.roles)
            ? user.roles.map((role) => (typeof role === 'string' ? role : role.name))
            : user.role
              ? [user.role]
              : ['editor']
          setRoleOptions(roles || [])
          setEffectivePermissions(permissionsPayload.permissions || user.permissions || [])
          setForm({
            name: user.name || '',
            username: user.username || '',
            email: user.email || '',
            password: '',
            password_confirmation: '',
            roles: roleNames,
            is_active: Boolean(user.is_active),
            avatar: null,
          })
          setAvatarPreview(user.avatar_url || '')
        }
      } catch (err) {
        if (active) {
          setError(getFormErrorMessage(err, 'Failed to load user.') || 'Failed to load user.')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    load()

    return () => {
      active = false
    }
  }, [id])

  const clearFieldError = (name) => {
    setFieldErrors((prev) => {
      if (!prev[name]) {
        return prev
      }
      const next = { ...prev }
      delete next[name]
      return next
    })
  }

  const handleChange = (event) => {
    const { name, value, type, checked, files } = event.target

    if (type === 'file') {
      const file = files?.[0] || null
      setForm((prev) => ({ ...prev, avatar: file }))
      setAvatarPreview(file ? URL.createObjectURL(file) : avatarPreview)
      clearFieldError('avatar')
      return
    }

    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
    clearFieldError(name)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')

    const clientErrors = validateUserForm(form, { requirePassword: false })
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      setSubmitting(false)
      return
    }

    setFieldErrors({})

    try {
      const payload = {
        name: form.name,
        username: form.username,
        email: form.email,
        roles: form.roles,
        role: form.roles[0],
        is_active: form.is_active,
      }

      if (form.password) {
        payload.password = form.password
        payload.password_confirmation = form.password_confirmation
      }

      if (form.avatar instanceof File) {
        payload.avatar = form.avatar
      }

      const response = await userService.update(id, payload)
      toast.fromResponse(response, { fallback: 'User updated successfully.' })
      navigate(ROUTES.USER_SHOW(id))
    } catch (err) {
      const apiFieldErrors = getFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) {
        setFieldErrors(apiFieldErrors)
      } else {
        toast.fromError(err, 'Failed to update user.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return <div className="text-slate-500">Loading user...</div>
  }

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Users', to: ROUTES.USERS },
          { label: 'Edit User' },
        ]}
      />

      <div className="card">
        <header className="card-header">
          <h4 className="card-title">Update User</h4>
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

              <FormField
                id="username"
                label="Username"
                error={fieldErrors.username}
                hint="Letters, numbers, dashes, and underscores only."
              >
                <input
                  id="username"
                  name="username"
                  className={fieldControlClass(fieldErrors.username)}
                  value={form.username}
                  onChange={handleChange}
                />
              </FormField>

              <FormField id="email" label="Email" error={fieldErrors.email}>
                <input
                  id="email"
                  type="email"
                  name="email"
                  className={fieldControlClass(fieldErrors.email)}
                  value={form.email}
                  onChange={handleChange}
                />
              </FormField>

              <div className="md:col-span-2">
                <RoleMultiSelect
                  options={roleOptions}
                  value={form.roles}
                  error={fieldErrors.roles || fieldErrors.role}
                  onChange={(roles) => {
                    setForm((prev) => ({ ...prev, roles }))
                    clearFieldError('roles')
                    clearFieldError('role')
                  }}
                />
              </div>

              <FormField id="password" label="New Password" error={fieldErrors.password}>
                <input
                  id="password"
                  type="password"
                  name="password"
                  className={fieldControlClass(fieldErrors.password)}
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Leave blank to keep current"
                />
              </FormField>

              <FormField
                id="password_confirmation"
                label="Confirm Password"
                error={fieldErrors.password_confirmation}
              >
                <input
                  id="password_confirmation"
                  type="password"
                  name="password_confirmation"
                  className={fieldControlClass(fieldErrors.password_confirmation)}
                  value={form.password_confirmation}
                  onChange={handleChange}
                />
              </FormField>
            </div>

            <FormField id="avatar" label="Profile Image" error={fieldErrors.avatar}>
              <ImageDropzone
                id="avatar"
                emptyTitle="Drag and drop a profile image"
                hint="PNG, JPEG, WebP, or GIF"
                previewUrl={avatarPreview || undefined}
                onFiles={(files) => {
                  const file = files[0] || null
                  setForm((prev) => ({ ...prev, avatar: file }))
                  setAvatarPreview(file ? URL.createObjectURL(file) : '')
                  clearFieldError('avatar')
                }}
                onClear={
                  form.avatar
                    ? () => {
                        setForm((prev) => ({ ...prev, avatar: null }))
                        setAvatarPreview((prev) => (prev?.startsWith('blob:') ? '' : prev))
                      }
                    : undefined
                }
              />
            </FormField>

            <ThemeCheckbox
              name="is_active"
              checked={form.is_active}
              onChange={handleChange}
              label="Active account"
              labelClassName="text-slate-600 dark:text-slate-300 text-sm"
            />

            {effectivePermissions.length > 0 && (
              <div className="border border-slate-200 dark:border-slate-700 rounded-md p-4">
                <h5 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
                  Effective permissions ({effectivePermissions.length})
                </h5>
                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                  {effectivePermissions.map((permission) => (
                    <span
                      key={permission}
                      className="text-xs px-2 py-1 rounded bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-200"
                    >
                      {permission}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <button type="submit" className="btn btn-dark btn-sm" disabled={submitting}>
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
              <Link to={ROUTES.USER_SHOW(id)} className="btn btn-outline-dark btn-sm">
                Cancel
              </Link>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}

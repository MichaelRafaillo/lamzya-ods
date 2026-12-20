import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Breadcrumb from '../../components/layout/Breadcrumb'
import FormField, { fieldControlClass } from '../../components/ui/FormField'
import ImageDropzone from '../../components/ui/ImageDropzone'
import ThemeCheckbox from '../../components/ui/ThemeCheckbox'
import RoleMultiSelect from '../../components/users/RoleMultiSelect'
import userService from '../../services/userService'
import { ROUTES } from '../../constants/routes'
import { useToast } from '../../contexts/ToastContext'
import {
  getFieldErrors,
  validateUserForm,
} from '../../utils/userFormValidation'

export default function UsersCreatePage() {
  const navigate = useNavigate()
  const toast = useToast()
  const [roleOptions, setRoleOptions] = useState([])
  const [form, setForm] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    password_confirmation: '',
    roles: ['editor'],
    is_active: true,
    avatar: null,
  })
  const [avatarPreview, setAvatarPreview] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    userService.roles().then((roles) => {
      if (active) setRoleOptions(roles || [])
    }).catch(() => {})
    return () => {
      active = false
    }
  }, [])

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
      setAvatarPreview(file ? URL.createObjectURL(file) : '')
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

    const clientErrors = validateUserForm(form, { requirePassword: true })
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      setSubmitting(false)
      return
    }

    setFieldErrors({})

    try {
      const payload = { ...form, role: form.roles[0] }
      if (!(payload.avatar instanceof File)) {
        delete payload.avatar
      }

      const response = await userService.create(payload)
      toast.fromResponse(response, { fallback: 'User created successfully.' })
      navigate(ROUTES.USER_SHOW(response.data.id))
    } catch (err) {
      const apiFieldErrors = getFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) {
        setFieldErrors(apiFieldErrors)
      } else {
        toast.fromError(err, 'Failed to create user.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Users', to: ROUTES.USERS },
          { label: 'Create User' },
        ]}
      />

      <div className="card">
        <header className="card-header">
          <h4 className="card-title">Create User</h4>
        </header>
        <div className="card-body p-6">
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

              <FormField id="password" label="Password" error={fieldErrors.password}>
                <input
                  id="password"
                  type="password"
                  name="password"
                  className={fieldControlClass(fieldErrors.password)}
                  value={form.password}
                  onChange={handleChange}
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
                  form.avatar || avatarPreview
                    ? () => {
                        setForm((prev) => ({ ...prev, avatar: null }))
                        setAvatarPreview('')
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

            <div className="flex gap-3">
              <button type="submit" className="btn btn-dark btn-sm" disabled={submitting}>
                {submitting ? 'Creating...' : 'Create User'}
              </button>
              <Link to={ROUTES.USERS} className="btn btn-outline-dark btn-sm">
                Cancel
              </Link>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import userService from '../../services/userService'
import { ROUTES } from '../../constants/routes'

export default function UsersShowPage() {
  const { id } = useParams()
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setError('')

      try {
        const data = await userService.show(id)
        if (active) {
          setUser(data)
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load user.')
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

  if (loading) {
    return <div className="text-slate-500">Loading user...</div>
  }

  if (error) {
    return (
      <Alert variant="danger" onClose={() => setError('')}>
        {error}
      </Alert>
    )
  }

  if (!user) {
    return null
  }

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Users', to: ROUTES.USERS },
          { label: user.name },
        ]}
      />

      <div className="space-y-5 profile-page">
        <div className="user-show-hero">
          <div className="user-show-hero-banner" />

          <div className="user-show-hero-content">
            <div className="user-show-identity">
              <div className="user-show-avatar">
                {user.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={user.name}
                    className="user-show-avatar-img"
                  />
                ) : (
                  <Icon icon="heroicons-outline:user" className="user-show-avatar-icon" />
                )}
              </div>
              <div className="user-show-meta">
                <div className="user-show-name">{user.name}</div>
                <div className="user-show-role">
                  {Array.isArray(user.roles) && user.roles.length > 0
                    ? user.roles.map((role) => role.label || role.name).join(', ')
                    : user.role_label}
                </div>
              </div>
            </div>

            <div className="user-show-actions">
              <Link
                to={ROUTES.USER_EDIT(user.id)}
                className="btn btn-dark btn-sm inline-flex items-center gap-2"
              >
                <Icon icon="heroicons:pencil-square" />
                Edit
              </Link>
              <Link to={ROUTES.USERS} className="btn btn-outline-dark btn-sm">
                Back
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-6">
          <div className="lg:col-span-6 col-span-12">
            <div className="card h-full">
              <header className="card-header">
                <h4 className="card-title">Info</h4>
              </header>
              <div className="card-body p-6">
                <ul className="list space-y-8">
                  <li className="flex space-x-3 rtl:space-x-reverse">
                    <div className="user-show-info-icon">
                      <Icon icon="heroicons:user" />
                    </div>
                    <div className="flex-1">
                      <div className="user-show-info-label">Username</div>
                      <div className="user-show-info-value">{user.username}</div>
                    </div>
                  </li>
                  <li className="flex space-x-3 rtl:space-x-reverse">
                    <div className="user-show-info-icon">
                      <Icon icon="heroicons:envelope" />
                    </div>
                    <div className="flex-1">
                      <div className="user-show-info-label">Email</div>
                      <div className="user-show-info-value">{user.email}</div>
                    </div>
                  </li>
                  <li className="flex space-x-3 rtl:space-x-reverse">
                    <div className="user-show-info-icon">
                      <Icon icon="heroicons:shield-check" />
                    </div>
                    <div className="flex-1">
                      <div className="user-show-info-label">Roles</div>
                      <div className="user-show-info-value">
                        {Array.isArray(user.roles) && user.roles.length > 0
                          ? user.roles.map((role) => role.label || role.name).join(', ')
                          : user.role_label}
                      </div>
                    </div>
                  </li>
                  <li className="flex space-x-3 rtl:space-x-reverse">
                    <div className="user-show-info-icon">
                      <Icon icon="heroicons:check-circle" />
                    </div>
                    <div className="flex-1">
                      <div className="user-show-info-label">Status</div>
                      <div className="user-show-info-value">
                        <span
                          className={`user-show-status ${
                            user.is_active ? 'is-active' : 'is-inactive'
                          }`}
                        >
                          {user.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

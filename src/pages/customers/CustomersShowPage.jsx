import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import StatusBadge from '../../components/ui/StatusBadge'
import { LoadingBlock } from '../../components/ui/Spinner'
import customerService from '../../services/customerService'
import { ROUTES } from '../../constants/routes'
import { canManageCustomers } from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'

function InfoRow({ icon, label, children }) {
  return (
    <li className="flex space-x-3 rtl:space-x-reverse">
      <div className="user-show-info-icon">
        <Icon icon={icon} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="user-show-info-label">{label}</div>
        <div className="user-show-info-value">{children}</div>
      </div>
    </li>
  )
}

export default function CustomersShowPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [customer, setCustomer] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setError('')

      try {
        const data = await customerService.show(id)
        if (active) setCustomer(data)
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load customer.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    load()

    return () => {
      active = false
    }
  }, [id])

  if (loading) {
    return (
      <>
        <Breadcrumb items={[{ label: 'Customers', to: ROUTES.CUSTOMERS }, { label: 'Customer' }]} />
        <div className="card">
          <LoadingBlock label="Loading customer..." />
        </div>
      </>
    )
  }

  if (error) {
    return (
      <>
        <Breadcrumb items={[{ label: 'Customers', to: ROUTES.CUSTOMERS }, { label: 'Customer' }]} />
        <Alert variant="danger" onClose={() => setError('')}>
          {error}
        </Alert>
      </>
    )
  }

  if (!customer) {
    return null
  }

  const addresses = customer.addresses || []

  return (
    <>
      <Breadcrumb
        items={[
          { label: 'Customers', to: ROUTES.CUSTOMERS },
          { label: customer.display_name },
        ]}
      />

      <div className="space-y-5 profile-page">
        <div className="user-show-hero">
          <div className="user-show-hero-banner" />

          <div className="user-show-hero-content">
            <div className="user-show-identity">
              <div className="user-show-avatar">
                {customer.image_url ? (
                  <img
                    src={customer.image_url}
                    alt={customer.display_name}
                    className="user-show-avatar-img"
                  />
                ) : (
                  <Icon icon="heroicons-outline:user" className="user-show-avatar-icon" />
                )}
              </div>
              <div className="user-show-meta">
                <div className="user-show-name">{customer.display_name}</div>
                <div className="user-show-role">
                  {customer.shopify_gid ? 'Linked to Shopify' : 'Local customer'}
                </div>
              </div>
            </div>

            <div className="user-show-actions">
              {canManageCustomers(user) && (
                <Link
                  to={ROUTES.CUSTOMER_EDIT(customer.id)}
                  className="btn btn-dark btn-sm inline-flex items-center gap-2"
                >
                  <Icon icon="heroicons:pencil-square" />
                  Edit
                </Link>
              )}
              <Link to={ROUTES.CUSTOMERS} className="btn btn-outline-dark btn-sm">
                Back
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-12 gap-6">
          <div className="lg:col-span-6 col-span-12">
            <div className="card h-full">
              <header className="card-header">
                <h4 className="card-title">Profile</h4>
              </header>
              <div className="card-body p-6">
                <ul className="list space-y-8">
                  <InfoRow icon="heroicons:envelope" label="Email">
                    {customer.email || '—'}
                  </InfoRow>
                  <InfoRow icon="heroicons:phone" label="Phone">
                    {customer.phone || '—'}
                  </InfoRow>
                  <InfoRow icon="heroicons:megaphone" label="Email Marketing">
                    <StatusBadge
                      type="email_marketing"
                      value={customer.email_marketing_state}
                      label={
                        customer.email_marketing_state_label || customer.email_marketing_state
                      }
                    />
                  </InfoRow>
                  <InfoRow icon="heroicons:tag" label="Tags">
                    {customer.tags?.length ? customer.tags.join(', ') : '—'}
                  </InfoRow>
                  <InfoRow icon="heroicons:link" label="Shopify GID">
                    {customer.shopify_gid || '—'}
                  </InfoRow>
                </ul>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 col-span-12">
            <div className="card h-full">
              <header className="card-header">
                <h4 className="card-title">Addresses</h4>
              </header>
              <div className="card-body p-6 space-y-4">
                {addresses.length === 0 && (
                  <div className="text-sm text-slate-500">No addresses on file.</div>
                )}

                {addresses.map((address) => (
                  <div
                    key={address.id}
                    className="rounded border border-slate-200 dark:border-slate-700 p-4"
                  >
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <div className="font-medium text-slate-900 dark:text-white">
                        {address.name || 'Address'}
                      </div>
                      {address.is_default && (
                        <span className="badge bg-success-500 text-white">
                          Default
                        </span>
                      )}
                    </div>
                    <div className="text-sm text-slate-600 dark:text-slate-300 space-y-1">
                      {address.company ? <div>{address.company}</div> : null}
                      {address.address1 ? <div>{address.address1}</div> : null}
                      {address.address2 ? <div>{address.address2}</div> : null}
                      <div>{address.formatted_area || '—'}</div>
                      {address.zip ? <div>{address.zip}</div> : null}
                      {address.territory_code || address.zone_code ? (
                        <div>
                          {[address.territory_code, address.zone_code].filter(Boolean).join(' / ')}
                        </div>
                      ) : null}
                      {address.phone_number ? <div>{address.phone_number}</div> : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

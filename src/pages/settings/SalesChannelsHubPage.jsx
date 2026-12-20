import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import { LoadingBlock } from '../../components/ui/Spinner'
import { ROUTES } from '../../constants/routes'
import salesChannelsService from '../../services/salesChannelsService'

const PROVIDER_META = {
  meta: {
    icon: 'logos:meta',
    fallbackIcon: 'heroicons-outline:globe-alt',
    color: '#1877F2',
    description:
      'Sell on Facebook and Instagram. Connect your catalog to run ads, tag products, and sync inventory.',
  },
  google: {
    icon: 'logos:google',
    fallbackIcon: 'heroicons-outline:magnifying-glass',
    color: '#4285F4',
    description:
      'List products on Google Shopping, run Performance Max campaigns and sync your catalog automatically.',
  },
  tiktok: {
    icon: 'simple-icons:tiktok',
    fallbackIcon: 'heroicons-outline:video-camera',
    color: '#010101',
    description:
      'Reach a new audience on TikTok Shop and TikTok Ads. Sync your catalog and promote with video ads.',
  },
}

function StatusBadge({ status, label }) {
  if (!status) return null
  const map = {
    connected: 'bg-success-100 text-success-600',
    active: 'bg-success-100 text-success-600',
    disconnected: 'bg-slate-100 text-slate-500',
    not_connected: 'bg-slate-100 text-slate-500',
    requires_configuration: 'bg-warning-100 text-warning-600',
    requires_attention: 'bg-warning-100 text-warning-600',
    auth_expired: 'bg-danger-100 text-danger-600',
    sync_failed: 'bg-danger-100 text-danger-600',
    connecting: 'bg-warning-100 text-warning-600',
    error: 'bg-danger-100 text-danger-600',
    pending: 'bg-warning-100 text-warning-600',
  }
  const cls = map[status] || 'bg-slate-100 text-slate-500'
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${cls}`}>
      {label || status.replaceAll('_', ' ')}
    </span>
  )
}

function formatDate(iso) {
  if (!iso) return null
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return iso
  }
}

function ChannelCard({ channel }) {
  const connection = channel.connection
  const meta = PROVIDER_META[channel.key] || {}
  const isConnected = connection?.status === 'connected'

  return (
    <div className="card">
      <div className="card-body p-6">
        <div className="flex items-start gap-4">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: `${meta.color}18` }}
          >
            <Icon
              icon={meta.icon || meta.fallbackIcon}
              className="text-2xl"
              style={{ color: meta.color }}
            />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h4 className="card-title mb-0">{channel.label || channel.key}</h4>
              {connection?.status ? (
                <StatusBadge status={connection.status} label={connection.status_label} />
              ) : null}
            </div>

            <p className="text-sm text-slate-500 dark:text-slate-400 mb-3">
              {channel.description || meta.description}
            </p>

            {isConnected && connection?.last_sync_at ? (
              <p className="text-xs text-slate-400 mb-3">
                Last sync:{' '}
                <span className="font-medium">{formatDate(connection.last_sync_at)}</span>
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex justify-end mt-4">
          <Link
            to={ROUTES.SALES_CHANNEL(channel.key)}
            className={`btn btn-sm ${isConnected ? 'btn-outline-dark' : 'btn-dark'} inline-flex items-center gap-1.5`}
          >
            {isConnected ? (
              <>
                <Icon icon="heroicons-outline:cog-6-tooth" className="text-base" />
                Manage
              </>
            ) : (
              <>
                <Icon icon="heroicons-outline:link" className="text-base" />
                Connect
              </>
            )}
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function SalesChannelsHubPage() {
  const [channels, setChannels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setError('')
      try {
        const data = await salesChannelsService.list()
        if (active) setChannels(Array.isArray(data) ? data : [])
      } catch (err) {
        if (active) setError(err.response?.data?.message || 'Failed to load sales channels.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [])

  return (
    <>
      <div className="users-page-toolbar">
        <Breadcrumb
          items={[{ label: 'Settings' }, { label: 'Sales channels' }]}
          className="users-page-breadcrumb"
        />
      </div>

      <p className="text-sm text-slate-500 mb-4">
        Connect your store to external platforms to sync your catalog and reach more customers.
      </p>

      {error ? (
        <Alert variant="danger" className="mb-4" onClose={() => setError('')}>
          {error}
        </Alert>
      ) : null}

      {loading ? (
        <LoadingBlock label="Loading sales channels…" />
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {channels.map((channel) => (
            <ChannelCard key={channel.key} channel={channel} />
          ))}
          {channels.length === 0 ? (
            <p className="text-sm text-slate-400 col-span-full">No sales channels available.</p>
          ) : null}
        </div>
      )}
    </>
  )
}

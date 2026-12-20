import { useCallback, useEffect, useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import FormField, { fieldControlClass } from '../../components/ui/FormField'
import ThemeCheckbox from '../../components/ui/ThemeCheckbox'
import Spinner, { LoadingBlock } from '../../components/ui/Spinner'
import { ROUTES } from '../../constants/routes'
import {
  canManageSalesChannelCredentials,
  canConnectSalesChannels,
  canDisconnectSalesChannels,
  canSyncSalesChannelProducts,
  canManageSalesChannelTracking,
  canViewSalesChannelDiagnostics,
} from '../../constants/roles'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import salesChannelsService from '../../services/salesChannelsService'

// ─── helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso) {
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

function SectionCard({ title, subtitle, children, action }) {
  return (
    <div className="card">
      <header className="card-header flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h4 className="card-title">{title}</h4>
          {subtitle ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-0 font-normal">
              {subtitle}
            </p>
          ) : null}
        </div>
        {action || null}
      </header>
      <div className="card-body p-6">{children}</div>
    </div>
  )
}

// ─── Credentials section ───────────────────────────────────────────────────────

function CredentialsSection({ providerKey, credentials, onSaved, canEdit }) {
  const isGoogle = providerKey === 'google'
  const isTikTok = providerKey === 'tiktok'
  const idLabel = isGoogle ? 'Client ID' : 'App ID'
  const secretLabel = isGoogle ? 'Client Secret' : 'App Secret'
  const toast = useToast()
  const [form, setForm] = useState({ app_id: '', app_secret: '' })
  const [submitting, setSubmitting] = useState(false)
  const [showSecret, setShowSecret] = useState(false)

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const payload = {}
      if (form.app_id.trim()) payload.app_id = form.app_id.trim()
      if (form.app_secret.trim()) payload.app_secret = form.app_secret.trim()
      const response = await salesChannelsService.saveCredentials(providerKey, payload)
      toast.fromResponse(response, { fallback: 'Credentials saved.' })
      setForm({ app_id: '', app_secret: '' })
      if (onSaved) onSaved()
    } catch (err) {
      toast.fromError(err, 'Failed to save credentials.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <SectionCard
      title={isGoogle ? 'Google OAuth credentials' : isTikTok ? 'TikTok app credentials' : 'App credentials'}
      subtitle={`${idLabel} and ${secretLabel} are stored encrypted. Leave a field blank to keep the saved value.`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField
          id="app_id"
          label={idLabel}
          hint={credentials?.has_app_id ? `Saved: ${credentials.app_id_masked || '•••'}` : 'Not configured'}
        >
          <input
            id="app_id"
            name="app_id"
            type="text"
            autoComplete="off"
            className={fieldControlClass()}
            value={form.app_id}
            onChange={handleChange}
            placeholder={credentials?.has_app_id ? `Paste new ${idLabel} to rotate…` : `Enter ${idLabel}`}
            disabled={!canEdit}
          />
        </FormField>

        <FormField
          id="app_secret"
          label={secretLabel}
          hint={
            credentials?.has_app_secret
              ? `Saved: ${credentials.app_secret_masked || '•••'}`
              : 'Not configured'
          }
        >
          <div className="relative flex items-center">
            <input
              id="app_secret"
              name="app_secret"
              type={showSecret ? 'text' : 'password'}
              autoComplete="off"
              className={`${fieldControlClass()} pr-10`}
              value={form.app_secret}
              onChange={handleChange}
              placeholder={
                credentials?.has_app_secret ? `Paste new ${secretLabel} to rotate…` : `Enter ${secretLabel}`
              }
              disabled={!canEdit}
            />
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              onClick={() => setShowSecret((v) => !v)}
              aria-label={showSecret ? 'Hide secret' : 'Show secret'}
            >
              <Icon
                icon={showSecret ? 'heroicons-outline:eye-off' : 'heroicons-outline:eye'}
                className="text-lg"
              />
            </button>
          </div>
        </FormField>

        {canEdit ? (
          <button
            type="submit"
            className="btn btn-dark btn-sm inline-flex items-center gap-1"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Spinner size="sm" label="Saving" />
                Saving…
              </>
            ) : (
              'Save credentials'
            )}
          </button>
        ) : (
          <Alert variant="warning">You do not have permission to edit credentials.</Alert>
        )}
      </form>
    </SectionCard>
  )
}

// ─── Connection / OAuth section ────────────────────────────────────────────────

function ConnectionSection({ providerKey, provider, connection, onReload, canConnect, canDisconnect }) {
  const toast = useToast()
  const [connecting, setConnecting] = useState(false)
  const [disconnecting, setDisconnecting] = useState(false)

  const isConnected = connection?.status === 'connected' || connection?.status === 'active'
  const isLive = Boolean(
    provider?.capabilities &&
      (Array.isArray(provider.capabilities)
        ? provider.capabilities.includes('oauth')
        : provider.capabilities.oauth),
  )

  const handleConnect = async () => {
    setConnecting(true)
    try {
      const result = await salesChannelsService.startOAuth(providerKey)
      const url = result?.oauth_url || result?.url
      if (url) {
        window.location.href = url
      } else {
        toast.danger('No OAuth URL returned from server.')
      }
    } catch (err) {
      toast.fromError(err, 'Failed to start OAuth flow.')
    } finally {
      setConnecting(false)
    }
  }

  const handleDisconnect = async () => {
    setDisconnecting(true)
    try {
      const response = await salesChannelsService.disconnect(providerKey)
      toast.fromResponse(response, { fallback: 'Channel disconnected.' })
      if (onReload) onReload()
    } catch (err) {
      toast.fromError(err, 'Failed to disconnect channel.')
    } finally {
      setDisconnecting(false)
    }
  }

  return (
    <SectionCard title="Connection" subtitle="OAuth access token and connection status.">
      <div className="space-y-4">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div>
            <dt className="text-slate-500">Status</dt>
            <dd className="font-medium capitalize">
              {connection?.status_label || connection?.status || 'Not connected'}
            </dd>
          </div>
          <div>
            <dt className="text-slate-500">Connected at</dt>
            <dd>{formatDate(connection?.connected_at)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Last sync</dt>
            <dd>{formatDate(connection?.last_sync_at)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Token expires</dt>
            <dd>{formatDate(connection?.token_expires_at)}</dd>
          </div>
        </dl>

        {!isLive ? (
          <Alert variant="warning">
            OAuth for <strong>{provider?.label}</strong> is not yet enabled. Configuration is
            required by the development team before this channel can be connected.
          </Alert>
        ) : null}

        <div className="flex flex-wrap gap-3 pt-2">
          {canConnect && !isConnected ? (
            <button
              type="button"
              className="btn btn-dark btn-sm inline-flex items-center gap-1.5"
              onClick={handleConnect}
              disabled={connecting || !isLive}
            >
              {connecting ? (
                <>
                  <Spinner size="sm" label="Connecting" />
                  Redirecting…
                </>
              ) : (
                <>
                  <Icon icon="heroicons-outline:link" className="text-base" />
                  Connect via OAuth
                </>
              )}
            </button>
          ) : null}

          {canDisconnect && isConnected ? (
            <button
              type="button"
              className="btn btn-outline-danger btn-sm inline-flex items-center gap-1.5"
              onClick={handleDisconnect}
              disabled={disconnecting}
            >
              {disconnecting ? (
                <>
                  <Spinner size="sm" label="Disconnecting" />
                  Disconnecting…
                </>
              ) : (
                <>
                  <Icon icon="heroicons-outline:link-slash" className="text-base" />
                  Disconnect
                </>
              )}
            </button>
          ) : null}
        </div>
      </div>
    </SectionCard>
  )
}

// ─── Assets section ────────────────────────────────────────────────────────────

const ASSET_TYPES = {
  meta: ['business', 'page', 'catalog', 'pixel', 'ad_account'],
  google: ['merchant_account'],
  tiktok: ['business', 'catalog', 'ad_account', 'pixel'],
}

function AssetsSection({ providerKey, canEdit }) {
  const assetTypes = ASSET_TYPES[providerKey] || ASSET_TYPES.meta
  const isGoogle = providerKey === 'google'
  const isTikTok = providerKey === 'tiktok'
  const assetsSubtitle = isGoogle
    ? 'Select the Merchant Center account used for Google Shopping and YouTube Shopping.'
    : isTikTok
      ? 'Select the Business Center, catalog, ad account, and Pixel to use.'
      : 'Select the Business, Page, Catalog and Pixel to use.'
  const assetsEmptyMessage = isGoogle
    ? 'No Merchant Center accounts found. Connect Google first, and make sure this user can access Merchant Center.'
    : isTikTok
      ? 'No assets found. Connect TikTok first, and make sure this advertiser can access Business Center catalogs and Pixels.'
      : 'No assets found. Connect your Meta account first, or check your Business Manager access.'
  const toast = useToast()
  const [assets, setAssets] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [selections, setSelections] = useState({})

  const loadAssets = useCallback(async () => {
    setLoading(true)
    try {
      const data = await salesChannelsService.getAssets(providerKey)
      const list = Array.isArray(data) ? data : []
      setAssets(list)
      const initial = {}
      list.forEach((asset) => {
        if (asset.is_selected) initial[asset.type] = asset.external_id
      })
      setSelections(initial)
    } catch {
      /* non-fatal */
    } finally {
      setLoading(false)
    }
  }, [providerKey])

  useEffect(() => {
    loadAssets()
  }, [loadAssets])

  const handleSave = async () => {
    setSubmitting(true)
    try {
      const response = await salesChannelsService.selectAssets(providerKey, selections)
      toast.fromResponse(response, { fallback: 'Assets saved.' })
      await loadAssets()
    } catch (err) {
      toast.fromError(err, 'Failed to save assets.')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <LoadingBlock label="Loading assets…" />

  if (assets.length === 0) {
    return (
      <SectionCard
        title="Assets"
        subtitle={assetsSubtitle}
      >
        <Alert variant="info">
          {assetsEmptyMessage}
        </Alert>
      </SectionCard>
    )
  }

  return (
    <SectionCard
      title="Assets"
      subtitle={assetsSubtitle}
    >
      <div className="space-y-4">
        {assetTypes.map((type) => {
          const opts = assets.filter((a) => a.type === type)
          if (opts.length === 0) return null
          return (
            <FormField key={type} id={`asset_${type}`} label={type.replace(/_/g, ' ')}>
              <select
                id={`asset_${type}`}
                className={fieldControlClass()}
                value={selections[type] || ''}
                onChange={(e) =>
                  setSelections((prev) => ({ ...prev, [type]: e.target.value }))
                }
                disabled={!canEdit}
              >
                <option value="">— None —</option>
                {opts.map((opt) => (
                  <option key={opt.external_id} value={opt.external_id}>
                    {opt.name} ({opt.external_id})
                  </option>
                ))}
              </select>
            </FormField>
          )
        })}

        {canEdit ? (
          <button
            type="button"
            className="btn btn-dark btn-sm inline-flex items-center gap-1"
            onClick={handleSave}
            disabled={submitting}
          >
            {submitting ? (
              <>
                <Spinner size="sm" label="Saving" />
                Saving…
              </>
            ) : (
              'Save asset selection'
            )}
          </button>
        ) : null}
      </div>
    </SectionCard>
  )
}

// ─── Catalog sync section ──────────────────────────────────────────────────────

function CatalogSyncSection({ providerKey, canSync }) {
  const toast = useToast()
  const [syncing, setSyncing] = useState(false)
  const [runs, setRuns] = useState([])
  const [loading, setLoading] = useState(true)

  const loadRuns = useCallback(async () => {
    setLoading(true)
    try {
      const data = await salesChannelsService.getSyncRuns(providerKey)
      setRuns(Array.isArray(data) ? data : [])
    } catch {
      /* non-fatal */
    } finally {
      setLoading(false)
    }
  }, [providerKey])

  useEffect(() => {
    loadRuns()
  }, [loadRuns])

  const handleSync = async () => {
    setSyncing(true)
    try {
      const response = await salesChannelsService.syncCatalog(providerKey)
      toast.fromResponse(response, { fallback: 'Catalog sync started.' })
      await loadRuns()
    } catch (err) {
      toast.fromError(err, 'Failed to start catalog sync.')
    } finally {
      setSyncing(false)
    }
  }

  const statusClass = (s) => {
    if (s === 'success' || s === 'completed') return 'text-success-600'
    if (s === 'failed' || s === 'error') return 'text-danger-600'
    return 'text-warning-600'
  }

  return (
    <SectionCard
      title="Catalog sync"
      subtitle="Push your product catalog to this channel."
      action={
        canSync ? (
          <button
            type="button"
            className="btn btn-dark btn-sm inline-flex items-center gap-1.5"
            onClick={handleSync}
            disabled={syncing}
          >
            {syncing ? (
              <>
                <Spinner size="sm" label="Syncing" />
                Syncing…
              </>
            ) : (
              <>
                <Icon icon="heroicons-outline:arrow-path" className="text-base" />
                Sync now
              </>
            )}
          </button>
        ) : null
      }
    >
      {loading ? (
        <LoadingBlock label="Loading sync runs…" />
      ) : runs.length === 0 ? (
        <p className="text-sm text-slate-400">No sync runs yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="table-auto w-full text-sm">
            <thead>
              <tr className="text-left text-slate-500 border-b border-slate-100 dark:border-slate-700">
                <th className="pb-2 font-medium">Started</th>
                <th className="pb-2 font-medium">Finished</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 font-medium">Items</th>
              </tr>
            </thead>
            <tbody>
              {runs.slice(0, 20).map((run) => (
                <tr
                  key={run.id}
                  className="border-b border-slate-50 dark:border-slate-700/50 last:border-0"
                >
                  <td className="py-2">{formatDate(run.started_at)}</td>
                  <td className="py-2">{formatDate(run.finished_at)}</td>
                  <td className={`py-2 font-medium ${statusClass(run.status)}`}>{run.status}</td>
                  <td className="py-2">{run.items_synced ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </SectionCard>
  )
}

// ─── Tracking section ──────────────────────────────────────────────────────────

function TrackingSection({ providerKey, canEdit }) {
  const isGoogle = providerKey === 'google'
  const isTikTok = providerKey === 'tiktok'
  const toast = useToast()
  const [tracking, setTracking] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [testing, setTesting] = useState(false)

  useEffect(() => {
    let active = true
    salesChannelsService
      .getTracking(providerKey)
      .then((data) => {
        if (active) setTracking(data || {})
      })
      .catch(() => {
        if (active) setTracking({})
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [providerKey])

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setTracking((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }))
  }

  const handleSave = async () => {
    setSubmitting(true)
    try {
      const payload = { ...tracking }
      if (!payload.api_secret) delete payload.api_secret
      const response = await salesChannelsService.saveTracking(providerKey, payload)
      toast.fromResponse(response, { fallback: 'Tracking settings saved.' })
    } catch (err) {
      toast.fromError(err, 'Failed to save tracking settings.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleTestEvent = async () => {
    setTesting(true)
    try {
      const response = await salesChannelsService.testEvent(providerKey)
      toast.fromResponse(response, { fallback: 'Test event sent.' })
    } catch (err) {
      toast.fromError(err, 'Failed to send test event.')
    } finally {
      setTesting(false)
    }
  }

  if (loading) return <LoadingBlock label="Loading tracking…" />

  return (
    <SectionCard
      title="Tracking"
      subtitle={
        isGoogle
          ? 'Configure the Google tag and Measurement Protocol for Shopping and YouTube traffic.'
          : isTikTok
            ? 'Configure the TikTok Pixel and Events API for this channel.'
            : 'Configure pixel and Conversions API (CAPI) for this channel.'
      }
    >
      <div className="space-y-4">
        <FormField
          id="pixel_id"
          label={isGoogle ? 'Measurement ID' : isTikTok ? 'Pixel code' : 'Pixel ID'}
          hint={
            isGoogle
              ? 'Use a GA4 ID such as G-XXXXXXXX.'
              : isTikTok
                ? 'Use the Pixel code from TikTok Events Manager.'
                : 'Leave blank if not applicable.'
          }
        >
          <input
            id="pixel_id"
            name="pixel_id"
            type="text"
            className={fieldControlClass()}
            value={tracking?.pixel_id || ''}
            onChange={handleChange}
            disabled={!canEdit}
          />
        </FormField>

        {isGoogle ? (
          <FormField
            id="api_secret"
            label="Measurement Protocol API secret"
            hint={
              tracking?.has_api_secret
                ? 'Saved. Leave blank to keep the current secret.'
                : 'Required for server-side Google events.'
            }
          >
            <input
              id="api_secret"
              name="api_secret"
              type="password"
              autoComplete="off"
              className={fieldControlClass()}
              value={tracking?.api_secret || ''}
              onChange={handleChange}
              disabled={!canEdit}
            />
          </FormField>
        ) : null}

        <div className="space-y-3">
          <ThemeCheckbox
            id="pixel_enabled"
            name="pixel_enabled"
            checked={Boolean(tracking?.pixel_enabled)}
            onChange={handleChange}
            label={isGoogle ? 'Enable Google tag' : isTikTok ? 'Enable TikTok Pixel' : 'Enable Pixel'}
            disabled={!canEdit}
          />
          <ThemeCheckbox
            id="capi_enabled"
            name="capi_enabled"
            checked={Boolean(tracking?.capi_enabled)}
            onChange={handleChange}
            label={isGoogle || isTikTok ? 'Enable server events' : 'Enable Conversions API (CAPI)'}
            disabled={!canEdit}
          />
          <ThemeCheckbox
            id="respect_consent"
            name="respect_consent"
            checked={Boolean(tracking?.respect_consent)}
            onChange={handleChange}
            label="Respect cookie consent"
            disabled={!canEdit}
          />
        </div>

        {tracking?.event_toggles && Object.keys(tracking.event_toggles).length > 0 ? (
          <div>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Event toggles
            </p>
            <div className="space-y-2">
              {Object.entries(tracking.event_toggles).map(([event, enabled]) => (
                <ThemeCheckbox
                  key={event}
                  id={`event_${event}`}
                  name={`event_toggle_${event}`}
                  checked={Boolean(enabled)}
                  onChange={(e) => {
                    setTracking((prev) => ({
                      ...prev,
                      event_toggles: { ...prev.event_toggles, [event]: e.target.checked },
                    }))
                  }}
                  label={event}
                  disabled={!canEdit}
                />
              ))}
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap gap-3 pt-2">
          {canEdit ? (
            <button
              type="button"
              className="btn btn-dark btn-sm inline-flex items-center gap-1"
              onClick={handleSave}
              disabled={submitting || testing}
            >
              {submitting ? (
                <>
                  <Spinner size="sm" label="Saving" />
                  Saving…
                </>
              ) : (
                'Save tracking'
              )}
            </button>
          ) : null}

          <button
            type="button"
            className="btn btn-outline-dark btn-sm inline-flex items-center gap-1.5"
            onClick={handleTestEvent}
            disabled={testing || submitting}
          >
            {testing ? (
              <>
                <Spinner size="sm" label="Testing" />
                Sending…
              </>
            ) : (
              <>
                <Icon icon="heroicons-outline:paper-airplane" className="text-base" />
                Send test event
              </>
            )}
          </button>
        </div>
      </div>
    </SectionCard>
  )
}

// ─── Diagnostics section ───────────────────────────────────────────────────────

function DiagnosticsSection({ providerKey }) {
  const [diagnostics, setDiagnostics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    salesChannelsService
      .getDiagnostics(providerKey)
      .then((data) => {
        if (active) setDiagnostics(data)
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || 'Failed to load diagnostics.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [providerKey])

  return (
    <SectionCard
      title="Diagnostics"
      subtitle="Health checks and configuration status for this channel."
    >
      {loading ? (
        <LoadingBlock label="Loading diagnostics…" />
      ) : error ? (
        <Alert variant="danger">{error}</Alert>
      ) : diagnostics ? (
        <pre className="text-xs bg-slate-50 dark:bg-slate-900 rounded p-4 overflow-auto max-h-96 font-mono whitespace-pre-wrap">
          {JSON.stringify(diagnostics, null, 2)}
        </pre>
      ) : (
        <p className="text-sm text-slate-400">No diagnostics data available.</p>
      )}
    </SectionCard>
  )
}

// ─── Capability matrix (for coming-soon channels) ─────────────────────────────

function CapabilityMatrix({ capabilities }) {
  const entries = Array.isArray(capabilities)
    ? capabilities.map((cap) => [cap, true])
    : Object.entries(capabilities || {})

  if (!entries.length) return null

  return (
    <SectionCard title="Capabilities" subtitle="Features supported by this channel.">
      <ul className="space-y-2">
        {entries.map(([cap, enabled]) => (
          <li key={cap} className="flex items-center gap-2 text-sm">
            <Icon
              icon={
                enabled === true || enabled === 'implemented'
                  ? 'heroicons-outline:check-circle'
                  : 'heroicons-outline:clock'
              }
              className={
                enabled === true || enabled === 'implemented'
                  ? 'text-success-500 shrink-0'
                  : 'text-slate-400 shrink-0'
              }
            />
            <span className="capitalize">{String(cap).replace(/_/g, ' ')}</span>
            {enabled !== true && enabled !== false ? (
              <span className="text-xs text-slate-400">({String(enabled)})</span>
            ) : null}
          </li>
        ))}
      </ul>
    </SectionCard>
  )
}

// ─── Main page ─────────────────────────────────────────────────────────────────

export default function SalesChannelDetailPage() {
  const { providerKey } = useParams()
  const [searchParams] = useSearchParams()
  const toast = useToast()
  const { user } = useAuth()

  const [channel, setChannel] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadChannel = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await salesChannelsService.show(providerKey)
      setChannel(data)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load sales channel.')
    } finally {
      setLoading(false)
    }
  }, [providerKey])

  useEffect(() => {
    loadChannel()
  }, [loadChannel])

  // Handle OAuth callback redirect params
  useEffect(() => {
    const status = searchParams.get('status')
    const message = searchParams.get('message')
    if (status === 'success') {
      toast.success(message || 'Channel connected successfully.')
    } else if (status === 'error') {
      toast.danger(message || 'OAuth connection failed.')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (loading) {
    return (
      <>
        <Breadcrumb
          items={[
            { label: 'Settings' },
            { label: 'Sales channels', to: ROUTES.SALES_CHANNELS },
            { label: providerKey },
          ]}
        />
        <LoadingBlock label="Loading channel…" />
      </>
    )
  }

  if (error) {
    return (
      <>
        <Breadcrumb
          items={[
            { label: 'Settings' },
            { label: 'Sales channels', to: ROUTES.SALES_CHANNELS },
            { label: providerKey },
          ]}
        />
        <Alert variant="danger">{error}</Alert>
      </>
    )
  }

  const { provider, connection, credentials, health } = channel || {}
  const isLiveChannel = providerKey === 'meta' || providerKey === 'google' || providerKey === 'tiktok'
  const capabilities = provider?.capabilities || {}

  return (
    <>
      <div className="users-page-toolbar">
        <Breadcrumb
          items={[
            { label: 'Settings' },
            { label: 'Sales channels', to: ROUTES.SALES_CHANNELS },
            { label: provider?.label || providerKey },
          ]}
          className="users-page-breadcrumb"
        />
      </div>

      {!isLiveChannel ? (
        <Alert variant="info" className="mb-5">
          <strong>{provider?.label || providerKey}</strong> integration is coming soon. You can
          save credentials now, but live OAuth connection is not yet available.
        </Alert>
      ) : null}

      {health && (health.issues?.length > 0 || health.warnings?.length > 0) ? (
        <Alert variant="warning" className="mb-5">
          {health.issues?.map((issue, i) => (
            <div key={i}>{issue}</div>
          ))}
          {health.warnings?.map((w, i) => (
            <div key={i}>{w}</div>
          ))}
        </Alert>
      ) : null}

      <div className="space-y-5">
        {/* Credentials */}
        <CredentialsSection
          providerKey={providerKey}
          credentials={credentials}
          onSaved={loadChannel}
          canEdit={canManageSalesChannelCredentials(user)}
        />

        {/* Connection / OAuth */}
        <ConnectionSection
          providerKey={providerKey}
          provider={provider}
          connection={connection}
          onReload={loadChannel}
          canConnect={canConnectSalesChannels(user)}
          canDisconnect={canDisconnectSalesChannels(user)}
        />

        {isLiveChannel ? (
          <>
            <AssetsSection
              providerKey={providerKey}
              canEdit={canManageSalesChannelCredentials(user)}
            />

            <CatalogSyncSection
              providerKey={providerKey}
              canSync={canSyncSalesChannelProducts(user)}
            />

            <TrackingSection
              providerKey={providerKey}
              canEdit={canManageSalesChannelTracking(user)}
            />

            {canViewSalesChannelDiagnostics(user) ? (
              <DiagnosticsSection providerKey={providerKey} />
            ) : null}
          </>
        ) : (
          <CapabilityMatrix capabilities={capabilities} />
        )}
      </div>
    </>
  )
}

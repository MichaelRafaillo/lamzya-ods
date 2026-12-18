import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import FormField, { fieldControlClass } from '../../components/ui/FormField'
import ThemeCheckbox from '../../components/ui/ThemeCheckbox'
import Spinner, { LoadingBlock } from '../../components/ui/Spinner'
import { AI_ASSISTANT } from '../../constants/aiAssistant'
import { canManageAiSettings } from '../../constants/roles'
import { ROUTES } from '../../constants/routes'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import aiSettingsService from '../../services/aiSettingsService'
import { getFieldErrors, getFormErrorMessage } from '../../utils/userFormValidation'

const MODEL_OPTIONS = [
  { value: 'gpt-4o-mini', label: 'gpt-4o-mini — fast & cost-efficient' },
  { value: 'gpt-4o', label: 'gpt-4o — stronger reasoning' },
  { value: 'gpt-4.1-mini', label: 'gpt-4.1-mini' },
  { value: 'gpt-4.1', label: 'gpt-4.1' },
]

/** Compact display — caps length if an older long mask is still in the response. */
function displayMaskedKey(masked) {
  if (!masked || typeof masked !== 'string') return '************'
  const normalized = masked.replace(/[•*]+/g, (run) => '*'.repeat(Math.min(run.length, 12)))
  if (normalized.length <= 24) return normalized
  const prefix = normalized.startsWith('sk-') ? 'sk-' : normalized.slice(0, 3)
  return `${prefix}${'*'.repeat(12)}${normalized.slice(-4)}`
}

export default function AiSettingsPage() {
  const { user } = useAuth()
  const toast = useToast()

  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState(null)
  const [serverErrors, setServerErrors] = useState({})
  const [hasApiKey, setHasApiKey] = useState(false)
  const [maskedKey, setMaskedKey] = useState(null)
  const [hasAdminApiKey, setHasAdminApiKey] = useState(false)
  const [maskedAdminKey, setMaskedAdminKey] = useState(null)
  const [adminKeyFromEnv, setAdminKeyFromEnv] = useState(false)
  const [showKey, setShowKey] = useState(false)
  const [showAdminKey, setShowAdminKey] = useState(false)
  const [form, setForm] = useState({
    api_key: '',
    admin_api_key: '',
    model: 'gpt-4o-mini',
    is_enabled: false,
    system_prompt: '',
  })

  useEffect(() => {
    if (!canManageAiSettings(user)) return undefined

    let active = true

    async function load() {
      setLoading(true)
      setLoadError('')

      try {
        const settings = await aiSettingsService.show()
        if (!active) return

        setHasApiKey(Boolean(settings.has_api_key))
        setMaskedKey(settings.api_key_masked || null)
        setHasAdminApiKey(Boolean(settings.has_admin_api_key))
        setMaskedAdminKey(settings.admin_api_key_masked || null)
        setAdminKeyFromEnv(Boolean(settings.admin_api_key_from_env))
        setForm({
          api_key: '',
          admin_api_key: '',
          model: settings.model || 'gpt-4o-mini',
          is_enabled: Boolean(settings.is_enabled),
          system_prompt: settings.system_prompt || '',
        })
      } catch (err) {
        if (active) {
          setLoadError(
            getFormErrorMessage(err, 'Failed to load AI settings.') ||
              'Failed to load AI settings.',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    load()

    return () => {
      active = false
    }
  }, [user])

  if (!canManageAiSettings(user)) {
    return <Navigate to={ROUTES.DASHBOARD} replace />
  }

  const errorFor = (name) => serverErrors[name]
  const isReady = form.is_enabled && hasApiKey

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
    setTestResult(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setServerErrors({})
    setTestResult(null)

    try {
      const payload = {
        model: form.model.trim(),
        is_enabled: form.is_enabled,
        system_prompt: form.system_prompt,
      }

      if (form.api_key.trim() !== '') {
        payload.api_key = form.api_key.trim()
      }

      if (form.admin_api_key.trim() !== '') {
        payload.admin_api_key = form.admin_api_key.trim()
      }

      const response = await aiSettingsService.update(payload)
      const settings = response.data
      setHasApiKey(Boolean(settings.has_api_key))
      setMaskedKey(settings.api_key_masked || null)
      setHasAdminApiKey(Boolean(settings.has_admin_api_key))
      setMaskedAdminKey(settings.admin_api_key_masked || null)
      setAdminKeyFromEnv(Boolean(settings.admin_api_key_from_env))
      setForm((prev) => ({
        ...prev,
        api_key: '',
        admin_api_key: '',
        model: settings.model || prev.model,
        is_enabled: Boolean(settings.is_enabled),
        system_prompt: settings.system_prompt || '',
      }))
      setShowKey(false)
      setShowAdminKey(false)
      toast.fromResponse(response, { fallback: 'AI settings saved.' })
    } catch (err) {
      const apiFieldErrors = getFieldErrors(err)
      if (Object.keys(apiFieldErrors).length > 0) {
        setServerErrors(apiFieldErrors)
      } else {
        toast.fromError(err, 'Failed to save AI settings.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleTest = async () => {
    setTesting(true)
    setTestResult(null)

    try {
      const response = await aiSettingsService.test()
      setTestResult({
        ok: true,
        message: response.message || 'OpenAI connection succeeded.',
        model: response.data?.model,
      })
      toast.fromResponse(response, { fallback: 'OpenAI connection succeeded.' })
    } catch (err) {
      setTestResult({
        ok: false,
        message: getFormErrorMessage(err, 'OpenAI connection failed.') || 'OpenAI connection failed.',
      })
      toast.fromError(err, 'OpenAI connection failed.')
    } finally {
      setTesting(false)
    }
  }

  if (loading) {
    return <LoadingBlock label="Loading AI settings..." />
  }

  return (
    <div className="ai-settings-page">
      <Breadcrumb
        items={[
          { label: 'Settings' },
          { label: 'AI / OpenAI' },
        ]}
      />

      <div className="ai-settings-layout">
        <div className="card ai-settings-main">
          <header className="ai-settings-header">
            <div className="ai-settings-header-copy">
              <h4 className="card-title mb-1">OpenAI credentials</h4>
              <p className="ai-settings-subtitle">
                Keys are encrypted at rest and never returned in full to the browser.
              </p>
            </div>
            <div className="ai-settings-header-actions">
              <Link
                to={ROUTES.AI_USAGE}
                className="btn btn-outline-dark btn-sm inline-flex items-center gap-1"
              >
                <Icon icon="heroicons-outline:chart-bar" className="text-base" />
                Usage
              </Link>
              <Link
                to={ROUTES.AI_AUDIT_LOGS}
                className="btn btn-outline-dark btn-sm inline-flex items-center gap-1"
              >
                <Icon icon="heroicons-outline:clipboard-document-list" className="text-base" />
                Audit logs
              </Link>
              <Link
                to={ROUTES.ASSISTANT}
                className="btn btn-outline-dark btn-sm inline-flex items-center gap-1"
              >
                <Icon icon="heroicons-outline:bolt" className="text-base" />
                Open {AI_ASSISTANT.name}
              </Link>
              {!loadError ? (
                <button
                  type="submit"
                  form="ai-settings-form"
                  className="btn btn-dark btn-sm inline-flex items-center gap-1"
                  disabled={submitting || testing}
                >
                  {submitting ? (
                    <>
                      <Spinner size="sm" label="Saving" />
                      Saving
                    </>
                  ) : (
                    'Save'
                  )}
                </button>
              ) : null}
            </div>
          </header>

          <div className="card-body ai-settings-body">
            {loadError ? <Alert variant="danger">{loadError}</Alert> : null}

            {!loadError ? (
              <form id="ai-settings-form" onSubmit={handleSubmit} className="ai-settings-form">
                <div className="ai-settings-enable">
                  <ThemeCheckbox
                    id="is_enabled"
                    name="is_enabled"
                    checked={form.is_enabled}
                    onChange={handleChange}
                    label={`Enable ${AI_ASSISTANT.name} for staff`}
                  />
                  <p className="ai-settings-enable-hint">
                    When disabled, staff can open {AI_ASSISTANT.name} but cannot send messages.
                  </p>
                </div>

                <FormField
                  id="api_key"
                  label="API key"
                  error={errorFor('api_key')}
                  hint={
                    hasApiKey
                      ? 'Leave blank to keep the saved key, or paste a new key to rotate it.'
                      : 'Paste your OpenAI secret key (starts with sk-).'
                  }
                >
                  {hasApiKey ? (
                    <div className="ai-settings-key-meta" aria-label="Saved API key status">
                      <span className="ai-settings-key-label">Saved key</span>
                      <code className="ai-settings-key-chip">{displayMaskedKey(maskedKey)}</code>
                    </div>
                  ) : null}
                  <div className="ai-settings-key-input">
                    <input
                      id="api_key"
                      name="api_key"
                      type={showKey ? 'text' : 'password'}
                      autoComplete="off"
                      spellCheck={false}
                      className={`${fieldControlClass(errorFor('api_key'))} ai-settings-key-field`}
                      value={form.api_key}
                      onChange={handleChange}
                      placeholder={hasApiKey ? 'Paste new key to rotate…' : 'sk-...'}
                    />
                    <button
                      type="button"
                      className="ai-settings-key-toggle"
                      onClick={() => setShowKey((value) => !value)}
                      aria-label={showKey ? 'Hide API key' : 'Show API key'}
                    >
                      <Icon
                        icon={showKey ? 'heroicons-outline:eye-off' : 'heroicons-outline:eye'}
                        className="text-lg"
                      />
                    </button>
                  </div>
                </FormField>

                <FormField
                  id="admin_api_key"
                  label="Admin API key (org usage)"
                  error={errorFor('admin_api_key')}
                  hint={
                    adminKeyFromEnv
                      ? 'Using OPENAI_ADMIN_API_KEY from the server environment. Leave blank unless rotating the DB copy.'
                      : hasAdminApiKey
                        ? 'Leave blank to keep the saved Admin key, or paste a new one to rotate.'
                        : 'Required to sync OpenAI’s org Usage/Costs on the Zyra usage page. Create under OpenAI → Organization → Admin keys.'
                  }
                >
                  {hasAdminApiKey ? (
                    <div className="ai-settings-key-meta" aria-label="Saved Admin API key status">
                      <span className="ai-settings-key-label">
                        {adminKeyFromEnv ? 'Env key' : 'Saved admin key'}
                      </span>
                      <code className="ai-settings-key-chip">{displayMaskedKey(maskedAdminKey)}</code>
                    </div>
                  ) : null}
                  <div className="ai-settings-key-input">
                    <input
                      id="admin_api_key"
                      name="admin_api_key"
                      type={showAdminKey ? 'text' : 'password'}
                      autoComplete="off"
                      spellCheck={false}
                      className={`${fieldControlClass(errorFor('admin_api_key'))} ai-settings-key-field`}
                      value={form.admin_api_key}
                      onChange={handleChange}
                      placeholder={hasAdminApiKey ? 'Paste new admin key to rotate…' : 'sk-admin-...'}
                      disabled={adminKeyFromEnv}
                    />
                    <button
                      type="button"
                      className="ai-settings-key-toggle"
                      onClick={() => setShowAdminKey((value) => !value)}
                      aria-label={showAdminKey ? 'Hide Admin API key' : 'Show Admin API key'}
                      disabled={adminKeyFromEnv}
                    >
                      <Icon
                        icon={showAdminKey ? 'heroicons-outline:eye-off' : 'heroicons-outline:eye'}
                        className="text-lg"
                      />
                    </button>
                  </div>
                </FormField>

                <FormField id="model" label="Default model" error={errorFor('model')}>
                  <select
                    id="model"
                    name="model"
                    className={fieldControlClass(errorFor('model'))}
                    value={form.model}
                    onChange={handleChange}
                  >
                    {MODEL_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                    {!MODEL_OPTIONS.some((option) => option.value === form.model) && form.model ? (
                      <option value={form.model}>{form.model}</option>
                    ) : null}
                  </select>
                </FormField>

                <FormField
                  id="system_prompt"
                  label="System prompt"
                  error={errorFor('system_prompt')}
                  hint="Sent with every chat. Keep it short and specific to Lamzya ops."
                >
                  <textarea
                    id="system_prompt"
                    name="system_prompt"
                    rows={10}
                    className={`${fieldControlClass(errorFor('system_prompt'))} ai-settings-prompt`}
                    value={form.system_prompt}
                    onChange={handleChange}
                  />
                </FormField>

                {testResult ? (
                  <Alert variant={testResult.ok ? 'success' : 'danger'}>
                    {testResult.message}
                    {testResult.ok && testResult.model ? ` (model: ${testResult.model})` : ''}
                  </Alert>
                ) : null}

                <div className="ai-settings-actions">
                  <button type="submit" className="btn btn-dark" disabled={submitting || testing}>
                    {submitting ? (
                      <span className="inline-flex items-center gap-2">
                        <Spinner size="sm" label="Saving" />
                        Saving...
                      </span>
                    ) : (
                      'Save settings'
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-dark"
                    disabled={submitting || testing || !hasApiKey}
                    onClick={handleTest}
                  >
                    {testing ? (
                      <span className="inline-flex items-center gap-2">
                        <Spinner size="sm" label="Testing" />
                        Testing...
                      </span>
                    ) : (
                      'Test connection'
                    )}
                  </button>
                </div>
              </form>
            ) : null}
          </div>
        </div>

        <aside className="ai-settings-aside">
          <div className="card">
            <div className="card-body ai-settings-aside-body">
              <h4 className="card-title mb-0">Status</h4>
              <dl className="ai-settings-status-list">
                <div className="ai-settings-status-row">
                  <dt>{AI_ASSISTANT.name}</dt>
                  <dd>
                    <span
                      className={`ai-settings-pill ${
                        isReady ? 'is-ready' : 'is-waiting'
                      }`}
                    >
                      <span className="ai-settings-pill-dot" />
                      {isReady ? 'Ready' : 'Not ready'}
                    </span>
                  </dd>
                </div>
                <div className="ai-settings-status-row">
                  <dt>Enabled</dt>
                  <dd>{form.is_enabled ? 'Yes' : 'No'}</dd>
                </div>
                <div className="ai-settings-status-row">
                  <dt>API key</dt>
                  <dd>{hasApiKey ? 'Configured' : 'Missing'}</dd>
                </div>
                <div className="ai-settings-status-row">
                  <dt>Admin key</dt>
                  <dd>{hasAdminApiKey ? (adminKeyFromEnv ? 'Env' : 'Configured') : 'Missing'}</dd>
                </div>
                <div className="ai-settings-status-row">
                  <dt>Model</dt>
                  <dd className="ai-settings-status-model" title={form.model}>
                    {form.model}
                  </dd>
                </div>
              </dl>
            </div>
          </div>

          <div className="card">
            <div className="card-body ai-settings-aside-body">
              <h4 className="card-title mb-0">Security notes</h4>
              <ul className="ai-settings-notes">
                <li>Only administrators can view or change these settings.</li>
                <li>The full secret key is never exposed in API responses.</li>
                <li>Staff chat calls OpenAI only through the Laravel API.</li>
              </ul>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

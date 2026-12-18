import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import ReactApexChart from 'react-apexcharts'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import DateRangePickerField from '../../components/ui/DateRangePickerField'
import ErrorBoundary from '../../components/ui/ErrorBoundary'
import Spinner, { LoadingBlock } from '../../components/ui/Spinner'
import TableEmptyState from '../../components/ui/TableEmptyState'
import { canManageAiSettings } from '../../constants/roles'
import { ROUTES } from '../../constants/routes'
import { useAuth } from '../../contexts/AuthContext'
import aiUsageService from '../../services/aiUsageService'

const Chart = ReactApexChart?.default ?? ReactApexChart

const CHART_COLORS = {
  tokens: '#4669fa',
  messages: '#0ea5e9',
  muted: '#94a3b8',
  grid: '#e2e8f0',
}

function toIsoDate(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatRangeLabel(start, end) {
  if (!start || !end) return '—'
  const fmt = (iso) => {
    const [year, month, day] = iso.split('-').map(Number)
    return new Date(year, month - 1, day).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  }
  if (start === end) return fmt(start)
  return `${fmt(start)} – ${fmt(end)}`
}

function formatTokens(value) {
  const n = Number(value) || 0
  return n.toLocaleString()
}

function formatUsd(value) {
  const n = Number(value) || 0
  if (n === 0) return '$0.00'
  if (n < 0.01) return `$${n.toFixed(4)}`
  return `$${n.toFixed(2)}`
}

function MetricRow({ label, value, hint }) {
  return (
    <div className="ai-usage-stat">
      <div className="ai-usage-stat-copy">
        <span className="ai-usage-stat-label">{label}</span>
        {hint ? <span className="ai-usage-stat-hint">{hint}</span> : null}
      </div>
      <div className="ai-usage-stat-value">{value}</div>
    </div>
  )
}

export default function AiUsagePage() {
  const { user } = useAuth()
  const today = useMemo(() => toIsoDate(), [])
  const defaultStart = useMemo(() => {
    const d = new Date()
    d.setDate(d.getDate() - 29)
    return toIsoDate(d)
  }, [])

  const [startDate, setStartDate] = useState(defaultStart)
  const [endDate, setEndDate] = useState(today)
  const [payload, setPayload] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const handleRangeChange = useCallback(({ startDate: nextStart, endDate: nextEnd }) => {
    setStartDate(nextStart)
    setEndDate(nextEnd)
  }, [])

  useEffect(() => {
    if (!canManageAiSettings(user)) return undefined

    let active = true

    async function load() {
      setLoading(true)
      setError('')
      try {
        const response = await aiUsageService.overview({ startDate, endDate })
        if (active) setPayload(response)
      } catch (err) {
        if (active) {
          setPayload(null)
          setError(err.response?.data?.message || 'Failed to load Zyra usage.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [startDate, endDate, user])

  const summary = payload?.data?.summary
  const daily = payload?.data?.daily || []
  const byUser = payload?.data?.by_user || []
  const byModel = payload?.data?.by_model || []
  const platform = payload?.data?.platform
  const platformSummary = platform?.summary
  const meta = payload?.meta

  const chartOptions = useMemo(
    () => ({
      chart: {
        toolbar: { show: false },
        animations: { enabled: false },
        fontFamily: 'inherit',
        parentHeightOffset: 0,
      },
      stroke: { curve: 'smooth', width: [0, 2.5] },
      plotOptions: {
        bar: { columnWidth: daily.length > 20 ? '70%' : '45%', borderRadius: 3 },
      },
      colors: [CHART_COLORS.messages, CHART_COLORS.tokens],
      dataLabels: { enabled: false },
      xaxis: {
        categories: daily.map((row) => row.date),
        tickAmount: Math.min(8, Math.max(4, daily.length)),
        labels: {
          rotate: daily.length > 12 ? -40 : 0,
          hideOverlappingLabels: true,
          formatter: (value) => {
            if (!value) return ''
            const [, month, day] = String(value).split('-')
            return `${Number(month)}/${Number(day)}`
          },
          style: { colors: CHART_COLORS.muted, fontSize: '11px' },
        },
        axisBorder: { show: false },
        axisTicks: { show: false },
      },
      yaxis: [
        {
          labels: {
            style: { colors: CHART_COLORS.muted, fontSize: '11px' },
            formatter: (v) => Math.round(Number(v) || 0),
          },
        },
        {
          opposite: true,
          labels: {
            style: { colors: CHART_COLORS.muted, fontSize: '11px' },
            formatter: (v) => {
              const n = Number(v) || 0
              if (n >= 1000) return `${Math.round(n / 100) / 10}k`
              return String(Math.round(n))
            },
          },
        },
      ],
      grid: {
        borderColor: CHART_COLORS.grid,
        strokeDashArray: 3,
        padding: { left: 8, right: 8 },
      },
      legend: {
        position: 'top',
        horizontalAlign: 'left',
        fontSize: '12px',
        markers: { width: 8, height: 8, radius: 8 },
        itemMargin: { horizontal: 10 },
      },
      tooltip: {
        shared: true,
        intersect: false,
        y: {
          formatter: (val, opts) => {
            const n = Number(val) || 0
            return opts.seriesIndex === 0 ? `${n} messages` : `${formatTokens(n)} tokens`
          },
        },
      },
    }),
    [daily],
  )

  const chartSeries = useMemo(
    () => [
      { name: 'Messages', type: 'column', data: daily.map((row) => Number(row.messages) || 0) },
      { name: 'Tokens', type: 'line', data: daily.map((row) => Number(row.total_tokens) || 0) },
    ],
    [daily],
  )

  if (!canManageAiSettings(user)) {
    return <Navigate to={ROUTES.DASHBOARD} replace />
  }

  return (
    <div className="ai-usage-page">
      <header className="ai-usage-header">
        <div className="ai-usage-header-copy">
          <Breadcrumb
            items={[
              { label: 'Settings' },
              { label: 'AI / OpenAI', to: ROUTES.AI_SETTINGS },
              { label: 'Usage' },
            ]}
            className="users-page-breadcrumb"
          />
          <h1 className="ai-usage-title">
            <Icon icon="heroicons-outline:chart-bar" className="ai-usage-title-icon" />
            Zyra usage
          </h1>
          <p className="ai-usage-subtitle">
            {formatRangeLabel(startDate, endDate)}
            {meta?.timezone ? ` · ${meta.timezone}` : ''}
          </p>
        </div>

        <div className="ai-usage-header-actions">
          <div className="ai-usage-date">
            <DateRangePickerField startDate={startDate} endDate={endDate} onChange={handleRangeChange} />
          </div>
          <Link to={ROUTES.AI_AUDIT_LOGS} className="btn btn-outline-dark btn-sm ai-usage-action">
            <Icon icon="heroicons-outline:clipboard-document-list" />
            Audit
          </Link>
          <Link to={ROUTES.AI_SETTINGS} className="btn btn-outline-dark btn-sm ai-usage-action">
            <Icon icon="heroicons-outline:cog" />
            Settings
          </Link>
        </div>
      </header>

      {error ? (
        <Alert variant="danger" className="mb-4" onClose={() => setError('')}>
          {error}
        </Alert>
      ) : null}

      {loading && !payload ? (
        <LoadingBlock label="Loading Zyra usage…" />
      ) : (
        <>
          <div className="ai-usage-compare">
            <article className="ai-usage-panel">
              <div className="ai-usage-panel-head">
                <div>
                  <h2 className="ai-usage-panel-title">OpenAI platform</h2>
                  <p className="ai-usage-panel-desc">Org-wide Usage + Costs</p>
                </div>
                {platform?.available ? (
                  <span className="ai-usage-badge is-live">Live</span>
                ) : (
                  <span className="ai-usage-badge is-off">Not connected</span>
                )}
              </div>

              {platform?.available ? (
                <div className="ai-usage-stats">
                  <MetricRow
                    label="Requests"
                    value={formatTokens(platformSummary?.requests)}
                    hint={`${formatTokens(platformSummary?.completions_requests)} chat · ${formatTokens(platformSummary?.moderation_requests)} moderation`}
                  />
                  <MetricRow
                    label="Tokens"
                    value={formatTokens(platformSummary?.total_tokens)}
                    hint={`${formatTokens(platformSummary?.input_tokens)} in · ${formatTokens(platformSummary?.output_tokens)} out`}
                  />
                  <MetricRow
                    label="Spend"
                    value={formatUsd(platformSummary?.spend_usd)}
                    hint="OpenAI Costs API"
                  />
                </div>
              ) : (
                <div className="ai-usage-connect">
                  <p>
                    {platform?.message ||
                      'Add an OpenAI Admin API key to sync org-wide usage from OpenAI.'}
                  </p>
                  <Link to={ROUTES.AI_SETTINGS} className="btn btn-dark btn-sm ai-usage-action">
                    <Icon icon="heroicons-outline:key" />
                    Add admin key
                  </Link>
                </div>
              )}
            </article>

            <article className="ai-usage-panel">
              <div className="ai-usage-panel-head">
                <div>
                  <h2 className="ai-usage-panel-title">Zyra (Lamzya)</h2>
                  <p className="ai-usage-panel-desc">Staff chats recorded in this app</p>
                </div>
                {loading ? <Spinner size="sm" label="Refreshing" /> : null}
              </div>

              <div className="ai-usage-stats">
                <MetricRow
                  label="Chat turns"
                  value={formatTokens(summary?.messages)}
                  hint={
                    Number(summary?.conversations) > 0
                      ? `${formatTokens(summary?.conversations)} conversations`
                      : 'Assistant replies with usage'
                  }
                />
                <MetricRow
                  label="Tokens"
                  value={formatTokens(summary?.total_tokens)}
                  hint={`${formatTokens(summary?.prompt_tokens)} in · ${formatTokens(summary?.completion_tokens)} out`}
                />
                <MetricRow
                  label="Est. cost"
                  value={formatUsd(summary?.estimated_cost_usd)}
                  hint={`${formatTokens(summary?.unique_users)} active staff`}
                />
              </div>
            </article>
          </div>

          <div className="ai-usage-grid">
            <div className="card ai-usage-card">
              <div className="card-body ai-usage-card-body">
                <div className="ai-usage-card-head">
                  <h3 className="ai-usage-card-title">Daily volume</h3>
                  <span className="ai-usage-card-meta">Zyra chat turns</span>
                </div>
                {daily.every((row) => !row.messages && !row.total_tokens) ? (
                  <p className="ai-usage-empty-copy">No Zyra usage in this range yet.</p>
                ) : (
                  <div className="ai-usage-chart">
                    <ErrorBoundary
                      fallback={<p className="ai-usage-empty-copy">Chart unavailable.</p>}
                    >
                      <Chart type="line" height={260} options={chartOptions} series={chartSeries} />
                    </ErrorBoundary>
                  </div>
                )}
              </div>
            </div>

            <div className="card ai-usage-card">
              <div className="card-body ai-usage-card-body">
                <div className="ai-usage-card-head">
                  <h3 className="ai-usage-card-title">By model</h3>
                  <span className="ai-usage-card-meta">Zyra</span>
                </div>
                <div className="ai-usage-table-wrap">
                  <table className="ai-usage-table">
                    <thead>
                      <tr>
                        <th>Model</th>
                        <th className="is-num">Turns</th>
                        <th className="is-num">Tokens</th>
                        <th className="is-num">Est.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {!byModel.length ? (
                        <TableEmptyState colSpan={4} title="No model usage yet" />
                      ) : (
                        byModel.map((row) => (
                          <tr key={row.model}>
                            <td className="is-strong">{row.model}</td>
                            <td className="is-num">{formatTokens(row.messages)}</td>
                            <td className="is-num">{formatTokens(row.total_tokens)}</td>
                            <td className="is-num">{formatUsd(row.estimated_cost_usd)}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          <div className="card ai-usage-card ai-usage-card-wide">
            <div className="card-body ai-usage-card-body">
              <div className="ai-usage-card-head">
                <h3 className="ai-usage-card-title">By staff user</h3>
                <span className="ai-usage-card-meta">Top 25 by tokens</span>
              </div>
              <div className="ai-usage-table-wrap">
                <table className="ai-usage-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th className="is-num">Turns</th>
                      <th className="is-num">Prompt</th>
                      <th className="is-num">Completion</th>
                      <th className="is-num">Total</th>
                      <th className="is-num">Est. cost</th>
                    </tr>
                  </thead>
                  <tbody>
                    {!byUser.length ? (
                      <TableEmptyState colSpan={6} title="No staff usage yet" />
                    ) : (
                      byUser.map((row) => (
                        <tr key={row.user_id ?? row.name}>
                          <td>
                            <div className="ai-usage-user">
                              <span className="ai-usage-user-name">{row.name}</span>
                              <span className="ai-usage-user-meta">
                                {row.email || row.username || '—'}
                              </span>
                            </div>
                          </td>
                          <td className="is-num">{formatTokens(row.messages)}</td>
                          <td className="is-num">{formatTokens(row.prompt_tokens)}</td>
                          <td className="is-num">{formatTokens(row.completion_tokens)}</td>
                          <td className="is-num is-strong">{formatTokens(row.total_tokens)}</td>
                          <td className="is-num">{formatUsd(row.estimated_cost_usd)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {meta?.pricing_note ? (
                <p className="ai-usage-footnote">{meta.pricing_note}</p>
              ) : null}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

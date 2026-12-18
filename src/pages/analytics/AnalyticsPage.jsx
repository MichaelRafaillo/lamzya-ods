import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ReactApexChart from 'react-apexcharts'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import DateRangePickerField from '../../components/ui/DateRangePickerField'
import ErrorBoundary from '../../components/ui/ErrorBoundary'
import { LoadingBlock } from '../../components/ui/Spinner'
import { ROUTES } from '../../constants/routes'
import analyticsService from '../../services/analyticsService'
import { formatOrderMoney } from '../../utils/orderUi'

const Chart = ReactApexChart?.default ?? ReactApexChart

const CHART_COLORS = {
  primary: '#4669fa',
  slate: '#0f172a',
  muted: '#94a3b8',
  cyan: '#06b6d4',
  success: '#22c55e',
  violet: '#8b5cf6',
  amber: '#f59e0b',
  rose: '#f43f5e',
}

function toIsoDate(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function shortDayLabel(iso) {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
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

function formatChange(change) {
  if (change === null || change === undefined || Number.isNaN(Number(change))) return null
  const sign = change > 0 ? '+' : ''
  return `${sign}${Number(change).toFixed(1)}%`
}

function useIsDark() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'))

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setDark(document.documentElement.classList.contains('dark'))
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  return dark
}

function MetricCard({ label, value, change, sparkline = [], to, rangeQuery = '' }) {
  const numericChange = change === null || change === undefined ? null : Number(change)
  const changePositive = numericChange !== null && numericChange > 0
  const changeNegative = numericChange !== null && numericChange < 0
  const changeLabel = formatChange(numericChange)
  const sparkColor = changePositive
    ? CHART_COLORS.success
    : changeNegative
      ? CHART_COLORS.rose
      : CHART_COLORS.primary

  const sparkOptions = {
    chart: { sparkline: { enabled: true }, animations: { enabled: false } },
    stroke: { curve: 'smooth', width: 2.25 },
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.35,
        opacityTo: 0.02,
        stops: [0, 100],
      },
    },
    colors: [sparkColor],
    tooltip: { enabled: false },
  }

  const sparkData = sparkline.map((n) => Number(n) || 0)
  const hasSpark = sparkData.length > 1

  const body = (
    <>
      <div className="analytics-metric-top">
        <div className="analytics-metric-label">{label}</div>
        {to ? (
          <span className="analytics-metric-link-hint" aria-hidden="true">
            <Icon icon="heroicons-outline:arrow-narrow-right" />
          </span>
        ) : null}
      </div>

      <div className="analytics-metric-main">
        <div className="analytics-metric-value">{value}</div>
        {hasSpark ? (
          <div className="analytics-metric-spark">
            <ErrorBoundary fallback={null}>
              <Chart
                type="area"
                height={44}
                width={108}
                options={sparkOptions}
                series={[{ data: sparkData }]}
              />
            </ErrorBoundary>
          </div>
        ) : null}
      </div>

      <div className="analytics-metric-foot">
        {changeLabel ? (
          <span
            className={`analytics-metric-badge ${
              changePositive ? 'is-up' : changeNegative ? 'is-down' : 'is-flat'
            }`}
          >
            <Icon
              icon={
                changePositive
                  ? 'heroicons-outline:trending-up'
                  : changeNegative
                    ? 'heroicons-outline:trending-down'
                    : 'heroicons-outline:minus'
              }
              className="analytics-metric-badge-icon"
            />
            {changeLabel}
          </span>
        ) : (
          <span className="analytics-metric-badge is-flat">
            <Icon icon="heroicons-outline:minus" className="analytics-metric-badge-icon" />
            No change
          </span>
        )}
        <span className="analytics-metric-period">vs previous period</span>
      </div>
    </>
  )

  if (to) {
    return (
      <Link to={`${to}${rangeQuery}`} className="analytics-metric-card is-clickable">
        {body}
      </Link>
    )
  }

  return <div className="analytics-metric-card">{body}</div>
}

export default function AnalyticsPage() {
  const isDark = useIsDark()
  const today = useMemo(() => toIsoDate(), [])
  const defaultStart = useMemo(() => {
    const d = new Date()
    d.setDate(d.getDate() - 29)
    return toIsoDate(d)
  }, [])

  const [startDate, setStartDate] = useState(defaultStart)
  const [endDate, setEndDate] = useState(today)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const handleRangeChange = useCallback(({ startDate: nextStart, endDate: nextEnd }) => {
    setStartDate(nextStart)
    setEndDate(nextEnd)
  }, [])

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setError('')
      try {
        const response = await analyticsService.overview({ startDate, endDate })
        if (active) setData(response)
      } catch (err) {
        if (active) {
          setData(null)
          setError(err.response?.data?.message || 'Failed to load analytics.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [startDate, endDate])

  const kpis = data?.kpis || {}
  const salesTrend = data?.total_sales_over_time || []
  const sessionsTrend = data?.sessions_over_time || []
  const breakdown = data?.total_sales_breakdown || []
  const byProduct = data?.sales_by_product || []
  const byDevice = data?.sessions_by_device || []
  const rangeQuery = `?start_date=${startDate}&end_date=${endDate}`
  const deviceSessionsTotal = byDevice.reduce((sum, row) => sum + Number(row.sessions || 0), 0)

  const axisColor = isDark ? '#94a3b8' : '#64748b'
  const gridColor = isDark ? '#334155' : '#e2e8f0'
  const labelColor = isDark ? '#e2e8f0' : '#0f172a'

  const salesChartOptions = {
    chart: { toolbar: { show: false }, fontFamily: 'inherit', background: 'transparent' },
    theme: { mode: isDark ? 'dark' : 'light' },
    stroke: { curve: 'smooth', width: 3 },
    dataLabels: { enabled: false },
    grid: { borderColor: gridColor, strokeDashArray: 4 },
    xaxis: {
      categories: salesTrend.map((row) => shortDayLabel(row.date)),
      labels: { style: { colors: axisColor } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      labels: {
        style: { colors: axisColor },
        formatter: (value) => Number(value || 0).toLocaleString(),
      },
      min: 0,
      forceNiceScale: true,
    },
    colors: [CHART_COLORS.primary],
    tooltip: {
      theme: isDark ? 'dark' : 'light',
      y: { formatter: (value) => formatOrderMoney(value) },
    },
  }

  const sessionsChartOptions = {
    ...salesChartOptions,
    colors: [CHART_COLORS.cyan],
    xaxis: {
      ...salesChartOptions.xaxis,
      categories: sessionsTrend.map((row) => shortDayLabel(row.date)),
    },
    tooltip: {
      theme: isDark ? 'dark' : 'light',
      y: { formatter: (value) => `${Number(value || 0).toLocaleString()} sessions` },
    },
  }

  const productPieOptions = {
    chart: { fontFamily: 'inherit', background: 'transparent' },
    theme: { mode: isDark ? 'dark' : 'light' },
    labels: byProduct.map((row) => row.title),
    legend: { position: 'bottom', labels: { colors: labelColor } },
    dataLabels: { enabled: false },
    stroke: { width: 0 },
    colors: [
      CHART_COLORS.primary,
      CHART_COLORS.cyan,
      CHART_COLORS.violet,
      CHART_COLORS.amber,
      CHART_COLORS.success,
      CHART_COLORS.rose,
      CHART_COLORS.slate,
      CHART_COLORS.muted,
    ],
    tooltip: {
      theme: isDark ? 'dark' : 'light',
      y: { formatter: (value) => formatOrderMoney(value) },
    },
  }

  const devicePieOptions = {
    chart: { fontFamily: 'inherit', background: 'transparent' },
    theme: { mode: isDark ? 'dark' : 'light' },
    labels: byDevice.map((row) => row.label),
    legend: { position: 'bottom', labels: { colors: labelColor } },
    dataLabels: { enabled: false },
    stroke: { width: 0 },
    colors: [CHART_COLORS.cyan, CHART_COLORS.violet, CHART_COLORS.primary, CHART_COLORS.muted],
    plotOptions: {
      pie: {
        donut: {
          size: '68%',
          labels: {
            show: true,
            name: { show: false },
            value: {
              show: true,
              fontSize: '22px',
              fontWeight: 600,
              color: labelColor,
              formatter: (value) => Number(value || 0).toLocaleString(),
            },
            total: {
              show: true,
              label: '',
              fontSize: '22px',
              fontWeight: 600,
              color: labelColor,
              formatter: () => {
                const total = deviceSessionsTotal
                if (total >= 1000) return `${(total / 1000).toFixed(total >= 10000 ? 0 : 1)}K`
                return total.toLocaleString()
              },
            },
          },
        },
      },
    },
    tooltip: {
      theme: isDark ? 'dark' : 'light',
      y: {
        formatter: (value) => `${Number(value || 0).toLocaleString()} sessions`,
      },
    },
  }

  return (
    <>
      <div className="users-page-toolbar">
        <Breadcrumb items={[{ label: 'Analytics' }]} className="users-page-breadcrumb" />
        <div className="users-page-toolbar-actions">
          <DateRangePickerField startDate={startDate} endDate={endDate} onChange={handleRangeChange} />
        </div>
      </div>

      <p className="text-sm text-slate-500 mb-4">
        Storefront performance for {formatRangeLabel(startDate, endDate)}
        {data?.compare_start_date
          ? ` · compared with ${formatRangeLabel(data.compare_start_date, data.compare_end_date)}`
          : ''}
      </p>

      {error ? (
        <Alert variant="danger" className="mb-4" onClose={() => setError('')}>
          {error}
        </Alert>
      ) : null}

      {loading && !data ? (
        <LoadingBlock label="Loading analytics…" />
      ) : (
        <div className="space-y-5">
          <div className="analytics-metric-grid">
            <MetricCard
              label="Sessions"
              value={Number(kpis.sessions?.value || 0).toLocaleString()}
              change={kpis.sessions?.change_percent}
              sparkline={kpis.sessions?.sparkline || []}
              to={ROUTES.ANALYTICS_REPORT('sessions-over-time')}
              rangeQuery={rangeQuery}
            />
            <MetricCard
              label="Conversion rate"
              value={`${Number(kpis.conversion_rate?.value || 0).toFixed(2)}%`}
              change={kpis.conversion_rate?.change_percent}
              sparkline={kpis.conversion_rate?.sparkline || []}
              to={ROUTES.ANALYTICS_REPORT('conversion-over-time')}
              rangeQuery={rangeQuery}
            />
            <MetricCard
              label="Total sales"
              value={formatOrderMoney(kpis.total_sales?.value || 0)}
              change={kpis.total_sales?.change_percent}
              sparkline={kpis.total_sales?.sparkline || []}
              to={ROUTES.ANALYTICS_REPORT('total-sales-over-time')}
              rangeQuery={rangeQuery}
            />
            <MetricCard
              label="Average order value"
              value={formatOrderMoney(kpis.average_order_value?.value || 0)}
              change={kpis.average_order_value?.change_percent}
              sparkline={kpis.average_order_value?.sparkline || []}
              to={ROUTES.ANALYTICS_REPORT('average-order-value-over-time')}
              rangeQuery={rangeQuery}
            />
            <MetricCard
              label="Orders"
              value={Number(kpis.orders_count?.value || 0).toLocaleString()}
              change={kpis.orders_count?.change_percent}
              sparkline={kpis.orders_count?.sparkline || []}
              to={ROUTES.ANALYTICS_REPORT('orders-over-time')}
              rangeQuery={rangeQuery}
            />
            <MetricCard
              label="Gross sales"
              value={formatOrderMoney(kpis.gross_sales?.value || 0)}
              change={kpis.gross_sales?.change_percent}
              sparkline={kpis.gross_sales?.sparkline || []}
              to={ROUTES.ANALYTICS_REPORT('total-sales-over-time')}
              rangeQuery={rangeQuery}
            />
          </div>

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)]">
            <Link
              to={`${ROUTES.ANALYTICS_REPORT('total-sales-over-time')}${rangeQuery}`}
              className="card analytics-chart-link"
            >
              <header className="card-header">
                <h4 className="card-title">Total sales over time</h4>
                <p className="text-sm text-slate-500 mt-1 mb-0">
                  {formatOrderMoney(kpis.total_sales?.value || 0)}
                </p>
              </header>
              <div className="card-body p-5">
                <ErrorBoundary fallback={<p className="text-slate-500">Chart unavailable.</p>}>
                  <Chart
                    type="line"
                    height={320}
                    options={salesChartOptions}
                    series={[
                      {
                        name: 'Total sales',
                        data: salesTrend.map((row) => Number(row.total || 0)),
                      },
                    ]}
                  />
                </ErrorBoundary>
              </div>
            </Link>

            <div className="card">
              <header className="card-header">
                <h4 className="card-title">Total sales breakdown</h4>
              </header>
              <div className="card-body p-0">
                <ul className="analytics-breakdown">
                  {breakdown.map((row) => (
                    <li key={row.key} className={row.emphasis ? 'is-emphasis' : ''}>
                      <span>{row.label}</span>
                      <span>{formatOrderMoney(row.value)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <Link
              to={`${ROUTES.ANALYTICS_REPORT('sessions-over-time')}${rangeQuery}`}
              className="card analytics-chart-link"
            >
              <header className="card-header">
                <h4 className="card-title">Sessions over time</h4>
              </header>
              <div className="card-body p-5">
                <ErrorBoundary fallback={<p className="text-slate-500">Chart unavailable.</p>}>
                  <Chart
                    type="area"
                    height={280}
                    options={sessionsChartOptions}
                    series={[
                      {
                        name: 'Sessions',
                        data: sessionsTrend.map((row) => Number(row.sessions || 0)),
                      },
                    ]}
                  />
                </ErrorBoundary>
              </div>
            </Link>

            <Link
              to={`${ROUTES.ANALYTICS_REPORT('sessions-by-device-type')}${rangeQuery}`}
              className="card analytics-chart-link"
              title="Sessions in your online store, broken down by the user's device type"
            >
              <header className="card-header flex items-center justify-between gap-3">
                <h4 className="card-title mb-0">Sessions by device type</h4>
                <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                  <Icon icon="heroicons-outline:device-phone-mobile" />
                  Devices
                </span>
              </header>
              <div className="card-body p-5">
                {deviceSessionsTotal === 0 ? (
                  <p className="text-sm text-slate-500">No sessions in this period.</p>
                ) : (
                  <ErrorBoundary fallback={<p className="text-slate-500">Chart unavailable.</p>}>
                    <Chart
                      type="donut"
                      height={280}
                      options={devicePieOptions}
                      series={byDevice.map((row) => Number(row.sessions || 0))}
                    />
                  </ErrorBoundary>
                )}
              </div>
            </Link>
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <div className="card">
              <header className="card-header flex items-center justify-between gap-3">
                <h4 className="card-title mb-0">Sales by product</h4>
                <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                  <Icon icon="heroicons-outline:cube" />
                  Top sellers
                </span>
              </header>
              <div className="card-body p-5">
                {byProduct.length === 0 ? (
                  <p className="text-sm text-slate-500">No product sales in this period.</p>
                ) : (
                  <ErrorBoundary fallback={<p className="text-slate-500">Chart unavailable.</p>}>
                    <Chart
                      type="donut"
                      height={280}
                      options={productPieOptions}
                      series={byProduct.map((row) => Number(row.revenue || 0))}
                    />
                  </ErrorBoundary>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

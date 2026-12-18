import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import ReactApexChart from 'react-apexcharts'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import DateRangePickerField from '../../components/ui/DateRangePickerField'
import ErrorBoundary from '../../components/ui/ErrorBoundary'
import { LoadingBlock } from '../../components/ui/Spinner'
import ThemeCheckbox from '../../components/ui/ThemeCheckbox'
import { ROUTES } from '../../constants/routes'
import analyticsService from '../../services/analyticsService'
import { formatOrderMoney } from '../../utils/orderUi'

const Chart = ReactApexChart?.default ?? ReactApexChart

const CHART_COLORS = ['#4669fa', '#06b6d4', '#8b5cf6', '#f59e0b', '#22c55e']

function toIsoDate(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDayLabel(iso, { includeYear = false } = {}) {
  if (!iso || typeof iso !== 'string') return '—'
  const [year, month, day] = iso.split('-').map(Number)
  if (!year || !month || !day) return iso
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(includeYear ? { year: 'numeric' } : {}),
  })
}

function formatRangeLabel(start, end) {
  if (!start || !end) return '—'
  if (start === end) return formatDayLabel(start, { includeYear: true })
  return `${formatDayLabel(start, { includeYear: true })} – ${formatDayLabel(end, { includeYear: true })}`
}

function formatMetricValue(value, format) {
  if (format === 'money') return formatOrderMoney(value || 0)
  if (format === 'percent') return `${Number(value || 0).toFixed(2)}%`
  return Number(value || 0).toLocaleString()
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

export default function ReportDetailPage() {
  const { reportKey } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const isDark = useIsDark()

  const today = useMemo(() => toIsoDate(), [])
  const defaultStart = useMemo(() => {
    const d = new Date()
    d.setDate(d.getDate() - 29)
    return toIsoDate(d)
  }, [])

  const startDate = searchParams.get('start_date') || defaultStart
  const endDate = searchParams.get('end_date') || today
  const metricsParam = searchParams.get('metrics')
  const isDeviceReport = reportKey === 'sessions-by-device-type'
  const visualization = (() => {
    const viz = searchParams.get('viz')
    if (viz === 'table') return 'table'
    if (viz === 'donut' || (isDeviceReport && viz !== 'line')) return 'donut'
    return 'line'
  })()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedMetrics, setSelectedMetrics] = useState([])
  const [controlsOpen, setControlsOpen] = useState(true)

  const updateParams = useCallback(
    (patch) => {
      const next = new URLSearchParams(searchParams)
      Object.entries(patch).forEach(([key, value]) => {
        if (value === null || value === undefined || value === '') next.delete(key)
        else next.set(key, String(value))
      })
      setSearchParams(next, { replace: true })
    },
    [searchParams, setSearchParams],
  )

  const handleRangeChange = useCallback(
    ({ startDate: nextStart, endDate: nextEnd }) => {
      updateParams({ start_date: nextStart, end_date: nextEnd })
    },
    [updateParams],
  )

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setError('')
      try {
        const metrics = metricsParam
          ? metricsParam.split(',').map((m) => m.trim()).filter(Boolean)
          : undefined
        const response = await analyticsService.report(reportKey, {
          startDate,
          endDate,
          metrics,
        })
        if (!active) return
        setData(response)
        setSelectedMetrics(response.metrics || [])
      } catch (err) {
        if (!active) return
        setData(null)
        setError(err.response?.data?.message || 'Failed to load report.')
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [reportKey, startDate, endDate, metricsParam])

  const metricMeta = useMemo(() => {
    const map = {}
    ;(data?.available_metrics || []).forEach((metric) => {
      map[metric.key] = metric
    })
    return map
  }, [data])

  const headlineKey = data?.headline_metric || selectedMetrics[0]
  const headlineFormat = metricMeta[headlineKey]?.format || 'number'
  const headlineValue = data?.totals?.[headlineKey]

  const toggleMetric = (key) => {
    const next = selectedMetrics.includes(key)
      ? selectedMetrics.filter((item) => item !== key)
      : [...selectedMetrics, key]

    if (next.length === 0) return

    setSelectedMetrics(next)
    updateParams({ metrics: next.join(',') })
  }

  const axisColor = isDark ? '#94a3b8' : '#64748b'
  const gridColor = isDark ? '#334155' : '#e2e8f0'

  const lineCategories = (data?.rows || []).map((row) =>
    row.date ? formatDayLabel(row.date) : row.label || row.device_type || '—',
  )

  const chartOptions =
    visualization === 'line'
      ? {
          chart: { toolbar: { show: false }, fontFamily: 'inherit', background: 'transparent' },
          theme: { mode: isDark ? 'dark' : 'light' },
          stroke: { curve: 'smooth', width: 3 },
          dataLabels: { enabled: false },
          grid: { borderColor: gridColor, strokeDashArray: 4 },
          legend: { show: selectedMetrics.length > 1, labels: { colors: axisColor } },
          xaxis: {
            categories: lineCategories,
            labels: { style: { colors: axisColor } },
            axisBorder: { show: false },
            axisTicks: { show: false },
          },
          yaxis: {
            labels: {
              style: { colors: axisColor },
              formatter: (value) => {
                const format = metricMeta[selectedMetrics[0]]?.format
                if (format === 'money') return formatOrderMoney(value)
                if (format === 'percent') return `${Number(value || 0).toFixed(0)}%`
                return Number(value || 0).toLocaleString()
              },
            },
            min: 0,
            forceNiceScale: true,
          },
          colors: CHART_COLORS,
          tooltip: {
            theme: isDark ? 'dark' : 'light',
            y: {
              formatter: (value, { seriesIndex }) => {
                const key = selectedMetrics[seriesIndex]
                return formatMetricValue(value, metricMeta[key]?.format)
              },
            },
          },
        }
      : null

  const chartSeries =
    visualization === 'line'
      ? selectedMetrics.map((key) => ({
          name: metricMeta[key]?.label || key,
          data: (data?.rows || []).map((row) => Number(row[key] || 0)),
        }))
      : []

  const donutSeries = (data?.rows || []).map((row) => Number(row.sessions || 0))
  // ApexCharts crashes if every series value is 0 with empty meaningful slices; keep zeros but filter all-zero.
  const donutHasData = donutSeries.some((n) => n > 0)

  const donutOptions =
    visualization === 'donut'
      ? {
          chart: { fontFamily: 'inherit', background: 'transparent' },
          theme: { mode: isDark ? 'dark' : 'light' },
          labels: (data?.rows || []).map((row) => row.label || row.device_type || 'Unknown'),
          legend: { position: 'bottom', labels: { colors: axisColor } },
          dataLabels: { enabled: false },
          stroke: { width: 0 },
          colors: CHART_COLORS,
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
                    color: axisColor,
                    formatter: (value) => Number(value || 0).toLocaleString(),
                  },
                  total: {
                    show: true,
                    label: '',
                    fontSize: '22px',
                    fontWeight: 600,
                    color: axisColor,
                    formatter: () => {
                      const total = Number(data?.totals?.sessions || 0)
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
            y: { formatter: (value) => `${Number(value || 0).toLocaleString()} sessions` },
          },
        }
      : null

  const groupByLabel = data?.query?.group_by || data?.dimension || 'day'

  const refreshedLabel = data?.refreshed_at
    ? new Date(data.refreshed_at).toLocaleTimeString(undefined, {
        hour: 'numeric',
        minute: '2-digit',
      })
    : null

  return (
    <div className={`analytics-report-page ${controlsOpen ? 'has-controls' : ''}`}>
      <div className="users-page-toolbar">
        <Breadcrumb
          items={[
            { label: 'Analytics', to: ROUTES.ANALYTICS },
            { label: 'Reports', to: ROUTES.ANALYTICS_REPORTS },
            { label: data?.title || 'Report' },
          ]}
          className="users-page-breadcrumb"
        />
        <div className="users-page-toolbar-actions flex flex-wrap items-center gap-2">
          <DateRangePickerField startDate={startDate} endDate={endDate} onChange={handleRangeChange} />
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm"
            onClick={() => setControlsOpen((open) => !open)}
          >
            <Icon icon="heroicons-outline:adjustments-horizontal" className="mr-1" />
            Controls
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500 mb-4">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-primary-500" />
          {formatRangeLabel(startDate, endDate)}
        </span>
        {refreshedLabel ? <span>Refreshed today at {refreshedLabel}</span> : null}
      </div>

      {error ? (
        <Alert variant="danger" className="mb-4" onClose={() => setError('')}>
          {error}
        </Alert>
      ) : null}

      {loading && !data ? (
        <LoadingBlock label="Loading report…" />
      ) : data ? (
        <div className="analytics-report-layout">
          <div className="analytics-report-main space-y-4">
            <div className="card analytics-report-query">
              <div className="card-body p-4">
                <div className="text-sm font-medium text-slate-900 dark:text-white mb-2">
                  {formatMetricValue(headlineValue, headlineFormat)}{' '}
                  {metricMeta[headlineKey]?.label || 'metric'}
                  {selectedMetrics.length > 1 ? ` + ${selectedMetrics.length - 1} metric` : ''}
                </div>
                <div className="analytics-query-lines">
                  <div>
                    <span className="analytics-query-kw">FROM</span> {data.query?.from}
                  </div>
                  <div>
                    <span className="analytics-query-kw">SHOW</span>{' '}
                    {(data.query?.show || []).join(', ')}
                  </div>
                  <div>
                    <span className="analytics-query-kw">GROUP BY</span> {groupByLabel}
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <header className="card-header flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm text-slate-500 mb-1">
                    {metricMeta[headlineKey]?.label || 'Metric'}
                  </p>
                  <h2 className="text-3xl font-semibold text-slate-900 dark:text-white mb-0">
                    {formatMetricValue(headlineValue, headlineFormat)}
                  </h2>
                </div>
                <div className="inline-flex rounded-md border border-slate-200 dark:border-slate-600 overflow-hidden">
                  {isDeviceReport ? (
                    <button
                      type="button"
                      className={`px-3 py-1.5 text-sm ${visualization === 'donut' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-600'}`}
                      onClick={() => updateParams({ viz: 'donut' })}
                    >
                      Donut
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={`px-3 py-1.5 text-sm ${visualization === 'line' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-600'}`}
                      onClick={() => updateParams({ viz: 'line' })}
                    >
                      Line
                    </button>
                  )}
                  <button
                    type="button"
                    className={`px-3 py-1.5 text-sm ${visualization === 'table' ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-600'}`}
                    onClick={() => updateParams({ viz: 'table' })}
                  >
                    Table
                  </button>
                </div>
              </header>
              <div className="card-body p-5">
                {visualization === 'donut' ? (
                  !donutHasData ? (
                    <p className="text-sm text-slate-500 mb-0">No sessions in this period.</p>
                  ) : (
                    <ErrorBoundary fallback={<p className="text-slate-500">Chart unavailable.</p>}>
                      <Chart type="donut" height={360} options={donutOptions} series={donutSeries} />
                    </ErrorBoundary>
                  )
                ) : visualization === 'line' && chartOptions ? (
                  <ErrorBoundary fallback={<p className="text-slate-500">Chart unavailable.</p>}>
                    <Chart type="line" height={360} options={chartOptions} series={chartSeries} />
                  </ErrorBoundary>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="analytics-report-table">
                      <thead>
                        <tr>
                          <th>{isDeviceReport ? 'Device' : 'Day'}</th>
                          {selectedMetrics.map((key) => (
                            <th key={key} className="text-right">
                              {metricMeta[key]?.label || key}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        <tr className="is-total">
                          <td>Total</td>
                          {selectedMetrics.map((key) => (
                            <td key={key} className="text-right font-medium">
                              {formatMetricValue(data.totals?.[key], metricMeta[key]?.format)}
                            </td>
                          ))}
                        </tr>
                        {(data.rows || []).map((row) => (
                          <tr key={row.device_type || row.date}>
                            <td>
                              {isDeviceReport
                                ? row.label || row.device_type
                                : formatDayLabel(row.date, { includeYear: true })}
                            </td>
                            {selectedMetrics.map((key) => (
                              <td key={key} className="text-right">
                                {formatMetricValue(row[key], metricMeta[key]?.format)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>

          {controlsOpen ? (
            <aside className="analytics-report-controls card">
              <div className="card-body p-4 space-y-5">
                <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700 pb-2">
                  <span className="px-2 py-1 text-sm font-medium rounded bg-slate-100 dark:bg-slate-700">
                    Freeform
                  </span>
                  <span className="px-2 py-1 text-sm text-slate-400" title="Coming soon">
                    Cohorts
                  </span>
                </div>

                <section>
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-semibold mb-0">Metrics</h4>
                  </div>
                  <ul className="space-y-2">
                    {(data.available_metrics || []).map((metric) => (
                      <li key={metric.key}>
                        <ThemeCheckbox
                          checked={selectedMetrics.includes(metric.key)}
                          onChange={() => toggleMetric(metric.key)}
                          label={metric.label}
                        />
                      </li>
                    ))}
                  </ul>
                </section>

                <section>
                  <h4 className="text-sm font-semibold mb-2">Dimensions</h4>
                  <div className="inline-flex items-center gap-2 rounded-md border border-slate-200 dark:border-slate-600 px-3 py-1.5 text-sm">
                    {isDeviceReport ? 'Device type' : 'Day'}
                  </div>
                </section>

                <section>
                  <h4 className="text-sm font-semibold mb-2">Visualization</h4>
                  <select
                    className="form-control"
                    value={visualization}
                    onChange={(e) => updateParams({ viz: e.target.value })}
                  >
                    {isDeviceReport ? (
                      <option value="donut">Donut</option>
                    ) : (
                      <option value="line">Line</option>
                    )}
                    <option value="table">Table</option>
                  </select>
                </section>

                <section>
                  <h4 className="text-sm font-semibold mb-2">Filters</h4>
                  <p className="text-sm text-slate-500 mb-0">No filters applied</p>
                </section>

                <Link to={ROUTES.ANALYTICS_REPORTS} className="text-sm text-primary-500 hover:underline">
                  All reports
                </Link>
              </div>
            </aside>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

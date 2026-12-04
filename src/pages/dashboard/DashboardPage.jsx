import { useCallback, useEffect, useMemo, useState } from 'react'
import ReactApexChart from 'react-apexcharts'
import { Icon } from '@iconify/react'

const Chart = ReactApexChart?.default ?? ReactApexChart
import { Link } from 'react-router-dom'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import DateRangePickerField from '../../components/ui/DateRangePickerField'
import ErrorBoundary from '../../components/ui/ErrorBoundary'
import { LoadingBlock } from '../../components/ui/Spinner'
import dashboardService from '../../services/dashboardService'
import { useAuth } from '../../contexts/AuthContext'
import { ROUTES } from '../../constants/routes'
import { canManageOrders, ORDER_STATUSES, ORDER_PAYMENT_METHODS } from '../../constants/roles'
import { formatOrderMoney } from '../../utils/orderUi'

function toIsoDate(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatBoardDate(iso) {
  if (!iso) return '—'
  const [year, month, day] = iso.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function formatRangeLabel(start, end) {
  if (!start || !end) return '—'
  if (start === end) return formatBoardDate(start)
  return `${formatBoardDate(start)} – ${formatBoardDate(end)}`
}

function shortDayLabel(iso) {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

function statusLabel(value) {
  return ORDER_STATUSES.find((item) => item.value === value)?.label || value
}

function paymentLabel(value) {
  if (value === 'unset') return 'Not set'
  return ORDER_PAYMENT_METHODS.find((item) => item.value === value)?.label || value
}

function KpiCard({ label, value, hint, icon, tone = 'default', to }) {
  const toneClass =
    tone === 'warning'
      ? 'daily-stat-card--warning'
      : tone === 'success'
        ? 'daily-stat-card--success'
        : tone === 'info'
          ? 'daily-stat-card--info'
          : ''

  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="daily-stat-card-label">{label}</div>
          <div className="daily-stat-card-value">{value}</div>
          {hint ? <div className="daily-stat-card-hint">{hint}</div> : null}
        </div>
        <div className="daily-stat-card-icon">
          <Icon icon={icon} className="text-lg" />
        </div>
      </div>
    </>
  )

  if (to) {
    return (
      <Link to={to} className={`daily-stat-card ${toneClass} block no-underline`}>
        {body}
      </Link>
    )
  }

  return <div className={`daily-stat-card ${toneClass}`}>{body}</div>
}

const CHART_COLORS = {
  slate: '#0f172a',
  primary: '#4669fa',
  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#f43f5e',
  cyan: '#06b6d4',
  muted: '#94a3b8',
  violet: '#8b5cf6',
}

function useIsDark() {
  const [dark, setDark] = useState(() =>
    document.documentElement.classList.contains('dark'),
  )

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setDark(document.documentElement.classList.contains('dark'))
    })
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    })
    return () => observer.disconnect()
  }, [])

  return dark
}

export default function DashboardPage() {
  const { user } = useAuth()
  const manager = canManageOrders(user)
  const isDark = useIsDark()
  const today = useMemo(() => toIsoDate(), [])
  const defaultStart = useMemo(() => {
    const d = new Date()
    d.setDate(d.getDate() - 6)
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
        const response = await dashboardService.daily({ startDate, endDate })
        if (active) setData(response)
      } catch (err) {
        if (active) {
          setData(null)
          setError(err.response?.data?.message || 'Failed to load dashboard.')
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

  const statusSeries = useMemo(() => {
    if (!data?.by_status) return { labels: [], series: [] }
    const entries = Object.entries(data.by_status).filter(([, count]) => count > 0)
    return {
      labels: entries.map(([key]) => statusLabel(key)),
      series: entries.map(([, count]) => count),
    }
  }, [data])

  const shipmentSeries = useMemo(() => {
    if (!data?.by_shipment) return { labels: [], series: [] }
    const map = [
      ['in_house', 'In-house'],
      ['bosta', 'Bosta'],
      ['unset', 'Unassigned'],
    ]
    const entries = map.filter(([key]) => (data.by_shipment[key] || 0) > 0)
    return {
      labels: entries.map(([, label]) => label),
      series: entries.map(([key]) => data.by_shipment[key] || 0),
    }
  }, [data])

  const paymentSeries = useMemo(() => {
    if (!data?.by_payment) return { labels: [], series: [] }
    const entries = Object.entries(data.by_payment).filter(([, count]) => count > 0)
    return {
      labels: entries.map(([key]) => paymentLabel(key)),
      series: entries.map(([, count]) => count),
    }
  }, [data])

  const deliveryTrend = data?.delivery_trend || []
  const placedTrend = data?.placed_trend || []
  const kpis = data?.kpis || {
    delivery_orders: 0,
    delivery_revenue: 0,
    pending_assignment: 0,
    assigned: 0,
    placed_orders: 0,
    placed_revenue: 0,
    confirmed: 0,
    packaged: 0,
    fulfilled: 0,
    paid: 0,
  }

  const axisColor = isDark ? '#94a3b8' : '#64748b'
  const gridColor = isDark ? '#334155' : '#e2e8f0'
  const labelColor = isDark ? '#e2e8f0' : '#0f172a'

  const trendOptions = {
    chart: {
      toolbar: { show: false },
      fontFamily: 'inherit',
      background: 'transparent',
    },
    theme: { mode: isDark ? 'dark' : 'light' },
    stroke: { curve: 'smooth', width: 3 },
    dataLabels: { enabled: false },
    grid: { borderColor: gridColor, strokeDashArray: 4 },
    xaxis: {
      categories: deliveryTrend.map((row) => shortDayLabel(row.date)),
      labels: { style: { colors: axisColor } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: [
      {
        title: { text: 'Orders', style: { color: axisColor } },
        labels: { style: { colors: axisColor } },
        min: 0,
        forceNiceScale: true,
      },
      {
        opposite: true,
        title: { text: 'Revenue (EGP)', style: { color: axisColor } },
        labels: {
          style: { colors: axisColor },
          formatter: (value) => Number(value || 0).toLocaleString(),
        },
        min: 0,
        forceNiceScale: true,
      },
    ],
    legend: { labels: { colors: labelColor } },
    colors: [CHART_COLORS.primary, CHART_COLORS.success],
    tooltip: { theme: isDark ? 'dark' : 'light' },
  }

  const trendSeries = [
    {
      name: 'Delivery orders',
      type: 'column',
      data: deliveryTrend.map((row) => row.orders),
    },
    {
      name: 'Delivery revenue',
      type: 'line',
      data: deliveryTrend.map((row) => Number(row.revenue || 0)),
    },
  ]

  const placedTrendOptions = {
    chart: {
      toolbar: { show: false },
      fontFamily: 'inherit',
      background: 'transparent',
    },
    theme: { mode: isDark ? 'dark' : 'light' },
    stroke: { curve: 'smooth', width: 3 },
    dataLabels: { enabled: false },
    grid: { borderColor: gridColor, strokeDashArray: 4 },
    xaxis: {
      categories: placedTrend.map((row) => shortDayLabel(row.date)),
      labels: { style: { colors: axisColor } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: {
      min: 0,
      forceNiceScale: true,
      labels: { style: { colors: axisColor } },
    },
    colors: [CHART_COLORS.cyan],
    fill: {
      type: 'gradient',
      gradient: {
        shadeIntensity: 1,
        opacityFrom: 0.45,
        opacityTo: 0.05,
        stops: [0, 90, 100],
      },
    },
    tooltip: { theme: isDark ? 'dark' : 'light' },
  }

  const donutOptions = (labels) => ({
    chart: { fontFamily: 'inherit', background: 'transparent' },
    theme: { mode: isDark ? 'dark' : 'light' },
    labels,
    legend: {
      position: 'bottom',
      labels: { colors: labelColor },
    },
    dataLabels: { enabled: false },
    stroke: { width: 0 },
    colors: [
      CHART_COLORS.primary,
      CHART_COLORS.cyan,
      CHART_COLORS.success,
      CHART_COLORS.warning,
      CHART_COLORS.violet,
      CHART_COLORS.danger,
      CHART_COLORS.muted,
      CHART_COLORS.slate,
    ],
    tooltip: { theme: isDark ? 'dark' : 'light' },
    plotOptions: {
      pie: {
        donut: {
          size: '68%',
          labels: {
            show: true,
            total: {
              show: true,
              label: 'Total',
              color: labelColor,
              formatter: (w) =>
                w.globals.seriesTotals.reduce((a, b) => a + b, 0).toString(),
            },
          },
        },
      },
    },
  })

  const assignmentsHref = `${ROUTES.ORDER_DAILY_ASSIGNMENTS}?delivery_date=${endDate}`
  const ordersHref =
    startDate === endDate
      ? `${ROUTES.ORDERS}?delivery_date=${endDate}`
      : ROUTES.ORDERS

  return (
    <>
      <div className="users-page-toolbar">
        <Breadcrumb items={[{ label: 'Dashboard' }]} />
        <div className="flex flex-wrap items-center gap-2 min-w-[18rem]">
          <DateRangePickerField
            startDate={startDate}
            endDate={endDate}
            onChange={handleRangeChange}
            className="form-control py-2 min-w-[16rem]"
            opens="left"
          />
        </div>
      </div>

      <div className="space-y-5">
        <div className="card">
          <div className="card-body p-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400 mb-1">
                Operations overview
              </div>
              <h2 className="text-2xl font-semibold text-slate-900 dark:text-white mb-1">
                {formatRangeLabel(startDate, endDate)}
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-0">
                Delivery-date KPIs, placement trends, and fulfillment mix for{' '}
                {user?.role_label || 'your account'}.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link to={assignmentsHref} className="btn btn-outline-dark btn-sm">
                Daily assignments
              </Link>
              {manager ? (
                <Link to={ordersHref} className="btn btn-dark btn-sm">
                  View orders
                </Link>
              ) : null}
            </div>
          </div>
        </div>

        {error ? (
          <Alert variant="danger" onClose={() => setError('')}>
            {error}
          </Alert>
        ) : null}

        {loading && !data ? (
          <div className="card">
            <LoadingBlock label="Loading dashboard..." />
          </div>
        ) : null}

        {data ? (
          <>
            <div className="grid xl:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-4">
              <KpiCard
                label="Delivery orders"
                value={kpis.delivery_orders}
                hint="Orders with delivery in this range"
                icon="heroicons-outline:clipboard-document-list"
                tone="info"
                to={ordersHref}
              />
              <KpiCard
                label="Delivery revenue"
                value={formatOrderMoney(kpis.delivery_revenue)}
                hint="Sum of order totals in range"
                icon="heroicons-outline:banknotes"
                tone="success"
              />
              <KpiCard
                label="Pending assignment"
                value={kpis.pending_assignment}
                hint={`${kpis.assigned} already assigned`}
                icon="heroicons-outline:truck"
                tone={kpis.pending_assignment > 0 ? 'warning' : 'default'}
                to={assignmentsHref}
              />
              <KpiCard
                label="Orders placed"
                value={kpis.placed_orders}
                hint={formatOrderMoney(kpis.placed_revenue)}
                icon="heroicons-outline:shopping-bag"
              />
            </div>

            <div className="grid xl:grid-cols-4 md:grid-cols-2 grid-cols-1 gap-4">
              <KpiCard
                label="Confirmed"
                value={kpis.confirmed}
                icon="heroicons-outline:check-circle"
              />
              <KpiCard
                label="Packaged"
                value={kpis.packaged}
                icon="heroicons-outline:archive-box"
              />
              <KpiCard
                label="Fulfilled"
                value={kpis.fulfilled}
                icon="heroicons-outline:truck"
                tone="info"
              />
              <KpiCard
                label="Paid"
                value={kpis.paid}
                icon="heroicons-outline:currency-dollar"
                tone="success"
              />
            </div>

            <div className="grid xl:grid-cols-3 grid-cols-1 gap-5">
              <div className="card xl:col-span-2">
                <header className="card-header">
                  <h4 className="card-title">Delivery volume & revenue</h4>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-0 mt-1">
                    Daily breakdown for {formatRangeLabel(startDate, endDate)}
                  </p>
                </header>
                <div className="card-body p-4 pt-2">
                  <ErrorBoundary name="delivery-trend-chart">
                    <Chart
                      type="line"
                      height={320}
                      options={trendOptions}
                      series={trendSeries}
                    />
                  </ErrorBoundary>
                </div>
              </div>

              <div className="card">
                <header className="card-header">
                  <h4 className="card-title">Status mix</h4>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-0 mt-1">
                    Delivery pipeline in range
                  </p>
                </header>
                <div className="card-body p-4 pt-2">
                  {statusSeries.series.length ? (
                    <ErrorBoundary name="status-chart">
                      <Chart
                        type="donut"
                        height={300}
                        options={donutOptions(statusSeries.labels)}
                        series={statusSeries.series}
                      />
                    </ErrorBoundary>
                  ) : (
                    <div className="text-sm text-slate-500 py-16 text-center">
                      No delivery orders in this range.
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="grid xl:grid-cols-3 grid-cols-1 gap-5">
              <div className="card">
                <header className="card-header">
                  <h4 className="card-title">Shipment mix</h4>
                </header>
                <div className="card-body p-4 pt-2">
                  {shipmentSeries.series.length ? (
                    <ErrorBoundary name="shipment-chart">
                      <Chart
                        type="donut"
                        height={280}
                        options={donutOptions(shipmentSeries.labels)}
                        series={shipmentSeries.series}
                      />
                    </ErrorBoundary>
                  ) : (
                    <div className="text-sm text-slate-500 py-16 text-center">No data</div>
                  )}
                </div>
              </div>

              <div className="card">
                <header className="card-header">
                  <h4 className="card-title">Payment mix</h4>
                </header>
                <div className="card-body p-4 pt-2">
                  {paymentSeries.series.length ? (
                    <ErrorBoundary name="payment-chart">
                      <Chart
                        type="donut"
                        height={280}
                        options={donutOptions(paymentSeries.labels)}
                        series={paymentSeries.series}
                      />
                    </ErrorBoundary>
                  ) : (
                    <div className="text-sm text-slate-500 py-16 text-center">No data</div>
                  )}
                </div>
              </div>

              <div className="card">
                <header className="card-header">
                  <h4 className="card-title">Orders placed</h4>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mb-0 mt-1">
                    By Shopify order date (or created date)
                  </p>
                </header>
                <div className="card-body p-4 pt-2">
                  <ErrorBoundary name="placed-trend-chart">
                    <Chart
                      type="area"
                      height={280}
                      options={placedTrendOptions}
                      series={[
                        {
                          name: 'Placed orders',
                          data: placedTrend.map((row) => row.orders),
                        },
                      ]}
                    />
                  </ErrorBoundary>
                </div>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </>
  )
}

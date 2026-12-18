import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import Alert from '../../components/ui/Alert'
import { LoadingBlock } from '../../components/ui/Spinner'
import { ROUTES } from '../../constants/routes'
import analyticsService from '../../services/analyticsService'

export default function ReportsIndexPage() {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      setError('')
      try {
        const data = await analyticsService.reports()
        if (active) setReports(data || [])
      } catch (err) {
        if (active) {
          setReports([])
          setError(err.response?.data?.message || 'Failed to load reports.')
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [])

  const grouped = reports.reduce((acc, report) => {
    const category = report.category || 'Reports'
    if (!acc[category]) acc[category] = []
    acc[category].push(report)
    return acc
  }, {})

  return (
    <>
      <div className="users-page-toolbar">
        <Breadcrumb
          items={[
            { label: 'Analytics', to: ROUTES.ANALYTICS },
            { label: 'Reports' },
          ]}
          className="users-page-breadcrumb"
        />
      </div>

      <p className="text-sm text-slate-500 mb-4">
        Open a report to explore metrics, dimensions, and charts in detail.
      </p>

      {error ? (
        <Alert variant="danger" className="mb-4" onClose={() => setError('')}>
          {error}
        </Alert>
      ) : null}

      {loading ? (
        <LoadingBlock label="Loading reports…" />
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([category, items]) => (
            <section key={category}>
              <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500 mb-3">
                {category}
              </h3>
              <div className="analytics-report-list">
                {items.map((report) => (
                  <Link
                    key={report.key}
                    to={ROUTES.ANALYTICS_REPORT(report.key)}
                    className="analytics-report-row"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 dark:text-white">
                        {report.title}
                      </div>
                      <div className="text-sm text-slate-500 mt-0.5">{report.description}</div>
                    </div>
                    <Icon
                      icon="heroicons-outline:chevron-right"
                      className="text-slate-400 shrink-0"
                    />
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </>
  )
}

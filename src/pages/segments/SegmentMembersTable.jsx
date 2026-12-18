import { Link } from 'react-router-dom'
import StatusBadge from '../../components/ui/StatusBadge'
import { LoadingBlock } from '../../components/ui/Spinner'
import { ROUTES } from '../../constants/routes'
import { SEGMENT_COLUMN_LABELS, formatSegmentCellValue } from './segmentUi'

export default function SegmentMembersTable({
  columns = [],
  rows = [],
  loading = false,
  emptyLabel = 'No customers match this segment.',
}) {
  const visibleColumns = columns.length
    ? columns
    : ['customer_name', 'email_subscription_status', 'location', 'number_of_orders', 'amount_spent']

  const colSpan = visibleColumns.length

  return (
    <div className="overflow-x-auto -mx-6">
      <div className="inline-block min-w-full align-middle">
        <table className="admin-data-table min-w-full divide-y divide-slate-100 table-fixed dark:divide-slate-700">
          <thead className="bg-slate-200 dark:bg-slate-700">
            <tr>
              {visibleColumns.map((column) => (
                <th key={column} className="table-th">
                  {SEGMENT_COLUMN_LABELS[column] || column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-slate-100 dark:bg-slate-800 dark:divide-slate-700">
            {loading && rows.length === 0 ? (
              <tr>
                <td className="table-td table-empty-cell" colSpan={colSpan}>
                  <LoadingBlock label="Loading customers..." />
                </td>
              </tr>
            ) : null}

            {!loading && rows.length === 0 ? (
              <tr>
                <td className="table-td table-empty-cell text-slate-500" colSpan={colSpan}>
                  {emptyLabel}
                </td>
              </tr>
            ) : null}

            {rows.map((row) => (
              <tr
                key={row.id || `${row.customer_name}-${row.email}`}
                className="even:bg-slate-50 dark:even:bg-slate-700"
              >
                {visibleColumns.map((column) => (
                  <td key={column} className="table-td">
                    {column === 'customer_name' && row.id ? (
                      <Link to={ROUTES.CUSTOMER_SHOW(row.id)} className="table-row-link">
                        {formatSegmentCellValue(column, row)}
                      </Link>
                    ) : column === 'email_subscription_status' ? (
                      <StatusBadge
                        type="email_marketing"
                        value={row.email_subscription_status}
                        label={
                          row.email_subscription_status_label || row.email_subscription_status
                        }
                      />
                    ) : (
                      formatSegmentCellValue(column, row)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
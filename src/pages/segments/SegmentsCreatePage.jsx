import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import { ROUTES } from '../../constants/routes'
import SegmentForm from './SegmentForm'

export default function SegmentsCreatePage() {
  return (
    <>
      <div className="users-page-toolbar">
        <div>
          <Link
            to={ROUTES.SEGMENTS}
            className="inline-flex items-center gap-1 text-sm text-slate-500 mb-2"
          >
            <Icon icon="heroicons-outline:arrow-left" />
            Segments
          </Link>
          <Breadcrumb
            items={[
              { label: 'Segments', to: ROUTES.SEGMENTS },
              { label: 'Create segment' },
            ]}
            className="users-page-breadcrumb"
          />
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white mt-1">Create segment</h1>
        </div>
      </div>

      <SegmentForm mode="create" />
    </>
  )
}
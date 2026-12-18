import { Link, useParams } from 'react-router-dom'
import { Icon } from '@iconify/react'
import Breadcrumb from '../../components/layout/Breadcrumb'
import { ROUTES } from '../../constants/routes'
import SegmentForm from './SegmentForm'

export default function SegmentsEditPage() {
  const { id } = useParams()

  return (
    <>
      <div className="users-page-toolbar">
        <div>
          <Link
            to={ROUTES.SEGMENT_SHOW(id)}
            className="inline-flex items-center gap-1 text-sm text-slate-500 mb-2"
          >
            <Icon icon="heroicons-outline:arrow-left" />
            Segment
          </Link>
          <Breadcrumb
            items={[
              { label: 'Segments', to: ROUTES.SEGMENTS },
              { label: 'Edit segment' },
            ]}
            className="users-page-breadcrumb"
          />
          <h1 className="text-xl font-semibold text-slate-900 dark:text-white mt-1">Edit segment</h1>
        </div>
      </div>

      <SegmentForm mode="edit" segmentId={id} />
    </>
  )
}
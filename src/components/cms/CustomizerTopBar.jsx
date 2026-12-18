import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { CMS_PAGE_STATUSES } from '../../constants/cmsSections'
import { ROUTES } from '../../constants/routes'

export default function CustomizerTopBar({
  title,
  status,
  onStatusChange,
  viewport,
  onViewportChange,
  submitting = false,
  submitLabel = 'Save',
  storefrontPreviewHref,
  onExit,
}) {
  return (
    <header className="cms-theme-editor__topbar">
      <div className="cms-theme-editor__topbar-left">
        {onExit ? (
          <button type="button" className="cms-theme-editor__ghost-btn" onClick={onExit}>
            <Icon icon="heroicons-outline:arrow-left" className="text-lg" />
            Exit
          </button>
        ) : (
          <Link to={ROUTES.CMS_PAGES} className="cms-theme-editor__ghost-btn">
            <Icon icon="heroicons-outline:arrow-left" className="text-lg" />
            Exit
          </Link>
        )}
        <span className="cms-theme-editor__topbar-divider" aria-hidden />
        <div>
          <p className="cms-theme-editor__topbar-title">{title?.trim() || 'Untitled page'}</p>
          <p className="cms-theme-editor__topbar-sub">Theme editor</p>
        </div>
      </div>

      <div className="cms-theme-editor__topbar-right">
        <div className="cms-theme-editor__device-group" role="group" aria-label="Preview device">
          {[
            { id: 'desktop', icon: 'heroicons-outline:computer-desktop', label: 'Desktop' },
            { id: 'mobile', icon: 'heroicons-outline:device-phone-mobile', label: 'Mobile' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              title={item.label}
              className={`cms-theme-editor__device-btn${viewport === item.id ? ' is-active' : ''}`}
              onClick={() => onViewportChange(item.id)}
            >
              <Icon icon={item.icon} className="text-lg" />
            </button>
          ))}
        </div>

        <select
          className="cms-theme-editor__status"
          value={status}
          onChange={(event) => onStatusChange(event.target.value)}
          aria-label="Page status"
        >
          {CMS_PAGE_STATUSES.map((item) => (
            <option key={item.value} value={item.value} className="text-slate-900">
              {item.label}
            </option>
          ))}
        </select>

        {storefrontPreviewHref ? (
          <a
            href={storefrontPreviewHref}
            target="_blank"
            rel="noreferrer"
            className="cms-theme-editor__ghost-btn"
          >
            View storefront
          </a>
        ) : null}

        <button type="submit" className="cms-theme-editor__save" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </header>
  )
}

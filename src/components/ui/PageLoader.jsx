/**
 * Full-viewport boot loader (auth / hard reload).
 * Soft branded motion — no “Loading…” copy.
 */
export default function PageLoader({ label = 'Loading' }) {
  return (
    <div className="ui-page-loader" role="status" aria-live="polite" aria-label={label}>
      <div className="ui-page-loader-stage" aria-hidden="true">
        <span className="ui-page-loader-halo" />
        <span className="ui-page-loader-orbit">
          <span className="ui-page-loader-orbit-dot" />
        </span>
        <span className="ui-page-loader-core">
          <span className="ui-page-loader-bar" />
          <span className="ui-page-loader-bar" />
          <span className="ui-page-loader-bar" />
        </span>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  )
}

/**
 * In-page content loader — replaces plain spinner + text blocks.
 */
export function ContentLoader({ label = 'Loading', className = '' }) {
  return (
    <div
      className={`ui-content-loader ${className}`.trim()}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="ui-content-loader-stage" aria-hidden="true">
        <span className="ui-content-loader-ring" />
        <span className="ui-content-loader-pulse" />
        <span className="ui-content-loader-bars">
          <span />
          <span />
          <span />
        </span>
      </div>
      <span className="sr-only">{label}</span>
    </div>
  )
}

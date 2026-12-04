const SIZE_CLASS = {
  sm: 'ui-spinner--sm',
  md: 'ui-spinner--md',
  lg: 'ui-spinner--lg',
}

export default function Spinner({
  size = 'md',
  label = 'Loading',
  className = '',
  announce = true,
}) {
  return (
    <span
      className={`ui-spinner ${SIZE_CLASS[size] || SIZE_CLASS.md} ${className}`.trim()}
      role="status"
      aria-live={announce ? 'polite' : undefined}
      aria-label={announce ? label : undefined}
      aria-hidden={announce ? undefined : true}
    >
      <span className="ui-spinner-ring" aria-hidden="true" />
      {announce ? <span className="sr-only">{label}</span> : null}
    </span>
  )
}

export function LoadingBlock({ label = 'Loading...', size = 'lg', className = '' }) {
  return (
    <div className={`ui-loading-block ${className}`.trim()} role="status" aria-live="polite">
      <Spinner size={size} label={label} announce={false} />
      {label ? <p className="ui-loading-block-label">{label}</p> : null}
    </div>
  )
}

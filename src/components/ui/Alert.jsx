import { Icon } from '@iconify/react'
import { ALERT_VARIANTS } from '../../constants/alertVariants'

const VARIANTS = ALERT_VARIANTS

export default function Alert({
  variant = 'primary',
  children,
  className = '',
  onClose,
  icon = true,
}) {
  const config = VARIANTS[variant] || VARIANTS.primary

  return (
    <div
      className={`py-[18px] px-6 font-normal text-sm rounded-md ${config.className} ${className}`.trim()}
      role="alert"
    >
      <div className="flex items-start space-x-3 rtl:space-x-reverse">
        {icon && (
          <Icon icon={config.icon} className="text-lg mt-0.5 flex-shrink-0" />
        )}
        <div className="flex-1 font-Inter">{children}</div>
        {onClose && (
          <button
            type="button"
            className="flex-shrink-0 opacity-70 hover:opacity-100"
            aria-label="Dismiss"
            onClick={onClose}
          >
            <Icon icon="heroicons-outline:x-mark" className="text-lg" />
          </button>
        )}
      </div>
    </div>
  )
}

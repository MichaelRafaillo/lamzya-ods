import { Icon } from '@iconify/react'

export default function UserAvatar({
  src,
  name = '',
  size = 'md',
  className = '',
}) {
  const sizeClass =
    size === 'sm' ? 'user-avatar--sm' : size === 'lg' ? 'user-avatar--lg' : 'user-avatar--md'

  if (src) {
    return (
      <img
        src={src}
        alt={name || 'User avatar'}
        className={`user-avatar ${sizeClass} ${className}`.trim()}
        loading="lazy"
      />
    )
  }

  return (
    <span className={`user-avatar user-avatar--fallback ${sizeClass} ${className}`.trim()} aria-hidden="true">
      <Icon icon="heroicons-outline:user" />
    </span>
  )
}

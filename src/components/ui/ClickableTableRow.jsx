import { useNavigate } from 'react-router-dom'

/**
 * @param {{ to: string, children: import('react').ReactNode, className?: string, ariaLabel?: string }} props
 */
export default function ClickableTableRow({ to, children, className = '', ariaLabel }) {
  const navigate = useNavigate()

  const go = () => navigate(to)

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      go()
    }
  }

  return (
    <tr
      className={`table-row-clickable ${className}`.trim()}
      onClick={go}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="link"
      aria-label={ariaLabel}
    >
      {children}
    </tr>
  )
}

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'

/**
 * DashCode-style table row actions (vertical dots + dropdown).
 * Menu is portaled to document.body so overflow parents cannot clip it.
 * items: [{ key, label, icon, to?, onClick?, danger? }]
 */
export default function TableActionsDropdown({ items = [] }) {
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState({ top: 0, left: 0, openUp: false })
  const buttonRef = useRef(null)
  const menuRef = useRef(null)

  const updatePosition = () => {
    const button = buttonRef.current
    if (!button) {
      return
    }

    const rect = button.getBoundingClientRect()
    const menuWidth = menuRef.current?.offsetWidth || 152
    const menuHeight = menuRef.current?.offsetHeight || items.length * 40
    const gap = 6
    const spaceBelow = window.innerHeight - rect.bottom
    const openUp = spaceBelow < menuHeight + gap && rect.top > menuHeight + gap

    let left = rect.right - menuWidth
    left = Math.max(8, Math.min(left, window.innerWidth - menuWidth - 8))

    const top = openUp ? rect.top - menuHeight - gap : rect.bottom + gap

    setCoords({ top, left, openUp })
  }

  useLayoutEffect(() => {
    if (!open) {
      return
    }

    updatePosition()
    const frame = requestAnimationFrame(() => updatePosition())

    return () => cancelAnimationFrame(frame)
  }, [open, items.length])

  useEffect(() => {
    if (!open) {
      return
    }

    const handleClickOutside = (event) => {
      const inButton = buttonRef.current?.contains(event.target)
      const inMenu = menuRef.current?.contains(event.target)

      if (!inButton && !inMenu) {
        setOpen(false)
      }
    }

    const handleReposition = () => updatePosition()

    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('resize', handleReposition)
    window.addEventListener('scroll', handleReposition, true)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('resize', handleReposition)
      window.removeEventListener('scroll', handleReposition, true)
    }
  }, [open])

  if (!items.length) {
    return null
  }

  const menu = open
    ? createPortal(
        <ul
          ref={menuRef}
          className="table-actions-menu text-sm text-slate-700 dark:text-white bg-white dark:bg-slate-700 shadow list-none text-left rounded-lg m-0 bg-clip-padding border-none min-w-max"
          style={{
            position: 'fixed',
            top: coords.top,
            left: coords.left,
            zIndex: 10000,
          }}
        >
          {items.map((item) => {
            const className = `table-actions-item ${item.danger ? 'is-danger' : ''}`

            if (item.to) {
              return (
                <li key={item.key}>
                  <Link
                    to={item.to}
                    className={className}
                    onClick={() => setOpen(false)}
                  >
                    <Icon icon={item.icon} />
                    <span>{item.label}</span>
                  </Link>
                </li>
              )
            }

            return (
              <li key={item.key}>
                <button
                  type="button"
                  className={className}
                  onClick={() => {
                    setOpen(false)
                    item.onClick?.()
                  }}
                >
                  <Icon icon={item.icon} />
                  <span>{item.label}</span>
                </button>
              </li>
            )
          })}
        </ul>,
        document.body,
      )
    : null

  return (
    <div className="dropstart relative inline-flex">
      <button
        ref={buttonRef}
        className="inline-flex justify-center items-center"
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((prev) => !prev)}
      >
        <Icon className="text-xl ltr:ml-2 rtl:mr-2" icon="heroicons-outline:dots-vertical" />
      </button>
      {menu}
    </div>
  )
}

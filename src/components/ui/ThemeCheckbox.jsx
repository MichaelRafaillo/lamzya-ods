import { forwardRef, useEffect, useRef } from 'react'

/**
 * DashCode theme checkbox (checkbox.html / .checkbox-area pattern).
 */
const ThemeCheckbox = forwardRef(function ThemeCheckbox(
  {
    checked = false,
    indeterminate = false,
    disabled = false,
    onChange,
    name,
    id,
    label,
    children,
    'aria-label': ariaLabel,
    className = '',
    labelClassName = 'text-sm text-slate-700 dark:text-slate-200',
  },
  forwardedRef,
) {
  const localRef = useRef(null)
  const text = children ?? label

  useEffect(() => {
    const node = localRef.current
    if (!node) return
    node.indeterminate = Boolean(indeterminate) && !checked
  }, [indeterminate, checked])

  const setRefs = (node) => {
    localRef.current = node
    if (typeof forwardedRef === 'function') forwardedRef(node)
    else if (forwardedRef) forwardedRef.current = node
  }

  return (
    <div className={`checkbox-area ${className}`.trim()}>
      <label
        className={`inline-flex items-center gap-2 ${
          disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'
        }`}
      >
        <input
          ref={setRefs}
          id={id}
          name={name}
          type="checkbox"
          className="hidden"
          checked={checked}
          disabled={disabled}
          onChange={onChange}
          aria-label={ariaLabel || (typeof text === 'string' ? text : undefined)}
        />
        <span className="checkbox-area-box h-4 w-4 border flex-none border-slate-100 dark:border-slate-800 rounded inline-flex relative transition-all duration-150 bg-slate-100 dark:bg-slate-900">
          <img
            src="/assets/images/icon/ck-white.svg"
            alt=""
            className="h-[10px] w-[10px] block m-auto opacity-0"
          />
        </span>
        {text ? <span className={labelClassName}>{text}</span> : null}
      </label>
    </div>
  )
})

export default ThemeCheckbox

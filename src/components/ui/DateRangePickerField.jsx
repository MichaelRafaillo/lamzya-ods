import { useEffect, useRef, useState } from 'react'
import { $, moment } from '../../lib/jqueryGlobals'
import 'daterangepicker/daterangepicker.css'

/**
 * [Date Range Picker](https://www.daterangepicker.com/) wrapper for dashboard filters.
 * Loads the plugin after jQuery/moment globals are set so the UMD build attaches to the
 * same jQuery instance we use here.
 */
export default function DateRangePickerField({
  startDate,
  endDate,
  onChange,
  className = 'form-control py-2',
  opens = 'left',
  maxSpanDays = 90,
}) {
  const inputRef = useRef(null)
  const onChangeRef = useRef(onChange)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    if (fallback) return undefined

    const node = inputRef.current
    if (!node) return undefined

    let cancelled = false

    async function init() {
      // Ensure globals exist before the UMD plugin evaluates.
      window.jQuery = window.$ = $
      window.moment = moment

      await import('daterangepicker')

      if (cancelled || !inputRef.current) return

      if (typeof $.fn.daterangepicker !== 'function') {
        console.error('daterangepicker failed to attach to jQuery')
        setFallback(true)
        return
      }

      const $el = $(inputRef.current)

      $el.daterangepicker(
        {
          startDate: moment(startDate),
          endDate: moment(endDate),
          maxSpan: { days: maxSpanDays },
          opens,
          alwaysShowCalendars: true,
          showDropdowns: true,
          autoApply: false,
          linkedCalendars: false,
          ranges: {
            Today: [moment(), moment()],
            Yesterday: [moment().subtract(1, 'days'), moment().subtract(1, 'days')],
            'Last 7 Days': [moment().subtract(6, 'days'), moment()],
            'Last 30 Days': [moment().subtract(29, 'days'), moment()],
            'This Month': [moment().startOf('month'), moment().endOf('month')],
            'Last Month': [
              moment().subtract(1, 'month').startOf('month'),
              moment().subtract(1, 'month').endOf('month'),
            ],
          },
          locale: {
            format: 'MMM D, YYYY',
            separator: ' – ',
            applyLabel: 'Apply',
            cancelLabel: 'Cancel',
            fromLabel: 'From',
            toLabel: 'To',
            customRangeLabel: 'Custom Range',
            daysOfWeek: moment.weekdaysMin(),
            monthNames: moment.months(),
            firstDay: 0,
          },
        },
        (start, end) => {
          onChangeRef.current?.({
            startDate: start.format('YYYY-MM-DD'),
            endDate: end.format('YYYY-MM-DD'),
          })
        },
      )
    }

    init().catch((err) => {
      console.error('Failed to init date range picker', err)
      if (!cancelled) setFallback(true)
    })

    return () => {
      cancelled = true
      const current = inputRef.current
      if (!current) return
      const $el = $(current)
      const picker = $el.data('daterangepicker')
      if (picker) {
        try {
          picker.remove()
        } catch {
          // ignore cleanup races under StrictMode
        }
      }
      $el.off('.daterangepicker')
    }
    // Initialize once; sync dates via the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opens, maxSpanDays, fallback])

  useEffect(() => {
    const node = inputRef.current
    if (!node || fallback) return
    const picker = $(node).data('daterangepicker')
    if (!picker) return
    picker.setStartDate(moment(startDate))
    picker.setEndDate(moment(endDate))
  }, [startDate, endDate, fallback])

  if (fallback) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="date"
          className={className}
          value={startDate}
          max={endDate}
          onChange={(event) =>
            onChangeRef.current?.({
              startDate: event.target.value,
              endDate,
            })
          }
          aria-label="Start date"
        />
        <span className="text-slate-400">–</span>
        <input
          type="date"
          className={className}
          value={endDate}
          min={startDate}
          onChange={(event) =>
            onChangeRef.current?.({
              startDate,
              endDate: event.target.value,
            })
          }
          aria-label="End date"
        />
      </div>
    )
  }

  return (
    <input
      ref={inputRef}
      type="text"
      readOnly
      className={className}
      aria-label="Date range"
    />
  )
}

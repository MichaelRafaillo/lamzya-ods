import { useEffect, useMemo, useState } from 'react'
import { Icon } from '@iconify/react'
import OptionRadioCard from './OptionRadioCard'
import Spinner from './Spinner'
import userService from '../../services/userService'

const PAGE_SIZE = 6
const SEARCH_DEBOUNCE_MS = 300

/**
 * Searchable driver radio list — shows up to 6 matches at a time.
 */
export default function DriverPickerField({
  name = 'driver_user_id',
  value = '',
  disabled = false,
  onChange,
  selectedDriver: selectedDriverProp = null,
}) {
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [drivers, setDrivers] = useState([])
  const [selectedDriver, setSelectedDriver] = useState(selectedDriverProp)
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    let active = true

    async function load() {
      setLoading(true)
      try {
        const response = await userService.list({
          role: 'driver',
          search: search || undefined,
          per_page: PAGE_SIZE,
          is_active: true,
        })
        if (!active) return
        setDrivers(response.data || [])
        setTotal(response.meta?.total ?? (response.data || []).length)
      } catch {
        if (active) {
          setDrivers([])
          setTotal(0)
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => {
      active = false
    }
  }, [search])

  useEffect(() => {
    if (selectedDriverProp) {
      setSelectedDriver(selectedDriverProp)
    }
  }, [selectedDriverProp])

  useEffect(() => {
    if (!value) return undefined

    const inList = drivers.find((driver) => String(driver.id) === String(value))
    if (inList) {
      setSelectedDriver(inList)
      return undefined
    }

    if (selectedDriver && String(selectedDriver.id) === String(value)) {
      return undefined
    }

    if (selectedDriverProp && String(selectedDriverProp.id) === String(value)) {
      setSelectedDriver(selectedDriverProp)
      return undefined
    }

    let active = true
    userService
      .show(value)
      .then((driver) => {
        if (active && driver) setSelectedDriver(driver)
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [value, drivers, selectedDriver, selectedDriverProp])

  const visibleDrivers = useMemo(() => {
    const list = [...drivers]
    if (
      value &&
      selectedDriver &&
      String(selectedDriver.id) === String(value) &&
      !list.some((driver) => String(driver.id) === String(value))
    ) {
      list.unshift(selectedDriver)
    }
    return list.slice(0, PAGE_SIZE)
  }, [drivers, selectedDriver, value])

  const handleSelect = (event) => {
    const nextId = event.target.value
    const picked = visibleDrivers.find((driver) => String(driver.id) === String(nextId))
    if (picked) setSelectedDriver(picked)
    onChange?.(event)
  }

  return (
    <div className="driver-picker">
      <div className="driver-picker-search">
        <Icon
          icon="heroicons-outline:magnifying-glass"
          className="driver-picker-search-icon"
          aria-hidden="true"
        />
        <input
          type="search"
          className="form-control py-2"
          placeholder="Search drivers..."
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          disabled={disabled}
          aria-label="Search drivers"
        />
        {loading ? (
          <span className="driver-picker-search-spinner">
            <Spinner size="sm" label="Searching drivers" />
          </span>
        ) : null}
      </div>

      {visibleDrivers.length === 0 ? (
        <p className="text-sm text-slate-500 mb-0 mt-2">
          {loading ? 'Loading drivers…' : search ? 'No drivers match your search.' : 'No drivers available.'}
        </p>
      ) : (
        <>
          <div
            className="option-radio-grid-wrap mt-2"
            role="radiogroup"
            aria-label="Driver"
          >
            {visibleDrivers.map((driver) => (
              <OptionRadioCard
                key={driver.id}
                name={name}
                value={String(driver.id)}
                checked={String(value) === String(driver.id)}
                disabled={disabled}
                onChange={handleSelect}
                icon="heroicons-outline:user"
                title={driver.name}
                hint={driver.username ? `@${driver.username}` : undefined}
                compact
              />
            ))}
          </div>
          {total > PAGE_SIZE || search ? (
            <p className="driver-picker-hint mb-0">
              Showing {visibleDrivers.length}
              {total > visibleDrivers.length ? ` of ${total}` : ''}
              {search ? ` for “${search}”` : ''}. Type to find more.
            </p>
          ) : null}
        </>
      )}
    </div>
  )
}

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

function parsePage(raw) {
  const page = Number.parseInt(raw || '1', 10)
  return Number.isFinite(page) && page > 0 ? page : 1
}

function parseFilters(searchParams, extraKeys = []) {
  const filters = {
    search: searchParams.get('search') || '',
    page: parsePage(searchParams.get('page')),
  }

  extraKeys.forEach((key) => {
    filters[key] = searchParams.get(key) || ''
  })

  return filters
}

function buildSearchParams(filters, extraKeys = []) {
  const next = new URLSearchParams()

  if (filters.search) {
    next.set('search', filters.search)
  }

  extraKeys.forEach((key) => {
    const value = filters[key]
    if (value !== '' && value != null) {
      next.set(key, String(value))
    }
  })

  if (filters.page && Number(filters.page) > 1) {
    next.set('page', String(filters.page))
  }

  return next
}

function sameParams(a, b) {
  return a.toString() === b.toString()
}

/**
 * Keeps list filters in the browser URL for shareable/bookmarkable views.
 * Filtering itself still happens on the backend API.
 *
 * @param {number|object} debounceMsOrOptions
 * @param {number} [debounceMsOrOptions.debounceMs]
 * @param {string[]} [debounceMsOrOptions.extraKeys] URL keys beyond search/page (e.g. status, role)
 */
export default function useQueryFilters(debounceMsOrOptions = 350) {
  const options =
    typeof debounceMsOrOptions === 'number'
      ? { debounceMs: debounceMsOrOptions, extraKeys: [] }
      : {
          debounceMs: debounceMsOrOptions?.debounceMs ?? 350,
          extraKeys: debounceMsOrOptions?.extraKeys ?? [],
        }

  const { debounceMs, extraKeys } = options
  const extraKeysKey = extraKeys.join('|')
  const stableExtraKeys = useMemo(
    () => extraKeysKey.split('|').filter(Boolean),
    [extraKeysKey],
  )

  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(
    () => parseFilters(searchParams, stableExtraKeys),
    [searchParams, stableExtraKeys],
  )
  const [searchInput, setSearchInput] = useState(filters.search)

  useEffect(() => {
    setSearchInput(filters.search)
  }, [filters.search])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchParams(
        (prev) => {
          const current = parseFilters(prev, stableExtraKeys)
          if (current.search === searchInput) {
            return prev
          }

          return buildSearchParams(
            {
              ...current,
              search: searchInput,
              page: 1,
            },
            stableExtraKeys,
          )
        },
        { replace: true },
      )
    }, debounceMs)

    return () => window.clearTimeout(timer)
  }, [searchInput, debounceMs, setSearchParams, stableExtraKeys])

  const setFilters = useCallback(
    (patch, options = {}) => {
      setSearchParams(
        (prev) => {
          const current = parseFilters(prev, stableExtraKeys)
          const nextPatch = typeof patch === 'function' ? patch(current) : patch
          const next = buildSearchParams(
            {
              ...current,
              ...nextPatch,
            },
            stableExtraKeys,
          )

          return sameParams(prev, next) ? prev : next
        },
        { replace: Boolean(options.replace) },
      )
    },
    [setSearchParams, stableExtraKeys],
  )

  const clearFilters = useCallback(() => {
    setSearchInput('')
    setSearchParams(new URLSearchParams(), { replace: false })
  }, [setSearchParams])

  return {
    filters,
    searchInput,
    setSearchInput,
    setFilters,
    clearFilters,
  }
}

export { parseFilters, buildSearchParams }

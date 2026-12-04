import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  DRIVER_LOCALES,
  driverPaymentLabel,
  driverStatusLabel,
  formatDriverAssignedCount,
  formatDriverDayHeading,
  readStoredDriverLocale,
  storeDriverLocale,
  translateDriver,
} from './driverLocales'

const DriverLocaleContext = createContext(null)

export function DriverLocaleProvider({ children }) {
  const [locale, setLocaleState] = useState(() => readStoredDriverLocale())

  const setLocale = useCallback((next) => {
    const value = next === DRIVER_LOCALES.ar ? DRIVER_LOCALES.ar : DRIVER_LOCALES.en
    setLocaleState(value)
    storeDriverLocale(value)
  }, [])

  const toggleLocale = useCallback(() => {
    setLocale(locale === DRIVER_LOCALES.ar ? DRIVER_LOCALES.en : DRIVER_LOCALES.ar)
  }, [locale, setLocale])

  useEffect(() => {
    const root = document.documentElement
    const previousLang = root.getAttribute('lang')
    const previousDir = root.getAttribute('dir')

    root.setAttribute('lang', locale)
    root.setAttribute('dir', locale === DRIVER_LOCALES.ar ? 'rtl' : 'ltr')

    return () => {
      if (previousLang) root.setAttribute('lang', previousLang)
      else root.removeAttribute('lang')
      if (previousDir) root.setAttribute('dir', previousDir)
      else root.removeAttribute('dir')
    }
  }, [locale])

  const t = useCallback(
    (key, vars) => translateDriver(locale, key, vars),
    [locale],
  )

  const value = useMemo(
    () => ({
      locale,
      isArabic: locale === DRIVER_LOCALES.ar,
      setLocale,
      toggleLocale,
      t,
      statusLabel: (status, fallback) => driverStatusLabel(locale, status, fallback),
      paymentLabel: (method, fallback) => driverPaymentLabel(locale, method, fallback),
      assignedCountLabel: (count) => formatDriverAssignedCount(locale, count),
      dayHeading: (iso, toIsoDate, shiftIsoDate) =>
        formatDriverDayHeading(locale, iso, toIsoDate, shiftIsoDate),
    }),
    [locale, setLocale, toggleLocale, t],
  )

  return (
    <DriverLocaleContext.Provider value={value}>{children}</DriverLocaleContext.Provider>
  )
}

export function useDriverLocale() {
  const context = useContext(DriverLocaleContext)
  if (!context) {
    throw new Error('useDriverLocale must be used within DriverLocaleProvider')
  }
  return context
}

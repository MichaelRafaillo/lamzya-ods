import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../hooks/useTheme'
import UserAvatar from '../components/ui/UserAvatar'
import { DriverLocaleProvider, useDriverLocale } from '../i18n/DriverLocaleContext'

function DriverLayoutChrome() {
  const { user, logout } = useAuth()
  const { toggleTheme, isDark } = useTheme()
  const { t, locale, toggleLocale, isArabic } = useDriverLocale()

  useEffect(() => {
    document.body.className = 'font-inter dashcode-app'
    document.body.id = 'body_class'
  }, [])

  return (
    <div className={`driver-app min-h-screen bg-slate-100 dark:bg-slate-900 flex flex-col${isArabic ? ' driver-app--ar' : ''}`}>
      <header className="driver-app-header sticky top-0 z-40 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
        <div className="px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/assets/images/logo/logo-c.svg"
              className="h-7 w-7 black_logo shrink-0"
              alt=""
            />
            <img
              src="/assets/images/logo/logo-c-white.svg"
              className="h-7 w-7 white_logo shrink-0"
              alt=""
            />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 dark:text-white truncate leading-tight">
                {t('myDeliveries')}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate leading-tight">
                {user?.name || t('driver')}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              className="driver-lang-toggle"
              onClick={toggleLocale}
              aria-label={t('language')}
              title={t('language')}
            >
              {locale === 'ar' ? 'EN' : 'ع'}
            </button>
            <button
              type="button"
              className="driver-app-icon-btn"
              onClick={toggleTheme}
              aria-label={isDark ? t('switchToLight') : t('switchToDark')}
            >
              <Icon
                icon={isDark ? 'heroicons-outline:sun' : 'heroicons-outline:moon'}
                className="text-lg"
              />
            </button>
            <UserAvatar
              src={user?.avatar_url || user?.avatar}
              name={user?.name}
              size="sm"
            />
            <button
              type="button"
              className="driver-app-icon-btn"
              onClick={() => logout()}
              aria-label={t('signOut')}
            >
              <Icon icon="heroicons-outline:logout" className="text-lg" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-lg mx-auto px-3 sm:px-4 pb-8">
        <Outlet />
      </main>
    </div>
  )
}

/**
 * Minimal mobile-first chrome for drivers (no staff sidebar).
 */
export default function DriverLayout() {
  return (
    <DriverLocaleProvider>
      <DriverLayoutChrome />
    </DriverLocaleProvider>
  )
}

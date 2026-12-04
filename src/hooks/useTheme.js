import { useEffect, useState } from 'react'

const THEME_KEY = 'theme'
const SIDEBAR_KEY = 'sideBarType'

function getStoredTheme() {
  return localStorage.getItem(THEME_KEY) || 'light'
}

function getStoredSidebar() {
  return localStorage.getItem(SIDEBAR_KEY) || 'extend'
}

function applyTheme(theme) {
  const root = document.documentElement
  root.classList.remove('light', 'dark', 'semiDark')

  if (theme === 'dark') {
    root.classList.add('dark')
  } else if (theme === 'semiDark') {
    root.classList.add('semiDark', 'light')
  } else {
    root.classList.add('light')
  }

  localStorage.setItem(THEME_KEY, theme)
}

export function useTheme() {
  const [theme, setTheme] = useState(getStoredTheme)

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))
  }

  return { theme, toggleTheme, isDark: theme === 'dark' }
}

export function useSidebarLayout() {
  const [sidebarType, setSidebarType] = useState(getStoredSidebar)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1281 : true,
  )

  useEffect(() => {
    localStorage.setItem(SIDEBAR_KEY, sidebarType)
  }, [sidebarType])

  useEffect(() => {
    const onResize = () => {
      const desktop = window.innerWidth >= 1281
      setIsDesktop(desktop)
      if (desktop) {
        setMobileOpen(false)
      }
    }

    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const toggleCollapsed = () => {
    setSidebarType((prev) => (prev === 'collapsed' ? 'extend' : 'collapsed'))
  }

  return {
    sidebarType,
    isCollapsed: sidebarType === 'collapsed',
    toggleCollapsed,
    mobileOpen,
    openMobile: () => setMobileOpen(true),
    closeMobile: () => setMobileOpen(false),
    isDesktop,
    isSidebarHidden: !isDesktop && !mobileOpen,
  }
}

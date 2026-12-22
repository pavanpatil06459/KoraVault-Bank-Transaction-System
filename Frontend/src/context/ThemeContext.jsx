import { useEffect, useMemo, useState } from 'react'
import { ThemeContext } from './theme-context.js'

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(
    () => localStorage.getItem('koravault_theme') || 'dark',
  )

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.documentElement.style.colorScheme = theme
    document.documentElement.classList.add('theme-changing')
    localStorage.setItem('koravault_theme', theme)

    const timer = window.setTimeout(() => {
      document.documentElement.classList.remove('theme-changing')
    }, 500)

    return () => window.clearTimeout(timer)
  }, [theme])

  const value = useMemo(
    () => ({
      theme,
      toggleTheme: () =>
        setTheme((current) => (current === 'dark' ? 'light' : 'dark')),
    }),
    [theme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

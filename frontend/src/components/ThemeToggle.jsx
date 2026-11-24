import { useEffect, useState } from 'react'

export default function ThemeToggle() {
  const [dark, setDark] = useState(() => localStorage.getItem('wasteroute_theme') === 'dark')

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    localStorage.setItem('wasteroute_theme', dark ? 'dark' : 'light')
  }, [dark])

  return <button type="button" className="theme-toggle" onClick={() => setDark((value) => !value)} aria-label="Toggle theme">{dark ? '☀️ Light' : '🌙 Dark'}</button>
}

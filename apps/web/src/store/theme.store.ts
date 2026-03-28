import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface ThemeStore {
  theme: 'light' | 'dark'
  toggleTheme: () => void
  setTheme: (theme: 'light' | 'dark') => void
}

export const useThemeStore = create<ThemeStore>()(
  persist(
    (set) => ({
      theme: 'light',
      toggleTheme: () =>
        set((state) => {
          const next = state.theme === 'light' ? 'dark' : 'light'
          document.documentElement.classList.toggle('dark', next === 'dark')
          return { theme: next }
        }),
      setTheme: (theme) => {
        document.documentElement.classList.toggle('dark', theme === 'dark')
        set({ theme })
      },
    }),
    { name: 'parakh-theme' },
  ),
)

// Initialize theme on load
export function initTheme() {
  const stored = localStorage.getItem('parakh-theme')
  if (stored) {
    try {
      const parsed = JSON.parse(stored) as { state?: { theme?: string } }
      if (parsed.state?.theme === 'dark') {
        document.documentElement.classList.add('dark')
      }
    } catch {
      /* noop */
    }
  }
}

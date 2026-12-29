import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/vazirmatn/400.css'
import '@fontsource/vazirmatn/500.css'
import '@fontsource/vazirmatn/600.css'
import '@fontsource/vazirmatn/700.css'
import './shared/i18n/index'
import './styles/App.css'
import App from './app/App'

;(window as Window & { __ASE_APP_MOUNTED__?: boolean }).__ASE_APP_MOUNTED__ = true

// Recover gracefully if a lazy-loaded JS chunk drops mid-transfer on unstable networks.
const CHUNK_RELOAD_KEY = 'ase:chunk-reload-at'
window.addEventListener('vite:preloadError', (event) => {
  try {
    const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0)
    if (Date.now() - last > 30_000) {
      sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()))
      event.preventDefault()
      window.location.reload()
    }
  } catch {
    // Ignore storage access errors in restricted browsing modes.
  }
})

const LOADER_MIN_MS = 750
const loaderStart = performance.now()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

function hideAppLoader() {
  const loader = document.getElementById('app-loading')
  if (!loader) return
  loader.classList.add('app-loading--hidden')
  window.setTimeout(() => loader.remove(), 500)
}

// Wait for React to commit its first paint, then keep the loader up for a short
// minimum so it never flashes, before fading it out.
requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    const elapsed = performance.now() - loaderStart
    window.setTimeout(hideAppLoader, Math.max(0, LOADER_MIN_MS - elapsed))
  })
})

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/styles/styles.css'
import App from '@/app/App'
// Marca de la recarga que se hace cuando los mocks no cargan (ver enableMocking).
const MOCKS_RELOAD_KEY = 'castro-mocks-reload'

async function enableMocking() {
  if (!import.meta.env.DEV || import.meta.env.VITE_USE_MOCKS !== 'true') return
  try {
    const { worker } = await import('@/app/mocks/browser')
    await worker.start({ onUnhandledRequest: 'bypass' })
    sessionStorage.removeItem(MOCKS_RELOAD_KEY)
  } catch (error) {
    // Chrome corta los pedidos en curso cuando Windows avisa un cambio de red
    // (net::ERR_NETWORK_CHANGED), aunque vayan a localhost. Si le toca a la carga
    // de los mocks, reintentar el import no sirve: Chrome recuerda la falla. Se
    // recarga la página una sola vez; si vuelve a fallar, sigue sin mocks.
    if (!sessionStorage.getItem(MOCKS_RELOAD_KEY)) {
      sessionStorage.setItem(MOCKS_RELOAD_KEY, '1')
      location.reload()
      await new Promise(() => {}) // no renderiza mientras recarga
    }
    sessionStorage.removeItem(MOCKS_RELOAD_KEY)
    throw error
  }
}
void enableMocking()
  .catch((error: unknown) => {
    // El catch va antes del then para que la app renderice igual: si falla el
    // Service Worker, sin esto quedaria una pantalla en blanco sin explicacion.
    console.error(
      '[mocks] No se pudieron iniciar; la app arranca sin ellos y los ' +
        'requests van a salir al backend real.',
      error,
    )
  })
  .then(() => {
    createRoot(document.getElementById('root')!).render(
      <StrictMode>
        <App />
      </StrictMode>,
    )
  })
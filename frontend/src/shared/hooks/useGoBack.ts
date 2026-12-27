import { useCallback, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'

/** La URL de cada pantalla con "Volver", por su lugar en el historial. Sobrevive a una recarga. */
const PATHS_KEY = 'castro-back-paths'

/** El lugar de la pantalla en el historial de la app: 0 si se abrió la URL directo (lo escribe react-router). */
function historyIndex(): number {
  const state = window.history.state as { idx?: number } | null
  return state?.idx ?? 0
}

function readPaths(): Record<string, string> {
  try {
    return JSON.parse(sessionStorage.getItem(PATHS_KEY) ?? '{}') as Record<string, string>
  } catch {
    return {}
  }
}

/**
 * "Volver" de verdad: a la pantalla desde la que se llegó, como el botón del
 * navegador. Si se abrió la URL directo no hay a dónde, y va a `fallback`.
 *
 * - `goBack()`: la flecha, "Cancelar" y el final de un formulario que se abrió
 *   desde la pantalla a la que se vuelve.
 * - `leaveTo(path)`: salir a una pantalla en particular sin que "Volver"
 *   regrese a esta (del alta al detalle de lo creado, de lo eliminado a su
 *   listado). Si se venía de esa misma pantalla, no la repite.
 */
export function useGoBack(fallback: string) {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  useEffect(() => {
    sessionStorage.setItem(PATHS_KEY, JSON.stringify({ ...readPaths(), [historyIndex()]: pathname }))
  }, [pathname])

  const goBack = useCallback(() => {
    if (historyIndex() > 0) void navigate(-1)
    // Reemplaza: si no, el "Volver" de la pantalla siguiente regresaría a esta.
    else void navigate(fallback, { replace: true })
  }, [navigate, fallback])

  const leaveTo = useCallback(
    (path: string) => {
      const index = historyIndex()
      if (index > 0 && readPaths()[index - 1] === path) void navigate(-1)
      else void navigate(path, { replace: true })
    },
    [navigate],
  )

  return { goBack, leaveTo }
}

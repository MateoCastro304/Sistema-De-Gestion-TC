import type { MouseEvent } from 'react'
import { Link } from 'react-router'
import { useGoBack } from '@/shared/hooks/useGoBack'

interface BackLinkProps {
  /** A dónde va si se abrió la URL directo: el listado, el panel o la pantalla de la que cuelga. */
  fallback: string
  /** En un formulario: qué hacer en vez de volver (pedir confirmación si hay cambios). */
  onBack?: () => void
}

/**
 * "← Volver", arriba del título: a la pantalla desde la que se llegó, no a una
 * fija. Es un enlace, así que Ctrl + clic abre `fallback` en otra pestaña.
 */
export function BackLink({ fallback, onBack }: BackLinkProps) {
  const { goBack } = useGoBack(fallback)

  const handleClick = (event: MouseEvent) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (onBack) onBack()
    else goBack()
  }

  return (
    <Link to={fallback} className="back-link" onClick={handleClick}>
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      Volver
    </Link>
  )
}

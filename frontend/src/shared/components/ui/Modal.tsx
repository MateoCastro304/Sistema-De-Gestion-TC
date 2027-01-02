import { useEffect, useId, useRef } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/shared/lib/cn'
import { IconTrash } from './IconTrash'

/** `xl` (1100 px) es la ventana de un visor de archivos (DTC-245). */
type ModalSize = 'sm' | 'md' | 'lg' | 'xl'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  size?: ModalSize
  /** `danger` es la confirmación de un borrado: suma el ícono y el rojo. */
  tone?: 'default' | 'danger'
  children: ReactNode
  /** Optional footer, typically the action buttons. */
  footer?: ReactNode
  /**
   * Sin la × de la cabecera, para cuando el pie ya trae su propio "Cerrar"
   * (el visor de archivos del prototipo). Escape y el click afuera siguen cerrando.
   */
  closeButton?: boolean
}

/** Las ventanas abiertas, de la de abajo a la de arriba: Escape cierra solo la última. */
const openModals: string[] = []
/** Los Escape que ya cerraron una ventana: el mismo no cierra también la de abajo. */
const handledEscapes = new WeakSet<Event>()

/**
 * Floating dialog rendered through a portal on `document.body`.
 * Closes on Escape and on scrim click, and locks body scroll while open.
 * Con una ventana encima de otra, Escape cierra solo la de arriba.
 * El click en el fondo cuenta solo si empezó y terminó ahí: seleccionar texto
 * adentro y soltar el botón afuera no la cierra.
 */
export function Modal({
  open,
  onClose,
  title,
  size = 'md',
  tone = 'default',
  children,
  footer,
  closeButton = true,
}: ModalProps) {
  // Si el botón del mouse se apretó sobre el fondo y no dentro de la ventana.
  const pressedOnScrim = useRef(false)
  const id = useId()

  const onScrimMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    pressedOnScrim.current = event.target === event.currentTarget
  }

  const onScrimClick = (event: MouseEvent<HTMLDivElement>) => {
    const closes = pressedOnScrim.current && event.target === event.currentTarget
    pressedOnScrim.current = false
    if (closes) onClose()
  }

  // Aparte del de Escape: si `onClose` cambia, la ventana no pierde su lugar en la pila.
  useEffect(() => {
    if (!open) return
    openModals.push(id)
    document.body.style.overflow = 'hidden'

    return () => {
      openModals.splice(openModals.indexOf(id), 1)
      if (openModals.length === 0) document.body.style.overflow = ''
    }
  }, [open, id])

  useEffect(() => {
    if (!open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || handledEscapes.has(event) || openModals.at(-1) !== id) return
      handledEscapes.add(event)
      onClose()
    }

    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose, id])

  if (!open) return null

  return createPortal(
    <div className="modal-scrim" onMouseDown={onScrimMouseDown} onClick={onScrimClick}>
      <div
        className={cn(
          'modal',
          size === 'sm' && 'modal--sm',
          size === 'lg' && 'modal--lg',
          size === 'xl' && 'modal--xl',
          tone === 'danger' && 'modal--danger',
        )}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        {tone === 'danger' && (
          <span className="modal__icon" aria-hidden="true">
            <IconTrash />
          </span>
        )}
        <header className="modal__header">
          <h2 className="modal__title">{title}</h2>
          {closeButton && (
            <button
              type="button"
              className="modal__close"
              onClick={onClose}
              aria-label="Cerrar"
            >
              &times;
            </button>
          )}
        </header>

        <div className="modal__body">{children}</div>

        {footer && (
          <footer className="modal__footer">{footer}</footer>
        )}
      </div>
    </div>,
    document.body,
  )
}

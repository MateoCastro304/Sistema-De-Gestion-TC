import { useId, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { FieldLabel } from '@/shared/components/ui'
import { cn } from '@/shared/lib/cn'
import { useManagerFilterOptions } from '../api/quotations.queries'
import type { ManagerFilterOption } from '../types/quotation'

interface ManagerFilterProps {
  id: string
  /** `id` del encargado elegido; vacío si no hay ninguno. */
  value: string
  /** Al elegir un encargado viaja también su fábrica; al vaciarlo, `null`. */
  onSelect: (manager: ManagerFilterOption | null) => void
}

function fullName(manager: ManagerFilterOption): string {
  return `${manager.firstName} ${manager.lastName}`.trim()
}

/**
 * Filtro "Cliente" del listado de cotizaciones (CU-15): buscador de encargados
 * de todas las fábricas, con los dados de baja. Cada opción muestra su fábrica
 * y al elegirla se completa el filtro "Fábrica". Mismo patrón combobox que el
 * "Encargado cliente" de la solicitud (el foco queda en el campo).
 */
export function ManagerFilter({ id, value, onSelect }: ManagerFilterProps) {
  const listId = useId()
  // Lo que se está escribiendo; `null` cuando se muestra el encargado elegido.
  const [typing, setTyping] = useState<string | null>(null)
  const [pickedLabel, setPickedLabel] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  const { data: options = [], isFetching, isError } = useManagerFilterOptions(typing ?? '', open)

  const text = typing ?? (value ? pickedLabel : '')

  function choose(manager: ManagerFilterOption) {
    setPickedLabel(fullName(manager))
    setTyping(null)
    setOpen(false)
    onSelect(manager)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!open) return
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault()
        setActiveIndex((index) => Math.min(index + 1, options.length - 1))
        return
      case 'ArrowUp':
        event.preventDefault()
        setActiveIndex((index) => Math.max(index - 1, 0))
        return
      case 'Enter':
        event.preventDefault()
        if (options[activeIndex]) choose(options[activeIndex])
        return
      case 'Escape':
        event.preventDefault()
        setOpen(false)
        return
    }
  }

  return (
    <div className="form-field manager-filter">
      <FieldLabel htmlFor={id}>Cliente</FieldLabel>
      <input
        id={id}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && options[activeIndex] ? `${listId}-${activeIndex}` : undefined}
        className="form-field__input"
        placeholder="Todos los encargados"
        value={text}
        onChange={(event) => {
          const next = event.target.value
          setTyping(next)
          setActiveIndex(0)
          setOpen(true)
          // Al borrar todo el texto se quita el encargado del filtro.
          if (next === '' && value) onSelect(null)
        }}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onBlur={() => {
          setOpen(false)
          // Lo escrito sin elegir no filtra: se vuelve al encargado elegido, si hay.
          setTyping(null)
        }}
        onKeyDown={handleKeyDown}
      />

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Resultados de la búsqueda"
          className="inline-list"
          onMouseDown={(event) => event.preventDefault()}
        >
          {options.map((manager, index) => (
            <li
              key={`${manager.factoryId}-${manager.id}`}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              className={cn('select__option', index === activeIndex && 'select__option--active')}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(manager)}
            >
              <span className="option-text">
                <span>{fullName(manager)}</span>
                <span className="option-text__sub">{manager.factory.legalName}</span>
              </span>
            </li>
          ))}
          {options.length === 0 && (
            <li className="inline-list__empty" role="presentation">
              {isError
                ? 'No se pudieron buscar los encargados. Intentá de nuevo.'
                : isFetching
                  ? 'Buscando…'
                  : 'No hay encargados con ese nombre.'}
            </li>
          )}
        </ul>
      )}
    </div>
  )
}

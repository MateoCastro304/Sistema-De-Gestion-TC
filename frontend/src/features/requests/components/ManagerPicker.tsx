import { useId, useState } from 'react'
import type { KeyboardEvent, Ref } from 'react'
import { Button } from '@/shared/components/ui'
import { cn } from '@/shared/lib/cn'
import { useRequesterOptions } from '../api/quotation-requests.queries'
import type { RequesterOption } from '../types/quotation-request'

interface ManagerPickerProps {
  id: string
  selected: RequesterOption | null
  onSelect: (manager: RequesterOption | null) => void
  onBlur?: () => void
  /** Error del formulario ("Elegí el encargado cliente solicitante") o de la API (400 / 422). */
  error?: string
  /** react-hook-form lo usa para enfocar el buscador cuando hay error. */
  ref?: Ref<HTMLInputElement>
}

function fullName(manager: RequesterOption): string {
  return `${manager.firstName} ${manager.lastName ?? ''}`.trim()
}

/**
 * Buscador "Encargado cliente" del alta de la solicitud (CU-13), como el del
 * prototipo: al hacer clic muestra los primeros 8 encargados activos de
 * fábricas activas, y al tipear, los que coinciden por nombre, apellido,
 * mail o fábrica. Al elegir uno se ve su tarjeta con su fábrica.
 *
 * Misma forma que el buscador "Empleado" del alta de usuario: patrón
 * combobox con lista, el foco se queda en el input y la opción resaltada se
 * anuncia con aria-activedescendant.
 */
export function ManagerPicker({ id, selected, onSelect, onBlur, error, ref }: ManagerPickerProps) {
  const listId = useId()
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)

  // Se pide solo con la lista abierta: sin texto, los primeros 8.
  const { data: options = [], isFetching, isError } = useRequesterOptions(search, open)

  function choose(manager: RequesterOption) {
    onSelect(manager)
    setSearch('')
    setOpen(false)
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
        // Sin esto Enter mandaría el formulario con el buscador a medias.
        event.preventDefault()
        if (options[activeIndex]) choose(options[activeIndex])
        return
      case 'Escape':
        event.preventDefault()
        setOpen(false)
        return
    }
  }

  if (selected) {
    return (
      <div className={cn('form-field form-field--full', error && 'form-field--error')}>
        <span className="form-field__label" id={`${id}-label`}>
          Encargado cliente
        </span>
        <div className="picked-card" aria-labelledby={`${id}-label`} role="group">
          <div className="picked-card__text">
            <strong>{fullName(selected)}</strong>
            <span>{selected.factory.legalName}</span>
          </div>
          <Button variant="outline" onClick={() => onSelect(null)}>
            Cambiar
          </Button>
        </div>
        {error && <span className="form-field__error">{error}</span>}
      </div>
    )
  }

  return (
    <div className={cn('form-field form-field--full', error && 'form-field--error')}>
      <label className="form-field__label" htmlFor={id}>
        Encargado cliente
      </label>
      <input
        ref={ref}
        id={id}
        type="text"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && options[activeIndex] ? `${listId}-${activeIndex}` : undefined}
        aria-invalid={error ? true : undefined}
        className="form-field__input"
        placeholder="Buscar por nombre, apellido, mail o fábrica"
        value={search}
        onChange={(event) => {
          setSearch(event.target.value)
          setActiveIndex(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        // Si se cerró con Escape, un clic la vuelve a abrir sin salir del campo.
        onClick={() => setOpen(true)}
        onBlur={() => {
          setOpen(false)
          onBlur?.()
        }}
        onKeyDown={handleKeyDown}
      />

      {open && (
        <ul
          id={listId}
          role="listbox"
          // No "Encargados": buscar el campo por su rótulo también encontraría la lista.
          aria-label="Resultados de la búsqueda"
          className="inline-list"
          // El foco se queda en el input: sin esto el click en una opción lo
          // sacaba, el onBlur cerraba la lista y el click no llegaba.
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
                <span className="option-text__sub">
                  {manager.mail ? `${manager.factory.legalName} · ${manager.mail}` : manager.factory.legalName}
                </span>
              </span>
            </li>
          ))}
          {options.length === 0 && (
            <li className="inline-list__empty" role="presentation">
              {isError
                ? 'No se pudieron buscar los encargados. Intentá de nuevo.'
                : isFetching
                  ? 'Buscando…'
                  : 'No hay encargados activos con ese nombre.'}
            </li>
          )}
        </ul>
      )}

      {error ? (
        <span className="form-field__error">{error}</span>
      ) : (
        <span className="form-field__hint">
          Solo aparecen los encargados activos de fábricas activas. Al elegirlo se recupera su fábrica.
        </span>
      )}
    </div>
  )
}

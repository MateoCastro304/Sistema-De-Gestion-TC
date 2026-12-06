import type { ReactNode } from 'react'

interface FieldLabelProps {
  children: ReactNode
  /** El campo al que nombra (`<label htmlFor>`). */
  htmlFor?: string
  /** Para nombrar un grupo con `aria-labelledby` (radios, un buscador ya elegido). */
  id?: string
  /** `span` cuando no nombra a un control nativo (un grupo de radios). */
  as?: 'label' | 'span'
  /** Campo obligatorio: un "*" rojo al lado del rótulo. */
  required?: boolean
  /** Campo opcional: "Opcional" en gris, afuera del rótulo. */
  optional?: boolean
}

/**
 * Rótulo de un campo de formulario, como el prototipo: los obligatorios con
 * "*" en rojo y los opcionales con "Opcional" al lado. Ni el "*" ni
 * "Opcional" forman parte del rótulo ni del nombre accesible del campo.
 */
export function FieldLabel({ children, htmlFor, id, as = 'label', required = false, optional = false }: FieldLabelProps) {
  const label =
    as === 'span' ? (
      <span className="form-field__label" id={id}>
        {children}
      </span>
    ) : (
      <label className="form-field__label" htmlFor={htmlFor} id={id}>
        {children}
      </label>
    )

  if (!required && !optional) return label
  // Las marcas van al lado del rótulo y no adentro: así el texto del rótulo
  // (y el nombre del campo) es solo el nombre, sin "*" ni "Opcional".
  return (
    <span className="form-field__label-row">
      {label}
      {required && (
        <span className="form-field__required" aria-hidden="true">
          *
        </span>
      )}
      {optional && <span className="form-field__optional">Opcional</span>}
    </span>
  )
}

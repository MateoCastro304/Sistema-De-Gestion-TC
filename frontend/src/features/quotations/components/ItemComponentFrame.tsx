import type { ReactNode } from 'react'
import type { ItemType } from '../types/quotation'
import { componentTrail } from '../utils/itemText'

interface ItemComponentFrameProps {
  /** Si se edita un componente que ya estaba en la lista (no uno nuevo). */
  editing: boolean
  /** En qué nivel está: 1 para un componente del ítem, 2 para uno de un componente… */
  level: number
  /** La descripción y el tipo del que lo contiene. */
  parent: { description: string; type: ItemType }
  /** Las descripciones de los que lo contienen, desde el ítem, y la de este componente. */
  trail: string[]
  /** "Eje · 2 por conjunto": los demás componentes del que lo contiene. */
  siblings: string[]
  /** La barra de pasos del componente. */
  steps: ReactNode
  children: ReactNode
}

/**
 * El recuadro de un componente que se está cargando, adentro del paso
 * "Componentes" (CU-14.2, prototipo `compCtx`): a qué se agrega, la ruta
 * desde el ítem, los que ya están, sus propios pasos y su contenido.
 */
export function ItemComponentFrame({ editing, level, parent, trail, siblings, steps, children }: ItemComponentFrameProps) {
  const parentName = parent.description.trim() || (parent.type === 'REPAIR' ? 'la reparación' : 'el conjunto')
  const current = trail[trail.length - 1]?.trim() || (editing ? 'componente' : 'nuevo componente')

  return (
    <div className="item-comp">
      <div className="item-comp__head">
        <span className="item-comp__icon" aria-hidden="true">
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 2.6 17 6v8l-7 3.4L3 14V6zM3 6l7 3.4L17 6M10 9.4v8" />
          </svg>
        </span>
        <div className="item-comp__text">
          <span className="item-comp__kicker">
            {(editing ? 'Editando componente' : 'Nuevo componente') + (level > 1 ? ` · nivel ${level}` : '')}
          </span>
          <h3 className="item-comp__title">
            {editing ? 'Componente de ' : 'Agregando un componente a '}«{parentName}»
          </h3>
          <span className="item-comp__ruta">
            {componentTrail([...trail.slice(0, -1).map((name) => name.trim() || 'Conjunto'), current])}
          </span>
          <p className="item-comp__help">
            Cargá la pieza, la cantidad por conjunto y sus costos (material, procesos, tercerizados…) en estos pasos.
            Cuando lo agregues, volvés a la lista de componentes.
          </p>
          {siblings.length > 0 && (
            <div className="item-comp__ya">
              <span className="item-comp__ya-tit">Ya en el conjunto:</span>
              {siblings.map((sibling, index) => (
                <span key={index} className="item-comp__chip">
                  {sibling}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      {steps}
      <div className="item-comp__body">{children}</div>
    </div>
  )
}

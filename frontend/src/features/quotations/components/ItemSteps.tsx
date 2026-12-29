import { cn } from '@/shared/lib/cn'
import { stepLabel, stepOrder } from '../schemas/item.schema'

interface ItemStepsProps {
  /** Los pasos en el orden del tipo de ítem (`stepOrder`); por omisión, los de una pieza individual. */
  order?: number[]
  current: number
  /** El paso más avanzado al que se llegó: él y los anteriores en el orden se ven activos. */
  reached: number
  onGo: (step: number) => void
  /** Los pasos de un componente, como pestañas adentro de su recuadro. */
  component?: boolean
}

/** La barra de pasos de la carga del ítem o de un componente: uno por cada paso, todos se pueden abrir. */
export function ItemSteps({ order = stepOrder('SINGLE_PART'), current, reached, onGo, component = false }: ItemStepsProps) {
  const reachedPosition = order.indexOf(reached)
  return (
    <nav
      className={cn('item-steps', component && 'item-steps--comp')}
      aria-label={component ? 'Pasos del componente' : 'Pasos del ítem'}
    >
      <div className="item-steps__list">
        {order.map((step, position) => (
          <button
            key={step}
            type="button"
            className={cn(
              'item-steps__step',
              step === current && 'item-steps__step--current',
              step !== current && position <= reachedPosition && 'item-steps__step--reached',
            )}
            aria-current={step === current ? 'step' : undefined}
            onClick={() => onGo(step)}
          >
            <span className="item-steps__number">{position + 1}</span>
            {stepLabel(step, component)}
          </button>
        ))}
      </div>
    </nav>
  )
}

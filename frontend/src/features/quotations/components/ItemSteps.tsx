import { cn } from '@/shared/lib/cn'
import { ITEM_STEPS } from '../schemas/item.schema'

interface ItemStepsProps {
  current: number
  /** El paso más avanzado al que se llegó: los anteriores se ven activos. */
  reached: number
  onGo: (step: number) => void
}

/** La barra de pasos de la carga del ítem: uno por cada paso visible, todos se pueden abrir. */
export function ItemSteps({ current, reached, onGo }: ItemStepsProps) {
  return (
    <nav className="item-steps" aria-label="Pasos del ítem">
      <div className="item-steps__list">
        {ITEM_STEPS.map((label, step) => (
          <button
            key={label}
            type="button"
            className={cn(
              'item-steps__step',
              step === current && 'item-steps__step--current',
              step !== current && step <= reached && 'item-steps__step--reached',
            )}
            aria-current={step === current ? 'step' : undefined}
            onClick={() => onGo(step)}
          >
            <span className="item-steps__number">{step + 1}</span>
            {label}
          </button>
        ))}
      </div>
    </nav>
  )
}

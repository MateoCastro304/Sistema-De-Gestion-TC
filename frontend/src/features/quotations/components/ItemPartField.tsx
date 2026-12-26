import type { UseFormReturn } from 'react-hook-form'
import { usePartHistory, type Part, type PartWithCount } from '@/features/parts'
import { Button, FieldLabel, Input } from '@/shared/components/ui'
import { cn } from '@/shared/lib/cn'
import { normalizeText as comparableText } from '@/shared/lib/normalizeText'
import type { ItemFormValues } from '../schemas/item.schema'
import { partLabel } from '../utils/format'
import { issuedCountText, partName } from '../utils/itemText'
import { historyCount, historyHint, historyLine, historyQuery } from '../utils/partHistory'
import { OptionCard } from './OptionCard'
import type { PartLookup } from './usePartLookup'

/** Topes del contrato (§3.13): el campo no deja escribir más. */
const MAX = { drawingNumber: 60, revision: 20, variant: 500, name: 120 }

interface ItemPartFieldProps {
  form: UseFormReturn<ItemFormValues>
  lookup: PartLookup
  /** La fábrica de la solicitud: el historial es de sus piezas. */
  factoryId: string
  /** "OxyCAM": la fábrica de la solicitud. */
  factoryName: string
  /**
   * Abre el historial de cotizaciones del plano (o del código interno) indicado
   * (CU-16). Sin él, el campo no ofrece "Consultar historial".
   */
  onOpenHistory?: (query: string) => void
  /** En la edición, la pieza del ítem (bloqueada) y sus cotizaciones emitidas si se conocen. */
  locked?: { part: Part; issuedQuotationCount?: number }
}

function InfoNotice({ children }: { children: string }) {
  return (
    <div className="form-notice">
      <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M10 9v5M10 6.2v.01M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0" />
      </svg>
      <p>{children}</p>
    </div>
  )
}

function LockIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5.5 9V6.5a4.5 4.5 0 0 1 9 0V9M4.5 9h11v8h-11z" />
    </svg>
  )
}

/** "código · nombre" de una pieza sin plano (prototipo, `spLbl`). */
const withoutDrawingLabel = (part: Part) => `${part.internalCode ?? ''} · ${part.name}`

/**
 * El bloque "Pieza" (CU-14.1, paso 4; HU-14.1, escenarios 1 a 14): busca por
 * número de plano y revisión entre las piezas de la fábrica, o elige una
 * pieza sin plano. Lo que encuentra la búsqueda llega en `lookup`.
 */
export function ItemPartField({ form, lookup, factoryId, factoryName, onOpenHistory, locked }: ItemPartFieldProps) {
  const { register, setValue, watch, formState } = form
  const errors = formState.errors.part
  const part = watch('part')
  const set = <K extends keyof ItemFormValues['part']>(key: K, value: ItemFormValues['part'][K]) =>
    setValue(`part.${key}`, value as never, { shouldDirty: true })

  /** Cambia el plano o la revisión: lo elegido sobre la búsqueda anterior ya no vale. */
  const resetChoice = () => {
    set('choice', '')
    set('partId', null)
  }

  /** Elige una pieza existente y precarga la descripción con su nombre si estaba vacía (escenario 5). */
  const chooseExisting = (chosen: PartWithCount) => {
    set('choice', 'EXISTING')
    set('partId', chosen.id)
    const { description, prefilledDescription } = form.getValues()
    if (description.trim() === '' || description === prefilledDescription) {
      setValue('description', chosen.name, { shouldDirty: true })
      setValue('prefilledDescription', chosen.name)
    }
  }

  const choiceError = errors?.choice?.message

  if (locked) {
    return (
      <>
        <PartTitle factoryName={factoryName} />
        <div className="item-part-locked">
          <span className="item-part-locked__title">{partLabel(locked.part)}</span>
          <span className="item-part-locked__name">
            {partName(locked.part)}
            {locked.issuedQuotationCount !== undefined && ` · ${issuedCountText(locked.issuedQuotationCount)}`}
          </span>
          <span className="item-locked">
            <LockIcon />
            La pieza vinculada no se puede modificar.
          </span>
        </div>
      </>
    )
  }

  const drawingText =
    part.drawingNumber.trim() + (part.revision.trim() ? ` rev. ${part.revision.trim()}` : ' (sin revisión)')
  const showName =
    lookup.status === 'new' ||
    (lookup.status === 'exact' && part.choice === 'NEW_VARIANT') ||
    (lookup.status === 'other' && part.choice === 'NEW_REVISION') ||
    (!part.withDrawing && part.choice === 'NEW_WITHOUT_DRAWING')

  return (
    <>
      <PartTitle factoryName={factoryName} />
      <span className="segmented">
        <button
          type="button"
          className={cn('segmented__option', part.withDrawing && 'segmented__option--on')}
          aria-pressed={part.withDrawing}
          onClick={() => {
            set('withDrawing', true)
            resetChoice()
          }}
        >
          Con número de plano
        </button>
        <button
          type="button"
          className={cn('segmented__option', !part.withDrawing && 'segmented__option--on')}
          aria-pressed={!part.withDrawing}
          onClick={() => {
            set('withDrawing', false)
            resetChoice()
          }}
        >
          Sin número de plano
        </button>
      </span>

      {part.withDrawing ? (
        <>
          <div className="item-grid">
            <Input
              label="N.º de plano"
              required
              placeholder="Ej: P-450"
              autoComplete="off"
              maxLength={MAX.drawingNumber}
              error={errors?.drawingNumber?.message}
              {...register('part.drawingNumber', { onChange: resetChoice })}
            />
            <Input
              label="Revisión"
              optional
              placeholder="Ej: B"
              autoComplete="off"
              maxLength={MAX.revision}
              {...register('part.revision', { onChange: resetChoice })}
            />
          </div>

          {lookup.status === 'empty' && (
            <span className="item-muted">Ingresá el número de plano para buscar la pieza.</span>
          )}

          {lookup.status === 'exact' && (
            <>
              <InfoNotice>
                {`La pieza ${drawingText} ya existe en ${factoryName}. Confirmá que el ítem corresponde a esa pieza o indicá que es una variante nueva.`}
              </InfoNotice>
              <div className="item-options">
                {lookup.exactMatches.map((match) => (
                  <OptionCard
                    key={match.id}
                    selected={part.choice === 'EXISTING' && part.partId === match.id}
                    onClick={() => chooseExisting(match)}
                  >
                    <PartText part={match} />
                  </OptionCard>
                ))}
              </div>
              <OptionCard dashed selected={part.choice === 'NEW_VARIANT'} onClick={() => {
                set('choice', 'NEW_VARIANT')
                set('partId', null)
              }}>
                <span className="option-card__text">
                  <span className="option-card__title">Es una variante nueva</span>
                  <span className="option-card__meta">
                    Misma pieza y revisión con una diferencia: se registra como pieza distinta.
                  </span>
                </span>
              </OptionCard>
              {part.choice === 'NEW_VARIANT' && (
                <div className="form-field">
                  <FieldLabel htmlFor="item-part-variant" required>
                    En qué se diferencia de la pieza existente
                  </FieldLabel>
                  <textarea
                    id="item-part-variant"
                    className="form-field__textarea"
                    rows={3}
                    maxLength={MAX.variant}
                    placeholder="Ej: agujeros pasantes de 18 mm en lugar de 16 mm"
                    aria-invalid={errors?.variant ? true : undefined}
                    {...register('part.variant')}
                  />
                  {errors?.variant && <span className="form-field__error">{errors.variant.message}</span>}
                </div>
              )}
            </>
          )}

          {lookup.status === 'other' && (
            <>
              <InfoNotice>{`El plano existe en ${factoryName} con otras revisiones o variantes. ¿Es una revisión nueva?`}</InfoNotice>
              <ul className="item-versions">
                {lookup.otherVersions.map((version) => (
                  <li key={version.id} className="item-versions__row">
                    <span className="item-versions__text">
                      <span className="item-versions__title">{partLabel(version)}</span>
                      <span className="item-versions__name">{partName(version)}</span>
                    </span>
                    <span className="item-count">{issuedCountText(version.issuedQuotationCount)}</span>
                  </li>
                ))}
              </ul>
              <OptionCard dashed selected={part.choice === 'NEW_REVISION'} onClick={() => set('choice', 'NEW_REVISION')}>
                <span className="option-card__text">
                  <span className="option-card__title">Registrar como revisión nueva</span>
                  <span className="option-card__meta">Se registra una pieza distinta con el mismo número de plano.</span>
                </span>
              </OptionCard>
            </>
          )}

          {lookup.status === 'new' && (
            <InfoNotice>
              {`No hay ninguna pieza con ese plano en ${factoryName}: al confirmar el ítem se registra como pieza nueva de esta fábrica.`}
            </InfoNotice>
          )}
        </>
      ) : (
        <WithoutDrawing form={form} lookup={lookup} factoryName={factoryName} onChoose={chooseExisting} />
      )}

      {onOpenHistory && (
        <PartHistoryEntry
          factoryId={factoryId}
          factoryName={factoryName}
          part={part}
          query={historyQuery(part, lookup.withoutDrawing)}
          onOpen={onOpenHistory}
        />
      )}

      {showName && (
        <Input
          label="Nombre de la pieza"
          required
          full
          placeholder='Ej: Brida ciega 4"'
          autoComplete="off"
          maxLength={MAX.name}
          error={errors?.name?.message}
          {...register('part.name')}
        />
      )}

      {choiceError && <FieldError message={choiceError} />}
    </>
  )
}

interface PartHistoryEntryProps {
  factoryId: string
  factoryName: string
  part: ItemFormValues['part']
  /** El plano o el código interno a consultar; vacío si todavía no hay. */
  query: string
  onOpen: (query: string) => void
}

/**
 * "Consultar historial" y cuántas cotizaciones emitidas tiene lo que se escribió
 * (CU-16, escenario 1): se habilita con un plano escrito o una pieza sin plano elegida.
 */
function PartHistoryEntry({ factoryId, factoryName, part, query, onOpen }: PartHistoryEntryProps) {
  const history = usePartHistory(factoryId, query)
  return (
    <div className="item-history-row">
      <Button
        variant="primary"
        className="item-history-btn"
        disabled={query === ''}
        title={historyHint(part, query, factoryName)}
        onClick={() => onOpen(query)}
      >
        Consultar historial
      </Button>
      {query !== '' && history.data && (
        <span className="item-history-hint">{historyLine(historyCount(history.data), query, factoryName)}</span>
      )}
    </div>
  )
}

function PartTitle({ factoryName }: { factoryName: string }) {
  return (
    <div className="item-section-title">
      <h3>Pieza</h3>
      <span className="item-section-title__text">
        {`Se busca por número de plano y revisión entre las piezas de ${factoryName}, sin distinguir mayúsculas, espacios ni guiones.`}
      </span>
    </div>
  )
}

/** Título, nombre y cotizaciones emitidas de una pieza encontrada. */
function PartText({ part }: { part: PartWithCount }) {
  return (
    <span className="option-card__text">
      <span className="option-card__title">{partLabel(part)}</span>
      <span className="option-card__meta">{partName(part)}</span>
      <span className="item-count">{issuedCountText(part.issuedQuotationCount)}</span>
    </span>
  )
}

function FieldError({ message }: { message: string }) {
  return (
    <span className="item-error" role="alert">
      <span className="item-error__icon" aria-hidden="true">
        !
      </span>
      {message}
    </span>
  )
}

interface WithoutDrawingProps {
  form: UseFormReturn<ItemFormValues>
  lookup: PartLookup
  factoryName: string
  onChoose: (part: PartWithCount) => void
}

/**
 * Las piezas sin plano de la fábrica (escenarios 11 a 14). El prototipo las
 * ofrece en un campo con sugerencias; acá las sugerencias se ven debajo del
 * campo, filtradas por lo que se escribe, y se elige una con un clic.
 */
function WithoutDrawing({ form, lookup, factoryName, onChoose }: WithoutDrawingProps) {
  const { setValue, watch } = form
  const part = watch('part')
  const selected = part.choice === 'EXISTING' ? lookup.withoutDrawing.find((p) => p.id === part.partId) : undefined
  const isNew = part.choice === 'NEW_WITHOUT_DRAWING'
  const filter = comparableText(part.filter)
  const matches = lookup.withoutDrawing.filter((p) => !filter || comparableText(withoutDrawingLabel(p)).includes(filter))

  const setFilter = (text: string) => {
    setValue('part.filter', text, { shouldDirty: true })
    const hit = lookup.withoutDrawing.find(
      (p) => comparableText(withoutDrawingLabel(p)) === comparableText(text) || comparableText(p.internalCode ?? '') === comparableText(text),
    )
    if (hit) onChoose(hit)
    else if (part.choice === 'EXISTING') {
      setValue('part.choice', '', { shouldDirty: true })
      setValue('part.partId', null, { shouldDirty: true })
    }
  }

  const toggleNew = () => {
    setValue('part.choice', isNew ? '' : 'NEW_WITHOUT_DRAWING', { shouldDirty: true })
    setValue('part.partId', null, { shouldDirty: true })
    if (!isNew) setValue('part.filter', '', { shouldDirty: true })
  }

  const newButton = (
    <button type="button" className={cn('item-new-part', isNew && 'item-new-part--on')} aria-pressed={isNew} onClick={toggleNew}>
      {isNew ? '✓ Nueva pieza sin plano' : '+ Nueva pieza sin plano'}
    </button>
  )

  if (lookup.status === 'loading') return <span className="item-muted">Buscando las piezas sin plano…</span>

  if (lookup.withoutDrawing.length === 0) {
    return (
      <>
        <span className="item-muted">{`${factoryName} no tiene piezas sin plano registradas.`}</span>
        <div>{newButton}</div>
        {isNew && <NewCodeNotice code={lookup.nextInternalCode} />}
      </>
    )
  }

  return (
    <>
      <label htmlFor="item-part-filter" className="item-label">{`Pieza sin plano de ${factoryName}`}</label>
      <div className="item-filter-row">
        <input
          id="item-part-filter"
          className={cn('form-field__input', selected && 'item-filter-row__input--chosen')}
          autoComplete="off"
          placeholder="Elegí o escribí el código o el nombre, por ejemplo: OXY-0001"
          value={selected ? withoutDrawingLabel(selected) : part.filter}
          onChange={(event) => setFilter(event.target.value)}
        />
        {newButton}
      </div>
      {!selected && !isNew && matches.length > 0 && (
        <ul className="item-suggestions" aria-label={`Piezas sin plano de ${factoryName}`}>
          {matches.map((match) => (
            <li key={match.id}>
              <button
                type="button"
                className="item-suggestions__option"
                onClick={() => {
                  setValue('part.filter', withoutDrawingLabel(match), { shouldDirty: true })
                  onChoose(match)
                }}
              >
                {withoutDrawingLabel(match)}
              </button>
            </li>
          ))}
        </ul>
      )}
      {!selected && !isNew && filter && matches.length === 0 && (
        <span className="item-muted">
          No hay piezas sin plano con ese código o nombre. Si es una pieza nueva, usá «Nueva pieza sin plano».
        </span>
      )}
      {selected && (
        <span className="item-chosen">
          <span className="item-chosen__icon" aria-hidden="true">
            ✓
          </span>
          {`Seleccionada: ${partLabel(selected)} · ${selected.name} · ${issuedCountText(selected.issuedQuotationCount)}`}
        </span>
      )}
      {isNew && <NewCodeNotice code={lookup.nextInternalCode} />}
    </>
  )
}

function NewCodeNotice({ code }: { code: string }) {
  return (
    <span className="item-chosen item-chosen--new">
      <span className="item-chosen__icon" aria-hidden="true">
        +
      </span>
      {`Pieza nueva: se le asigna el código interno ${code}. Completá el nombre abajo.`}
    </span>
  )
}

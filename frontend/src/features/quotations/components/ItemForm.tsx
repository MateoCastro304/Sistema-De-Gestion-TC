import { useEffect, useState } from 'react'
import { useForm, useWatch, type FieldPath, type UseFormReturn } from 'react-hook-form'
import { useToast } from '@/app/providers/ToastContext'
import type { RequestDocument } from '@/features/requests'
import { BackLink, Button, Modal } from '@/shared/components/ui'
import { heroPhoto } from '@/shared/lib/heroPhoto'
import fotoCnc from '@/assets/foto-cnc.webp'
import {
  COMPONENTS_STEP,
  COSTS_STEP,
  componentAt,
  countComponents,
  isAssemblyType,
  parsePositiveInteger,
  stepLabel,
  stepOrder,
  stepSchema,
  type ItemFormValues,
  type PartFormValues,
  type PartLookupStatus,
} from '../schemas/item.schema'
import type { ItemType, Quotation } from '../types/quotation'
import {
  isAssemblyWithoutComponents,
  isItemWithoutCost,
  itemFieldErrors,
  quotationErrorMessage,
} from '../utils/errorMessages'
import { partLabel } from '../utils/format'
import { BASE_TEXTS, hasInactiveSelected, inactiveSupplierErrors, type ItemBase } from '../utils/itemBase'
import { itemCosts } from '../utils/itemCosts'
import { componentStepCaption, stepCaption } from '../utils/itemText'
import { DeleteComponentModal } from './DeleteComponentModal'
import { ItemBaseNotice } from './ItemBaseNotice'
import { ItemComponentFrame } from './ItemComponentFrame'
import { ItemComponentsStep } from './ItemComponentsStep'
import { ItemCostCard } from './ItemCostCard'
import { ItemCostsStep } from './ItemCostsStep'
import { ItemDrawing } from './ItemDrawing'
import { ItemGeneralFields } from './ItemGeneralFields'
import { ItemMaterialStep } from './ItemMaterialStep'
import { ItemOutsourcedStep } from './ItemOutsourcedStep'
import { ItemOwnProcessesStep } from './ItemOwnProcessesStep'
import { ItemPaintingStep } from './ItemPaintingStep'
import { ItemPartField } from './ItemPartField'
import { ItemSparePartsStep } from './ItemSparePartsStep'
import { ItemSteps } from './ItemSteps'
import { ItemTypeAndFiles } from './ItemTypeAndFiles'
import { useItemBase, type BaseRequest } from './useItemBase'
import { usePartLookup } from './usePartLookup'

/** Los pasos de `ITEM_STEPS` que se nombran acá. */
const MATERIAL_STEP = 1
const OUTSOURCED_STEP = 3

/** Qué campos del formulario se cargan en cada paso: sus errores se limpian al volver a validarlo. */
const STEP_FIELDS: Record<number, FieldPath<ItemFormValues>[]> = {
  0: ['part', 'description', 'quantity', 'deliveryDays', 'quantityPerAssembly'],
  1: ['material'],
  2: ['ownProcesses'],
  3: ['outsourcedProcesses'],
  4: ['painting'],
  5: ['spareParts'],
  [COMPONENTS_STEP]: ['components'],
}

/**
 * Valida un paso y marca sus campos (`validarPaso` del prototipo). Con una base
 * (CU-17), un proveedor dado de baja que sigue elegido en Material o en
 * Tercerizados es un error de su campo.
 */
function validateStep(
  form: UseFormReturn<ItemFormValues>,
  step: number,
  status: PartLookupStatus,
  component: boolean,
  base: ItemBase | null,
): boolean {
  const schema = stepSchema(step, status, component)
  if (!schema) return true
  form.clearErrors(STEP_FIELDS[step] ?? [])
  const result = schema.safeParse(form.getValues())
  const issues = result.success
    ? []
    : result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }))
  const part = step === MATERIAL_STEP ? 'material' : step === OUTSOURCED_STEP ? 'outsourcedProcesses' : null
  if (base && part) {
    const taken = new Set(issues.map((issue) => issue.path))
    issues.push(...inactiveSupplierErrors(form.getValues(), base, part).filter((issue) => !taken.has(issue.path)))
  }
  for (const issue of issues) {
    form.setError(issue.path as FieldPath<ItemFormValues>, { type: 'step', message: issue.message })
  }
  return issues.length === 0
}

/** "N.º P-450 rev. B" mientras se busca la pieza; vacío si todavía no hay plano (prototipo, `itPlano`). */
function typedPart(part: PartFormValues): string {
  const drawing = part.drawingNumber.trim()
  if (!part.withDrawing || !drawing) return ''
  const revision = part.revision.trim()
  return `N.º ${drawing}${revision ? ` rev. ${revision}` : ''}`
}

/** "P-210 · Eje": la pieza de un componente en la lista; una nueva, con lo que se escribió. */
function componentPartText(values: ItemFormValues): string {
  if (values.chosenPart) return `${partLabel(values.chosenPart)} · ${values.chosenPart.name}`
  const { part } = values
  const name = part.name.trim()
  const drawing = part.drawingNumber.trim()
  if (!part.withDrawing || !drawing) return name || 'Pieza nueva'
  const revision = part.revision.trim()
  return `${drawing}${revision ? ` rev. ${revision}` : ''} · ${name}`
}

/** "Primero ingresá la cantidad del conjunto." (prototipo, `itAgregarComp`). */
function quantityFirstMessage(type: ItemType, component: boolean): string {
  if (component) return 'Primero ingresá la cantidad por conjunto.'
  return `Primero ingresá la cantidad ${type === 'REPAIR' ? 'de la reparación' : 'del conjunto'}.`
}

/** Dónde está la carga y hasta dónde se llegó. */
export interface LevelState {
  step: number
  /** El paso más avanzado al que se llegó (ver `ItemSteps`). */
  reached: number
}

/** Lo que necesita la carga de un componente de lo que lo contiene (CU-14.2). */
export interface ComponentContext {
  /** 1 para un componente del ítem, 2 para uno de un componente… */
  level: number
  /** Si se edita uno que ya estaba en la lista. */
  editing: boolean
  parent: { description: string; type: ItemType }
  /** Las descripciones de los que lo contienen, desde el ítem. */
  ancestors: string[]
  /** "Eje · 2 por conjunto": los demás componentes del que lo contiene. */
  siblings: string[]
  /** La cantidad efectiva del que lo contiene. */
  baseQuantity: number
  /** El ítem: su barra de pasos queda arriba, en "Componentes". */
  root: { type: ItemType; reached: number }
}

interface ItemFormProps {
  quotation: Quotation
  /** Los archivos de la solicitud. */
  documents: RequestDocument[]
  /** Con qué valores se abre (los de lo guardado, o los que quedaron al volver de un componente). */
  initial: ItemFormValues
  /** Con qué se compara al cancelar: si no cambió nada, se sale sin preguntar. */
  pristine: ItemFormValues
  start: LevelState
  /** La cantidad efectiva con la que se calcularon los componentes: si cambia, se avisa. */
  componentsBase: number | null
  /** Sin él, se carga el ítem. */
  component?: ComponentContext
  /** Si el ítem ya estaba guardado (es una edición). */
  editingItem: boolean
  /** En la edición del ítem, la cantidad guardada. */
  savedQuantity?: number
  header: { title: string; subtitle: string }
  /** La consulta por tercerizaciones ya se respondió (es del alta del ítem, escenario 23). */
  outsourcingAnswered: boolean
  onOutsourcingAnswered: () => void
  saving: boolean
  /**
   * "Confirmar ítem", "Agregar al conjunto" o "Guardar componente", con todo
   * validado. `report` muestra el rechazo de la API en los campos.
   */
  onSubmit: (values: ItemFormValues, report: (error: unknown) => void) => void
  /** Se descartó la carga (o no había cambios). */
  onCancel: () => void
  /** "+ Agregar componente" (`index` `null`) o "Editar": se abre la carga del componente. */
  onOpenComponent: (values: ItemFormValues, state: LevelState, index: number | null) => void
  /** "Consultar historial" del paso "Pieza" (CU-16): abre el historial del plano o código indicado. */
  onOpenHistory?: (query: string) => void
  /** El ítem elegido con "Usar como base" en el historial (CU-17): se precarga al llegar. */
  baseRequest?: BaseRequest | null
  /** La base pedida ya se aplicó (o no se pudo cargar). */
  onBaseApplied?: () => void
}

/**
 * La carga guiada de un ítem (CU-14.1) o de un componente (CU-14.2), con sus
 * pasos: un conjunto o una reparación suma "Componentes" después del primero.
 * Un componente se carga adentro del paso "Componentes" del que lo contiene,
 * en su propio recuadro.
 */
export function ItemForm({
  quotation,
  documents,
  initial,
  pristine,
  start,
  componentsBase,
  component,
  editingItem,
  savedQuantity,
  header,
  outsourcingAnswered,
  onOutsourcingAnswered,
  saving,
  onSubmit,
  onCancel,
  onOpenComponent,
  onOpenHistory,
  baseRequest = null,
  onBaseApplied,
}: ItemFormProps) {
  const showToast = useToast()
  const isComponent = component !== undefined
  const form = useForm<ItemFormValues>({ defaultValues: initial })
  const values = useWatch({ control: form.control }) as ItemFormValues
  // La pieza de lo ya guardado no se modifica; tampoco el tipo de lo que se edita (prototipo).
  const partLocked = isComponent ? initial.id !== undefined : editingItem
  const typeLocked = isComponent ? component.editing : editingItem
  const lookup = usePartLookup(quotation.request.factory.id, values.part, partLocked)
  // La base es del ítem (CU-17): un componente no se carga desde una cotización anterior.
  const itemBase = useItemBase(form, quotation, isComponent ? null : baseRequest, onBaseApplied)
  const base = isComponent ? null : values.base
  const order = stepOrder(values.type)

  const [step, setStep] = useState(start.step)
  // La marca y el aviso de lote de la base, desde el paso Material (prototipo: `I.paso >= 3`).
  const pastGeneral = step !== 0
  const [reached, setReached] = useState(start.reached)
  const [attempted, setAttempted] = useState<number[]>([])
  const [dialog, setDialog] = useState<'outsourcing' | 'cancel' | null>(null)
  const [deleting, setDeleting] = useState<number | null>(null)
  const [drawingError, setDrawingError] = useState<string>()

  const quantity = isComponent
    ? (parsePositiveInteger(values.quantityPerAssembly) ?? 0) * component.baseQuantity
    : (parsePositiveInteger(values.quantity) ?? 0)
  const costs = itemCosts(values, quantity)
  const status = lookup.status
  const retry = attempted.includes(step)
  const subject = isComponent ? 'el componente' : 'el ítem'

  // Después de un "Siguiente" con errores, los mensajes siguen lo que se corrige.
  useEffect(() => {
    if (retry) validateStep(form, step, status, isComponent, base)
  }, [form, retry, step, status, isComponent, values, base])

  const position = (target: number) => order.indexOf(target)
  const markAttempted = (target: number) => setAttempted((done) => (done.includes(target) ? done : [...done, target]))
  const go = (target: number) => {
    setStep(target)
    setReached((max) => (position(target) > position(max) ? target : max))
    window.scrollTo({ top: 0 })
  }
  const materialMissing = () => form.getFieldState('material.materialId').error !== undefined

  const next = () => {
    if (!validateStep(form, step, status, isComponent, base)) {
      markAttempted(step)
      const message =
        step === MATERIAL_STEP && materialMissing()
          ? 'El material es obligatorio.'
          : step === COMPONENTS_STEP
            ? (form.getFieldState('components').error?.message ?? 'Revisá los datos marcados.')
            : 'Revisá los datos marcados.'
      showToast('error', message)
      return
    }
    go(order[position(step) + 1])
  }

  const cancel = () => {
    if (JSON.stringify(form.getValues()) === JSON.stringify(pristine)) onCancel()
    else setDialog('cancel')
  }

  /** El rechazo de la API: cada error en su campo; el de un componente, en "Componentes" con su nombre. */
  const report = (error: unknown) => {
    if (isItemWithoutCost(error) || isAssemblyWithoutComponents(error)) {
      showToast('error', quotationErrorMessage(error, 'No se pudo guardar el ítem.'))
      return
    }
    const fields = itemFieldErrors(error)
    if (fields.length === 0) {
      showToast('error', quotationErrorMessage(error, 'No se pudo guardar el ítem.'))
      return
    }
    const current = form.getValues()
    const steps: number[] = []
    const inComponents: string[] = []
    for (const field of fields) {
      if (field.component) {
        const node = componentAt(current, field.component)
        inComponents.push(`«${node?.description ?? 'Componente'}»: ${field.message}`)
        steps.push(field.step)
      } else if (field.path.startsWith('documentIds')) {
        // El rechazo de un archivo se ve en "Plano del ítem", que está en todos los pasos.
        setDrawingError(field.message)
      } else {
        form.setError(field.path as FieldPath<ItemFormValues>, {
          type: 'server',
          message: field.message,
        })
        steps.push(field.step)
      }
    }
    if (inComponents.length > 0)
      form.setError('components', {
        type: 'server',
        message: inComponents.join(' '),
      })
    const first = order.find((candidate) => steps.includes(candidate))
    if (first !== undefined) go(first)
    showToast('error', 'Revisá los datos marcados.')
  }

  /** Lo que se entrega: con la pieza existente elegida, para mostrarla en la lista de componentes. */
  const submit = () => {
    setDrawingError(undefined)
    const current = form.getValues()
    const { choice, partId } = current.part
    let chosenPart = current.chosenPart
    if (!partLocked) {
      chosenPart =
        choice === 'EXISTING'
          ? ([...lookup.exactMatches, ...lookup.withoutDrawing].find((part) => part.id === partId) ?? null)
          : null
    }
    onSubmit({ ...current, chosenPart }, report)
  }

  /** "Confirmar ítem" (`itConfirmar` del prototipo): revisa todos los pasos y, en el alta del ítem, pregunta por tercerizaciones. */
  const confirm = () => {
    for (const target of order.filter((candidate) => candidate !== COSTS_STEP)) {
      if (validateStep(form, target, status, isComponent, base)) continue
      markAttempted(target)
      go(target)
      showToast(
        'error',
        target === MATERIAL_STEP && materialMissing()
          ? `El material es obligatorio: ${subject} no se registró.`
          : target === COMPONENTS_STEP
            ? (form.getFieldState('components').error?.message ?? '')
            : `Falta completar «${stepLabel(target, isComponent)}»: ${subject} no se registró.`,
      )
      return
    }
    // Escenario 12: con un material o un proveedor dado de baja de la base, no se confirma.
    if (base && hasInactiveSelected(form.getValues(), base)) {
      showToast('error', 'La base usa datos que ya no están en el catálogo: elegí otros antes de confirmar el ítem.')
      return
    }
    if (!isComponent && !outsourcingAnswered) {
      setDialog('outsourcing')
      return
    }
    submit()
  }

  const answerOutsourcing = (missing: boolean) => {
    setDialog(null)
    if (missing) {
      go(OUTSOURCED_STEP)
      showToast('info', 'Cargá el tratamiento o la tercerización que falta.')
      return
    }
    onOutsourcingAnswered()
    submit()
  }

  const changeType = (type: ItemType) => {
    if (type === 'SINGLE_PART' && form.getValues('components').length > 0) {
      showToast('info', 'El ítem tiene componentes: quitalos antes de cambiar a «Pieza individual».')
      return
    }
    form.setValue('type', type, { shouldDirty: true })
  }

  const openComponent = (index: number | null) => {
    if (quantity === 0) {
      showToast('info', quantityFirstMessage(values.type, isComponent))
      go(0)
      return
    }
    onOpenComponent(form.getValues(), { step, reached }, index)
  }

  const removeComponent = (index: number) => {
    const removed = form.getValues(`components.${index}`)
    form.setValue(
      'components',
      form.getValues('components').filter((_, candidate) => candidate !== index),
      { shouldDirty: true },
    )
    setDeleting(null)
    showToast('info', `Componente «${removed.description}» eliminado.`)
  }

  const linked = documents.filter((document) => values.documentIds.includes(document.id))
  const drawing = (
    <ItemDrawing
      title={isComponent ? 'Plano del componente' : 'Plano del ítem'}
      partText={values.chosenPart ? partLabel(values.chosenPart) : typedPart(values.part)}
      documents={linked}
      onFirstStep={step === 0}
      onChoose={() => go(0)}
      error={drawingError}
    />
  )
  const toggleDocument = (documentId: string) => {
    const selected = form.getValues('documentIds')
    form.setValue(
      'documentIds',
      selected.includes(documentId) ? selected.filter((idOf) => idOf !== documentId) : [...selected, documentId],
      { shouldDirty: true },
    )
  }
  const counts = {
    ownProcesses: values.ownProcesses.length,
    outsourcedProcesses: values.outsourcedProcesses.length,
    spareParts: values.spareParts.length,
  }
  const quantityChange =
    componentsBase && values.components.length > 0 && quantity > 0 && quantity !== componentsBase
      ? { from: componentsBase, to: quantity }
      : null
  const confirmLabel = isComponent
    ? component.editing
      ? 'Guardar componente'
      : 'Agregar al conjunto'
    : saving
      ? 'Guardando…'
      : 'Confirmar ítem'

  const body = (
    <>
      <div className="item-step-head">
        <span className="item-step-caption">
          {isComponent ? componentStepCaption(step, values.type) : stepCaption(step, values.type)}
        </span>
        {base && pastGeneral && <span className="item-base-chip">{BASE_TEXTS.chip(base)}</span>}
      </div>
      {base && <ItemBaseNotice base={base} quotation={quotation} onRemove={itemBase.removeBase} showBatch={pastGeneral} />}

      {step === 0 && (
        <>
          <ItemTypeAndFiles
            type={values.type}
            onTypeChange={changeType}
            documents={documents}
            selectedIds={values.documentIds}
            onToggle={toggleDocument}
            editing={typeLocked}
          />
          <ItemPartField
            form={form}
            lookup={lookup}
            factoryId={quotation.request.factory.id}
            factoryName={quotation.request.factory.legalName}
            onOpenHistory={onOpenHistory}
            locked={partLocked && values.chosenPart ? { part: values.chosenPart } : undefined}
          />
          <ItemGeneralFields
            form={form}
            savedQuantity={isComponent ? undefined : savedQuantity}
            component={isComponent ? { baseQuantity: component.baseQuantity } : undefined}
          />
        </>
      )}
      {step === COMPONENTS_STEP && isAssemblyType(values.type) && (
        <ItemComponentsStep
          components={costs.components}
          componentsCost={costs.componentsCost}
          currency={quotation.currency}
          quantity={quantity || null}
          component={isComponent}
          partText={componentPartText}
          error={form.formState.errors.components?.message}
          quantityChange={quantityChange}
          onAdd={() => openComponent(null)}
          onEdit={(index) => openComponent(index)}
          onDelete={setDeleting}
        />
      )}
      {step === 1 && <ItemMaterialStep form={form} currency={quotation.currency} materialCost={costs.material} />}
      {step === 2 && (
        <ItemOwnProcessesStep
          form={form}
          currency={quotation.currency}
          exchangeRate={quotation.exchangeRate}
          costs={costs.ownProcesses}
        />
      )}
      {step === 3 && <ItemOutsourcedStep form={form} currency={quotation.currency} />}
      {step === 4 && <ItemPaintingStep form={form} currency={quotation.currency} />}
      {step === 5 && <ItemSparePartsStep form={form} currency={quotation.currency} costs={costs.spareParts} />}
      {step === COSTS_STEP && (
        <ItemCostsStep
          costs={costs}
          currency={quotation.currency}
          hasPainting={values.painting !== null}
          counts={counts}
        />
      )}

      <div className="item-nav">
        <Button variant="secondary" onClick={cancel} disabled={saving}>
          {isComponent ? 'Cancelar componente' : 'Cancelar'}
        </Button>
        <span className="item-nav__right">
          {position(step) > 0 && (
            <Button key="previous" variant="secondary" onClick={() => go(order[position(step) - 1])} disabled={saving}>
              Anterior
            </Button>
          )}
          {step !== COSTS_STEP ? (
            <Button key="next" onClick={next}>
              Siguiente
            </Button>
          ) : (
            <Button key="confirm" onClick={confirm} disabled={saving}>
              {confirmLabel}
            </Button>
          )}
        </span>
      </div>
    </>
  )

  return (
    <>
      <div className="page-header page-header--foto" style={heroPhoto(fotoCnc)}>
        <div className="page-header__row">
          <div className="detail-header__left">
            {/* Como en el prototipo, volver es cancelar la carga. */}
            <BackLink fallback={`/cotizar/borrador/${quotation.id}`} onBack={cancel} />
            <div>
              <h1 className="page-header__title">{header.title}</h1>
              <p className="page-header__subtitle">{header.subtitle}</p>
            </div>
          </div>
        </div>
      </div>

      {isComponent ? (
        <ItemSteps
          order={stepOrder(component.root.type)}
          current={COMPONENTS_STEP}
          reached={component.root.reached}
          onGo={(target) =>
            target !== COMPONENTS_STEP &&
            showToast(
              'info',
              `Terminá o cancelá el componente para volver a los otros pasos del ${component.root.type === 'REPAIR' ? 'trabajo de reparación' : 'conjunto'}.`,
            )
          }
        />
      ) : (
        <ItemSteps order={order} current={step} reached={reached} onGo={go} />
      )}

      {step === 0 && drawing}

      <div className="item-layout">
        <section className="item-card">
          {isComponent ? (
            <>
              <span className="item-step-caption">{stepCaption(COMPONENTS_STEP, component.root.type)}</span>
              <ItemComponentFrame
                editing={component.editing}
                level={component.level}
                parent={component.parent}
                trail={[...component.ancestors, values.description]}
                siblings={component.siblings}
                steps={<ItemSteps component order={order} current={step} reached={reached} onGo={go} />}
              >
                {body}
              </ItemComponentFrame>
            </>
          ) : (
            body
          )}
        </section>

        {step > 0 && (
          <div className="item-side">
            {step !== COSTS_STEP && (
              <ItemCostCard
                costs={costs}
                component={isComponent}
                currency={quotation.currency}
                quantityChanged={!isComponent && savedQuantity !== undefined && costs.quantity !== savedQuantity}
              />
            )}
            {drawing}
          </div>
        )}
      </div>

      {dialog === 'outsourcing' && (
        <Modal
          open
          size="md"
          onClose={() => setDialog(null)}
          title="Antes de confirmar el ítem"
          footer={
            <>
              <Button variant="outline" onClick={() => answerOutsourcing(true)}>
                Sí, falta cargar
              </Button>
              <Button onClick={() => answerOutsourcing(false)}>No, confirmar ítem</Button>
            </>
          }
        >
          <p>
            ¿El ítem requiere tratamiento térmico, tratamiento superficial u otra tercerización que todavía no cargaste?
          </p>
        </Modal>
      )}

      {dialog === 'cancel' && (
        <Modal
          open
          size="sm"
          tone="danger"
          onClose={() => setDialog(null)}
          title={cancelTitle(isComponent ? component.editing : editingItem, isComponent)}
          footer={
            <>
              <Button variant="outline" onClick={() => setDialog(null)}>
                Seguir cargando
              </Button>
              <Button variant="danger" onClick={onCancel}>
                Descartar
              </Button>
            </>
          }
        >
          <p>{cancelText(isComponent ? component.editing : editingItem, isComponent, values.components.length > 0)}</p>
        </Modal>
      )}

      {deleting !== null && values.components[deleting] && (
        <DeleteComponentModal
          description={values.components[deleting].description}
          subcomponentCount={countComponents(values.components[deleting])}
          onConfirm={() => removeComponent(deleting)}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  )
}

/** El título del diálogo de cancelar (prototipo, `itCancelar`). */
function cancelTitle(editing: boolean, component: boolean): string {
  if (component) return editing ? 'Cancelar la edición del componente' : 'Cancelar el componente'
  return editing ? 'Cancelar la edición' : 'Cancelar el ítem'
}

/** El texto del diálogo de cancelar (prototipo, `itCancelar`). */
function cancelText(editing: boolean, component: boolean, withComponents: boolean): string {
  if (component) {
    return editing
      ? 'Se descartan los cambios: el componente conserva los datos que tenía.'
      : 'Se descarta el componente: no se registra y volvés a la lista de componentes.'
  }
  if (editing) return 'Se descartan los cambios: el ítem conserva los datos que tenía.'
  return `Se descarta el ítem: no se registran ni el ítem ni la pieza nueva${withComponents ? ', ni sus componentes.' : '.'}`
}

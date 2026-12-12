import { useEffect, useState } from 'react'
import { useForm, useWatch, type FieldPath, type UseFormReturn } from 'react-hook-form'
import { Navigate, useNavigate, useParams } from 'react-router'
import { useCrumbTitle } from '@/app/providers/BreadcrumbContext'
import { useToast } from '@/app/providers/ToastContext'
import { useQuotationRequest, type RequestDocument } from '@/features/requests'
import { isApiError } from '@/shared/api/ApiError'
import { EmptyState } from '@/shared/components/feedback/EmptyState'
import { Button, Modal } from '@/shared/components/ui'
import { heroPhoto } from '@/shared/lib/heroPhoto'
import fotoCnc from '@/assets/foto-cnc.webp'
import { useCreateItem, useQuotation, useUpdateItem } from '../api/quotations.queries'
import { ItemCostCard } from '../components/ItemCostCard'
import { ItemCostsStep } from '../components/ItemCostsStep'
import { ItemDrawing } from '../components/ItemDrawing'
import { ItemGeneralFields } from '../components/ItemGeneralFields'
import { ItemMaterialStep } from '../components/ItemMaterialStep'
import { ItemOutsourcedStep } from '../components/ItemOutsourcedStep'
import { ItemOwnProcessesStep } from '../components/ItemOwnProcessesStep'
import { ItemPaintingStep } from '../components/ItemPaintingStep'
import { ItemPartField } from '../components/ItemPartField'
import { ItemSparePartsStep } from '../components/ItemSparePartsStep'
import { ItemSteps } from '../components/ItemSteps'
import { ItemTypeAndFiles } from '../components/ItemTypeAndFiles'
import { useItemCatalogs } from '../components/useItemCatalogs'
import { usePartLookup } from '../components/usePartLookup'
import {
  COSTS_STEP,
  ITEM_STEPS,
  emptyItem,
  itemToValues,
  stepSchema,
  toItemCreate,
  toItemUpdate,
  type ItemFormValues,
  type PartFormValues,
  type PartLookupStatus,
} from '../schemas/item.schema'
import type { Quotation, QuotationItem } from '../types/quotation'
import { isItemWithoutCost, itemFieldErrors, quotationErrorMessage } from '../utils/errorMessages'
import { partLabel } from '../utils/format'
import { itemCosts } from '../utils/itemCosts'
import { stepCaption } from '../utils/itemText'

const draftPath = (id: number) => `/cotizar/borrador/${id}`

/** Los pasos visibles (ver `ITEM_STEPS`). */
const MATERIAL_STEP = 1
const OUTSOURCED_STEP = 3

/** Qué campos del formulario se cargan en cada paso: sus errores se limpian al volver a validarlo. */
const STEP_FIELDS: FieldPath<ItemFormValues>[][] = [
  ['part', 'description', 'quantity', 'deliveryDays'],
  ['material'],
  ['ownProcesses'],
  ['outsourcedProcesses'],
  ['painting'],
  ['spareParts'],
  [],
]

/** Valida un paso y marca sus campos (`validarPaso` del prototipo). */
function validateStep(form: UseFormReturn<ItemFormValues>, step: number, status: PartLookupStatus): boolean {
  const schema = stepSchema(step, status)
  if (!schema) return true
  form.clearErrors(STEP_FIELDS[step])
  const result = schema.safeParse(form.getValues())
  if (result.success) return true
  for (const issue of result.error.issues) {
    form.setError(issue.path.join('.') as FieldPath<ItemFormValues>, { type: 'step', message: issue.message })
  }
  return false
}

/** "N.º P-450 rev. B" mientras se busca la pieza; vacío si todavía no hay plano (prototipo, `itPlano`). */
function typedPart(part: PartFormValues): string {
  const drawing = part.drawingNumber.trim()
  if (!part.withDrawing || !drawing) return ''
  const revision = part.revision.trim()
  return `N.º ${drawing}${revision ? ` rev. ${revision}` : ''}`
}

/**
 * CU-14.1 Registrar ítem de cotización: la carga guiada de un ítem del
 * borrador, en siete pasos, para darlo de alta (`/items/nuevo`) o modificarlo
 * (`/items/:itemId`). Solo un borrador admite ítems: si no lo es, se vuelve a
 * la cotización.
 */
export function ItemPage() {
  const { id, itemId } = useParams<{ id: string; itemId?: string }>()
  const quotationId = Number(id)
  const editingId = itemId === undefined ? null : Number(itemId)
  const { data: quotation, isPending, error } = useQuotation(quotationId)
  // Los archivos de la solicitud no viajan con la cotización.
  const request = useQuotationRequest(quotation?.request.id ?? Number.NaN)
  useCrumbTitle(quotation ? `${quotation.code} · ${editingId === null ? 'Nuevo ítem' : 'Editar ítem'}` : undefined)

  const notFound = !Number.isInteger(quotationId) || quotationId <= 0 || (isApiError(error) && error.isNotFound)
  if (notFound) {
    return <EmptyState card kind="no-results" title="No encontramos la cotización que buscabas." />
  }
  if (error || request.error) {
    const failure = error ?? request.error
    return (
      <EmptyState card kind="error" title="No se pudo cargar la cotización.">
        {isApiError(failure) ? failure.message : 'Revisá la conexión e intentá de nuevo.'}
      </EmptyState>
    )
  }
  if (isPending || !request.data) {
    return (
      <div className="empty-state">
        <p className="empty-state__text">Cargando la cotización…</p>
      </div>
    )
  }
  const item = editingId === null ? undefined : quotation.items.find((candidate) => candidate.id === editingId)
  if (quotation.status !== 'DRAFT' || (editingId !== null && !item)) {
    return <Navigate to={draftPath(quotation.id)} replace />
  }
  return <ItemEditor quotation={quotation} item={item} documents={request.data.documents} />
}

interface ItemEditorProps {
  quotation: Quotation
  /** El ítem que se modifica; sin él, es un alta. */
  item?: QuotationItem
  /** Los archivos de la solicitud. */
  documents: RequestDocument[]
}

function ItemEditor({ quotation, item, documents }: ItemEditorProps) {
  const navigate = useNavigate()
  const showToast = useToast()
  const editing = item !== undefined
  const [initial] = useState(() => (item ? itemToValues(item) : emptyItem()))
  const form = useForm<ItemFormValues>({ defaultValues: initial })
  const values = useWatch({ control: form.control }) as ItemFormValues
  const lookup = usePartLookup(quotation.request.factory.id, values.part, editing)
  useItemCatalogs()
  const create = useCreateItem(quotation.id)
  const update = useUpdateItem(quotation.id, item?.id ?? 0)
  const saving = create.isPending || update.isPending

  const [step, setStep] = useState(0)
  // En la edición todos los pasos ya están completos.
  const [reached, setReached] = useState(editing ? COSTS_STEP : 0)
  const [attempted, setAttempted] = useState<number[]>([])
  // La consulta por tercerizaciones es del alta (escenario 23).
  const [outsourcingAnswered, setOutsourcingAnswered] = useState(editing)
  const [dialog, setDialog] = useState<'outsourcing' | 'cancel' | null>(null)
  const [drawingError, setDrawingError] = useState<string>()

  const costs = itemCosts(values)
  const status = lookup.status
  const retry = attempted.includes(step)

  // Después de un "Siguiente" con errores, los mensajes siguen lo que se corrige.
  useEffect(() => {
    if (retry) validateStep(form, step, status)
  }, [form, retry, step, status, values])

  const markAttempted = (target: number) => setAttempted((done) => (done.includes(target) ? done : [...done, target]))
  const go = (target: number) => {
    setStep(target)
    setReached((max) => Math.max(max, target))
    window.scrollTo({ top: 0 })
  }
  const backToDraft = () => void navigate(draftPath(quotation.id))
  const materialMissing = () => form.getFieldState('material.materialId').error !== undefined

  const next = () => {
    if (!validateStep(form, step, status)) {
      markAttempted(step)
      showToast('error', step === MATERIAL_STEP && materialMissing() ? 'El material es obligatorio.' : 'Revisá los datos marcados.')
      return
    }
    go(step + 1)
  }

  const cancel = () => {
    if (JSON.stringify(form.getValues()) === JSON.stringify(initial)) backToDraft()
    else setDialog('cancel')
  }

  const onSaveError = (error: unknown) => {
    if (isItemWithoutCost(error)) {
      showToast('error', quotationErrorMessage(error, 'El ítem tiene que tener al menos un costo.'))
      return
    }
    const fields = itemFieldErrors(error)
    if (fields.length === 0) {
      showToast('error', quotationErrorMessage(error, 'No se pudo guardar el ítem.'))
      return
    }
    // El rechazo de un archivo se ve en "Plano del ítem", que está en todos los pasos.
    for (const field of fields) {
      if (field.path.startsWith('documentIds')) setDrawingError(field.message)
      else form.setError(field.path as FieldPath<ItemFormValues>, { type: 'server', message: field.message })
    }
    const steps = fields.filter((field) => !field.path.startsWith('documentIds')).map((field) => field.step)
    if (steps.length > 0) go(Math.min(...steps))
    showToast('error', 'Revisá los datos marcados.')
  }

  const save = () => {
    setDrawingError(undefined)
    const current = form.getValues()
    if (item) {
      const changes = toItemUpdate(current, initial)
      if (!changes) {
        showToast('success', 'Ítem actualizado.')
        backToDraft()
        return
      }
      update.mutate(changes, {
        onSuccess: () => {
          showToast('success', 'Ítem actualizado.')
          backToDraft()
        },
        onError: onSaveError,
      })
      return
    }
    const before = new Set(quotation.items.map((existing) => existing.id))
    create.mutate(toItemCreate(current), {
      onSuccess: (saved) => {
        const added = saved.items.find((candidate) => !before.has(candidate.id))
        const newPart = current.part.choice !== 'EXISTING'
        showToast('success', newPart && added ? `Ítem registrado junto con la pieza nueva ${partLabel(added.part)}.` : 'Ítem registrado.')
        backToDraft()
      },
      onError: onSaveError,
    })
  }

  /** "Confirmar ítem" (`itConfirmar` del prototipo): revisa todos los pasos y, en el alta, pregunta por tercerizaciones. */
  const confirm = () => {
    for (let target = 0; target < COSTS_STEP; target++) {
      if (validateStep(form, target, status)) continue
      markAttempted(target)
      go(target)
      showToast(
        'error',
        target === MATERIAL_STEP && materialMissing()
          ? 'El material es obligatorio: el ítem no se registró.'
          : `Falta completar «${ITEM_STEPS[target]}»: el ítem no se registró.`,
      )
      return
    }
    if (!outsourcingAnswered) {
      setDialog('outsourcing')
      return
    }
    save()
  }

  const answerOutsourcing = (missing: boolean) => {
    setDialog(null)
    if (missing) {
      go(OUTSOURCED_STEP)
      showToast('info', 'Cargá el tratamiento o la tercerización que falta.')
      return
    }
    setOutsourcingAnswered(true)
    save()
  }

  const linked = documents.filter((document) => values.documentIds.includes(document.id))
  const drawing = (
    <ItemDrawing
      partText={item ? partLabel(item.part) : typedPart(values.part)}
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

  return (
    <>
      <div className="page-header page-header--foto" style={heroPhoto(fotoCnc)}>
        <div className="page-header__row">
          <div className="detail-header__left">
            {/* Como en el prototipo, volver es cancelar la carga. */}
            <button type="button" className="back-link" onClick={cancel}>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {quotation.code}
            </button>
            <div>
              <h1 className="page-header__title">{editing ? 'Editar ítem' : 'Nuevo ítem'}</h1>
              <p className="page-header__subtitle">
                {quotation.code} · {quotation.request.factory.legalName} · {quotation.currency === 'USD' ? 'Dólares' : 'Pesos'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <ItemSteps current={step} reached={reached} onGo={go} />

      {step === 0 && drawing}

      <div className="item-layout">
        <section className="item-card">
          <span className="item-step-caption">{stepCaption(step)}</span>

          {step === 0 && (
            <>
              <ItemTypeAndFiles
                documents={documents}
                selectedIds={values.documentIds}
                onToggle={toggleDocument}
                editing={editing}
              />
              <ItemPartField
                form={form}
                lookup={lookup}
                factoryName={quotation.request.factory.legalName}
                locked={item ? { part: item.part } : undefined}
              />
              <ItemGeneralFields form={form} savedQuantity={item?.quantity} />
            </>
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
            <ItemCostsStep costs={costs} currency={quotation.currency} hasPainting={values.painting !== null} counts={counts} />
          )}

          <div className="item-nav">
            <Button variant="secondary" onClick={cancel} disabled={saving}>
              Cancelar
            </Button>
            <span className="item-nav__right">
              {step > 0 && (
                <Button key="previous" variant="secondary" onClick={() => go(step - 1)} disabled={saving}>
                  Anterior
                </Button>
              )}
              {step < COSTS_STEP ? (
                <Button key="next" onClick={next}>
                  Siguiente
                </Button>
              ) : (
                <Button key="confirm" onClick={confirm} disabled={saving}>
                  {saving ? 'Guardando…' : 'Confirmar ítem'}
                </Button>
              )}
            </span>
          </div>
        </section>

        {step > 0 && (
          <div className="item-side">
            {step < COSTS_STEP && (
              <ItemCostCard
                costs={costs}
                currency={quotation.currency}
                quantityChanged={item !== undefined && costs.quantity !== item.quantity}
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
          <p>¿El ítem requiere tratamiento térmico, tratamiento superficial u otra tercerización que todavía no cargaste?</p>
        </Modal>
      )}

      {dialog === 'cancel' && (
        <Modal
          open
          size="sm"
          tone="danger"
          onClose={() => setDialog(null)}
          title={editing ? 'Cancelar la edición' : 'Cancelar el ítem'}
          footer={
            <>
              <Button variant="outline" onClick={() => setDialog(null)}>
                Seguir cargando
              </Button>
              <Button variant="danger" onClick={backToDraft}>
                Descartar
              </Button>
            </>
          }
        >
          <p>
            {editing
              ? 'Se descartan los cambios: el ítem conserva los datos que tenía.'
              : 'Se descarta el ítem: no se registran ni el ítem ni la pieza nueva.'}
          </p>
        </Modal>
      )}
    </>
  )
}

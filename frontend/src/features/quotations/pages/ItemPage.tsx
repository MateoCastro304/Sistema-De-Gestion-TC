import { useCallback, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { useCrumbTitle } from '@/app/providers/BreadcrumbContext'
import { useToast } from '@/app/providers/ToastContext'
import { useQuotationRequest, type RequestDocument } from '@/features/requests'
import { isApiError } from '@/shared/api/ApiError'
import { EmptyState } from '@/shared/components/feedback/EmptyState'
import { useGoBack } from '@/shared/hooks/useGoBack'
import { useCreateItem, useQuotation, useUpdateItem } from '../api/quotations.queries'
import { ItemForm, type ComponentContext, type LevelState } from '../components/ItemForm'
import { PartHistory } from '../components/PartHistory'
import { useItemCatalogs } from '../components/useItemCatalogs'
import type { BaseRequest } from '../components/useItemBase'
import {
  COMPONENTS_STEP,
  COSTS_STEP,
  emptyComponent,
  emptyItem,
  itemToValues,
  parsePositiveInteger,
  stepOrder,
  toItemCreate,
  toItemUpdate,
  type ItemFormValues,
} from '../schemas/item.schema'
import type { Quotation, QuotationItem } from '../types/quotation'
import { partLabel } from '../utils/format'
import { quotationPath } from '../utils/paths'
import { hasBatchCost } from '../utils/itemCosts'
import { ITEM_TYPE_LABELS, perAssemblyText } from '../utils/itemText'

const draftPath = (id: number) => `/cotizar/borrador/${id}`

/** El historial de la pieza (CU-16) vive en la URL: así "Volver" del detalle de una cotización lo reabre. */
const HISTORY_PARAM = 'historial'

/**
 * CU-14.1 Registrar ítem de cotización y CU-14.2 Registrar componentes de
 * conjunto: la carga guiada de un ítem del borrador, con sus componentes si es
 * un conjunto o una reparación, para darlo de alta (`/items/nuevo`) o
 * modificarlo (`/items/:itemId`). Solo un borrador admite ítems: si no lo es, se vuelve a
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

/**
 * Un nivel de la carga: el ítem (el primero) o un componente que se está
 * cargando adentro del anterior (CU-14.2). Al abrir un componente se guardan
 * los valores del que lo contiene, y al volver se reabre con ellos.
 */
interface Level {
  values: ItemFormValues
  /** Con qué se compara al cancelar este nivel. */
  pristine: ItemFormValues
  state: LevelState
  /** En qué lugar de la lista del anterior está (`null`: uno nuevo). */
  index: number | null
  /** La cantidad efectiva con la que se calcularon sus componentes (aviso de cantidad cambiada). */
  componentsBase: number | null
  /** Para volver a montar la carga cuando se cambia de nivel. */
  key: number
}

/** La cantidad efectiva de cada nivel: la del ítem, y la de cada componente (por conjunto × la del anterior). */
function effectiveQuantities(stack: Level[]): number[] {
  const result: number[] = []
  stack.forEach((level, depth) => {
    result.push(
      depth === 0
        ? (parsePositiveInteger(level.values.quantity) ?? 0)
        : (parsePositiveInteger(level.values.quantityPerAssembly) ?? 0) * result[depth - 1],
    )
  })
  return result
}

/** El paso más avanzado entre dos, en el orden de ese tipo de ítem. */
function furthest(values: ItemFormValues, a: number, b: number): number {
  const order = stepOrder(values.type)
  return order.indexOf(a) >= order.indexOf(b) ? a : b
}

function ItemEditor({ quotation, item, documents }: ItemEditorProps) {
  const { leaveTo } = useGoBack(draftPath(quotation.id))
  const showToast = useToast()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const historyQuery = searchParams.get(HISTORY_PARAM)?.trim() || null
  // Si el historial se abrió en esta pantalla, volver es retroceder; si no (se llegó desde el detalle de una cotización), quitar el parámetro.
  const openedHere = useRef(false)
  const editing = item !== undefined
  useItemCatalogs()
  const create = useCreateItem(quotation.id)
  const update = useUpdateItem(quotation.id, item?.id ?? 0)
  const saving = create.isPending || update.isPending
  // La consulta por tercerizaciones es del alta (escenario 23).
  const [outsourcingAnswered, setOutsourcingAnswered] = useState(editing)
  const [stack, setStack] = useState<Level[]>(() => {
    const initial = item ? itemToValues(item) : emptyItem()
    return [
      {
        values: initial,
        pristine: initial,
        // En la edición todos los pasos ya están completos.
        state: { step: 0, reached: editing ? COSTS_STEP : 0 },
        index: null,
        componentsBase: item?.quantity ?? null,
        key: 0,
      },
    ]
  })
  // "Usar como base" (CU-17): el ítem elegido en el historial, hasta que la carga lo precarga.
  const [baseRequest, setBaseRequest] = useState<BaseRequest | null>(null)
  const baseApplied = useCallback(() => setBaseRequest(null), [])
  const [nextKey, setNextKey] = useState(1)
  const newKey = () => {
    setNextKey((key) => key + 1)
    return nextKey
  }

  const root = stack[0]
  const top = stack[stack.length - 1]
  const depth = stack.length - 1
  const quantities = effectiveQuantities(stack)
  const backToDraft = () => leaveTo(draftPath(quotation.id))

  /** "Consultar historial" (CU-16): la carga queda montada y oculta, así no se pierde lo ingresado. */
  const openHistory = (query: string) => {
    openedHere.current = true
    setSearchParams({ [HISTORY_PARAM]: query })
    window.scrollTo({ top: 0 })
  }

  /** "Volver a la carga del ítem" (CU-16, escenario 14). */
  const closeHistory = () => {
    if (openedHere.current) {
      openedHere.current = false
      void navigate(-1)
    } else {
      setSearchParams({}, { replace: true })
    }
    window.scrollTo({ top: 0 })
  }

  /** "Usar como base" (CU-17): vuelve a la carga del ítem, que precarga la base elegida. */
  const chooseBase = (sourceId: number, sourceItemId: number) => {
    setBaseRequest({ quotationId: sourceId, itemId: sourceItemId })
    closeHistory()
  }

  const openComponent = (values: ItemFormValues, state: LevelState, index: number | null) => {
    const child = index === null ? emptyComponent(values) : values.components[index]
    const parent: Level = { ...top, values, state }
    const parentQuantities = effectiveQuantities([...stack.slice(0, -1), parent])
    setStack([
      ...stack.slice(0, -1),
      parent,
      {
        values: child,
        pristine: child,
        // Uno que ya estaba en la lista tiene todos los pasos completos.
        state: { step: 0, reached: index === null ? 0 : COSTS_STEP },
        index,
        componentsBase:
          index === null ? null : (parsePositiveInteger(child.quantityPerAssembly) ?? 0) * parentQuantities[depth],
        key: newKey(),
      },
    ])
    window.scrollTo({ top: 0 })
  }

  /** Vuelve al paso "Componentes" del anterior, con su lista como quedó. */
  const backToParent = (components?: ItemFormValues[]) => {
    const parent = stack[stack.length - 2]
    const values = components ? { ...parent.values, components } : parent.values
    setStack([
      ...stack.slice(0, -2),
      {
        ...parent,
        values,
        state: { step: COMPONENTS_STEP, reached: furthest(values, parent.state.reached, COMPONENTS_STEP) },
        componentsBase: components ? quantities[depth - 1] : parent.componentsBase,
        key: newKey(),
      },
    ])
    window.scrollTo({ top: 0 })
  }

  /** "Agregar al conjunto" o "Guardar componente" (`itConfirmar` del prototipo, con `I.parent`). */
  const confirmComponent = (values: ItemFormValues) => {
    const list = stack[stack.length - 2].values.components
    if (top.index === null) {
      backToParent([...list, values])
      showToast('success', `Componente «${values.description.trim()}» agregado.`)
      return
    }
    const before = list[top.index]
    backToParent(list.map((component, index) => (index === top.index ? values : component)))
    const review = before.quantityPerAssembly.trim() !== values.quantityPerAssembly.trim() && hasBatchCost(values)
    showToast(
      review ? 'info' : 'success',
      review
        ? `Componente actualizado. Se recalculó su cantidad efectiva${values.components.length > 0 ? ' y la de sus subcomponentes' : ''}: revisá los costos de lote.`
        : 'Componente actualizado.',
    )
  }

  /** "Confirmar ítem": el alta o la modificación, con todos sus componentes. */
  const saveItem = (current: ItemFormValues, report: (error: unknown) => void) => {
    if (item) {
      const changes = toItemUpdate(current, root.pristine)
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
        onError: report,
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
      onError: report,
    })
  }

  const component: ComponentContext | undefined =
    depth === 0
      ? undefined
      : {
          level: depth,
          editing: top.index !== null,
          parent: { description: stack[depth - 1].values.description, type: stack[depth - 1].values.type },
          ancestors: stack.slice(0, -1).map((level) => level.values.description),
          siblings: stack[depth - 1].values.components
            .filter((_, index) => index !== top.index)
            .map((sibling) => `${sibling.description} · ${perAssemblyText(sibling.quantityPerAssembly)}`),
          baseQuantity: quantities[depth - 1],
          root: { type: root.values.type, reached: root.state.reached },
        }
  const rootName = root.values.description.trim() || ITEM_TYPE_LABELS[root.values.type]
  const subtitle = `${quotation.code} · ${quotation.request.factory.legalName} · ${quotation.currency === 'USD' ? 'Dólares' : 'Pesos'}`

  return (
    <>
      {historyQuery && (
        <PartHistory
          factoryId={quotation.request.factory.id}
          factoryName={quotation.request.factory.legalName}
          query={historyQuery}
          onBack={closeHistory}
          backTo={pathname}
          viewPath={quotationPath}
          // Solo en el alta de un ítem, en el primer nivel (decisión del desarrollador).
          onUseAsBase={!editing && depth === 0 ? chooseBase : undefined}
        />
      )}
      <div className="keep-mounted" hidden={historyQuery !== null}>
    <ItemForm
      key={top.key}
      quotation={quotation}
      documents={documents}
      initial={top.values}
      pristine={top.pristine}
      start={top.state}
      componentsBase={top.componentsBase}
      component={component}
      editingItem={editing}
      savedQuantity={item?.quantity}
      header={{
        title: editing ? 'Editar ítem' : 'Nuevo ítem',
        subtitle: component ? `${rootName} · ${subtitle}` : subtitle,
      }}
      outsourcingAnswered={outsourcingAnswered}
      onOutsourcingAnswered={() => setOutsourcingAnswered(true)}
      saving={saving}
      onSubmit={(values, report) => (component ? confirmComponent(values) : saveItem(values, report))}
      onCancel={() => (component ? backToParent() : backToDraft())}
      onOpenComponent={openComponent}
      onOpenHistory={openHistory}
      baseRequest={baseRequest}
      onBaseApplied={baseApplied}
    />
      </div>
    </>
  )
}

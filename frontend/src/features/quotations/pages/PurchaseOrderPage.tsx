import { useMemo, useState } from 'react'
import type { MouseEvent } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useCrumbTitle } from '@/app/providers/BreadcrumbContext'
import { useToast } from '@/app/providers/ToastContext'
import { useUnsavedChanges } from '@/app/providers/UnsavedChangesContext'
import { isApiError } from '@/shared/api/ApiError'
import { EmptyState } from '@/shared/components/feedback/EmptyState'
import { heroPhoto } from '@/shared/lib/heroPhoto'
import { roundMoney } from '@/shared/lib/money'
import fotoPrensa from '@/assets/foto-prensa.webp'
import { useQuotation, useRegisterPurchaseOrder } from '../api/quotations.queries'
import { ConfirmPurchaseOrderModal } from '../components/ConfirmPurchaseOrderModal'
import { ExpiredQuotationModal } from '../components/ExpiredQuotationModal'
import { LeavePurchaseOrderModal } from '../components/LeavePurchaseOrderModal'
import { PurchaseOrderAside } from '../components/PurchaseOrderAside'
import { PurchaseOrderFields } from '../components/PurchaseOrderFields'
import { PurchaseOrderItems } from '../components/PurchaseOrderItems'
import {
  agreedPrice,
  purchaseOrderContext,
  purchaseOrderSchema,
  toPurchaseOrderForm,
  toPurchaseOrderInput,
  type PurchaseOrderValues,
} from '../schemas/purchase-order.schema'
import type { PurchaseOrderCreate, Quotation } from '../types/quotation'
import {
  PURCHASE_ORDER_FAILED,
  isQuotationExpired,
  isQuotationNotQuoted,
  purchaseOrderFieldErrors,
} from '../utils/errorMessages'
import { QUOTATION_STATUS, todayInCordoba } from '../utils/format'
import { isOfferExpired, registeredMessage, shortText } from '../utils/purchaseOrder'

/** El detalle de la cotización (HU-15): adonde vuelve la pantalla al terminar. */
const detailPath = (id: number) => `/cotizaciones/${id}`

const REVIEW_NOTICE = 'Revisá los datos marcados: la orden de compra no se registró.'

/**
 * CU-23 Registrar orden de compra. Solo el ERP (módulo `purchaseOrders`).
 * Solo una cotización Cotizada y vigente la admite (contrato §3.16): si no
 * está en Cotizado se vuelve a su detalle; si su oferta ya venció, se avisa
 * con "La cotización está vencida" (prototipo, `irOC`).
 */
export function PurchaseOrderPage() {
  const { id } = useParams<{ id: string }>()
  const quotationId = Number(id)
  const navigate = useNavigate()
  const { data: quotation, isPending, error } = useQuotation(quotationId)
  const [today] = useState(todayInCordoba)
  useCrumbTitle(quotation ? `${quotation.code} · Orden de compra` : undefined)

  const notFound = !Number.isInteger(quotationId) || quotationId <= 0 || (isApiError(error) && error.isNotFound)
  if (notFound) {
    return <EmptyState card kind="no-results" title="No encontramos la cotización que buscabas." />
  }
  if (error) {
    return (
      <EmptyState card kind="error" title="No se pudo cargar la cotización.">
        {isApiError(error) ? error.message : 'Revisá la conexión e intentá de nuevo.'}
      </EmptyState>
    )
  }
  if (isPending) {
    return (
      <div className="empty-state">
        <p className="empty-state__text">Cargando la cotización…</p>
      </div>
    )
  }
  if (quotation.status !== 'QUOTED') return <Navigate to={detailPath(quotation.id)} replace />
  if (isOfferExpired(quotation, today)) {
    return <ExpiredQuotationModal quotation={quotation} onClose={() => void navigate(detailPath(quotation.id))} />
  }
  // Con la cotización cargada, el formulario arranca con sus datos.
  return <PurchaseOrderEditor quotation={quotation} today={today} />
}

function PurchaseOrderEditor({ quotation, today }: { quotation: Quotation; today: string }) {
  const navigate = useNavigate()
  const showToast = useToast()
  const register = useRegisterPurchaseOrder(quotation.id)
  const context = useMemo(() => purchaseOrderContext(quotation, today), [quotation, today])
  const form = useForm<PurchaseOrderValues>({
    resolver: zodResolver(purchaseOrderSchema(context)),
    defaultValues: toPurchaseOrderForm(quotation, today),
  })
  const [toConfirm, setToConfirm] = useState<PurchaseOrderCreate | null>(null)
  const [leaving, setLeaving] = useState(false)
  const [expired, setExpired] = useState(false)
  const dirty = form.formState.isDirty
  useUnsavedChanges(dirty)

  const items = useWatch({ control: form.control, name: 'items' })
  const selected = items.filter((item) => item.selected)
  const total = roundMoney(
    quotation.items.reduce((sum, item, index) => {
      const values = items[index]
      const price = values?.selected ? agreedPrice(values.price) : null
      return price === null ? sum : sum + roundMoney(price * item.quantity)
    }, 0),
  )

  const backToDetail = () => void navigate(detailPath(quotation.id))
  // Con datos cargados, se confirma antes de descartarlos (prototipo, `ocCancelar`).
  const cancel = () => (dirty ? setLeaving(true) : backToDetail())
  const onBackLink = (event: MouseEvent<HTMLAnchorElement>) => {
    if (!dirty) return
    event.preventDefault()
    setLeaving(true)
  }

  const review = form.handleSubmit(
    (valid) => setToConfirm(toPurchaseOrderInput(valid)),
    (errors) => showToast('error', errors.items?.root?.message ?? REVIEW_NOTICE),
  )

  const confirm = () => {
    if (!toConfirm) return
    register.mutate(toConfirm, {
      onSuccess: (registered) => {
        showToast('success', registeredMessage(registered, QUOTATION_STATUS[registered.status].label))
        // Lo registrado ya no es un cambio sin guardar.
        form.reset(form.getValues())
        backToDetail()
      },
      onError: (apiError) => {
        const sent = toConfirm
        setToConfirm(null)
        if (isQuotationExpired(apiError)) {
          setExpired(true)
          return
        }
        if (isQuotationNotQuoted(apiError) && isApiError(apiError)) {
          showToast('error', apiError.message)
          return
        }
        const fieldErrors = purchaseOrderFieldErrors(
          apiError,
          sent.items.map((item) => item.itemId),
          form.getValues('items').map((item) => item.itemId),
        )
        fieldErrors.forEach(({ field, message }) => form.setError(field, { message }))
        showToast('error', fieldErrors.length > 0 ? REVIEW_NOTICE : PURCHASE_ORDER_FAILED)
      },
    })
  }

  return (
    <>
      <div className="page-header page-header--foto" style={heroPhoto(fotoPrensa)}>
        <div className="page-header__row">
          <div className="detail-header__left">
            <Link to={detailPath(quotation.id)} className="back-link" onClick={onBackLink}>
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {quotation.code}
            </Link>
            <div>
              <h1 className="page-header__title">Registrar orden de compra</h1>
              <p className="page-header__subtitle">
                {quotation.code} · {quotation.request.factory.legalName} · {shortText(quotation.request.description, 60)}
              </p>
            </div>
          </div>
        </div>
      </div>

      <form noValidate onSubmit={(event) => void review(event)} className="detail-layout">
        <div className="detail-main">
          <PurchaseOrderFields form={form} quotation={quotation} today={today} />
          <PurchaseOrderItems form={form} quotation={quotation} context={context} />
        </div>
        <PurchaseOrderAside quotation={quotation} selected={selected.length} total={total} onCancel={cancel} />
      </form>

      {toConfirm && (
        <ConfirmPurchaseOrderModal
          quotation={quotation}
          input={toConfirm}
          saving={register.isPending}
          onBack={() => setToConfirm(null)}
          onConfirm={confirm}
        />
      )}
      {leaving && <LeavePurchaseOrderModal onStay={() => setLeaving(false)} onLeave={backToDetail} />}
      {expired && <ExpiredQuotationModal quotation={quotation} onClose={backToDetail} />}
    </>
  )
}

import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useCrumbTitle } from '@/app/providers/BreadcrumbContext'
import { useToast } from '@/app/providers/ToastContext'
import { useUnsavedChanges } from '@/app/providers/UnsavedChangesContext'
import { isApiError } from '@/shared/api/ApiError'
import { EmptyState } from '@/shared/components/feedback/EmptyState'
import { Button, Modal } from '@/shared/components/ui'
import { heroPhoto } from '@/shared/lib/heroPhoto'
import fotoCnc from '@/assets/foto-cnc.webp'
import { useQuotation, useSaveCommercialConditions } from '../api/quotations.queries'
import { ConditionsForm } from '../components/ConditionsForm'
import { ConditionsPreview } from '../components/ConditionsPreview'
import { ConfirmConditionsModal } from '../components/ConfirmConditionsModal'
import {
  commercialConditionsSchema,
  toConditionsForm,
  toConditionsInput,
  toFormField,
  toPreviewDiscounts,
  type CommercialConditionsValues,
} from '../schemas/commercial-conditions.schema'
import type { CommercialConditionsInput, Quotation } from '../types/quotation'
import { conditionsErrorMessage } from '../utils/errorMessages'
import { formatAmount } from '../utils/format'
import { previewPrices } from '../utils/pricing'

const draftPath = (id: number) => `/cotizar/borrador/${id}`

/**
 * CU-14.3 Aplicar condiciones comerciales. Se llega desde la carga del
 * borrador ("Cargar condiciones" / "Editar condiciones"). Solo un borrador
 * con ítems las admite (contrato §3.14): si no, se vuelve a la cotización,
 * como en el prototipo.
 */
export function CommercialConditionsPage() {
  const { id } = useParams<{ id: string }>()
  const quotationId = Number(id)
  const { data: quotation, isPending, error } = useQuotation(quotationId)
  useCrumbTitle(quotation ? `${quotation.code} · Condiciones` : undefined)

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
  if (quotation.status !== 'DRAFT' || quotation.items.length === 0) {
    return <Navigate to={draftPath(quotation.id)} replace />
  }
  // Con la cotización cargada, el formulario arranca con sus datos.
  return <ConditionsEditor quotation={quotation} />
}

function ConditionsEditor({ quotation }: { quotation: Quotation }) {
  const navigate = useNavigate()
  const showToast = useToast()
  const save = useSaveCommercialConditions(quotation.id)
  const form = useForm<CommercialConditionsValues>({
    resolver: zodResolver(commercialConditionsSchema),
    defaultValues: toConditionsForm(quotation),
  })
  const [toConfirm, setToConfirm] = useState<CommercialConditionsInput | null>(null)
  const [leaving, setLeaving] = useState(false)
  const dirty = form.formState.isDirty
  useUnsavedChanges(dirty)

  const amount = (value: number) => formatAmount(quotation.currency, value)
  const values = useWatch({ control: form.control }) as CommercialConditionsValues
  const discounts = toPreviewDiscounts(values)
  const preview = previewPrices(quotation.items, discounts)
  const confirmPreview = toConfirm
    ? previewPrices(quotation.items, {
        general: toConfirm.generalDiscount?.percentage ?? null,
        byItem: Object.fromEntries((toConfirm.itemDiscounts ?? []).map((d) => [d.itemId, d.percentage])),
        downPayment: toConfirm.downPaymentPercentage ?? null,
      })
    : null

  const backToDraft = () => void navigate(draftPath(quotation.id))
  // Con cambios, se confirma antes de descartarlos (prototipo, `navGo`).
  const cancel = () => (dirty ? setLeaving(true) : backToDraft())

  const review = form.handleSubmit(
    (valid) => setToConfirm(toConditionsInput(valid)),
    () => showToast('error', 'Revisá los datos marcados: las condiciones no se registraron.'),
  )

  const confirm = () => {
    if (!toConfirm) return
    save.mutate(toConfirm, {
      onSuccess: (saved) => {
        showToast(
          'success',
          `Condiciones comerciales registradas. Precio final: ${formatAmount(saved.currency, saved.totals.finalPrice)}.`,
        )
        // Lo registrado es el nuevo punto de partida: salir ya no pide confirmación.
        form.reset(form.getValues())
        backToDraft()
      },
      onError: (apiError) => {
        setToConfirm(null)
        const fieldErrors = isApiError(apiError)
          ? apiError.details.flatMap((detail) => {
              const field = toFormField(detail.field, toConfirm, form.getValues())
              return field ? [{ field, message: detail.message }] : []
            })
          : []
        fieldErrors.forEach(({ field, message }) => form.setError(field, { message }))
        if (fieldErrors.length === 0) {
          showToast('error', conditionsErrorMessage(apiError, 'No se pudieron registrar las condiciones comerciales.'))
        }
      },
    })
  }

  return (
    <>
      <div className="page-header page-header--foto" style={heroPhoto(fotoCnc)}>
        <div className="page-header__row">
          <div className="detail-header__left">
            <Link to={draftPath(quotation.id)} className="back-link">
              <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M10 3 5 8l5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              {quotation.code}
            </Link>
            <div>
              <h1 className="page-header__title">Condiciones comerciales</h1>
              <p className="page-header__subtitle">
                {quotation.code} · {quotation.request.factory.legalName} ·{' '}
                {quotation.currency === 'USD' ? 'Dólares' : 'Pesos'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <form noValidate onSubmit={(event) => void review(event)} className="detail-layout">
        <div className="detail-main">
          <ConditionsForm
            form={form}
            quotation={quotation}
            preview={preview}
            amount={amount}
            actions={
              <>
                <Button variant="outline" onClick={cancel}>
                  Cancelar
                </Button>
                <Button type="submit">Ver resumen y confirmar</Button>
              </>
            }
          />
        </div>
        <ConditionsPreview preview={preview} downPaymentPercentage={discounts.downPayment} amount={amount} />
      </form>

      {toConfirm && confirmPreview && (
        <ConfirmConditionsModal
          input={toConfirm}
          preview={confirmPreview}
          amount={amount}
          saving={save.isPending}
          onBack={() => setToConfirm(null)}
          onConfirm={confirm}
        />
      )}

      {leaving && (
        <Modal
          open
          size="sm"
          onClose={() => setLeaving(false)}
          title="Salir sin guardar"
          footer={
            <>
              <Button variant="outline" onClick={() => setLeaving(false)}>
                Seguir acá
              </Button>
              <Button variant="danger" onClick={backToDraft}>
                Salir sin guardar
              </Button>
            </>
          }
        >
          <p>Se descartan los cambios y se conservan las condiciones comerciales anteriores.</p>
        </Modal>
      )}
    </>
  )
}

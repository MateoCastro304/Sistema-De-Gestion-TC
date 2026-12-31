import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useToast } from '@/app/providers/ToastContext'
import { PdfPreviewModal } from '@/features/files'
import { isApiError } from '@/shared/api/ApiError'
import { Button, Modal } from '@/shared/components/ui'
import { useGoBack } from '@/shared/hooks/useGoBack'
import type { Quotation, Report } from '../types/quotation'
import { useIssueQuotation } from '../api/quotations.queries'
import { isIssueBlocked, quotationErrorMessage } from '../utils/errorMessages'
import {
  CURRENCY_LABEL,
  formatAmount,
  formatWeekdayDate,
  fullName,
  formatPercentage,
  todayInCordoba,
} from '../utils/format'
import { quotationPath, QUOTATIONS_PATH } from '../utils/paths'
import { ReportModal } from './ReportModal'

const NO_ITEMS = 'La cotización no tiene ítems. Agregá al menos uno para poder emitirla.'
const NO_PAYMENT_TERMS = 'Registrá la condición de pago en las condiciones comerciales antes de emitir la cotización.'

interface IssueModalProps {
  quotation: Quotation
  onClose: () => void
}

/** Por qué no se puede emitir, o `null` si se puede (RN29). Sin ítems manda sobre la condición de pago. */
function blockReason(quotation: Quotation): { message: string; withoutItems: boolean } | null {
  if (quotation.items.length === 0) return { message: NO_ITEMS, withoutItems: true }
  if (!quotation.commercialConditions?.paymentTerms) return { message: NO_PAYMENT_TERMS, withoutItems: false }
  return null
}

/**
 * Emitir la cotización (CU-14, pasos 10 a 13): el resumen para confirmar, o
 * el aviso de por qué no se puede. La API vuelve a validar y, si rechaza con
 * `422`, se muestra el mismo aviso. Ya emitida, sigue con "Generar documento"
 * (CU-20, DTC-318); al cerrarlo, con o sin PDF, queda el detalle de la cotización.
 */
export function IssueModal({ quotation, onClose }: IssueModalProps) {
  const showToast = useToast()
  const navigate = useNavigate()
  const issue = useIssueQuotation(quotation.id)
  const [rejected, setRejected] = useState<{ message: string; withoutItems: boolean } | null>(null)
  const { leaveTo } = useGoBack(QUOTATIONS_PATH)
  const [issued, setIssued] = useState(false)
  const [report, setReport] = useState<Report | null>(null)
  const blocked = rejected ?? blockReason(quotation)

  if (issued) {
    const finish = () => leaveTo(quotationPath(quotation.id))
    return report ? (
      <PdfPreviewModal
        title={`Documento ${quotation.code}`}
        fileName={report.fileName}
        url={report.url}
        onClose={finish}
      />
    ) : (
      <ReportModal quotation={quotation} onClose={finish} onGenerated={setReport} />
    )
  }

  if (blocked) {
    return (
      <Modal
        open
        size="sm"
        onClose={onClose}
        title="No se puede emitir"
        footer={
          blocked.withoutItems ? (
            <Button onClick={onClose}>Entendido</Button>
          ) : (
            // Sin condición de pago, como el prototipo: se puede ir a cargarla (HU-14.3).
            <>
              <Button variant="outline" onClick={onClose}>
                Volver
              </Button>
              <Button onClick={() => void navigate(`/cotizar/borrador/${quotation.id}/condiciones`)}>
                Ir a condiciones comerciales
              </Button>
            </>
          )
        }
      >
        <p>{blocked.message}</p>
      </Modal>
    )
  }

  const amount = (value: number) => formatAmount(quotation.currency, value)
  const conditions = quotation.commercialConditions
  const downPayment = conditions?.downPaymentPercentage
  const expiresAt = quotation.projectedExpiresAt

  const summary = [
    { label: 'Cotización', value: quotation.code },
    { label: 'Cliente', value: `${fullName(quotation.request.manager)} · ${quotation.request.factory.legalName}` },
    { label: 'Moneda', value: CURRENCY_LABEL[quotation.currency] },
    { label: 'Valor del dólar', value: formatAmount('ARS', quotation.exchangeRate) },
    { label: 'Ítems', value: String(quotation.items.length) },
    { label: 'Condición de pago', value: conditions?.paymentTerms ?? '' },
    { label: 'Precio final', value: amount(quotation.totals.finalPrice) },
    {
      label: 'Seña',
      value:
        downPayment && quotation.totals.downPaymentAmount !== null
          ? `${formatPercentage(downPayment)} = ${amount(quotation.totals.downPaymentAmount)}`
          : 'Sin seña',
    },
    { label: 'Fecha de cotización', value: formatWeekdayDate(todayInCordoba()) },
    {
      label: 'Vencimiento de la oferta',
      value: `${expiresAt ? formatWeekdayDate(expiresAt) : ''} · ${quotation.validityDays} días hábiles`,
    },
  ]

  const confirm = () =>
    issue.mutate(undefined, {
      onSuccess: (result) => {
        const expires = result.expiresAt ? formatWeekdayDate(result.expiresAt) : ''
        showToast('success', `${result.code} emitida: pasó a Cotizado y vence el ${expires}.`)
        setIssued(true)
      },
      onError: (error) => {
        if (isIssueBlocked(error)) {
          setRejected({
            message: quotationErrorMessage(error, NO_ITEMS),
            withoutItems: isApiError(error) && error.code === 'QUOTATION_WITHOUT_ITEMS',
          })
          return
        }
        showToast('error', quotationErrorMessage(error, 'No se pudo emitir la cotización.'))
        onClose()
      },
    })

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Emitir cotización"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={issue.isPending}>
            Volver
          </Button>
          <Button onClick={confirm} disabled={issue.isPending}>
            {issue.isPending ? 'Emitiendo…' : 'Confirmar emisión'}
          </Button>
        </>
      }
    >
      <p>
        Revisá el resumen. Al confirmar, la cotización pasa a <strong>Cotizado</strong> y empieza a correr su plazo de
        validez.
      </p>
      <dl className="issue-summary">
        {summary.map((row) => (
          <div key={row.label} className="issue-summary__row">
            <dt>{row.label}</dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  )
}

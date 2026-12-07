import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useToast } from '@/app/providers/ToastContext'
import { isApiError } from '@/shared/api/ApiError'
import { Button, Modal } from '@/shared/components/ui'
import type { Quotation } from '../types/quotation'
import { useUpdateQuotation } from '../api/quotations.queries'
import {
  generalDataSchema,
  toEditGeneralData,
  toQuotationUpdate,
  type GeneralDataOutput,
  type GeneralDataValues,
} from '../schemas/general-data.schema'
import { quotationErrorMessage } from '../utils/errorMessages'
import { GeneralDataFields } from './GeneralDataFields'

const FORM_ID = 'edit-general-data'
const EDITABLE_FIELDS = ['exchangeRate', 'validityDays', 'notes'] as const

interface EditGeneralDataModalProps {
  quotation: Quotation
  onClose: () => void
}

/**
 * Modificar los datos generales de un borrador (CU-14, A4). La moneda no se
 * edita; el número de la cotización y sus precios no cambian. Se monta al
 * abrirlo, así arranca siempre con los datos actuales.
 */
export function EditGeneralDataModal({ quotation, onClose }: EditGeneralDataModalProps) {
  const showToast = useToast()
  const update = useUpdateQuotation(quotation.id)
  const form = useForm<GeneralDataValues, unknown, GeneralDataOutput>({
    resolver: zodResolver(generalDataSchema),
    defaultValues: { ...toEditGeneralData(quotation), currency: quotation.currency },
  })

  const onSubmit = (values: GeneralDataOutput) => {
    const changes = toQuotationUpdate(quotation, values)
    // Sin cambios no se llama a la API ni se avisa (decisión 4 del desarrollador).
    if (Object.keys(changes).length === 0) {
      onClose()
      return
    }

    update.mutate(changes, {
      onSuccess: (saved) => {
        showToast('success', `Datos generales actualizados. La cotización sigue siendo ${saved.code}.`)
        onClose()
      },
      onError: (error) => {
        const fieldErrors = isApiError(error)
          ? error.details.filter((detail) => (EDITABLE_FIELDS as readonly string[]).includes(detail.field))
          : []
        fieldErrors.forEach((detail) =>
          form.setError(detail.field as (typeof EDITABLE_FIELDS)[number], { message: detail.message }),
        )
        if (fieldErrors.length === 0) {
          showToast('error', quotationErrorMessage(error, 'No se pudieron guardar los datos generales.'))
        }
      },
    })
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Datos generales"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={update.isPending}>
            Cancelar
          </Button>
          <Button type="submit" form={FORM_ID} disabled={update.isPending}>
            {update.isPending ? 'Guardando…' : 'Guardar datos generales'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <p>Estás modificando un borrador: los cambios no se registran en el historial.</p>
        <GeneralDataFields form={form} fixedCurrency={quotation.currency} />
      </form>
    </Modal>
  )
}

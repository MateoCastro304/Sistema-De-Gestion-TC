import { useState, type FormEvent } from 'react'
import { useToast } from '@/app/providers/ToastContext'
import { useCreateProcessType, useExchangeRate, type ProcessType } from '@/features/catalogs/process-types'
import { isApiError } from '@/shared/api/ApiError'
import { Button, Input, Modal } from '@/shared/components/ui'
import { formatArs, parseMoney, roundMoney } from '@/shared/lib/money'

interface QuickProcessTypeModalProps {
  /** El valor del dólar del borrador: se usa si la API del dólar no responde. */
  quotationRate: number
  onClose: () => void
  /** Registrado: queda elegido en el proceso propio. */
  onCreated: (processType: ProcessType) => void
}

/**
 * "Nuevo tipo de proceso" sin salir de la carga del ítem (HU-14.1, escenario
 * 27; `modalTpRapido` del prototipo): nombre y precio hora en pesos. El precio
 * en dólares sale del tipo de cambio del día, como en el alta del catálogo; si
 * la API del dólar no responde, del valor del dólar del borrador.
 */
export function QuickProcessTypeModal({ quotationRate, onClose, onCreated }: QuickProcessTypeModalProps) {
  const showToast = useToast()
  const create = useCreateProcessType()
  const exchangeRate = useExchangeRate()
  const rate = exchangeRate.data?.rate ?? quotationRate
  const [name, setName] = useState('')
  const [hourlyRate, setHourlyRate] = useState('')
  const [errors, setErrors] = useState<{ name?: string; hourlyRate?: string }>({})

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const found: typeof errors = {}
    if (!name.trim()) found.name = 'Ingresá el nombre del tipo de proceso'
    const parsed = parseMoney(hourlyRate)
    if (!parsed.ok) {
      found.hourlyRate =
        parsed.problem === 'missing'
          ? 'Ingresá el precio hora en pesos'
          : 'El precio hora tiene que ser un número mayor a 0 (hasta dos decimales)'
    }
    setErrors(found)
    if (found.name || !parsed.ok) return

    create.mutate(
      {
        name: name.trim(),
        hourlyRateArs: parsed.value,
        hourlyRateUsd: roundMoney(parsed.value / rate),
        exchangeRate: rate,
      },
      {
        onSuccess: (processType) => {
          showToast('success', 'Tipo de proceso registrado y seleccionado.')
          onCreated(processType)
          onClose()
        },
        onError: (error) => {
          const nameError = isApiError(error) ? error.details.find((d) => d.field === 'name') : undefined
          if (nameError) {
            setErrors({ name: nameError.message })
            return
          }
          showToast('error', isApiError(error) ? error.message : 'No se pudo registrar el tipo de proceso.')
        },
      },
    )
  }

  return (
    <Modal
      open
      size="sm"
      onClose={onClose}
      title="Nuevo tipo de proceso"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={create.isPending}>
            Cancelar
          </Button>
          <Button type="submit" form="quick-process-type" disabled={create.isPending}>
            {create.isPending ? 'Registrando…' : 'Registrar y seleccionar'}
          </Button>
        </>
      }
    >
      <p>
        {`Se agrega al catálogo. El precio en dólares se calcula con el tipo de cambio del día (${formatArs(rate)}).`}
      </p>
      <form id="quick-process-type" onSubmit={submit} noValidate>
        <Input
          full
          label="Nombre"
          required
          placeholder="Ej: Brochado"
          autoComplete="off"
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={errors.name}
        />
        <Input
          full
          label="Precio hora en pesos"
          required
          prefix="$"
          suffix="por hora"
          placeholder="0,00"
          inputMode="decimal"
          autoComplete="off"
          value={hourlyRate}
          onChange={(event) => setHourlyRate(event.target.value)}
          error={errors.hourlyRate}
        />
      </form>
    </Modal>
  )
}

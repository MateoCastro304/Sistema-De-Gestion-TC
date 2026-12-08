import { useState, type FormEvent } from 'react'
import { useToast } from '@/app/providers/ToastContext'
import { SUPPLIER_TYPE_LABELS, useCreateSupplier, type Supplier, type SupplierType } from '@/features/catalogs/suppliers'
import { isApiError } from '@/shared/api/ApiError'
import { Button, Input, Modal } from '@/shared/components/ui'

const CUIT_FORMAT = /^\d{2}-\d{8}-\d$/

interface QuickSupplierModalProps {
  type: SupplierType
  onClose: () => void
  /** Registrado: queda elegido donde se pidió. */
  onCreated: (supplier: Supplier) => void
}

/**
 * "Nuevo proveedor" sin salir de la carga del ítem (HU-14.1, escenario 27;
 * `modalProvRapido` del prototipo): razón social y CUIT, del tipo que pide el
 * campo. Lo ya cargado en el ítem se conserva.
 */
export function QuickSupplierModal({ type, onClose, onCreated }: QuickSupplierModalProps) {
  const showToast = useToast()
  const create = useCreateSupplier()
  const [legalName, setLegalName] = useState('')
  const [cuit, setCuit] = useState('')
  const [errors, setErrors] = useState<{ legalName?: string; cuit?: string }>({})

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const found: typeof errors = {}
    if (!legalName.trim()) found.legalName = 'Ingresá la razón social'
    if (cuit.trim() && !CUIT_FORMAT.test(cuit.trim())) found.cuit = 'El formato debe ser XX-XXXXXXXX-X'
    setErrors(found)
    if (found.legalName || found.cuit) return

    create.mutate(
      { legalName: legalName.trim(), supplierType: type, ...(cuit.trim() && { cuit: cuit.trim() }) },
      {
        onSuccess: (supplier) => {
          showToast('success', 'Proveedor registrado y seleccionado. Lo ya cargado se conserva.')
          onCreated(supplier)
          onClose()
        },
        onError: (error) => {
          const fieldErrors = isApiError(error) ? error.details.filter((d) => d.field === 'legalName' || d.field === 'cuit') : []
          if (fieldErrors.length > 0) {
            setErrors(Object.fromEntries(fieldErrors.map((d) => [d.field, d.message])))
            return
          }
          showToast('error', isApiError(error) ? error.message : 'No se pudo registrar el proveedor.')
        },
      },
    )
  }

  return (
    <Modal
      open
      size="sm"
      onClose={onClose}
      title="Nuevo proveedor"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={create.isPending}>
            Cancelar
          </Button>
          <Button type="submit" form="quick-supplier" disabled={create.isPending}>
            {create.isPending ? 'Registrando…' : 'Registrar y seleccionar'}
          </Button>
        </>
      }
    >
      <p>
        Se registra como proveedor de tipo <strong>{SUPPLIER_TYPE_LABELS[type]}</strong>. Los demás datos los completás después
        en Proveedores.
      </p>
      <form id="quick-supplier" onSubmit={submit} noValidate>
        <Input
          full
          label="Razón social"
          required
          placeholder="Ej: Aceros del Sur S.A."
          autoComplete="off"
          autoFocus
          value={legalName}
          onChange={(event) => setLegalName(event.target.value)}
          error={errors.legalName}
        />
        <Input
          full
          label="CUIT"
          optional
          placeholder="XX-XXXXXXXX-X"
          autoComplete="off"
          maxLength={13}
          value={cuit}
          onChange={(event) => setCuit(event.target.value)}
          error={errors.cuit}
        />
      </form>
    </Modal>
  )
}

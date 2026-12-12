/**
 * Tablas de fábricas y encargados del mock, con la forma del contrato del
 * Sprint 3 (§3.9 y §3.10) más los datos de baja que el backend guarda y no
 * devuelve (fecha, motivo y responsable). La de fábricas la lee también el
 * mock de Rubros: un rubro no se da de baja si una fábrica activa lo usa.
 * Se resetean al recargar la página.
 */

/** Fila de `factory_customer`. Lo que viaja en la API lo arma `toWireFactory` del mock. */
export interface FactoryRow {
  id: string
  legalName: string
  /** Tres letras o números, en mayúsculas. No se modifica ni se reutiliza (RN01). */
  code: string
  /** 11 dígitos sin guiones, o `null`. */
  cuit: string | null
  categoryId: string
  address: string | null
  paymentTerms: string | null
  active: boolean
  deactivatedAt: string | null
  deactivationReason: string | null
  deactivatedByUserId: number | null
}

/** Fila de `manager_customer`: `id` es por fábrica (clave compuesta `factoryId` + `id`). */
export interface ManagerRow {
  id: string
  factoryId: string
  firstName: string
  lastName: string
  mail: string | null
  phone: string | null
  isActive: boolean
  deactivatedAt: string | null
  deactivationReason: string | null
  deactivatedByUserId: number | null
}

/** Cotización que impide dar de baja a su fábrica (`409 FACTORY_HAS_ACTIVE_QUOTATIONS`). */
export interface BlockingQuotation {
  id: number
  number: string
}

/**
 * Motivo fijo de los encargados dados de baja junto con su fábrica. La
 * reactivación de la fábrica vuelve a activar solo a los que tienen este
 * motivo y la misma fecha de baja que ella (contrato, `POST /factories`).
 */
export const FACTORY_DEACTIVATED_REASON = 'FACTORY_DEACTIVATED'

/** Fecha de la baja de Tornería Del Valle y de su encargado (la misma: fue en cascada). */
const TDV_DEACTIVATED_AT = '2026-10-15T13:00:00.000Z'

const notDeactivated = { deactivatedAt: null, deactivationReason: null, deactivatedByUserId: null }

export const customersDb = {
  // categoryId: ids de los rubros de categories.db ('3' Autopartes, '4' Agroindustria, '5' Petróleo y gas).
  factories: [
    {
      // Dos encargados activos y uno dado de baja por separado: la baja en
      // cascada (HU, escenario 10) y la reactivación solo de los suyos.
      id: '1',
      legalName: 'EDASA',
      code: 'EDA',
      cuit: '30712345671',
      categoryId: '3',
      address: 'Av. Siempre Viva 123, Córdoba',
      paymentTerms: 'Transferencia a 30 días',
      active: true,
      ...notDeactivated,
    },
    {
      // Con cotizaciones en curso: no se puede dar de baja (HU, escenario 19).
      id: '2',
      legalName: 'OxyCAM',
      code: 'OXY',
      cuit: '30798765430',
      categoryId: '5',
      address: 'Ruta 9 Km 7, Córdoba',
      paymentTerms: 'Cheque a 60 días',
      active: true,
      ...notDeactivated,
    },
    {
      // Sin encargados y sin condición de pago (HU, escenarios 9 y 11).
      id: '3',
      legalName: 'Agro Pampa',
      code: 'AGP',
      cuit: '30711122237',
      categoryId: '4',
      address: null,
      paymentTerms: null,
      active: true,
      ...notDeactivated,
    },
    {
      // Dada de baja con su encargado: su código no se reutiliza y se
      // reactiva al registrarla de nuevo con su CUIT (HU, escenarios 5, 13, 14 y 18).
      id: '4',
      legalName: 'Tornería Del Valle',
      code: 'TDV',
      cuit: '30722223337',
      categoryId: '3',
      address: 'Bv. San Juan 850, Córdoba',
      paymentTerms: null,
      active: false,
      deactivatedAt: TDV_DEACTIVATED_AT,
      deactivationReason: 'Dejó de operar',
      deactivatedByUserId: 2,
    },
  ] as FactoryRow[],

  managers: [
    {
      id: '1',
      factoryId: '1',
      firstName: 'Laura',
      lastName: 'Gómez',
      mail: 'compras@edasa.com',
      phone: '+5493515550001',
      isActive: true,
      ...notDeactivated,
    },
    {
      id: '2',
      factoryId: '1',
      firstName: 'Sofía',
      lastName: 'Herrera',
      mail: 'sherrera@edasa.com',
      phone: null,
      isActive: true,
      ...notDeactivated,
    },
    {
      // Dado de baja por separado: no vuelve si se reactiva la fábrica.
      id: '3',
      factoryId: '1',
      firstName: 'Carlos',
      lastName: 'Díaz',
      mail: 'cdiaz@edasa.com',
      phone: '+5493515550003',
      isActive: false,
      deactivatedAt: '2026-09-01T12:00:00.000Z',
      deactivationReason: 'Cambió de área',
      deactivatedByUserId: 2,
    },
    {
      id: '1',
      factoryId: '2',
      firstName: 'Martín',
      lastName: 'Pérez',
      mail: 'pedidos@oxycam.com',
      phone: '+5493515550002',
      isActive: true,
      ...notDeactivated,
    },
    {
      // Dado de baja junto con Tornería Del Valle.
      id: '1',
      factoryId: '4',
      firstName: 'Rodolfo',
      lastName: 'Vera',
      mail: 'rvera@tdv.com.ar',
      phone: null,
      isActive: false,
      deactivatedAt: TDV_DEACTIVATED_AT,
      deactivationReason: FACTORY_DEACTIVATED_REASON,
      deactivatedByUserId: 2,
    },
  ] as ManagerRow[],

  /**
   * Cotizaciones en `DRAFT` o `QUOTED` por fábrica: las que bloquean la baja.
   * El número sigue al backend (`COT-<solicitud>-<secuencia>`).
   */
  blockingQuotations: {
    '2': [
      { id: 7, number: 'COT-12-1' },
      { id: 9, number: 'COT-15-2' },
    ],
  } as Record<string, BlockingQuotation[]>,
}

export function findFactory(id: string): FactoryRow | undefined {
  return customersDb.factories.find((f) => f.id === id)
}

import { findEmployee } from '@/features/catalogs/employees/api/employees.db'
import { findUser } from '@/features/catalogs/users/api/users.db'
import type { DocumentType, FileCategory, PersonName, QuotationRequest, RequestDocument } from '../types/request'

/**
 * Tabla de solicitudes de cotización del mock (semilla del prototipo,
 * `semilla().sol`: COT-114 a COT-123, más COT-112 y COT-113 para HU-14.3, COT-108 a COT-111 para
 * HU-23, COT-107 para HU-14.2, COT-103 a COT-106 para la paginación de
 * HU-67 y COT-98 y COT-99 para la paginación con búsqueda). La lee también el mock de
 * cotizaciones: la cotización muestra su solicitud y le asigna el número de
 * orden.
 *
 * El encargado y la fábrica se guardan copiados en cada solicitud, con los
 * campos del Sprint 3 (`code`, `paymentTerms`, `categoryName`), porque el mock
 * de fábricas todavía no los tiene. El estado no se guarda: se calcula con las
 * cotizaciones (RN45, `quotations.db.ts`), y el historial tampoco: se arma al
 * responder con el alta, las cotizaciones y la desestimación
 * (`requests.mocks.ts`). Se resetea al recargar la página.
 */

export interface RequestRow {
  id: number
  requestDate: string
  customerReference: string | null
  description: string
  manager: QuotationRequest['manager']
  factory: QuotationRequest['factory']
  /** Usuario con rol EC asignado a la solicitud. */
  assigneeUserId: number
  documents: RequestDocument[]
  /** Último número de orden asignado a una cotización, aunque se haya eliminado (escenario 8). */
  lastSequence: number
  /**
   * `at`: fecha y hora, ISO 8601 (Sprint 4, D-103). `inQuotation` guarda el
   * paso a `IN_QUOTATION` de la solicitud cuando la desestimación (CU-62)
   * eliminó la cotización que lo produjo: el historial de la solicitud lo
   * conserva aunque el del borrador se vaya con él (D-126).
   */
  dismissal: {
    at: string
    reason: string
    byUserId: number
    inQuotation?: { at: string; userId: number }
  } | null
  createdAt: string
  /** Quién la registró: el primer cambio del historial (alta en `PENDING`). */
  createdByUserId: number
}

const FACTORIES = {
  edasa: {
    id: '1', legalName: 'EDASA', code: 'EDA', cuit: '30712345671', categoryName: 'Autopartes',
    paymentTerms: '30 días fecha factura', active: true,
  },
  oxycam: {
    id: '2', legalName: 'OxyCAM', code: 'OXY', cuit: '30798765430', categoryName: 'Petróleo y gas',
    paymentTerms: 'Cheque a 60 días', active: true,
  },
  agroPampa: {
    id: '3', legalName: 'Agro Pampa', code: 'AGP', cuit: '30711122237', categoryName: 'Agroindustria',
    paymentTerms: 'Transferencia a 45 días', active: true,
  },
  lacteos: {
    id: '4', legalName: 'Lácteos Sierras', code: 'LSI', cuit: '30708881112', categoryName: 'Alimenticia',
    paymentTerms: '30 días fecha factura', active: true,
  },
  tecnovial: {
    id: '5', legalName: 'Metalúrgica Tecnovial', code: 'MTV', cuit: '30715559994', categoryName: 'Metalúrgica',
    paymentTerms: null, active: true,
  },
} satisfies Record<string, QuotationRequest['factory']>

const manager = (
  factory: QuotationRequest['factory'],
  id: string,
  firstName: string,
  lastName: string,
  mail: string,
  phone: string,
): QuotationRequest['manager'] => ({ factoryId: factory.id, id, firstName, lastName, mail, phone, active: true })

const MANAGERS = {
  laura: manager(FACTORIES.edasa, '1', 'Laura', 'Gómez', 'compras@edasa.com', '+5493515550001'),
  sofia: manager(FACTORIES.edasa, '2', 'Sofía', 'Herrera', 'sherrera@edasa.com', '+543515550147'),
  martin: manager(FACTORIES.oxycam, '1', 'Martín', 'Pérez', 'pedidos@oxycam.com', '+5493515550002'),
  ricardo: manager(FACTORIES.agroPampa, '1', 'Ricardo', 'Molina', 'rmolina@agropampa.com.ar', '+5435644211180'),
  valeria: manager(FACTORIES.lacteos, '1', 'Valeria', 'Ortiz', 'vortiz@lacteossierras.com', '+543514227781'),
  gustavo: manager(FACTORIES.tecnovial, '1', 'Gustavo', 'Ferreyra', 'compras@tecnovial.com.ar', '+543514682210'),
}

/** Usuarios con rol EC de `users.db` (`fpaz` y `dcastro`). */
const FPAZ = 3
const DCASTRO = 7
/** `mrios` (ERP): registró todas las solicitudes de la semilla. */
const MRIOS = 2

const CATEGORY_BY_EXTENSION: Record<string, FileCategory> = {
  pdf: 'TWO_D', dwg: 'TWO_D', dxf: 'TWO_D',
  step: 'THREE_D', stp: 'THREE_D', iges: 'THREE_D', igs: 'THREE_D', sldprt: 'THREE_D', stl: 'THREE_D', obj: 'THREE_D',
  jpg: 'IMAGE', jpeg: 'IMAGE', png: 'IMAGE',
}

let fileSeq = 1

/** Cómo quedó el procesamiento de un archivo de la semilla (§3.15, DTC-245). */
interface SeedPreview {
  status?: RequestDocument['status']
  hasPrintable?: boolean
}

/**
 * Un archivo de la semilla. Por defecto ya está procesado (`READY`). La
 * miniatura no se guarda: el mock de archivos (`files.db.ts`) arma una URL
 * "firmada" nueva en cada respuesta (D-84).
 */
const file = (type: DocumentType, fileName: string, kb: number, preview: SeedPreview = {}): RequestDocument => {
  const extension = fileName.split('.').pop()!.toLowerCase()
  return {
    id: `00000000-0000-4000-8000-${String(fileSeq++).padStart(12, '0')}`,
    type,
    category: CATEGORY_BY_EXTENSION[extension],
    fileName,
    extension,
    sizeBytes: kb * 1024,
    status: preview.status ?? 'READY',
    thumbnailUrl: null,
    hasPrintable: preview.hasPrintable ?? false,
    partId: null,
  }
}

const pdf = (name: string, kb: number, preview?: SeedPreview) => file('REQUEST_PDF', name, kb, preview)
const drawing = (name: string, kb: number, preview?: SeedPreview) => file('DRAWING', name, kb, preview)
const photo = (name: string, kb: number, preview?: SeedPreview) => file('PATTERN_PHOTO', name, kb, preview)
const model3d = (name: string, kb: number, preview?: SeedPreview) => file('MODEL_3D', name, kb, preview)

/** Hora de Córdoba (UTC−3) pasada a UTC, como guarda las fechas el backend. */
const cordobaToUtc = (date: string, time: string) => new Date(`${date}T${time}:00.000-03:00`).toISOString()

const request = (
  id: number,
  requestDate: string,
  managerData: QuotationRequest['manager'],
  factory: QuotationRequest['factory'],
  customerReference: string,
  description: string,
  documents: RequestDocument[],
  time: string,
  assigneeUserId: number,
  lastSequence = 0,
  dismissal: RequestRow['dismissal'] = null,
): RequestRow => ({
  id,
  requestDate,
  customerReference: customerReference || null,
  description,
  manager: managerData,
  factory,
  assigneeUserId,
  documents,
  lastSequence,
  dismissal,
  createdAt: cordobaToUtc(requestDate, time),
  createdByUserId: MRIOS,
})

export const requestsDb = {
  requests: [
    request(123, '2026-11-19', MANAGERS.laura, FACTORIES.edasa, '4512',
      'Eje de transmisión para la línea de envasado, según plano EDA-PL-1043.',
      [pdf('Pedido 4512.pdf', 240), drawing('EDA-PL-1043 Eje transmisión.pdf', 1820), drawing('EDA-PL-1043 Eje transmisión.dwg', 610)],
      '09:41', FPAZ),
    // Sin número de pedido ni documentación (HU-14, escenario 3).
    request(122, '2026-11-18', MANAGERS.ricardo, FACTORIES.agroPampa, '',
      'Pedido por WhatsApp: reparación de cubo de rueda de tolva. Todavía no mandaron fotos ni croquis.',
      [], '11:30', FPAZ),
    request(121, '2026-11-13', MANAGERS.martin, FACTORIES.oxycam, 'OC-2026-131',
      'Camisa para bomba de extracción. Envían el plano en AutoCAD y en PDF.',
      // DTC-245: el PDF todavía se está procesando (pasa a READY a la segunda consulta de
      // `GET /files/{id}`) y el STEP es el modelo del escenario 13 de la task, sin PDF imprimible.
      [
        drawing('P-4501 Camisa bomba.dwg', 720),
        drawing('P-4501 Camisa bomba.pdf', 1250, { status: 'PROCESSING' }),
        model3d('P-4501 Camisa bomba.step', 3900),
      ],
      '09:15', FPAZ, 1),
    request(120, '2026-11-10', MANAGERS.martin, FACTORIES.oxycam, 'OC-2026-125',
      'Bridas ciegas de 4" para cabezal de pozo (plano P-450 rev. B) y tapas de inspección sin plano.',
      // DTC-245: el STEP tiene PDF imprimible.
      [drawing('P-450 rev B Brida ciega.pdf', 950), photo('tapa-inspeccion.png', 2400), model3d('brida-p450.step', 4300, { hasPrintable: true })],
      '15:12', FPAZ, 2),
    request(119, '2026-10-20', MANAGERS.martin, FACTORIES.oxycam, 'OC-2026-102',
      'Bridas ciegas de 4" según plano P-450 rev. A.',
      // DTC-245: la conversión falló.
      [drawing('P-450 rev A Brida ciega.pdf', 930, { status: 'NO_PREVIEW' })],
      '10:05', FPAZ, 1),
    request(118, '2026-10-15', MANAGERS.martin, FACTORIES.oxycam, 'OC-2026-098',
      'Bujes de bronce a partir de pieza patrón y ejes porta buje según plano.',
      [photo('buje-patron.jpg', 1850), drawing('OXY-PL-210 rev C Eje.pdf', 1100)],
      // HU-62: COT-118-1 (Adjudicado parcial) y COT-118-2 (Cotizado vigente).
      '08:52', DCASTRO, 2),
    request(117, '2026-10-27', MANAGERS.martin, FACTORIES.oxycam, 'OC-2026-110',
      'Bridas ciegas P-450 rev. B: primera oferta, el cliente no respondió a tiempo.',
      [drawing('P-450 rev B Brida ciega.pdf', 950)],
      '14:20', FPAZ, 1),
    request(116, '2026-11-16', MANAGERS.valeria, FACTORIES.lacteos, 'LS-2290',
      'Rodillos de cinta para la línea de envasado de sachets.',
      // DTC-245: la conversión falló (un borrador, COT-116-1, con un archivo sin vista previa).
      [pdf('Pedido LS-2290.pdf', 210, { status: 'NO_PREVIEW' })],
      '16:48', DCASTRO, 1),
    request(115, '2026-09-30', MANAGERS.gustavo, FACTORIES.tecnovial, '',
      'Soporte de motor para cinta. El cliente lo resolvió internamente.',
      [], '12:10', DCASTRO, 0,
      { at: cordobaToUtc('2026-10-08', '11:40'), reason: 'El cliente resolvió el trabajo por su cuenta.', byUserId: DCASTRO }),
    // Asignada a dcastro: si la cotiza fpaz, aparece el aviso de responsable distinto (escenario 6).
    request(114, '2026-11-05', MANAGERS.sofia, FACTORIES.edasa, '4498',
      'Piñón y corona para el reductor de una cinta transportadora.',
      [pdf('Pedido 4498.pdf', 210), drawing('EDA-PL-0987 Piñón.pdf', 1340), drawing('EDA-PL-0988 Corona.pdf', 1410)],
      '10:05', DCASTRO),
    // No están en el prototipo: cada una tiene un borrador para las condiciones
    // comerciales (HU-14.3). COT-113 es de una fábrica con condición de pago y
    // COT-112, de una sin ella (escenarios 2 y 3).
    request(113, '2026-11-04', MANAGERS.laura, FACTORIES.edasa, '4490',
      'Buje y eje de rodillo tensor para la línea de envasado.',
      [], '15:20', FPAZ, 1),
    request(112, '2026-11-03', MANAGERS.gustavo, FACTORIES.tecnovial, '',
      'Separadores mecanizados para el chasis de una zaranda.',
      [], '08:50', FPAZ, 1),
    // No están en el prototipo: cotizaciones Cotizadas para registrar la orden
    // de compra (HU-23), sin tocar las que usan los tests de otras historias.
    // COT-111: una sola cotización, con los ítems del escenario 1.
    request(111, '2026-11-02', MANAGERS.sofia, FACTORIES.edasa, '4485',
      'Eje y separadores para el transportador de cajas.',
      [], '10:30', DCASTRO, 1),
    // COT-110: dos cotizaciones Cotizadas (escenarios 5 y 19).
    request(110, '2026-10-30', MANAGERS.valeria, FACTORIES.lacteos, 'LS-2271',
      'Tres repuestos para la envasadora: buje, eje y tapa.',
      [], '11:45', DCASTRO, 2),
    // COT-109: un conjunto con dos componentes (escenario 6).
    request(109, '2026-10-29', MANAGERS.ricardo, FACTORIES.agroPampa, '',
      'Reductor completo para la cinta de la tolva.',
      [], '09:05', FPAZ, 1),
    // COT-108: la oferta vence hoy (contrato §3.16, "Cuándo se admite").
    request(108, '2026-10-28', MANAGERS.gustavo, FACTORIES.tecnovial, '',
      'Platinas de anclaje para la base de una zaranda.',
      [], '16:10', FPAZ, 1),
    // No está en el prototipo: COT-107 tiene un borrador con dos conjuntos para editar
    // sus componentes (HU-14.2). El plano del reductor es también del Eje (RN47).
    request(107, '2026-10-26', MANAGERS.ricardo, FACTORIES.agroPampa, '',
      'Reductor de velocidad y transmisión para la tolva, con sus componentes.',
      [drawing('RED-100 rev A Reductor.pdf', 1480), drawing('P-210 Eje.pdf', 860)],
      '11:20', FPAZ, 1),
    // No están en el prototipo: las más antiguas, para que el listado tenga una
    // segunda página (HU-67, escenario 7). Pendientes, sin archivos ni cotizaciones.
    // Sus números son menores que los demás: la próxima solicitud sigue siendo COT-124.
    request(106, '2026-09-24', MANAGERS.valeria, FACTORIES.lacteos, 'LS-2205',
      'Tornillos sinfín para la dosificadora de la línea de yogur.',
      [], '10:40', DCASTRO),
    request(105, '2026-09-17', MANAGERS.sofia, FACTORIES.edasa, '4402',
      'Poleas de aluminio para la cinta de la línea de pintura.',
      [], '14:15', DCASTRO),
    request(104, '2026-09-09', MANAGERS.ricardo, FACTORIES.agroPampa, '',
      'Reparación de un eje de mando de sembradora.',
      [], '09:30', DCASTRO),
    request(103, '2026-09-02', MANAGERS.gustavo, FACTORIES.tecnovial, '',
      'Bujes de nylon para los rodillos de una zaranda.',
      [], '16:05', DCASTRO),
    // No están en el prototipo: su código no contiene "COT-1", para que una
    // búsqueda con segunda página dé un listado distinto del que no filtra
    // (HU-67, escenario 14). Pendientes, sin archivos ni cotizaciones.
    request(99, '2026-08-26', MANAGERS.martin, FACTORIES.oxycam, 'OX-0871',
      'Bridas soldables para la línea de inyección de agua.',
      [], '10:15', DCASTRO),
    request(98, '2026-08-19', MANAGERS.martin, FACTORIES.oxycam, 'OX-0844',
      'Niples roscados para el manifold de un pozo.',
      [], '15:50', DCASTRO),
  ] as RequestRow[],
}

export function findRequestRow(id: number): RequestRow | undefined {
  return requestsDb.requests.find((r) => r.id === id)
}

export function findRequestDocument(requestId: number, fileName: string): RequestDocument | undefined {
  return findRequestRow(requestId)?.documents.find((d) => d.fileName === fileName)
}

/** Nombre y apellido del empleado de un usuario, como los devuelve la API. */
export function personName(userId: number): PersonName {
  const employee = findEmployee(findUser(userId)?.employeeId ?? -1)
  return { id: userId, firstName: employee?.firstName ?? '', lastName: employee?.lastName ?? '' }
}

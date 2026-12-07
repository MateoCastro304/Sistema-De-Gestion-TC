import type { QuotationRequestStatus, RequestDocument } from '../types/quotation-request'

/**
 * Tabla de solicitudes de cotización del mock. Se resetea al recargar la
 * página.
 *
 * La semilla es la del prototipo (COT-114 a COT-123), solo con las
 * solicitudes de los encargados que tiene la semilla de clientes: Laura Gómez
 * (EDASA, fábrica 1) y Martín Pérez (OxyCAM, fábrica 2). Las fechas de alta
 * están pasadas de la hora de Córdoba a UTC.
 *
 * El estado se guarda tal cual: el backend lo calcula a partir de las
 * cotizaciones (RN45), que todavía no están mockeadas.
 */
export interface QuotationRequestRow {
  id: number
  number: number
  status: QuotationRequestStatus
  requestDate: string
  customerReference: string | null
  description: string
  factoryId: string
  managerId: string
  /** Id del usuario Encargado de Cotización. */
  assigneeId: number
  /** Solo los archivos con la subida confirmada. */
  documents: RequestDocument[]
  createdAt: string
}

/** Un archivo registrado con `POST …/documents` que todavía no se confirmó. */
export interface PendingUpload {
  requestId: number
  file: RequestDocument
  /** Bytes que llegaron con el PUT a la URL firmada; `null` si no se subió. */
  uploadedBytes: number | null
}

/** Un archivo ya procesado de la semilla. */
function seedDocument(id: string, type: RequestDocument['type'], fileName: string, kb: number): RequestDocument {
  const extension = fileName.split('.').pop()!.toLowerCase()
  return {
    id,
    type,
    category: type === 'PATTERN_PHOTO' ? 'IMAGE' : type === 'MODEL_3D' ? 'THREE_D' : 'TWO_D',
    fileName,
    extension,
    sizeBytes: kb * 1024,
    status: 'READY',
    thumbnailUrl: null,
    hasPrintable: false,
    partId: null,
  }
}

const uuid = (n: number) => `6b1f2c3d-0a41-4d7e-9a52-${String(n).padStart(12, '0')}`

export const quotationRequestsDb = {
  requests: [
    {
      id: 123,
      number: 123,
      status: 'PENDING',
      requestDate: '2026-11-19',
      customerReference: '4512',
      description: 'Eje de transmisión para la línea de envasado, según plano EDA-PL-1043.',
      factoryId: '1',
      managerId: '1',
      assigneeId: 3,
      documents: [
        seedDocument(uuid(1), 'REQUEST_PDF', 'Pedido 4512.pdf', 240),
        seedDocument(uuid(2), 'DRAWING', 'EDA-PL-1043 Eje transmisión.pdf', 1820),
        seedDocument(uuid(3), 'DRAWING', 'EDA-PL-1043 Eje transmisión.dwg', 610),
      ],
      createdAt: '2026-11-19T12:41:00.000Z',
    },
    {
      id: 121,
      number: 121,
      status: 'IN_QUOTATION',
      requestDate: '2026-11-13',
      customerReference: 'OC-2026-131',
      description: 'Camisa para bomba de extracción. Envían el plano en AutoCAD y en PDF.',
      factoryId: '2',
      managerId: '1',
      assigneeId: 3,
      documents: [
        seedDocument(uuid(4), 'DRAWING', 'P-4501 Camisa bomba.dwg', 720),
        seedDocument(uuid(5), 'DRAWING', 'P-4501 Camisa bomba.pdf', 1250),
      ],
      createdAt: '2026-11-13T12:15:00.000Z',
    },
    {
      id: 120,
      number: 120,
      status: 'IN_QUOTATION',
      requestDate: '2026-11-10',
      customerReference: 'OC-2026-125',
      description: 'Bridas ciegas de 4" para cabezal de pozo (plano P-450 rev. B) y tapas de inspección sin plano.',
      factoryId: '2',
      managerId: '1',
      assigneeId: 3,
      documents: [
        seedDocument(uuid(6), 'DRAWING', 'P-450 rev B Brida ciega.pdf', 950),
        seedDocument(uuid(7), 'PATTERN_PHOTO', 'tapa-inspeccion.png', 2400),
        seedDocument(uuid(8), 'MODEL_3D', 'brida-p450.step', 4300),
      ],
      createdAt: '2026-11-10T18:12:00.000Z',
    },
    {
      id: 119,
      number: 119,
      status: 'CONCLUDED',
      requestDate: '2026-10-20',
      customerReference: 'OC-2026-102',
      description: 'Bridas ciegas de 4" según plano P-450 rev. A.',
      factoryId: '2',
      managerId: '1',
      assigneeId: 3,
      documents: [seedDocument(uuid(9), 'DRAWING', 'P-450 rev A Brida ciega.pdf', 930)],
      createdAt: '2026-10-20T13:05:00.000Z',
    },
    {
      id: 118,
      number: 118,
      status: 'CONCLUDED',
      requestDate: '2026-10-15',
      customerReference: 'OC-2026-098',
      description: 'Bujes de bronce a partir de pieza patrón y ejes porta buje según plano.',
      factoryId: '2',
      managerId: '1',
      assigneeId: 7,
      documents: [
        seedDocument(uuid(10), 'PATTERN_PHOTO', 'buje-patron.jpg', 1850),
        seedDocument(uuid(11), 'DRAWING', 'OXY-PL-210 rev C Eje.pdf', 1100),
      ],
      createdAt: '2026-10-15T11:52:00.000Z',
    },
    {
      id: 117,
      number: 117,
      status: 'IN_QUOTATION',
      requestDate: '2026-10-27',
      customerReference: 'OC-2026-110',
      description: 'Bridas ciegas P-450 rev. B: primera oferta, el cliente no respondió a tiempo.',
      factoryId: '2',
      managerId: '1',
      assigneeId: 3,
      documents: [seedDocument(uuid(12), 'DRAWING', 'P-450 rev B Brida ciega.pdf', 950)],
      createdAt: '2026-10-27T17:20:00.000Z',
    },
  ] as QuotationRequestRow[],
  /** El correlativo siguiente (D-60): la próxima solicitud es COT-124. */
  nextNumber: 124,
  /** Archivos registrados sin confirmar, por id. */
  pendingUploads: new Map<string, PendingUpload>(),
}

export function findQuotationRequest(id: number): QuotationRequestRow | undefined {
  return quotationRequestsDb.requests.find((r) => r.id === id)
}

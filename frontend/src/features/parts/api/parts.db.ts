import { requestsDb } from '@/features/requests/api/requests.db'
import { comparable } from '@/shared/mocks/text'
import type { Part } from '@/features/quotations/types/quotation'

/**
 * Tabla de piezas del mock (semilla del prototipo, `semilla().pz`), con la
 * fábrica de cada una. La usan el mock de piezas (búsquedas) y el de
 * cotizaciones (los ítems registran piezas y vinculan archivos). Se resetea
 * al recargar la página.
 *
 * Cambios respecto de la semilla del prototipo: la variante de P-450 rev. B
 * (HU-14.1, escenario 5), las piezas de EDASA y de Metalúrgica Tecnovial de
 * los borradores de HU-14.3, las de Lácteos Sierras y Agro Pampa de HU-23 y las
 * de los conjuntos de HU-14.2 y P-710 con sus componentes, de las cotizaciones
 * base de HU-17.
 */

export interface PartRow extends Part {
  /** Fábrica dueña de la pieza (`request.factory.id` de la cotización). */
  factoryId: string
}

const OXY = '2'
const EDA = '1'
const MTV = '5'
const AGP = '3'
const LSI = '4'

const part = (
  id: number,
  factoryId: string,
  drawingNumber: string | null,
  revision: string | null,
  name: string,
  extra: Partial<Pick<Part, 'variant' | 'internalCode'>> = {},
): PartRow => ({ id, factoryId, drawingNumber, revision, variant: null, internalCode: null, name, ...extra })

export const PARTS = {
  p450A: part(1, OXY, 'P-450', 'A', 'Brida ciega 4"'),
  p450B: part(2, OXY, 'P-450', 'B', 'Brida ciega 4"'),
  p4501: part(3, OXY, 'P-4501', null, 'Camisa de bomba de extracción'),
  oxy0001: part(4, OXY, null, null, 'Buje de bronce', { internalCode: 'OXY-0001' }),
  oxy0002: part(5, OXY, null, null, 'Tapa de inspección', { internalCode: 'OXY-0002' }),
  oxyPl210: part(6, OXY, 'OXY-PL-210', 'C', 'Eje porta buje'),
  edaPl1101: part(7, EDA, 'EDA-PL-1101', null, 'Buje de rodillo tensor'),
  edaPl1102: part(8, EDA, 'EDA-PL-1102', null, 'Eje de rodillo tensor'),
  mtv0001: part(9, MTV, null, null, 'Separador de chasis', { internalCode: 'MTV-0001' }),
  // No está en el prototipo: una variante de P-450 rev. B, para que la
  // búsqueda devuelva la pieza y su variante juntas (escenario 5).
  p450BThreaded: part(10, OXY, 'P-450', 'B', 'Brida ciega 4" roscada', { variant: 'Con agujero roscado central' }),
  // No están en el prototipo: piezas de las cotizaciones Cotizadas de HU-23,
  // de fábricas sin otras piezas para no cambiar los conteos de HU-14.1.
  lsi0001: part(11, LSI, null, null, 'Buje de envasadora', { internalCode: 'LSI-0001' }),
  lsi0002: part(12, LSI, null, null, 'Eje de envasadora', { internalCode: 'LSI-0002' }),
  lsi0003: part(13, LSI, null, null, 'Tapa de envasadora', { internalCode: 'LSI-0003' }),
  agp0001: part(14, AGP, null, null, 'Reductor de cinta', { internalCode: 'AGP-0001' }),
  agp0002: part(15, AGP, null, null, 'Eje de reductor', { internalCode: 'AGP-0002' }),
  agp0003: part(16, AGP, null, null, 'Carcasa de reductor', { internalCode: 'AGP-0003' }),
  // Con plano: una pieza sin plano de EDASA cambiaría el próximo código EDA-0001 (HU-14.1).
  edaPl1201: part(17, EDA, 'EDA-PL-1201', null, 'Buje de transportador'),
  edaPl1202: part(18, EDA, 'EDA-PL-1202', null, 'Eje de transportador'),
  // No están en el prototipo: los conjuntos del borrador COT-107-1 (HU-14.2), con
  // plano para no cambiar el próximo código interno de Agro Pampa.
  red100: part(19, AGP, 'RED-100', 'A', 'Reductor de velocidad'),
  p210: part(20, AGP, 'P-210', null, 'Eje'),
  p211: part(21, AGP, 'P-211', null, 'Carcasa'),
  tra300: part(22, AGP, 'TRA-300', null, 'Transmisión de tolva'),
  caj310: part(23, AGP, 'CAJ-310', null, 'Caja de engranajes'),
  tap311: part(24, AGP, 'TAP-311', null, 'Tapa de caja de engranajes'),
  pin312: part(25, AGP, 'PIN-312', null, 'Piñón'),
  // No están en el prototipo: las piezas de las cotizaciones base de HU-17 (COT-117-2 a
  // COT-117-5), con un plano propio para no cambiar los conteos de P-450 de HU-14.1.
  p710A: part(26, OXY, 'P-710', 'A', 'Eje de bomba'),
  p710B: part(27, OXY, 'P-710', 'B', 'Eje de bomba'),
  p710BKeyed: part(28, OXY, 'P-710', 'B', 'Eje de bomba con chavetero', { variant: 'Con chavetero' }),
  p711: part(29, OXY, 'P-711', null, 'Soporte de eje'),
  p712: part(30, OXY, 'P-712', null, 'Buje de soporte'),
} satisfies Record<string, PartRow>

export const partsDb = {
  parts: Object.values(PARTS),
  nextId: 31,
  /**
   * De qué pieza es cada archivo (`fileId` → `partId`), con la regla de
   * "Archivo y pieza" (§3.15): un archivo vinculado a un ítem pasa a ser de la
   * pieza del ítem y no se puede vincular a otra.
   */
  fileParts: new Map<string, number>(),
}

/** La pieza como viaja en el ítem: sin la fábrica. */
export function toPart(row: PartRow): Part {
  const { id, drawingNumber, revision, variant, internalCode, name } = row
  return { id, drawingNumber, revision, variant, internalCode, name }
}

export function findPartRow(id: number): PartRow | undefined {
  return partsDb.parts.find((p) => p.id === id)
}

/**
 * Comparación de números de plano, revisiones y variantes (§3.13): sin
 * mayúsculas, acentos, espacios ni guiones. "p450", "P 450" y "P-450 " son el
 * mismo plano.
 */
export function samePlanText(a: string | null, b: string | null): boolean {
  const normalize = (value: string | null) => comparable(value ?? '').replace(/[\s-]/g, '')
  return normalize(a) === normalize(b)
}

/** Código de la fábrica (`OXY`), de las solicitudes del mock: el de fábricas todavía no lo tiene. */
export function factoryCode(factoryId: string): string | undefined {
  return requestsDb.requests.find((r) => r.factory.id === factoryId)?.factory.code
}

/** El código interno que recibiría una pieza sin plano nueva de la fábrica (`OXY-0003`). */
export function nextInternalCode(factoryId: string): string {
  const code = factoryCode(factoryId) ?? ''
  const used = partsDb.parts
    .filter((p) => p.factoryId === factoryId && p.internalCode)
    .map((p) => Number(p.internalCode!.split('-').pop()))
  const next = (used.length ? Math.max(...used) : 0) + 1
  return `${code}-${String(next).padStart(4, '0')}`
}

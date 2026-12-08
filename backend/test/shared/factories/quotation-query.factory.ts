import { getPrisma } from '../harness/test-app';
import { createPart } from './part.factory';
import { createQuoteItem, ItemRefs } from './quote-item.factory';
import { QuotationStatusName, QuoteRequestStatusName } from './quotation.factory';

let sequence = 0;

async function statusId(scope: 'QUOTE_REQUEST' | 'QUOTE', name: string): Promise<number> {
  const row = await getPrisma().status.findUniqueOrThrow({ where: { scope_name: { scope, name } } });
  return row.id;
}

/** Descripción normalizada como la calcula la aplicación: minúsculas, sin acentos, espacios colapsados. */
function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

type QuotationRecordOptions = {
  manager: { factoryId: number; id: number };
  /** Usuario asignado a la solicitud (y creador de la solicitud). */
  assignedUserId: number;
  /** Quien creó la cotización. Por defecto, el asignado. */
  responsibleUserId?: number;
  status?: QuotationStatusName;
  /** `AAAA-MM-DD`. Por defecto 2026-12-01. */
  requestDate?: string;
  description?: string;
  customerReference?: string | null;
  /** Número de la solicitud (COT-n). Por defecto, uno propio de la factory. */
  number?: number;
  /** Agrega la cotización a una solicitud que ya existe (ignora `manager`, `number`, `requestDate` y `description`). */
  quoteRequestId?: number;
  /** Número de orden dentro de la solicitud. Por defecto 1. */
  sequence?: number;
  requestStatus?: QuoteRequestStatusName;
};

/**
 * Persiste con Prisma una solicitud (o reutiliza una) y una cotización suya, con control de
 * fecha de solicitud, descripción, número, número de orden, responsable y asignado.
 */
export async function createQuotationRecord(options: QuotationRecordOptions) {
  sequence += 1;
  const prisma = getPrisma();
  const status = options.status ?? 'DRAFT';
  const issued = status !== 'DRAFT';
  const orderNumber = options.sequence ?? 1;

  const quoteRequest = options.quoteRequestId
    ? await prisma.quoteRequest.update({
        where: { id: options.quoteRequestId },
        data: { lastQuoteSequence: orderNumber },
      })
    : await prisma.quoteRequest.create({
        data: {
          statusId: await statusId('QUOTE_REQUEST', options.requestStatus ?? 'PENDING'),
          number: options.number ?? 900_000 + sequence,
          managerFactoryId: options.manager.factoryId,
          managerCustomerId: options.manager.id,
          assignedUserId: options.assignedUserId,
          createdByUserId: options.assignedUserId,
          requestDate: new Date(options.requestDate ?? '2026-12-01'),
          customerReference: options.customerReference === undefined ? 'OC-2026-125' : options.customerReference,
          description: options.description ?? `Solicitud de consulta ${sequence}`,
          descriptionKey: normalizeText(options.description ?? `Solicitud de consulta ${sequence}`),
          lastQuoteSequence: orderNumber,
        },
      });

  const quote = await prisma.quote.create({
    data: {
      quoteRequestId: quoteRequest.id,
      sequence: orderNumber,
      statusId: await statusId('QUOTE', status),
      responsibleUserId: options.responsibleUserId ?? options.assignedUserId,
      currency: 'ARS',
      exchangeRate: 1380,
      validityDays: 30,
      ...(issued
        ? { quotedAt: new Date('2026-12-01'), expiresAt: new Date('2026-12-31'), paymentTerms: '30 días fecha factura' }
        : {}),
    },
  });

  return { quoteRequest, quote };
}

type ItemWithPartOptions = {
  quoteId: number;
  refs: ItemRefs;
  factoryId: number;
  createdByUserId: number;
  /** Pieza con plano (`drawingNumber`, `revision`) o sin plano (`internalSequence` y `factoryCode`). */
  part: {
    drawingNumber?: string;
    revision?: string;
    internalSequence?: number;
    factoryCode?: string;
    name?: string;
  };
  description?: string;
};

/** Crea la pieza y un ítem de la cotización que la usa (precio total 15.000 con la cantidad por defecto). */
export async function addItemWithPart(options: ItemWithPartOptions) {
  const part = await createPart({
    factoryId: options.factoryId,
    createdByUserId: options.createdByUserId,
    ...options.part,
  });
  const item = await createQuoteItem({
    quoteId: options.quoteId,
    partId: part.id,
    refs: options.refs,
    description: options.description,
  });
  return { part, item };
}

/** Nombre del usuario como lo devuelve la API: `{ id, firstName, lastName }` (los del empleado). */
export async function userSummary(userId: number) {
  const user = await getPrisma().user.findUniqueOrThrow({ where: { id: userId }, include: { employee: true } });
  return { id: user.id, firstName: user.employee.firstName, lastName: user.employee.lastName };
}

/** Cambia el nombre del empleado de un usuario (para controlar el orden de los responsables). */
export async function renameUser(userId: number, firstName: string, lastName: string): Promise<void> {
  const user = await getPrisma().user.findUniqueOrThrow({ where: { id: userId } });
  await getPrisma().employee.update({
    where: { id: user.employeeId },
    data: { firstName, lastName, searchKey: normalizeText(`${firstName} ${lastName}`) },
  });
}

import { getPrisma } from '../harness/test-app';
import type { QuotationStatusName, QuoteRequestStatusName } from './quotation.factory';

async function statusId(scope: 'QUOTE_REQUEST' | 'QUOTE', name: string): Promise<number> {
  const row = await getPrisma().status.findUniqueOrThrow({ where: { scope_name: { scope, name } } });
  return row.id;
}

type RequestStatusChangeOverrides = {
  quoteRequestId: number;
  /** `null` = el alta de la solicitud. */
  from: QuoteRequestStatusName | null;
  to: QuoteRequestStatusName;
  /** ISO 8601, por ejemplo `2026-11-03T13:00:00.000Z`. */
  changedAt: string;
  /** Usuario existente. `null` = cambio automático del sistema. */
  changedByUserId: number | null;
  reason?: string | null;
};

/** Siembra directo una fila de `quote_request_status_change`, con la fecha que pida la prueba. */
export async function createRequestStatusChange(overrides: RequestStatusChangeOverrides) {
  return getPrisma().quoteRequestStatusChange.create({
    data: {
      quoteRequestId: overrides.quoteRequestId,
      fromStatusId: overrides.from === null ? null : await statusId('QUOTE_REQUEST', overrides.from),
      toStatusId: await statusId('QUOTE_REQUEST', overrides.to),
      changedByUserId: overrides.changedByUserId,
      reason: overrides.reason ?? null,
      changedAt: new Date(overrides.changedAt),
    },
  });
}

type QuoteStatusChangeOverrides = {
  quoteId: number;
  from: QuotationStatusName | null;
  to: QuotationStatusName;
  changedAt: string;
  changedByUserId: number | null;
  reason?: string | null;
};

/** Siembra directo una fila de `quote_status_change` (se borra en cascada con su cotización). */
export async function createQuoteStatusChange(overrides: QuoteStatusChangeOverrides) {
  return getPrisma().quoteStatusChange.create({
    data: {
      quoteId: overrides.quoteId,
      fromStatusId: overrides.from === null ? null : await statusId('QUOTE', overrides.from),
      toStatusId: await statusId('QUOTE', overrides.to),
      changedByUserId: overrides.changedByUserId,
      reason: overrides.reason ?? null,
      changedAt: new Date(overrides.changedAt),
    },
  });
}

type StoredChangeRow = {
  fromStatus: { name: string } | null;
  toStatus: { name: string };
  changedByUserId: number | null;
  reason: string | null;
};

function toStoredChange(row: StoredChangeRow) {
  return {
    from: row.fromStatus?.name ?? null,
    to: row.toStatus.name,
    changedByUserId: row.changedByUserId,
    reason: row.reason,
  };
}

/** Historial guardado de una solicitud (solo sus propios cambios), en el orden en que se registró. */
export async function storedRequestChanges(quoteRequestId: number) {
  const rows = await getPrisma().quoteRequestStatusChange.findMany({
    where: { quoteRequestId },
    include: { fromStatus: true, toStatus: true },
    orderBy: { id: 'asc' },
  });
  return rows.map(toStoredChange);
}

/** Historial guardado de una cotización, en el orden en que se registró. */
export async function storedQuoteChanges(quoteId: number) {
  const rows = await getPrisma().quoteStatusChange.findMany({
    where: { quoteId },
    include: { fromStatus: true, toStatus: true },
    orderBy: { id: 'asc' },
  });
  return rows.map(toStoredChange);
}

type DatedQuoteOverrides = {
  quoteRequestId: number;
  sequence: number;
  /** Responsable de la cotización: usuario existente. */
  userId: number;
  status: QuotationStatusName;
  /** `AAAA-MM-DD`. `null` = sin vencimiento (borrador). */
  expiresAt: string | null;
};

/** Guarda una cotización con el `expiresAt` dado, para armar ofertas vencidas o vigentes. Sin ítems. */
export async function createDatedQuote(overrides: DatedQuoteOverrides) {
  const issued = overrides.status !== 'DRAFT';

  return getPrisma().quote.create({
    data: {
      quoteRequestId: overrides.quoteRequestId,
      sequence: overrides.sequence,
      statusId: await statusId('QUOTE', overrides.status),
      responsibleUserId: overrides.userId,
      currency: 'ARS',
      exchangeRate: 1,
      validityDays: 30,
      paymentTerms: issued ? '30 días fecha factura' : null,
      ...(issued ? { quotedAt: new Date('2026-10-01') } : {}),
      expiresAt: overrides.expiresAt === null ? null : new Date(overrides.expiresAt),
    },
  });
}

/** Lleva la solicitud al estado dado y ajusta su contador de cotizaciones. */
export async function setQuoteRequestStatus(
  quoteRequestId: number,
  status: QuoteRequestStatusName,
  lastQuoteSequence = 0,
) {
  return getPrisma().quoteRequest.update({
    where: { id: quoteRequestId },
    data: { statusId: await statusId('QUOTE_REQUEST', status), lastQuoteSequence },
  });
}

/**
 * Borra el historial sembrado. Va antes de `clearQuotingTables()` y de cerrar la app: las filas de la solicitud
 * apuntan a la solicitud y a usuarios con `Restrict`.
 */
export async function clearStatusChanges(): Promise<void> {
  const prisma = getPrisma();
  await prisma.quoteStatusChange.deleteMany();
  await prisma.quoteRequestStatusChange.deleteMany();
}

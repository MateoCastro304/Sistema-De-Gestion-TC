import { getPrisma } from '../harness/test-app';
import { createFactory } from './factory.factory';
import { createManager } from './manager.factory';
import type { QuotationStatusName, QuoteRequestStatusName } from './quotation.factory';
import { snapshotQuotingDb } from './quoting-db';

/** Cuerpo de `POST /quotations` con los nombres del contrato. Una clave en `undefined` no viaja. No toca la base. */
export function aQuotationBody(requestId: number, overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    requestId,
    currency: 'ARS',
    exchangeRate: 1050,
    validityDays: 7,
    notes: 'Entrega en planta',
    ...overrides,
  };
}

async function statusId(scope: 'QUOTE_REQUEST' | 'QUOTE', name: string): Promise<number> {
  const row = await getPrisma().status.findUniqueOrThrow({ where: { scope_name: { scope, name } } });
  return row.id;
}

type QuoteRequestOverrides = {
  /** Usuario que crea la solicitud y, salvo `assignedUserId`, el asignado. */
  userId: number;
  assignedUserId?: number;
  /** Por defecto PENDING. */
  status?: QuoteRequestStatusName;
  /** Último número de orden asignado. Por defecto 0 (sin cotizaciones). */
  lastQuoteSequence?: number;
  /** Fábrica y encargado que ya existen. */
  existing?: { factoryId: number; managerId: number };
};

let requestSequence = 0;

/** Guarda con Prisma una solicitud (con su fábrica y su encargado) sin cotizaciones. */
export async function createQuoteRequest(overrides: QuoteRequestOverrides) {
  requestSequence += 1;
  const prisma = getPrisma();
  const factory = overrides.existing
    ? await prisma.factory.findUniqueOrThrow({ where: { id: overrides.existing.factoryId } })
    : await createFactory();
  const manager = overrides.existing
    ? await prisma.customer.findUniqueOrThrow({
        where: { factoryId_id: { factoryId: factory.id, id: overrides.existing.managerId } },
      })
    : await createManager({ factoryId: factory.id });

  const quoteRequest = await prisma.quoteRequest.create({
    data: {
      statusId: await statusId('QUOTE_REQUEST', overrides.status ?? 'PENDING'),
      number: 900_000 + requestSequence,
      managerFactoryId: factory.id,
      managerCustomerId: manager.id,
      assignedUserId: overrides.assignedUserId ?? overrides.userId,
      createdByUserId: overrides.userId,
      requestDate: new Date('2026-12-01'),
      description: `Solicitud de escritura ${requestSequence}`,
      descriptionKey: `solicitud de escritura ${requestSequence}`,
      lastQuoteSequence: overrides.lastQuoteSequence ?? 0,
    },
  });
  return { factory, manager, quoteRequest };
}

type QuoteOverrides = {
  quoteRequestId: number;
  sequence: number;
  /** Responsable de la cotización. */
  userId: number;
  /** Por defecto DRAFT. */
  status?: QuotationStatusName;
  exchangeRate?: number;
  validityDays?: number;
  /** `null` = sin condiciones comerciales. Una cotización emitida lleva condición de pago por defecto. */
  paymentTerms?: string | null;
  /** Fecha `YYYY-MM-DD` de vencimiento de la oferta. `null` = sin fecha. Por defecto 2026-12-31 si está emitida. */
  expiresAt?: string | null;
  /** Fecha `YYYY-MM-DD` de cotización, si está emitida. Por defecto 2026-12-01. Tiene que ser anterior a `expiresAt`. */
  quotedAt?: string;
};

/** Guarda con Prisma una cotización de una solicitud ya creada, sin ítems. */
export async function createQuote(overrides: QuoteOverrides) {
  const status = overrides.status ?? 'DRAFT';
  const issued = status !== 'DRAFT';
  const paymentTerms =
    overrides.paymentTerms === undefined ? (issued ? '30 días fecha factura' : null) : overrides.paymentTerms;

  return getPrisma().quote.create({
    data: {
      quoteRequestId: overrides.quoteRequestId,
      sequence: overrides.sequence,
      statusId: await statusId('QUOTE', status),
      responsibleUserId: overrides.userId,
      currency: 'ARS',
      exchangeRate: overrides.exchangeRate ?? 1,
      validityDays: overrides.validityDays ?? 30,
      paymentTerms,
      ...(issued ? { quotedAt: new Date(overrides.quotedAt ?? '2026-12-01') } : {}),
      ...(overrides.expiresAt !== undefined
        ? { expiresAt: overrides.expiresAt === null ? null : new Date(overrides.expiresAt) }
        : issued
          ? { expiresAt: new Date('2026-12-31') }
          : {}),
    },
  });
}

/** Foto de las cotizaciones, solicitudes y todo lo que cuelga de ellas, para comparar antes y después de un error. */
export async function snapshotQuotationState() {
  return {
    ...(await snapshotQuotingDb()),
    quoteRequests: await getPrisma().quoteRequest.findMany({ orderBy: { id: 'asc' } }),
  };
}

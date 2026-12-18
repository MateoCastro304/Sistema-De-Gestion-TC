import { getPrisma } from '../harness/test-app';
import type { QuotationStatusName, QuoteRequestStatusName } from './quotation.factory';

async function statusId(scope: 'QUOTE_REQUEST' | 'QUOTE', name: string): Promise<number> {
  const row = await getPrisma().status.findUniqueOrThrow({ where: { scope_name: { scope, name } } });
  return row.id;
}

type RequestStatusChangeOverrides = {
  quoteRequestId: number;
  from: QuoteRequestStatusName | null;
  to: QuoteRequestStatusName;
  changedAt: string;
  changedByUserId: number | null;
  reason?: string | null;
};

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

type DatedQuoteOverrides = {
  quoteRequestId: number;
  sequence: number;
  userId: number;
  status: QuotationStatusName;
  expiresAt: string | null;
};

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


export async function clearStatusChanges(): Promise<void> {
  const prisma = getPrisma();
  await prisma.quoteStatusChange.deleteMany();
  await prisma.quoteRequestStatusChange.deleteMany();
}

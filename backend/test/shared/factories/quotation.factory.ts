import { getPrisma } from '../harness/test-app';

/** Estados de cotización. Los no finales bloquean la baja de la fábrica. */
export type QuotationStatusName = 'DRAFT' | 'QUOTED' | 'EXPIRED' | 'AWARDED' | 'PARTIALLY_AWARDED';

export const NON_FINAL_QUOTATION_STATUSES: QuotationStatusName[] = ['DRAFT', 'QUOTED'];
export const FINAL_QUOTATION_STATUSES: QuotationStatusName[] = ['EXPIRED', 'AWARDED', 'PARTIALLY_AWARDED'];

let sequence = 0;

type QuotationOverrides = {
  /** Encargado de la solicitud: de él sale la fábrica de la cotización. */
  manager: { factoryId: number; id: number };
  /** Usuario existente (`api.userId`): responsable y creador. */
  userId: number;
  status?: QuotationStatusName;
  /** Estado de la solicitud. Por defecto PENDING. */
  requestStatus?: QuoteRequestStatusName;
};

export type QuoteRequestStatusName = 'PENDING' | 'IN_QUOTATION' | 'CONCLUDED' | 'DISMISSED';

/** Id de una fila de `status` cargada por el seed mínimo. */
async function statusId(scope: 'QUOTE_REQUEST' | 'QUOTE', name: string): Promise<number> {
  const row = await getPrisma().status.findUniqueOrThrow({ where: { scope_name: { scope, name } } });
  return row.id;
}

/**
 * Persiste una solicitud de cotización y una cotización suya con el estado dado.
 * Solo usa Prisma. Busca los estados por (scope, name) en la tabla `status`.
 */
export async function createQuotation(overrides: QuotationOverrides) {
  sequence += 1;
  const status = overrides.status ?? 'DRAFT';
  const issued = status !== 'DRAFT';
  const requestStatusId = await statusId('QUOTE_REQUEST', overrides.requestStatus ?? 'PENDING');
  const quoteStatusId = await statusId('QUOTE', status);

  const quoteRequest = await getPrisma().quoteRequest.create({
    data: {
      statusId: requestStatusId,
      number: 800_000 + sequence,
      managerFactoryId: overrides.manager.factoryId,
      managerCustomerId: overrides.manager.id,
      assignedUserId: overrides.userId,
      createdByUserId: overrides.userId,
      requestDate: new Date('2026-12-01'),
      description: `Solicitud de prueba ${sequence}`,
      descriptionKey: `solicitud de prueba ${sequence}`,
      lastQuoteSequence: 1,
    },
  });

  const quote = await getPrisma().quote.create({
    data: {
      quoteRequestId: quoteRequest.id,
      sequence: 1,
      statusId: quoteStatusId,
      responsibleUserId: overrides.userId,
      currency: 'ARS',
      exchangeRate: 1,
      validityDays: 30,
      ...(issued
        ? { quotedAt: new Date('2026-12-01'), expiresAt: new Date('2026-12-31'), paymentTerms: '30 días fecha factura' }
        : {}),
    },
  });

  return { quoteRequest, quote };
}

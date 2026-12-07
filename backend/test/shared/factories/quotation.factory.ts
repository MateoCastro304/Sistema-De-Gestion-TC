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
};

/**
 * Persiste una solicitud de cotización y una cotización suya con el estado dado.
 * Solo usa Prisma. Concentra los nombres de estado para cuando migren a una tabla.
 */
export async function createQuotation(overrides: QuotationOverrides) {
  sequence += 1;
  const status = overrides.status ?? 'DRAFT';
  const issued = status !== 'DRAFT';

  const quoteRequest = await getPrisma().quoteRequest.create({
    data: {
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
      status,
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

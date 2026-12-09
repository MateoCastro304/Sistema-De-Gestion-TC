import { QuotationDetails } from '../../../core/domain/entities/quotation.entity';
import { GeneralData } from '../../../core/domain/value-objects/quotation-general-data.vo';

/** Los datos de un borrador recién creado, para armar cotizaciones en los specs. */
export const aDraftDetails = (overrides: Partial<QuotationDetails> = {}): QuotationDetails => ({
  sequence: 1,
  responsibleUserId: 1,
  general: GeneralData.reconstruct({ exchangeRate: 1050, validityDays: 7, notes: null }),
  quotedAt: null,
  expiresAt: null,
  paymentTerms: null,
  ...overrides,
});

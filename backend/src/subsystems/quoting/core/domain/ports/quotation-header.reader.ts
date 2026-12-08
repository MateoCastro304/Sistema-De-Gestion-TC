/** Los datos de la cotización que no son de sus ítems, tal como los informa el recurso cotización. */
export type QuotationHeader = {
  id: number;
  code: string;
  sequence: number;
  status: string;
  request: {
    id: number;
    code: string;
    status: string;
    requestDate: string;
    customerReference: string | null;
    description: string;
    manager: { factoryId: string; id: string; firstName: string; lastName: string | null };
    factory: { id: string; legalName: string; code: string; paymentTerms: string | null };
    assignee: { id: number; firstName: string; lastName: string };
  };
  responsible: { id: number; firstName: string; lastName: string };
  currency: string;
  exchangeRate: number;
  validityDays: number;
  notes: string | null;
  createdAt: string;
  quotedAt: string | null;
  expiresAt: string | null;
  projectedExpiresAt: string | null;
  commercialConditions: {
    paymentTerms: string | null;
    generalDiscount: { percentage: number; reason: string } | null;
    downPaymentPercentage: number | null;
  };
};

export abstract class QuotationHeaderReader {
  abstract read(quotationId: number): Promise<QuotationHeader>;
}

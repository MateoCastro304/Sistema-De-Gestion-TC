/** Claves del recurso cotización (contrato vigente, 3.12), ordenadas alfabéticamente. */
export const QUOTATION_RESOURCE_KEYS = [
  'code',
  'commercialConditions',
  'createdAt',
  'currency',
  'exchangeRate',
  'expiresAt',
  'history',
  'id',
  'items',
  'notes',
  'projectedExpiresAt',
  'purchaseOrder',
  'quotedAt',
  'request',
  'responsible',
  'sequence',
  'status',
  'totals',
  'validityDays',
];

export const QUOTATION_REQUEST_SUMMARY_KEYS = [
  'assignee',
  'code',
  'customerReference',
  'description',
  'factory',
  'id',
  'manager',
  'requestDate',
  'status',
];

export const QUOTATION_TOTALS_KEYS = [
  'discountTotal',
  'downPaymentAmount',
  'finalPrice',
  'generalDiscountAmount',
  'itemDiscountsAmount',
  'subtotal',
];

/** Forma exacta del recurso cotización y de sus objetos anidados (no mira los valores). */
export function expectQuotationShape(body: Record<string, any>): void {
  expect(Object.keys(body).sort()).toEqual(QUOTATION_RESOURCE_KEYS);
  expect(Object.keys(body.request).sort()).toEqual(QUOTATION_REQUEST_SUMMARY_KEYS);
  expect(Object.keys(body.request.assignee).sort()).toEqual(['firstName', 'id', 'lastName']);
  expect(Object.keys(body.request.factory).sort()).toEqual(['code', 'id', 'legalName', 'paymentTerms']);
  expect(Object.keys(body.request.manager).sort()).toEqual(['factoryId', 'firstName', 'id', 'lastName']);
  expect(Object.keys(body.responsible).sort()).toEqual(['firstName', 'id', 'lastName']);
  expect(Object.keys(body.totals).sort()).toEqual(QUOTATION_TOTALS_KEYS);
}

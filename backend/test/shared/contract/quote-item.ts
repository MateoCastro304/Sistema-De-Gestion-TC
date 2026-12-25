/**
 * Claves del recurso ítem y de sus componentes (contrato vigente, 3.13), ordenadas alfabéticamente.
 *
 * Desvío del contrato: el ítem de primer nivel, también para el ERP, define además `awarded`, `agreedUnitPrice`,
 * `agreedTotalPrice` y `workOrder`, en `null` antes de la orden de compra (3.13 "El recurso ítem" y 3.16). El
 * backend todavía no los envía: quedan para HU-23 (adjudicación y orden de compra). Con ella se suman a
 * `EC_ITEM_KEYS` y `ERP_ITEM_KEYS`, y a las listas propias de `register-quote-item.int.spec.ts` y
 * `apply-commercial-conditions.int.spec.ts`.
 */
export const EC_ITEM_KEYS = [
  'components',
  'costs',
  'deliveryDays',
  'description',
  'discount',
  'documents',
  'generalDiscountAmount',
  'grossTotalPrice',
  'grossUnitPrice',
  'id',
  'itemDiscountAmount',
  'material',
  'outsourcedProcesses',
  'ownProcesses',
  'painting',
  'part',
  'position',
  'quantity',
  'spareParts',
  'totalPrice',
  'type',
  'unitPrice',
];

export const ERP_ITEM_KEYS = [
  'components',
  'deliveryDays',
  'description',
  'discount',
  'documents',
  'generalDiscountAmount',
  'grossTotalPrice',
  'grossUnitPrice',
  'id',
  'itemDiscountAmount',
  'part',
  'position',
  'quantity',
  'totalPrice',
  'type',
  'unitPrice',
];

export const EC_COMPONENT_KEYS = [
  'components',
  'costs',
  'description',
  'documents',
  'effectiveQuantity',
  'id',
  'material',
  'outsourcedProcesses',
  'ownProcesses',
  'painting',
  'part',
  'position',
  'quantityPerAssembly',
  'spareParts',
  'type',
];

export const ERP_COMPONENT_KEYS = [
  'components',
  'description',
  'documents',
  'effectiveQuantity',
  'id',
  'part',
  'position',
  'quantityPerAssembly',
  'type',
];

export const ITEM_COSTS_KEYS = ['batchCost', 'componentsCost', 'ownCost', 'totalCost', 'unitCost'];

export const ITEM_PART_KEYS = ['drawingNumber', 'id', 'internalCode', 'name', 'otherItemCount', 'revision', 'variant'];

export const ITEM_DOCUMENT_KEYS = [
  'category',
  'extension',
  'fileName',
  'hasPrintable',
  'id',
  'partId',
  'sizeBytes',
  'status',
  'thumbnailUrl',
  'type',
];

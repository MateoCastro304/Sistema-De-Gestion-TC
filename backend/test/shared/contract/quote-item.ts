/** Claves del recurso ítem y de sus componentes (contrato vigente, 3.13 y 3.16), ordenadas alfabéticamente. */
export const EC_ITEM_KEYS = [
  'agreedTotalPrice',
  'agreedUnitPrice',
  'awarded',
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
  'workOrder',
];

export const ERP_ITEM_KEYS = [
  'agreedTotalPrice',
  'agreedUnitPrice',
  'awarded',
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
  'workOrder',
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

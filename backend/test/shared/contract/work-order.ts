/**
 * Forma exacta del recurso orden de trabajo (contrato vigente, 3.17 y "Historial de estados").
 * Las listas van ordenadas para compararlas con `Object.keys(x).sort()`.
 */

export const WORK_ORDER_KEYS = [
  'agreedDeliveryDate',
  'code',
  'createdAt',
  'delayDays',
  'delayed',
  'delayedAt',
  'description',
  'factory',
  'id',
  'manager',
  'part',
  'quantity',
  'quotation',
  'status',
].sort();

export const WORK_ORDER_DETAIL_KEYS = [
  ...WORK_ORDER_KEYS,
  'cancellationReason',
  'componentCount',
  'deliveryDays',
  'documents',
  'history',
  'itemType',
  'plannedSteps',
].sort();

export const WORK_ORDER_COLLECTION_KEYS = ['items', 'limit', 'page', 'summary', 'total'].sort();
export const WORK_ORDER_SUMMARY_KEYS = [
  'delayed',
  'inConstruction',
  'pendingConstruction',
  'pendingMaterialPurchase',
].sort();

export const WORK_ORDER_QUOTATION_KEYS = ['code', 'id', 'itemId', 'itemPosition'].sort();
export const WORK_ORDER_FACTORY_KEYS = ['code', 'id', 'legalName'].sort();
export const WORK_ORDER_MANAGER_KEYS = ['factoryId', 'firstName', 'id', 'lastName'].sort();
export const WORK_ORDER_PART_KEYS = ['drawingNumber', 'id', 'internalCode', 'name', 'revision', 'variant'].sort();

export const PLANNED_STEP_KEYS = [
  'componentPath',
  'description',
  'hoursPerUnit',
  'kind',
  'name',
  'position',
  'quantity',
  'supplier',
  'unit',
].sort();

/** El recurso archivo más `componentPath`. */
export const WORK_ORDER_DOCUMENT_KEYS = [
  'category',
  'componentPath',
  'extension',
  'fileName',
  'hasPrintable',
  'id',
  'partId',
  'sizeBytes',
  'status',
  'thumbnailUrl',
  'type',
].sort();

export const WORK_ORDER_HISTORY_KEYS = ['actor', 'at', 'from', 'reason', 'to', 'user'].sort();

/** Nombres de clave que delatan un importe (RN42, D-115): la OT no los tiene para ningún rol. */
const MONEY_KEY = /price|cost|discount|amount|hourlyrate|exchangerate|downpayment|paymentterms|currency/i;

/** Recorre todo el cuerpo y falla si alguna clave, a cualquier profundidad, es de un importe. */
export function expectNoMoneyKeys(value: unknown): void {
  const found: string[] = [];
  const walk = (node: unknown, path: string): void => {
    if (Array.isArray(node)) {
      node.forEach((child, index) => walk(child, `${path}[${index}]`));
    } else if (node !== null && typeof node === 'object') {
      for (const [key, child] of Object.entries(node)) {
        if (MONEY_KEY.test(key)) found.push(`${path}.${key}`);
        walk(child, `${path}.${key}`);
      }
    }
  };
  walk(value, '$');
  expect(found).toEqual([]);
}

export type MaterialRef = { id: number; name: string; quality: string; active: boolean };
export type ProcessTypeRef = { id: number; name: string };
export type SupplierKind = 'MATERIAL' | 'PROCESS' | 'PAINT' | 'REPLACEMENT';
export type SupplierRef = { id: number; legalName: string; kind: SupplierKind; active: boolean };

/** Los registros del catálogo que usa un ítem, ya resueltos. */
export type ItemCatalog = {
  materials: MaterialRef[];
  processTypes: ProcessTypeRef[];
  suppliers: SupplierRef[];
};

/** Qué registros del catálogo hay que resolver. */
export type CatalogReferences = {
  materialIds: number[];
  processTypeIds: number[];
  supplierIds: number[];
};

/** Materiales, tipos de proceso y proveedores, que son de otros subsistemas. */
export abstract class CatalogDirectory {
  /**
   * Devuelve los registros pedidos. Si alguno no existe lanza `MaterialNotFound`, `ProcessTypeNotFound` o
   * `SupplierNotFound`. Que el proveedor sea del tipo que corresponde lo decide el ítem, no este puerto.
   */
  abstract resolve(references: CatalogReferences): Promise<ItemCatalog>;
}

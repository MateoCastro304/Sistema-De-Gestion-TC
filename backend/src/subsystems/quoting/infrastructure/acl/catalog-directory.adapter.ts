import { Injectable } from '@nestjs/common';
import { FindSuppliersByIds } from '../../../supplier/core/application/use-cases/find-suppliers-by-ids.use-case';
import { GetMaterialById } from '../../../technical-catalog/core/application/use-cases/get-material-by-id.use-case';
import { GetProcessTypeById } from '../../../technical-catalog/core/application/use-cases/get-process-type-by-id.use-case';
import { MaterialNotFound } from '../../core/domain/errors/material-not-found.error';
import { ProcessTypeNotFound } from '../../core/domain/errors/process-type-not-found.error';
import { SupplierNotFound } from '../../core/domain/errors/supplier-not-found.error';
import { CatalogDirectory, CatalogReferences, ItemCatalog } from '../../core/domain/ports/catalog-directory.port';

/**
 * Materiales y tipos de proceso son de `technical-catalog`; los proveedores, de `supplier`. Este adaptador resuelve
 * los registros que usa un ítem y traduce lo que no existe a los errores de `quoting`.
 */
@Injectable()
export class CatalogDirectoryAdapter extends CatalogDirectory {
  constructor(
    private readonly getMaterialById: GetMaterialById,
    private readonly getProcessTypeById: GetProcessTypeById,
    private readonly findSuppliersByIds: FindSuppliersByIds,
  ) {
    super();
  }

  async resolve(references: CatalogReferences): Promise<ItemCatalog> {
    const materials: ItemCatalog['materials'] = [];
    for (const id of new Set(references.materialIds)) {
      try {
        const material = await this.getMaterialById.execute(id);
        materials.push({
          id,
          name: material.getName(),
          quality: material.getQuality(),
          active: material.getActive(),
        });
      } catch (error) {
        throw CatalogDirectoryAdapter.isCode(error, 'MATERIAL_NOT_FOUND') ? new MaterialNotFound(id) : error;
      }
    }

    const processTypes: ItemCatalog['processTypes'] = [];
    for (const id of new Set(references.processTypeIds)) {
      try {
        const processType = await this.getProcessTypeById.execute(id);
        processTypes.push({ id, name: processType.getName() });
      } catch (error) {
        throw CatalogDirectoryAdapter.isCode(error, 'PROCESS_TYPE_NOT_FOUND') ? new ProcessTypeNotFound(id) : error;
      }
    }

    const found = await this.findSuppliersByIds.execute(references.supplierIds);
    const suppliers: ItemCatalog['suppliers'] = [];
    for (const id of new Set(references.supplierIds)) {
      const supplier = found.find((candidate) => candidate.getId() === id);
      if (!supplier) {
        throw new SupplierNotFound(id);
      }
      suppliers.push({
        id,
        legalName: supplier.getLegalName(),
        kind: supplier.getSupplierType(),
        active: supplier.getActive(),
      });
    }

    return { materials, processTypes, suppliers };
  }

  /** Los errores de otro subsistema se reconocen por su `code`, no por su clase. */
  private static isCode(error: unknown, code: string): boolean {
    return typeof error === 'object' && error !== null && (error as { code?: unknown }).code === code;
  }
}

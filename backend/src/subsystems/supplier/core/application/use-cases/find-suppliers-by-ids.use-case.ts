import { Injectable } from '@nestjs/common';
import { Supplier } from '../../domain/entities/supplier';
import { SupplierRepository } from '../../domain/ports/supplier.repository';

/**
 * Devuelve los proveedores que existen entre los ids pedidos, **también los dados de baja**: quien los consume (las
 * cotizaciones) tiene que distinguir un proveedor inexistente de uno dado de baja. Los ids sin proveedor no figuran.
 */
@Injectable()
export class FindSuppliersByIds {
  constructor(private readonly repo: SupplierRepository) {}

  async execute(ids: number[]): Promise<Supplier[]> {
    const found: Supplier[] = [];
    for (const id of new Set(ids)) {
      const supplier = await this.repo.findById(id);
      if (supplier) found.push(supplier);
    }
    return found;
  }
}

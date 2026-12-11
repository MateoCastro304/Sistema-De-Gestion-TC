import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** El registro del catálogo que se quiso usar en el ítem no existe. */
export class SupplierNotFound extends DomainError {
  readonly code = 'SUPPLIER_NOT_FOUND';

  constructor(readonly supplierId: number) {
    super(`El proveedor ${supplierId} no existe`);
  }
}

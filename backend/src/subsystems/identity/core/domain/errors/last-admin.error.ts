import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** CU-08 Escenario 3: no puede darse de baja al último administrador activo. Mapeado a 409 LAST_ADMIN. */
export class LastAdmin extends DomainError {
  constructor(public readonly id: number) {
    super('Debe existir al menos un Administrador del Sistema activo.');
  }
}

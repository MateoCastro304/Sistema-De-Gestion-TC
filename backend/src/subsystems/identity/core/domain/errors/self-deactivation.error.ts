import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** CU-08 Escenario 4: nadie puede darse de baja a sí mismo. Mapeado a 409 SELF_DEACTIVATION. */
export class SelfDeactivation extends DomainError {
  constructor(public readonly id: number) {
    super('No podés darte de baja: la baja debe ejecutarla otro administrador.');
  }
}

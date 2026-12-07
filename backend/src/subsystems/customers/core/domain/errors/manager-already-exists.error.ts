import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/** Otro encargado activo de la misma fábrica ya usa ese mail. */
export class ManagerAlreadyExists extends DomainError {
  readonly code = 'MANAGER_MAIL_TAKEN';
  readonly field = 'mail';

  constructor(readonly mail: string) {
    super(`Ya existe un encargado activo con el mail "${mail}" en la fábrica`);
  }
}

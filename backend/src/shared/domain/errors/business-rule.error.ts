import { DomainError } from './domain.error';

/** Familia de errores por una regla del negocio que impide la acción (422 en la API). */
export abstract class BusinessRuleError extends DomainError {
  abstract readonly code: string;
}

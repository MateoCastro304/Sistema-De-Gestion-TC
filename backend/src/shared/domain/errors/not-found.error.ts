import { DomainError } from './domain.error';

/** Familia de errores de algo que no existe (404 en la API). */
export abstract class NotFoundError extends DomainError {
  abstract readonly code: string;
}

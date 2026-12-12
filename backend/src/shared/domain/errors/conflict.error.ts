import { DomainError } from './domain.error';

/** Familia de errores por el estado actual de un recurso (409 en la API). */
export abstract class ConflictError extends DomainError {
  abstract readonly code: string;
}

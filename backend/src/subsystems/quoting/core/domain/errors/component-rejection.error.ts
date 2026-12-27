import { DomainError } from '../../../../../shared/domain/errors/domain.error';

/**
 * El rechazo de otro subsistema (una pieza o un archivo) sobre un componente: conserva su `code` y su mensaje e
 * informa el campo con la ruta del componente. Se reconoce por `code`, porque `quoting` no importa errores ajenos.
 */
export class ComponentRejection extends DomainError {
  private constructor(
    readonly code: string,
    message: string,
    readonly field: string,
  ) {
    super(message);
  }

  /** El mismo error si es del ítem principal (`path` vacío) o no informa un campo; si no, con la ruta. */
  static locate(path: string, error: unknown): unknown {
    if (!path || !(error instanceof DomainError)) {
      return error;
    }
    const { code, field } = error as DomainError & { code?: string; field?: string };
    return code && field ? new ComponentRejection(code, error.message, `${path}.${field}`) : error;
  }
}

import { FactoryValidationError } from '../errors/factory-validation.error';

/** Motivo fijo de la baja de un encargado que se da de baja junto con su fábrica. */
export const FACTORY_DEACTIVATED_REASON = 'FACTORY_DEACTIVATED';

const MAX_REASON_LENGTH = 255;

/**
 * Los datos de una baja lógica: cuándo, por qué (opcional) y quién. Los guardan la fábrica
 * y el encargado; no viajan en la API.
 */
export class Deactivation {
  private constructor(
    private readonly at: Date,
    private readonly reason: string | null,
    private readonly userId: number,
  ) {}

  /** Valida el motivo (hasta 255 caracteres; vacío o solo espacios es "sin motivo"). */
  static create(props: { at: Date; reason?: string | null; userId: number }): Deactivation {
    const reason = props.reason?.trim() || null;
    if (reason !== null && reason.length > MAX_REASON_LENGTH) {
      throw new FactoryValidationError('reason', `Hasta ${MAX_REASON_LENGTH} caracteres`);
    }
    return new Deactivation(props.at, reason, props.userId);
  }

  /** La baja de un encargado que acompaña a la de su fábrica: mismo instante y responsable, motivo fijo. */
  static cascadeOf(factoryDeactivation: Deactivation): Deactivation {
    return new Deactivation(factoryDeactivation.at, FACTORY_DEACTIVATED_REASON, factoryDeactivation.userId);
  }

  /** Rehidrata desde la base, sin revalidar. */
  static reconstruct(props: { at: Date; reason: string | null; userId: number }): Deactivation {
    return new Deactivation(props.at, props.reason, props.userId);
  }

  /** ¿Esta baja es la que provocó la baja de la fábrica? (mismo motivo fijo y mismo instante). */
  wasCausedBy(factoryDeactivation: Deactivation): boolean {
    return this.reason === FACTORY_DEACTIVATED_REASON && this.at.getTime() === factoryDeactivation.at.getTime();
  }

  getAt(): Date {
    return this.at;
  }

  getReason(): string | null {
    return this.reason;
  }

  getUserId(): number {
    return this.userId;
  }
}

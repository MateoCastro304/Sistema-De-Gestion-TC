import { PartValidationError } from '../errors/part-validation.error';

const MAX_SEQUENCE = 9999;

/** Código interno de una pieza sin plano (RN06): código de la fábrica y correlativo de 4 dígitos, p. ej. OXY-0001. */
export class InternalCode {
  private constructor(
    private readonly factoryCode: string,
    private readonly sequence: number,
  ) {}

  static create(factoryCode: string, sequence: number): InternalCode {
    if (!Number.isInteger(sequence) || sequence < 1 || sequence > MAX_SEQUENCE) {
      throw new PartValidationError('part.mode', 'No quedan códigos internos disponibles en la fábrica');
    }
    return new InternalCode(factoryCode, sequence);
  }

  getSequence(): number {
    return this.sequence;
  }

  getValue(): string {
    return `${this.factoryCode}-${String(this.sequence).padStart(4, '0')}`;
  }
}

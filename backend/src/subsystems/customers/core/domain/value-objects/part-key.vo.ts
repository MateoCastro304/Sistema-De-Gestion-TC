/**
 * Clave de comparación del plano, la revisión o la variante de una pieza (RN06): minúsculas, sin acentos, sin
 * espacios ni guiones. "P-450", "p450" y "P 450 " dan la misma clave. Sin valor, la clave es '' (no null),
 * para que la unicidad de la base compare también "sin revisión".
 */
export class PartKey {
  private constructor(private readonly value: string) {}

  static of(raw: string | null | undefined): PartKey {
    const normalized = (raw ?? '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[\s\-‐-―]/g, '');
    return new PartKey(normalized);
  }

  getValue(): string {
    return this.value;
  }

  isEmpty(): boolean {
    return this.value === '';
  }

  equals(other: PartKey): boolean {
    return this.value === other.value;
  }
}

import type { PartRef } from '../ports/part-directory.port';
import { PartAppearance } from './part-appearance.vo';

/** Compara revisiones y variantes sin distinguir mayúsculas ni acentos, y con los números en orden (`2` antes que `10`). */
const VERSION_ORDER = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

/** El historial de una pieza: ella y cada vez que se cotizó (CU-16). */
export class PartHistory {
  private constructor(
    private readonly part: PartRef,
    private readonly appearances: PartAppearance[],
  ) {}

  /**
   * Un historial por pieza, también de las que no se cotizaron. Los grupos van por revisión y variante, con las vacías
   * primero, y cada uno con sus apariciones de la más reciente a la más antigua.
   */
  static groupByPart(parts: PartRef[], appearances: PartAppearance[]): PartHistory[] {
    return parts
      .map((part) => {
        const own = appearances.filter((appearance) => appearance.getPartId() === part.id);
        return new PartHistory(
          part,
          own.sort((a, b) => a.compareTo(b)),
        );
      })
      .sort((a, b) => a.compareVersionTo(b));
  }

  getPart(): PartRef {
    return this.part;
  }

  getAppearances(): PartAppearance[] {
    return [...this.appearances];
  }

  private compareVersionTo(other: PartHistory): number {
    return (
      VERSION_ORDER.compare(PartHistory.versionKey(this.part.revision), PartHistory.versionKey(other.part.revision)) ||
      VERSION_ORDER.compare(PartHistory.versionKey(this.part.variant), PartHistory.versionKey(other.part.variant)) ||
      this.part.id - other.part.id
    );
  }

  private static versionKey(value: string | null): string {
    return (value ?? '').replace(/[\s-]/g, '');
  }
}

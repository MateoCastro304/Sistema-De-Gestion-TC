import { TextKey } from '../../../../../shared/domain/text-key';
import type { PartSelection } from '../ports/part-directory.port';

/** Los datos de una pieza nueva: todo lo que no es elegir una que ya existe. */
export type NewPartSelection = Exclude<PartSelection, { mode: 'EXISTING' }>;

/**
 * Dice si dos piezas nuevas de un mismo pedido son la misma, para registrarla una sola vez (CU-14.2; RN06, RN47).
 * Con plano, importan el plano, la revisión y la variante, sin distinguir mayúsculas, acentos, espacios ni guiones.
 * Sin plano, el nombre.
 */
export class NewPartKey {
  private constructor(private readonly value: string) {}

  static of(part: NewPartSelection): NewPartKey {
    if (part.mode === 'NEW_WITHOUT_DRAWING') {
      return new NewPartKey(JSON.stringify(['name', TextKey.create(part.name ?? '').getValue()]));
    }
    const code = (raw: string | null | undefined) =>
      TextKey.create(raw ?? '')
        .getValue()
        .replace(/[\s\-‐-―]/g, '');
    return new NewPartKey(
      JSON.stringify(['drawing', code(part.drawingNumber), code(part.revision), code(part.variant)]),
    );
  }

  getValue(): string {
    return this.value;
  }
}

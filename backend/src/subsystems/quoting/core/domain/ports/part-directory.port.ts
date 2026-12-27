/** La pieza como la necesita `quoting`. */
export type PartRef = {
  id: number;
  drawingNumber: string | null;
  revision: string | null;
  variant: string | null;
  internalCode: string | null;
  name: string;
};

/** La pieza del ítem: una que ya existe en la fábrica, o los datos para registrar una nueva. */
export type PartSelection =
  | { mode: 'EXISTING'; partId: number }
  | {
      mode: 'NEW' | 'NEW_REVISION' | 'NEW_VARIANT' | 'NEW_WITHOUT_DRAWING';
      drawingNumber?: string | null;
      revision?: string | null;
      variant?: string | null;
      name?: string | null;
    };

/** Las piezas de las fábricas, que son de otro subsistema (`customers`). */
export abstract class PartDirectory {
  abstract register(input: { factoryId: number; userId: number; part: PartSelection }): Promise<PartRef>;
  abstract findByDrawing(
    factoryId: number,
    drawingNumber: string,
    revision?: string | null,
  ): Promise<{ exactMatches: PartRef[]; otherVersions: PartRef[] }>;
  /** Con `code`, `items` trae solo la pieza sin plano de ese código interno. */
  abstract listWithoutDrawing(
    factoryId: number,
    code?: string,
  ): Promise<{ items: PartRef[]; nextInternalCode: string }>;
  /** Los ids de las piezas cuyo plano o código interno contiene el texto, en cualquier fábrica y revisión (RN06). */
  abstract findIdsByText(text: string): Promise<number[]>;
  abstract getMany(ids: number[]): Promise<PartRef[]>;
  abstract delete(partId: number): Promise<void>;
}

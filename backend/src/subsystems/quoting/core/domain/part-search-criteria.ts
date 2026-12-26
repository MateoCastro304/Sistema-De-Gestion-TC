import { PartDirectory, PartRef } from './ports/part-directory.port';

/** Lo que devuelve cualquier búsqueda de piezas de una fábrica. */
export type PartSearchOutcome = {
  /** Las piezas que coinciden con el criterio. */
  exact: PartRef[];
  /** Otras versiones del mismo plano (otra revisión). Vacío si el criterio no las tiene. */
  others: PartRef[];
  /** Código interno que recibiría una pieza sin plano nueva. `null` si el criterio no lo informa. */
  nextInternalCode: string | null;
};

/**
 * Cómo se buscan las piezas de una fábrica (patrón Strategy): cada criterio sabe qué pedirle al directorio de
 * piezas. El caso de uso que busca no sabe qué criterio recibe.
 */
export abstract class PartSearchCriteria {
  abstract find(factoryId: number, parts: PartDirectory): Promise<PartSearchOutcome>;
}

/** Por número de plano y revisión: la pieza y sus variantes, y las otras revisiones (CU-14.1, RN07). */
export class ByDrawingCriteria extends PartSearchCriteria {
  constructor(
    private readonly drawingNumber: string,
    private readonly revision?: string | null,
  ) {
    super();
  }

  async find(factoryId: number, parts: PartDirectory): Promise<PartSearchOutcome> {
    const { exactMatches, otherVersions } = await parts.findByDrawing(factoryId, this.drawingNumber, this.revision);
    return { exact: exactMatches, others: otherVersions, nextInternalCode: null };
  }
}

/**
 * Por número de plano, en todas sus revisiones y variantes, o por el código interno de una pieza sin plano (CU-16,
 * RN08). El texto se compara completo.
 */
export class ByDrawingOrCodeCriteria extends PartSearchCriteria {
  constructor(private readonly text: string) {
    super();
  }

  async find(factoryId: number, parts: PartDirectory): Promise<PartSearchOutcome> {
    const { exactMatches, otherVersions } = await parts.findByDrawing(factoryId, this.text);
    const { items } = await parts.listWithoutDrawing(factoryId, this.text);
    return { exact: [...exactMatches, ...otherVersions, ...items], others: [], nextInternalCode: null };
  }
}

/** Las piezas sin número de plano, con el código interno siguiente (RN06). */
export class WithoutDrawingCriteria extends PartSearchCriteria {
  async find(factoryId: number, parts: PartDirectory): Promise<PartSearchOutcome> {
    const { items, nextInternalCode } = await parts.listWithoutDrawing(factoryId);
    return { exact: items, others: [], nextInternalCode };
  }
}

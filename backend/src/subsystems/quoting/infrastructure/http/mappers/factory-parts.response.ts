import { FactoryPartsResult } from '../../../core/application/use-cases/quote-item/search-factory-parts.use-case';

/** De la búsqueda de piezas de la fábrica a las respuestas del contrato (§3.13). */
export class FactoryPartsResponse {
  /** `GET /factories/{factoryId}/parts`. */
  static byDrawing(result: FactoryPartsResult) {
    return { exactMatches: result.exact, otherVersions: result.others };
  }

  /** `GET /factories/{factoryId}/parts/without-drawing`. */
  static withoutDrawing(result: FactoryPartsResult) {
    return { items: result.exact, nextInternalCode: result.nextInternalCode };
  }
}

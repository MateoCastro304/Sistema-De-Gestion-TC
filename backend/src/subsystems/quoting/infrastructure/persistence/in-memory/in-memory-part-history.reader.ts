import { PartHistoryReader } from '../../../core/domain/ports/part-history-reader.port';
import { PartAppearanceRecord } from '../../../core/domain/value-objects/part-appearance.vo';

/** Apariciones en memoria. Como el lector real, se espera que solo se le carguen las de cotizaciones emitidas. */
export class InMemoryPartHistoryReader extends PartHistoryReader {
  readonly appearances: PartAppearanceRecord[] = [];

  async appearancesOfParts(partIds: number[]): Promise<PartAppearanceRecord[]> {
    return this.appearances.filter((appearance) => partIds.includes(appearance.partId));
  }
}

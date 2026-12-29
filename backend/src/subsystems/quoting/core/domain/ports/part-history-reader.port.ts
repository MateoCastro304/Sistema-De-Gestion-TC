import type { PartAppearanceRecord } from '../value-objects/part-appearance.vo';

/** Lee de la base propia dónde se cotizaron unas piezas (CU-16, RN08). */
export abstract class PartHistoryReader {
  /** Cada vez que una de esas piezas figura, como ítem o como componente, en una cotización que no es borrador. */
  abstract appearancesOfParts(partIds: number[]): Promise<PartAppearanceRecord[]>;
}

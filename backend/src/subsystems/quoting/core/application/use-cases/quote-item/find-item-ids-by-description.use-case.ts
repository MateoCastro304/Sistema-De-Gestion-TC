import { Injectable } from '@nestjs/common';
import { TextKey } from '../../../../../../shared/domain/text-key';
import { WorkOrderItemReader } from '../../../domain/ports/work-order-item-reader.port';

/**
 * Qué ítems tienen el texto en su descripción, sin distinguir mayúsculas ni acentos (CU-19). No ordena ni pagina:
 * eso lo hace quien pregunta, que conoce sus propios filtros.
 */
@Injectable()
export class FindItemIdsByDescription {
  constructor(private readonly items: WorkOrderItemReader) {}

  async execute(text: string): Promise<number[]> {
    return await this.items.findIdsByDescription(TextKey.create(text).getValue());
  }
}

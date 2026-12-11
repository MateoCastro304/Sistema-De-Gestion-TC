import { Injectable } from '@nestjs/common';
import { PartKey } from '../../domain/value-objects/part-key.vo';
import { PartRepository } from '../../domain/ports/part.repository';

@Injectable()
export class FindPartIdsByText {
  constructor(private readonly partRepository: PartRepository) {}

  /**
   * Los ids de las piezas cuyo número de plano o código interno contiene el texto, en cualquier revisión o
   * variante y sin distinguir mayúsculas, espacios ni guiones (RN06). Un texto sin letras ni números no coincide con
   * ninguna pieza.
   */
  async execute(text: string): Promise<number[]> {
    const key = PartKey.of(text).getValue();
    return key === '' ? [] : await this.partRepository.findIdsByText(key);
  }
}

import { Injectable } from '@nestjs/common';
import { Part } from '../../domain/entities/part.entity';
import { PartRepository } from '../../domain/ports/part.repository';

@Injectable()
export class GetPartsByIds {
  constructor(private readonly partRepository: PartRepository) {}

  /** Las piezas que existen entre los ids pedidos. */
  async execute(ids: number[]): Promise<Part[]> {
    return await this.partRepository.findByIds(ids);
  }
}

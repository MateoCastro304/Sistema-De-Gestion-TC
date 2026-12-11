import { Injectable } from '@nestjs/common';
import { Part } from '../../domain/entities/part.entity';
import { InternalCode } from '../../domain/value-objects/internal-code.vo';
import { PartRepository } from '../../domain/ports/part.repository';
import { FactoryRepository } from '../../domain/ports/factory.repository';
import { FactoryNotFound } from '../../domain/errors/factory-not-found.error';

export type PartsWithoutDrawingResult = {
  /** Ordenadas por código interno. */
  items: Part[];
  /** Código que recibiría una pieza sin plano nueva si se registrara ahora (informativo). */
  nextInternalCode: string;
};

@Injectable()
export class ListPartsWithoutDrawing {
  constructor(
    private readonly partRepository: PartRepository,
    private readonly factoryRepository: FactoryRepository,
  ) {}

  async execute(factoryId: number): Promise<PartsWithoutDrawingResult> {
    const factory = await this.factoryRepository.findById(factoryId);
    if (!factory) {
      throw new FactoryNotFound(factoryId);
    }
    const items = await this.partRepository.findWithoutDrawing(factoryId);
    const next = await this.partRepository.nextInternalSequence(factoryId);
    return { items, nextInternalCode: InternalCode.create(factory.getCode(), next).getValue() };
  }
}

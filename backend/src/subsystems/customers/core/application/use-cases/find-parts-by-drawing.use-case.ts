import { Injectable } from '@nestjs/common';
import { Part } from '../../domain/entities/part.entity';
import { PartKey } from '../../domain/value-objects/part-key.vo';
import { PartRepository } from '../../domain/ports/part.repository';
import { FactoryRepository } from '../../domain/ports/factory.repository';
import { FactoryNotFound } from '../../domain/errors/factory-not-found.error';
import { PartValidationError } from '../../domain/errors/part-validation.error';

export type FindPartsByDrawingResult = {
  /** Piezas con ese plano y esa revisión: la pieza y sus variantes. */
  exactMatches: Part[];
  /** Piezas con ese plano y otra revisión. */
  otherVersions: Part[];
};

@Injectable()
export class FindPartsByDrawing {
  constructor(
    private readonly partRepository: PartRepository,
    private readonly factoryRepository: FactoryRepository,
  ) {}

  /** Busca por número de plano y revisión; sin revisión busca la pieza sin revisión (CU-14.1, RN07). */
  async execute(input: {
    factoryId: number;
    drawingNumber: string;
    revision?: string | null;
  }): Promise<FindPartsByDrawingResult> {
    if (!(await this.factoryRepository.findById(input.factoryId))) {
      throw new FactoryNotFound(input.factoryId);
    }
    const drawingKey = PartKey.of(input.drawingNumber).getValue();
    if (drawingKey === '') {
      throw new PartValidationError('drawingNumber', 'Ingresá el número de plano');
    }

    const parts = await this.partRepository.findByDrawingKey(input.factoryId, drawingKey);
    const revisionKey = PartKey.of(input.revision).getValue();
    return {
      exactMatches: parts.filter((part) => part.getRevisionKey() === revisionKey),
      otherVersions: parts.filter((part) => part.getRevisionKey() !== revisionKey),
    };
  }
}

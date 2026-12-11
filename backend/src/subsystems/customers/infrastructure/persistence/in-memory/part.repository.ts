import { Injectable } from '@nestjs/common';
import { PartRepository } from '../../../core/domain/ports/part.repository';
import { Part } from '../../../core/domain/entities/part.entity';
import { PartKey } from '../../../core/domain/value-objects/part-key.vo';

/** Repositorio en memoria para los specs de los casos de uso. No se usa en runtime. */
@Injectable()
export class PartInMemoryRepository implements PartRepository {
  private readonly parts: Map<number, Part> = new Map();
  private autoIncrementId = 1;

  async save(part: Part): Promise<Part> {
    const id = this.autoIncrementId++;
    const saved = Part.reconstruct({
      id,
      factoryId: part.getFactoryId(),
      drawingNumber: part.getDrawingNumber(),
      drawingKey: part.getDrawingKey(),
      revision: part.getRevision(),
      revisionKey: part.getRevisionKey(),
      variant: part.getVariant(),
      variantKey: part.getVariantKey(),
      internalCode: part.getInternalCode(),
      internalSequence: part.getInternalSequence(),
      name: part.getName(),
      createdByUserId: part.getCreatedByUserId(),
      createdAt: part.getCreatedAt(),
    });
    this.parts.set(id, saved);
    return saved;
  }

  async findById(id: number): Promise<Part | null> {
    return this.parts.get(id) ?? null;
  }

  async findByIds(ids: number[]): Promise<Part[]> {
    return ids.map((id) => this.parts.get(id)).filter((part): part is Part => part !== undefined);
  }

  async findByDrawingKey(factoryId: number, drawingKey: string): Promise<Part[]> {
    return Array.from(this.parts.values()).filter(
      (part) => part.getFactoryId() === factoryId && part.getDrawingKey() === drawingKey,
    );
  }

  async findIdsByText(key: string): Promise<number[]> {
    return Array.from(this.parts.entries())
      .filter(([, part]) => {
        const code = PartKey.of(part.getInternalCode()).getValue();
        return (part.getDrawingKey() ?? '').includes(key) || code.includes(key);
      })
      .map(([id]) => id);
  }

  async findWithoutDrawing(factoryId: number): Promise<Part[]> {
    return Array.from(this.parts.values())
      .filter((part) => part.getFactoryId() === factoryId && !part.hasDrawing())
      .sort((a, b) => (a.getInternalSequence() ?? 0) - (b.getInternalSequence() ?? 0));
  }

  async nextInternalSequence(factoryId: number): Promise<number> {
    const sequences = (await this.findWithoutDrawing(factoryId)).map((part) => part.getInternalSequence() ?? 0);
    return Math.max(0, ...sequences) + 1;
  }

  async delete(id: number): Promise<void> {
    this.parts.delete(id);
  }
}

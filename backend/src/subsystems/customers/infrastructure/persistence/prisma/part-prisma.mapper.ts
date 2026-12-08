import { Part as PartRow } from '../../../../../generated/prisma/client';
import { Part } from '../../../core/domain/entities/part.entity';

export class PartPrismaMapper {
  static toDomain(row: PartRow): Part {
    return Part.reconstruct({
      id: row.id,
      factoryId: row.factoryId,
      drawingNumber: row.drawingNumber,
      drawingKey: row.drawingKey,
      revision: row.revision,
      revisionKey: row.revisionKey,
      variant: row.variant,
      variantKey: row.variantKey,
      internalCode: row.internalCode,
      internalSequence: row.internalSequence,
      name: row.name,
      createdByUserId: row.createdByUserId,
      createdAt: row.createdAt,
    });
  }

  static toColumns(part: Part) {
    return {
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
    };
  }
}

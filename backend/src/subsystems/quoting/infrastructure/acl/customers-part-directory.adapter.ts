import { Injectable } from '@nestjs/common';
import { DeletePart } from '../../../customers/core/application/use-cases/delete-part.use-case';
import { FindPartsByDrawing } from '../../../customers/core/application/use-cases/find-parts-by-drawing.use-case';
import { FindPartIdsByText } from '../../../customers/core/application/use-cases/find-part-ids-by-text.use-case';
import { GetPartsByIds } from '../../../customers/core/application/use-cases/get-parts-by-ids.use-case';
import { ListPartsWithoutDrawing } from '../../../customers/core/application/use-cases/list-parts-without-drawing.use-case';
import { RegisterPart } from '../../../customers/core/application/use-cases/register-part.use-case';
import { PartDirectory, PartRef, PartSelection } from '../../core/domain/ports/part-directory.port';

/** Las piezas son de `customers`: este adaptador llama a sus casos de uso y devuelve lo que `quoting` necesita. */
@Injectable()
export class CustomersPartDirectoryAdapter extends PartDirectory {
  constructor(
    private readonly registerPart: RegisterPart,
    private readonly findPartsByDrawing: FindPartsByDrawing,
    private readonly findPartIdsByText: FindPartIdsByText,
    private readonly listPartsWithoutDrawing: ListPartsWithoutDrawing,
    private readonly getPartsByIds: GetPartsByIds,
    private readonly deletePart: DeletePart,
  ) {
    super();
  }

  async register(input: { factoryId: number; userId: number; part: PartSelection }): Promise<PartRef> {
    const part = await this.registerPart.execute({
      factoryId: input.factoryId,
      createdByUserId: input.userId,
      part: input.part,
    });
    return CustomersPartDirectoryAdapter.toRef(part);
  }

  async findByDrawing(factoryId: number, drawingNumber: string, revision?: string | null) {
    const found = await this.findPartsByDrawing.execute({ factoryId, drawingNumber, revision });
    return {
      exactMatches: found.exactMatches.map((part) => CustomersPartDirectoryAdapter.toRef(part)),
      otherVersions: found.otherVersions.map((part) => CustomersPartDirectoryAdapter.toRef(part)),
    };
  }

  async listWithoutDrawing(factoryId: number, code?: string) {
    const found = await this.listPartsWithoutDrawing.execute(factoryId, code);
    return {
      items: found.items.map((part) => CustomersPartDirectoryAdapter.toRef(part)),
      nextInternalCode: found.nextInternalCode,
    };
  }

  async findIdsByText(text: string): Promise<number[]> {
    return await this.findPartIdsByText.execute(text);
  }

  async getMany(ids: number[]): Promise<PartRef[]> {
    const parts = await this.getPartsByIds.execute(ids);
    return parts.map((part) => CustomersPartDirectoryAdapter.toRef(part));
  }

  async delete(partId: number): Promise<void> {
    await this.deletePart.execute(partId);
  }

  private static toRef(part: {
    getId(): number | null;
    getDrawingNumber(): string | null;
    getRevision(): string | null;
    getVariant(): string | null;
    getInternalCode(): string | null;
    getName(): string;
  }): PartRef {
    return {
      id: part.getId() as number,
      drawingNumber: part.getDrawingNumber(),
      revision: part.getRevision(),
      variant: part.getVariant(),
      internalCode: part.getInternalCode(),
      name: part.getName(),
    };
  }
}

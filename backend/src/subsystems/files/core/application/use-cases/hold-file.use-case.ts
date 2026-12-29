import { Injectable } from '@nestjs/common';
import type { FileDocumentType, FileOwner } from '../../domain/entities/stored-file.entity';
import { FileRepository } from '../../domain/ports/file.repository';

export type HoldFileInput = {
  owner: FileOwner;
  fileId: string;
  documentType: FileDocumentType;
};

/**
 * Lo llama el dueño de la entidad, dentro de su transacción, antes de empezar a usar un archivo: lo bloquea hasta que
 * termine para que `PurgeUnusedFiles` no lo borre. Devuelve `false` si no está disponible: no existe, es de otra
 * entidad o de otro tipo, no se confirmó o la limpieza ya lo reservó.
 */
@Injectable()
export class HoldFile {
  constructor(private readonly files: FileRepository) {}

  async execute(input: HoldFileInput): Promise<boolean> {
    const file = await this.files.findById(input.fileId);
    if (!file || !file.belongsTo(input.owner) || file.getDocumentType() !== input.documentType) {
      return false;
    }
    return this.files.lockForUse(input.fileId);
  }
}

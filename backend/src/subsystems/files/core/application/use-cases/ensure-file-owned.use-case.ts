import { Injectable } from '@nestjs/common';
import type { FileOwner } from '../../domain/entities/stored-file.entity';
import { FileNotFound } from '../../domain/errors/file-not-found.error';
import { FileRepository } from '../../domain/ports/file.repository';

export type EnsureFileOwnedInput = {
  owner: FileOwner;
  fileId: string;
};

/**
 * Comprueba que el archivo exista y sea de la entidad, confirmado o no, sin tocar nada. Lo usa el subsistema dueño
 * para decidir con un 404 antes que con otro rechazo (por ejemplo, la solicitud cerrada).
 */
@Injectable()
export class EnsureFileOwned {
  constructor(private readonly files: FileRepository) {}

  async execute(input: EnsureFileOwnedInput): Promise<void> {
    const file = await this.files.findById(input.fileId);
    if (!file || !file.belongsTo(input.owner)) {
      throw new FileNotFound();
    }
  }
}

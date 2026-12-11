import { Injectable } from '@nestjs/common';
import type { FileOwner } from '../../domain/entities/stored-file.entity';
import { FileRepository } from '../../domain/ports/file.repository';
import { FileStoragePort } from '../../domain/ports/file-storage.port';
import { FileViewMapper, OwnedFileView } from './file-view';

export type ListConfirmedFilesInput = {
  entityType: FileOwner['entityType'];
  entityIds: number[];
};

/** Los archivos que se muestran: solo los de subida confirmada, con una URL nueva de la miniatura. */
@Injectable()
export class ListConfirmedFiles {
  constructor(
    private readonly files: FileRepository,
    private readonly storage: FileStoragePort,
  ) {}

  async execute(input: ListConfirmedFilesInput): Promise<OwnedFileView[]> {
    const files = await this.files.findConfirmed(input.entityType, input.entityIds);
    return await Promise.all(files.map((file) => FileViewMapper.withThumbnail(file, this.storage)));
  }
}

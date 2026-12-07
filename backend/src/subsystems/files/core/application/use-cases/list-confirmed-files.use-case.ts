import { Injectable } from '@nestjs/common';
import type { FileOwner } from '../../domain/entities/stored-file.entity';
import { FileRepository } from '../../domain/ports/file.repository';
import { FileView, FileViewMapper } from './file-view';

export type ListConfirmedFilesInput = {
  entityType: FileOwner['entityType'];
  entityIds: number[];
};

/** Los archivos que se muestran: solo los de subida confirmada. */
@Injectable()
export class ListConfirmedFiles {
  constructor(private readonly files: FileRepository) {}

  async execute(input: ListConfirmedFilesInput): Promise<FileView[]> {
    const files = await this.files.findConfirmed(input.entityType, input.entityIds);
    return files.map((file) => FileViewMapper.from(file));
  }
}

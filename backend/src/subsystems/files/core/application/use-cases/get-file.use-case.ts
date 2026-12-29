import { Injectable } from '@nestjs/common';
import type { FileViewer } from '../../domain/value-objects/file-viewer.vo';
import { FileStoragePort } from '../../domain/ports/file-storage.port';
import { FileViewMapper, type OwnedFileView } from './file-view';
import { VisibleFileFinder } from './visible-file-finder';

export type GetFileInput = { fileId: string; viewer: FileViewer };

/** `GET /files/{fileId}`: el recurso archivo, con una URL nueva de la miniatura si la vista previa está lista. */
@Injectable()
export class GetFile {
  constructor(
    private readonly finder: VisibleFileFinder,
    private readonly storage: FileStoragePort,
  ) {}

  async execute(input: GetFileInput): Promise<OwnedFileView> {
    const file = await this.finder.find(input.fileId, input.viewer);
    return await FileViewMapper.withThumbnail(file, this.storage);
  }
}

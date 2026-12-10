import { Injectable } from '@nestjs/common';
import { FileRepository } from '../../domain/ports/file.repository';
import { FileStoragePort } from '../../domain/ports/file-storage.port';
import { FileView, FileViewMapper } from './file-view';

export type { FileView } from './file-view';
export { THUMBNAIL_TTL_SECONDS } from './file-view';

@Injectable()
export class GetFileViews {
  constructor(
    private readonly fileRepository: FileRepository,
    private readonly storage: FileStoragePort,
  ) {}

  /** Devuelve los archivos pedidos, en ese orden, con una URL de miniatura nueva. Los inexistentes se omiten. */
  async execute(fileIds: string[]): Promise<FileView[]> {
    const found = await this.fileRepository.findByIds(fileIds);

    const views: FileView[] = [];
    for (const id of fileIds) {
      const file = found.find((candidate) => candidate.getId() === id);
      if (!file) {
        continue;
      }
      // El ítem muestra el recurso archivo tal cual: sin la entidad dueña.
      const { entityId: _entityId, ...view } = await FileViewMapper.withThumbnail(file, this.storage);
      views.push(view);
    }
    return views;
  }
}

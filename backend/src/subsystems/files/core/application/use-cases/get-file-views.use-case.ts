import { Injectable } from '@nestjs/common';
import { FileRepository } from '../../domain/ports/file.repository';
import { FileStoragePort } from '../../domain/ports/file-storage.port';
import type { DocumentKind, FileCategory, PreviewStatus } from '../../domain/entities/stored-file.entity';

/** El archivo tal como lo muestra la API (contrato, "El recurso archivo"). */
export type FileView = {
  id: string;
  type: DocumentKind;
  category: FileCategory;
  fileName: string;
  extension: string;
  sizeBytes: number;
  status: PreviewStatus;
  thumbnailUrl: string | null;
  hasPrintable: boolean;
  partId: number | null;
};

/** Vigencia de la URL firmada de la miniatura: 1 hora (D-84). */
export const THUMBNAIL_TTL_SECONDS = 3600;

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
      const thumbnailKey = file.readyThumbnailKey();
      views.push({
        id: file.getId(),
        type: file.getDocumentType(),
        category: file.category(),
        fileName: file.getOriginalName(),
        extension: file.getExtension(),
        sizeBytes: file.getSizeBytes(),
        status: file.getPreviewStatus(),
        thumbnailUrl: thumbnailKey ? await this.storage.signedReadUrl(thumbnailKey, THUMBNAIL_TTL_SECONDS) : null,
        hasPrintable: file.hasPrintable(),
        partId: file.getPartId(),
      });
    }
    return views;
  }
}

import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import type { FileCategory, FilePreviewFormat } from '../../domain/entities/stored-file.entity';
import { PreviewNotAvailable } from '../../domain/errors/preview-not-available.error';
import { FileStoragePort } from '../../domain/ports/file-storage.port';
import type { FileViewer } from '../../domain/value-objects/file-viewer.vo';
import { PREVIEW_URL_TTL_SECONDS } from './file-view';
import { VisibleFileFinder } from './visible-file-finder';

export type GetFilePreviewInput = { fileId: string; viewer: FileViewer };

export type FilePreviewDelivery = {
  fileId: string;
  category: FileCategory;
  previewFormat: FilePreviewFormat;
  url: string;
  expiresAt: Date;
};

/** `GET /files/{fileId}/preview`: la URL firmada de la vista web, que vence en 1 hora. */
@Injectable()
export class GetFilePreview {
  constructor(
    private readonly finder: VisibleFileFinder,
    private readonly storage: FileStoragePort,
    private readonly clock: ClockPort,
  ) {}

  async execute(input: GetFilePreviewInput): Promise<FilePreviewDelivery> {
    const file = await this.finder.find(input.fileId, input.viewer);
    const preview = file.previewDelivery();

    const url = await this.storage.signedReadUrl(preview.key, PREVIEW_URL_TTL_SECONDS);
    if (url === null) {
      // Sin almacenamiento configurado no hay con qué abrir la vista.
      throw new PreviewNotAvailable();
    }
    return {
      fileId: file.getId(),
      category: preview.category,
      previewFormat: preview.format,
      url,
      expiresAt: new Date(this.clock.now().getTime() + PREVIEW_URL_TTL_SECONDS * 1000),
    };
  }
}

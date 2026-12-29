import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import { FileDownloadLog } from '../../domain/ports/file-download-log.port';
import { FileStoragePort } from '../../domain/ports/file-storage.port';
import type { FileViewer } from '../../domain/value-objects/file-viewer.vo';
import { DOWNLOAD_URL_TTL_SECONDS } from './file-view';
import { VisibleFileFinder } from './visible-file-finder';

export type DownloadFileInput = { fileId: string; viewer: FileViewer; userId: number };

export type FileDownloadDelivery = { fileId: string; url: string; expiresAt: Date; fileName: string };

/**
 * `GET /files/{fileId}/download`: la URL firmada del original, con su nombre, que vence en 5 minutos. Está
 * disponible en cualquier estado de la vista previa. Cada descarga concedida queda en la auditoría (D-89); la que se
 * rechaza no deja nada.
 */
@Injectable()
export class DownloadFile {
  constructor(
    private readonly finder: VisibleFileFinder,
    private readonly storage: FileStoragePort,
    private readonly log: FileDownloadLog,
    private readonly clock: ClockPort,
  ) {}

  async execute(input: DownloadFileInput): Promise<FileDownloadDelivery> {
    const file = await this.finder.find(input.fileId, input.viewer);
    const now = this.clock.now();

    const url = await this.storage.signedDownloadUrl(file.getKey(), DOWNLOAD_URL_TTL_SECONDS, file.getOriginalName());
    await this.log.record({ fileId: file.getId(), userId: input.userId, downloadedAt: now });

    return {
      fileId: file.getId(),
      url,
      expiresAt: new Date(now.getTime() + DOWNLOAD_URL_TTL_SECONDS * 1000),
      fileName: file.getOriginalName(),
    };
  }
}

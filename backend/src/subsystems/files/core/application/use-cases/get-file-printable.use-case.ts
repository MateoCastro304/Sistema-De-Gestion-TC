import { Injectable } from '@nestjs/common';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import { PrintableNotAvailable } from '../../domain/errors/printable-not-available.error';
import { FileStoragePort } from '../../domain/ports/file-storage.port';
import type { FileViewer } from '../../domain/value-objects/file-viewer.vo';
import { PREVIEW_URL_TTL_SECONDS } from './file-view';
import { VisibleFileFinder } from './visible-file-finder';

export type GetFilePrintableInput = { fileId: string; viewer: FileViewer };

export type FilePrintableDelivery = { fileId: string; url: string; expiresAt: Date };

/** `GET /files/{fileId}/printable`: la URL firmada del PDF imprimible de un modelo 3D, que vence en 1 hora. */
@Injectable()
export class GetFilePrintable {
  constructor(
    private readonly finder: VisibleFileFinder,
    private readonly storage: FileStoragePort,
    private readonly clock: ClockPort,
  ) {}

  async execute(input: GetFilePrintableInput): Promise<FilePrintableDelivery> {
    const file = await this.finder.find(input.fileId, input.viewer);
    const printableKey = file.printableDelivery();

    const url = await this.storage.signedReadUrl(printableKey, PREVIEW_URL_TTL_SECONDS);
    if (url === null) {
      throw new PrintableNotAvailable();
    }
    return {
      fileId: file.getId(),
      url,
      expiresAt: new Date(this.clock.now().getTime() + PREVIEW_URL_TTL_SECONDS * 1000),
    };
  }
}

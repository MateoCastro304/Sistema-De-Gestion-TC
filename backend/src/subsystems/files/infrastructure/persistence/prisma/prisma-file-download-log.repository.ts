import { Injectable } from '@nestjs/common';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { FileDownloadEntry, FileDownloadLog } from '../../../core/domain/ports/file-download-log.port';

/** La auditoría de descargas (D-89) sobre `file_download`. Solo inserta. */
@Injectable()
export class PrismaFileDownloadLog extends FileDownloadLog {
  constructor(private readonly clients: PrismaClientProvider) {
    super();
  }

  async record(entry: FileDownloadEntry): Promise<void> {
    await this.clients.current().fileDownload.create({
      data: { fileId: entry.fileId, userId: entry.userId, downloadedAt: entry.downloadedAt },
    });
  }
}

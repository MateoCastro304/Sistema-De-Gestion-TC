import { Injectable } from '@nestjs/common';
import { DiscardGeneratedFile } from '../../../files/core/application/use-cases/discard-generated-file.use-case';
import { RegisterGeneratedFile } from '../../../files/core/application/use-cases/register-generated-file.use-case';
import { ReserveGeneratedFile } from '../../../files/core/application/use-cases/reserve-generated-file.use-case';
import { SignGeneratedFileUrl } from '../../../files/core/application/use-cases/sign-generated-file-url.use-case';
import { NewReportFile, ReportFiles, ReportUploadSlot } from '../../core/domain/ports/report-files.port';

/** El informe es un archivo de `files` de tipo `QUOTE_DOCUMENT` que le pertenece a la cotización (D-128). */
@Injectable()
export class FilesReportFilesAdapter extends ReportFiles {
  constructor(
    private readonly reserveGeneratedFile: ReserveGeneratedFile,
    private readonly registerGeneratedFile: RegisterGeneratedFile,
    private readonly signGeneratedFileUrl: SignGeneratedFileUrl,
    private readonly discardGeneratedFile: DiscardGeneratedFile,
  ) {
    super();
  }

  /** La clave la decide `files`: no depende de la cotización. */
  reserve(): Promise<ReportUploadSlot> {
    return this.reserveGeneratedFile.execute();
  }

  register(file: NewReportFile): Promise<string> {
    const { quotationId, ...data } = file;
    return this.registerGeneratedFile.execute({
      ...data,
      owner: { entityType: 'QUOTE', entityId: quotationId },
      documentType: 'QUOTE_DOCUMENT',
      extension: 'pdf',
      mimeType: 'application/pdf',
    });
  }

  readUrl(storageKey: string, ttlSeconds: number): Promise<string> {
    return this.signGeneratedFileUrl.execute(storageKey, ttlSeconds);
  }

  discard(storageKey: string): Promise<void> {
    return this.discardGeneratedFile.execute(storageKey);
  }
}

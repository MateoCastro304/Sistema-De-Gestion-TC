import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import converterConfig from '../../../config/converter.config';
import storageConfig from '../../../config/storage.config';
import { ClockPort } from '../../../shared/clock/clock.port';
import { SystemClock } from '../../../shared/clock/system-clock';
import { EnsureFileOwned } from '../core/application/use-cases/ensure-file-owned.use-case';
import { DownloadFile } from '../core/application/use-cases/download-file.use-case';
import { GetFilePreview } from '../core/application/use-cases/get-file-preview.use-case';
import { GetFilePrintable } from '../core/application/use-cases/get-file-printable.use-case';
import { GetFile } from '../core/application/use-cases/get-file.use-case';
import { GetFileViews } from '../core/application/use-cases/get-file-views.use-case';
import { LinkFilesToPart } from '../core/application/use-cases/link-files-to-part.use-case';
import { ConfirmFileUpload } from '../core/application/use-cases/confirm-file-upload.use-case';
import { ListConfirmedFiles } from '../core/application/use-cases/list-confirmed-files.use-case';
import { ProcessPendingPreviews } from '../core/application/use-cases/process-pending-previews.use-case';
import { PurgeUnconfirmedFiles } from '../core/application/use-cases/purge-unconfirmed-files.use-case';
import { HoldFile } from '../core/application/use-cases/hold-file.use-case';
import { PurgeUnusedFiles } from '../core/application/use-cases/purge-unused-files.use-case';
import { RegisterFileUpload } from '../core/application/use-cases/register-file-upload.use-case';
import { DiscardGeneratedFile } from '../core/application/use-cases/discard-generated-file.use-case';
import { RegisterGeneratedFile } from '../core/application/use-cases/register-generated-file.use-case';
import { ReserveGeneratedFile } from '../core/application/use-cases/reserve-generated-file.use-case';
import { SignGeneratedFileUrl } from '../core/application/use-cases/sign-generated-file-url.use-case';
import { VisibleFileFinder } from '../core/application/use-cases/visible-file-finder';
import { FileDownloadLog } from '../core/domain/ports/file-download-log.port';
import { FileStoragePort } from '../core/domain/ports/file-storage.port';
import { PreviewGeneratorPort } from '../core/domain/ports/preview-generator.port';
import { FileRepository } from '../core/domain/ports/file.repository';
import { FileStorageFactory } from './external/file-storage.factory';
import type { StorageSettings } from './external/s3-client.factory';
import { PreviewGeneratorFactory } from './external/preview-generator.factory';
import { FilesController } from './http/files.controller';
import { PrismaFileDownloadLog } from './persistence/prisma/prisma-file-download-log.repository';
import { PrismaFileRepository } from './persistence/prisma/prisma-file.repository';
import { ProcessPendingPreviewsScheduler } from './scheduler/process-pending-previews.scheduler';
import { PurgeUnconfirmedFilesScheduler } from './scheduler/purge-unconfirmed-files.scheduler';

/**
 * Archivos y su almacenamiento (ADR-015). No expone un alta propia: el subsistema
 * dueño de la entidad la valida y después usa estos casos de uso. Ofrece subir,
 * confirmar y listar los archivos de una entidad, y a los ítems de cotización,
 * asociarlos a una pieza y describirlos, y guarda los que genera el sistema (el informe de cotización). Sirve la lectura de un archivo por HTTP
 * (`GET /files/**`, contrato §3.15) y procesa la cola de vistas previas (ADR-017).
 */
@Module({
  imports: [ConfigModule.forFeature(storageConfig), ConfigModule.forFeature(converterConfig)],
  controllers: [FilesController],
  providers: [
    RegisterFileUpload,
    ConfirmFileUpload,
    ListConfirmedFiles,
    PurgeUnconfirmedFiles,
    PurgeUnconfirmedFilesScheduler,
    PurgeUnusedFiles,
    HoldFile,
    ProcessPendingPreviews,
    ProcessPendingPreviewsScheduler,
    VisibleFileFinder,
    GetFile,
    GetFilePreview,
    GetFilePrintable,
    DownloadFile,
    EnsureFileOwned,
    { provide: FileDownloadLog, useClass: PrismaFileDownloadLog },
    GetFileViews,
    LinkFilesToPart,
    ReserveGeneratedFile,
    RegisterGeneratedFile,
    SignGeneratedFileUrl,
    DiscardGeneratedFile,
    { provide: FileRepository, useClass: PrismaFileRepository },
    {
      provide: ClockPort,
      useFactory: (config: ConfigService) => new SystemClock(config.get<string>('APP_TIMEZONE') || undefined),
      inject: [ConfigService],
    },
    {
      provide: FileStoragePort,
      useFactory: (settings: StorageSettings, config: ConfigService, clock: ClockPort) =>
        FileStorageFactory.create(settings, config.get<string>('NODE_ENV'), clock, new Logger(FileStorageFactory.name)),
      inject: [storageConfig.KEY, ConfigService, ClockPort],
    },
    {
      provide: PreviewGeneratorPort,
      useFactory: (settings: { url?: string; timeoutMs: number }, config: ConfigService, storage: FileStoragePort) =>
        PreviewGeneratorFactory.create(
          settings,
          config.get<string>('NODE_ENV'),
          storage,
          fetch,
          new Logger(PreviewGeneratorFactory.name),
        ),
      inject: [converterConfig.KEY, ConfigService, FileStoragePort],
    },
  ],
  exports: [
    RegisterFileUpload,
    ConfirmFileUpload,
    EnsureFileOwned,
    ListConfirmedFiles,
    GetFileViews,
    LinkFilesToPart,
    ReserveGeneratedFile,
    RegisterGeneratedFile,
    SignGeneratedFileUrl,
    DiscardGeneratedFile,
    PurgeUnusedFiles,
    HoldFile,
  ],
})
export class FilesModule {}

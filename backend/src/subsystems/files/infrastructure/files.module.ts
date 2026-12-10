import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import storageConfig from '../../../config/storage.config';
import { ClockPort } from '../../../shared/clock/clock.port';
import { SystemClock } from '../../../shared/clock/system-clock';
import { ConfirmFileUpload } from '../core/application/use-cases/confirm-file-upload.use-case';
import { ListConfirmedFiles } from '../core/application/use-cases/list-confirmed-files.use-case';
import { PurgeUnconfirmedFiles } from '../core/application/use-cases/purge-unconfirmed-files.use-case';
import { RegisterFileUpload } from '../core/application/use-cases/register-file-upload.use-case';
import { FileStoragePort } from '../core/domain/ports/file-storage.port';
import { FileRepository } from '../core/domain/ports/file.repository';
import { FileStorageFactory } from './external/file-storage.factory';
import type { StorageSettings } from './external/s3-client.factory';
import { PrismaFileRepository } from './persistence/prisma/prisma-file.repository';
import { PurgeUnconfirmedFilesScheduler } from './scheduler/purge-unconfirmed-files.scheduler';

/**
 * Archivos y su almacenamiento (ADR-015). No expone un alta propia: el subsistema
 * dueño de la entidad la valida y después usa estos casos de uso.
 */
@Module({
  imports: [ConfigModule.forFeature(storageConfig)],
  providers: [
    RegisterFileUpload,
    ConfirmFileUpload,
    ListConfirmedFiles,
    PurgeUnconfirmedFiles,
    PurgeUnconfirmedFilesScheduler,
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
  ],
  exports: [RegisterFileUpload, ConfirmFileUpload, ListConfirmedFiles],
})
export class FilesModule {}

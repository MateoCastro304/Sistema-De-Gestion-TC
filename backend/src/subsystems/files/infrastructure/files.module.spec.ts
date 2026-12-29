import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CronExpression, ScheduleModule, SchedulerRegistry } from '@nestjs/schedule';
import { Test } from '@nestjs/testing';
import { PrismaClientProvider } from '../../../shared/infrastructure/prisma/prisma-client.provider';
import { ConfirmFileUpload } from '../core/application/use-cases/confirm-file-upload.use-case';
import { GetFileViews } from '../core/application/use-cases/get-file-views.use-case';
import { LinkFilesToPart } from '../core/application/use-cases/link-files-to-part.use-case';
import { DownloadFile } from '../core/application/use-cases/download-file.use-case';
import { GetFile } from '../core/application/use-cases/get-file.use-case';
import { GetFilePreview } from '../core/application/use-cases/get-file-preview.use-case';
import { GetFilePrintable } from '../core/application/use-cases/get-file-printable.use-case';
import { ProcessPendingPreviews } from '../core/application/use-cases/process-pending-previews.use-case';
import { ListConfirmedFiles } from '../core/application/use-cases/list-confirmed-files.use-case';
import { RegisterFileUpload } from '../core/application/use-cases/register-file-upload.use-case';
import { DiscardGeneratedFile } from '../core/application/use-cases/discard-generated-file.use-case';
import { RegisterGeneratedFile } from '../core/application/use-cases/register-generated-file.use-case';
import { ReserveGeneratedFile } from '../core/application/use-cases/reserve-generated-file.use-case';
import { SignGeneratedFileUrl } from '../core/application/use-cases/sign-generated-file-url.use-case';
import { FileStoragePort } from '../core/domain/ports/file-storage.port';
import { PreviewGeneratorPort } from '../core/domain/ports/preview-generator.port';
import { UnconfiguredFileStorageAdapter } from './external/unconfigured-file-storage.adapter';
import { UnconfiguredPreviewGeneratorAdapter } from './external/unconfigured-preview-generator.adapter';
import { FilesModule } from './files.module';

/** En lugar de `PrismaModule`: componer el módulo no necesita una base. */
@Global()
@Module({ providers: [{ provide: PrismaClientProvider, useValue: {} }], exports: [PrismaClientProvider] })
class NoDatabaseModule {}

describe('FilesModule', () => {
  const driver = process.env.STORAGE_DRIVER;
  // El compose de desarrollo define el conversor, y estos casos prueban el módulo sin él.
  const converterUrl = process.env.FILE_CONVERTER_URL;

  beforeEach(() => {
    delete process.env.STORAGE_DRIVER;
    delete process.env.FILE_CONVERTER_URL;
  });
  afterAll(() => {
    if (driver !== undefined) process.env.STORAGE_DRIVER = driver;
    if (converterUrl !== undefined) process.env.FILE_CONVERTER_URL = converterUrl;
  });

  it('arma sus casos de uso y, sin STORAGE_DRIVER, el almacenamiento sin configurar', async () => {
    const module = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }), NoDatabaseModule, FilesModule],
    }).compile();

    expect(module.get(FileStoragePort)).toBeInstanceOf(UnconfiguredFileStorageAdapter);
    expect(module.get(RegisterFileUpload)).toBeDefined();
    expect(module.get(ConfirmFileUpload)).toBeDefined();
    expect(module.get(ListConfirmedFiles)).toBeDefined();
    expect(module.get(GetFileViews)).toBeDefined();
    expect(module.get(LinkFilesToPart)).toBeDefined();
    expect(module.get(ProcessPendingPreviews)).toBeDefined();
    expect(module.get(GetFile)).toBeDefined();
    expect(module.get(GetFilePreview)).toBeDefined();
    expect(module.get(GetFilePrintable)).toBeDefined();
    expect(module.get(DownloadFile)).toBeDefined();
    expect(module.get(ReserveGeneratedFile)).toBeDefined();
    expect(module.get(RegisterGeneratedFile)).toBeDefined();
    expect(module.get(SignGeneratedFileUrl)).toBeDefined();
    expect(module.get(DiscardGeneratedFile)).toBeDefined();
    await module.close();
  });

  it('deja programada cada hora la limpieza de subidas sin confirmar', async () => {
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        ScheduleModule.forRoot(),
        NoDatabaseModule,
        FilesModule,
      ],
    }).compile();
    await module.init();

    const job = module.get(SchedulerRegistry).getCronJob('purge-unconfirmed-files');

    expect(job.cronTime.source).toBe(CronExpression.EVERY_HOUR);
    await module.close();
  });

  it('deja programada cada 5 segundos la cola de vistas previas y, sin conversor, la deja esperando', async () => {
    const module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        ScheduleModule.forRoot(),
        NoDatabaseModule,
        FilesModule,
      ],
    }).compile();
    await module.init();

    const job = module.get(SchedulerRegistry).getCronJob('process-pending-previews');

    expect(job.cronTime.source).toBe(CronExpression.EVERY_5_SECONDS);
    expect(module.get(PreviewGeneratorPort)).toBeInstanceOf(UnconfiguredPreviewGeneratorAdapter);
    await module.close();
  });
});

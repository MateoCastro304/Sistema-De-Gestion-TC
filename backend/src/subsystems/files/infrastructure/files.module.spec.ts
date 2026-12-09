import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { PrismaClientProvider } from '../../../shared/infrastructure/prisma/prisma-client.provider';
import { ConfirmFileUpload } from '../core/application/use-cases/confirm-file-upload.use-case';
import { ListConfirmedFiles } from '../core/application/use-cases/list-confirmed-files.use-case';
import { RegisterFileUpload } from '../core/application/use-cases/register-file-upload.use-case';
import { FileStoragePort } from '../core/domain/ports/file-storage.port';
import { UnconfiguredFileStorageAdapter } from './external/unconfigured-file-storage.adapter';
import { FilesModule } from './files.module';

/** En lugar de `PrismaModule`: componer el módulo no necesita una base. */
@Global()
@Module({ providers: [{ provide: PrismaClientProvider, useValue: {} }], exports: [PrismaClientProvider] })
class NoDatabaseModule {}

describe('FilesModule', () => {
  const driver = process.env.STORAGE_DRIVER;

  beforeEach(() => delete process.env.STORAGE_DRIVER);
  afterAll(() => {
    if (driver !== undefined) process.env.STORAGE_DRIVER = driver;
  });

  it('arma sus casos de uso y, sin STORAGE_DRIVER, el almacenamiento sin configurar', async () => {
    const module = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }), NoDatabaseModule, FilesModule],
    }).compile();

    expect(module.get(FileStoragePort)).toBeInstanceOf(UnconfiguredFileStorageAdapter);
    expect(module.get(RegisterFileUpload)).toBeDefined();
    expect(module.get(ConfirmFileUpload)).toBeDefined();
    expect(module.get(ListConfirmedFiles)).toBeDefined();
    await module.close();
  });
});

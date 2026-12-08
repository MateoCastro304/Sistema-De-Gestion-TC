import { Module } from '@nestjs/common';
import { ConfigModule, ConfigType } from '@nestjs/config';
import storageConfig from '../../../config/storage.config';
import { FileRepository } from '../core/domain/ports/file.repository';
import { FileStoragePort } from '../core/domain/ports/file-storage.port';
import { GetFileViews } from '../core/application/use-cases/get-file-views.use-case';
import { LinkFilesToPart } from '../core/application/use-cases/link-files-to-part.use-case';
import { S3FileStorage } from './external/s3-file-storage.adapter';
import { PrismaFileRepository } from './persistence/prisma/prisma-file.repository';

/**
 * Archivos de las solicitudes de cotización. Por ahora solo ofrece lo que necesitan los ítems: asociar archivos a
 * una pieza y describirlos. Subir y confirmar archivos es otra HU.
 */
@Module({
  imports: [ConfigModule.forFeature(storageConfig)],
  providers: [
    GetFileViews,
    LinkFilesToPart,
    { provide: FileRepository, useClass: PrismaFileRepository },
    {
      provide: FileStoragePort,
      // Con STORAGE_DRIVER=s3 la validación del entorno exige bucket y región.
      useFactory: (config: ConfigType<typeof storageConfig>) =>
        new S3FileStorage({
          region: config.s3Region ?? '',
          bucket: config.s3Bucket ?? '',
          publicEndpoint: config.s3PublicEndpoint,
          forcePathStyle: config.s3ForcePathStyle,
          credentials:
            config.s3AccessKeyId && config.s3SecretAccessKey
              ? { accessKeyId: config.s3AccessKeyId, secretAccessKey: config.s3SecretAccessKey }
              : undefined,
        }),
      inject: [storageConfig.KEY],
    },
  ],
  exports: [GetFileViews, LinkFilesToPart],
})
export class FilesModule {}

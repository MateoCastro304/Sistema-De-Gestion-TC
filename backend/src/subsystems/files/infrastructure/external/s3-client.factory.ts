import { S3Client, S3ClientConfig } from '@aws-sdk/client-s3';
import type { ConfigType } from '@nestjs/config';
import type storageConfig from '../../../../config/storage.config';

export type StorageSettings = ConfigType<typeof storageConfig>;

/**
 * Los dos clientes de S3. Se separan porque el backend y el navegador no ven el
 * almacenamiento en la misma dirección, y la firma de una URL incluye el host.
 */
export class S3ClientFactory {
  private static readonly CONNECTION_TIMEOUT_MS = 3_000;
  private static readonly REQUEST_TIMEOUT_MS = 10_000;

  /** El que usa el backend para consultar, copiar y borrar. */
  static forBackend(settings: StorageSettings): S3Client {
    return new S3Client(S3ClientFactory.options(settings, settings.s3Endpoint));
  }

  /** El que firma las URL que abre el navegador. No hace pedidos. */
  static forSigning(settings: StorageSettings): S3Client {
    return new S3Client(S3ClientFactory.options(settings, settings.s3PublicEndpoint));
  }

  private static options(settings: StorageSettings, endpoint: string | undefined): S3ClientConfig {
    const { s3AccessKeyId: accessKeyId, s3SecretAccessKey: secretAccessKey } = settings;
    return {
      region: settings.s3Region,
      endpoint,
      forcePathStyle: settings.s3ForcePathStyle,
      // Sin claves, el SDK usa las del IAM Role de la máquina.
      credentials: accessKeyId && secretAccessKey ? { accessKeyId, secretAccessKey } : undefined,
      // Por defecto el SDK firma una suma de verificación que el navegador no puede cumplir.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      responseChecksumValidation: 'WHEN_REQUIRED',
      requestHandler: {
        connectionTimeout: S3ClientFactory.CONNECTION_TIMEOUT_MS,
        requestTimeout: S3ClientFactory.REQUEST_TIMEOUT_MS,
        // Sin esto, pasado el tiempo solo se escribe una advertencia.
        throwOnRequestTimeout: true,
      },
    };
  }
}

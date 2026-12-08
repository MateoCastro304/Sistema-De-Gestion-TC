import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { FileStoragePort } from '../../core/domain/ports/file-storage.port';

export type S3FileStorageOptions = {
  region: string;
  bucket: string;
  /** Endpoint que va en las URLs firmadas: lo usa el navegador, no el backend. Sin él, el de AWS. */
  publicEndpoint?: string;
  forcePathStyle: boolean;
  /** Sin credenciales, el SDK busca el IAM Role de la máquina. */
  credentials?: { accessKeyId: string; secretAccessKey: string };
};

/**
 * Firma las lecturas de S3 (o SeaweedFS en desarrollo). Firmar es un cálculo local: no hace pedidos de red.
 */
export class S3FileStorage implements FileStoragePort {
  private readonly client: S3Client;

  constructor(private readonly options: S3FileStorageOptions) {
    this.client = new S3Client({
      region: options.region,
      endpoint: options.publicEndpoint,
      forcePathStyle: options.forcePathStyle,
      credentials: options.credentials,
    });
  }

  async signedReadUrl(key: string, ttlSeconds: number): Promise<string> {
    return await getSignedUrl(this.client, new GetObjectCommand({ Bucket: this.options.bucket, Key: key }), {
      expiresIn: ttlSeconds,
    });
  }
}

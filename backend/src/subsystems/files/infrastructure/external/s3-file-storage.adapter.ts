import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { ClockPort } from '../../../../shared/clock/clock.port';
import { FileStoragePort, KeptObject, UploadTicket } from '../../core/domain/ports/file-storage.port';

export type S3Buckets = {
  /** Donde sube el navegador; su contenido expira solo. */
  uploads: string;
  /** Los archivos confirmados. */
  files: string;
};

/** El almacenamiento sobre S3 (o un servicio compatible). */
export class S3FileStorageAdapter extends FileStoragePort {
  constructor(
    private readonly client: S3Client,
    private readonly signer: S3Client,
    private readonly buckets: S3Buckets,
    private readonly clock: ClockPort,
  ) {
    super();
  }

  bucketName(): string {
    return this.buckets.uploads;
  }

  keptBucketName(): string {
    return this.buckets.files;
  }

  async createUploadUrl(key: string, contentType: string, expiresInSeconds: number): Promise<UploadTicket> {
    const now = this.clock.now();
    const command = new PutObjectCommand({ Bucket: this.buckets.uploads, Key: key, ContentType: contentType });
    const url = await getSignedUrl(this.signer, command, {
      expiresIn: expiresInSeconds,
      signingDate: now,
      // El tipo queda firmado: la subida tiene que mandar el mismo.
      signableHeaders: new Set(['content-type']),
    });

    return {
      url,
      headers: { 'Content-Type': contentType },
      expiresAt: new Date(now.getTime() + expiresInSeconds * 1000),
    };
  }

  statObject(key: string): Promise<{ sizeBytes: number } | null> {
    return this.head(this.buckets.uploads, key);
  }

  async keepObject(uploadKey: string, keptKey: string): Promise<KeptObject> {
    // La copia la hace el almacenamiento: el contenido no pasa por el backend.
    await this.client.send(
      new CopyObjectCommand({
        Bucket: this.buckets.files,
        Key: keptKey,
        CopySource: encodeURI(`${this.buckets.uploads}/${uploadKey}`),
      }),
    );

    const copy = await this.head(this.buckets.files, keptKey);
    if (!copy) {
      throw new Error(`La copia definitiva de ${keptKey} no aparece en el almacenamiento`);
    }
    return { bucket: this.buckets.files, sizeBytes: copy.sizeBytes };
  }

  async deleteUpload(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.buckets.uploads, Key: key }));
  }

  async deleteKept(key: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand({ Bucket: this.buckets.files, Key: key }));
  }

  /** Firmar es un cálculo local: no hace pedidos de red. La URL la abre el navegador. */
  async signedReadUrl(key: string, ttlSeconds: number): Promise<string> {
    return await getSignedUrl(this.signer, new GetObjectCommand({ Bucket: this.buckets.files, Key: key }), {
      expiresIn: ttlSeconds,
      signingDate: this.clock.now(),
    });
  }

  /** El navegador descarga con el nombre original: `Content-Disposition` queda firmado en la URL. */
  async signedDownloadUrl(key: string, ttlSeconds: number, fileName: string): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.buckets.files,
      Key: key,
      ResponseContentDisposition: S3FileStorageAdapter.attachment(fileName),
    });
    return await getSignedUrl(this.signer, command, { expiresIn: ttlSeconds, signingDate: this.clock.now() });
  }

  /** Firmada con la dirección interna (`client`): el conversor lee sin salir de la red de servicios. */
  async signedInternalReadUrl(key: string, ttlSeconds: number): Promise<string> {
    return await getSignedUrl(this.client, new GetObjectCommand({ Bucket: this.buckets.files, Key: key }), {
      expiresIn: ttlSeconds,
      signingDate: this.clock.now(),
    });
  }

  /** Firmada con la dirección interna: el conversor escribe el derivado en el lugar definitivo. */
  async signedInternalWriteUrl(key: string, ttlSeconds: number): Promise<string> {
    return await getSignedUrl(this.client, new PutObjectCommand({ Bucket: this.buckets.files, Key: key }), {
      expiresIn: ttlSeconds,
      signingDate: this.clock.now(),
    });
  }

  /** `attachment` con el nombre en ASCII de respaldo y el original codificado (RFC 6266 / 5987). */
  private static attachment(fileName: string): string {
    const ascii = fileName.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
    return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
  }

  /** `null` solo si el objeto no está: cualquier otra falla se propaga. */
  private async head(bucket: string, key: string): Promise<{ sizeBytes: number } | null> {
    try {
      const { ContentLength } = await this.client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
      if (ContentLength === undefined) {
        throw new Error(`El almacenamiento no informó el tamaño de ${key}`);
      }
      return { sizeBytes: ContentLength };
    } catch (error) {
      if (error instanceof S3ServiceException && error.$metadata.httpStatusCode === 404) {
        return null;
      }
      throw error;
    }
  }
}

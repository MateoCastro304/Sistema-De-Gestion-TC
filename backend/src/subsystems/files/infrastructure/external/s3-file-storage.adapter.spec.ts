import {
  CopyObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  NotFound,
  S3ServiceException,
} from '@aws-sdk/client-s3';
import { AdjustableClock } from '../../core/application/use-cases/test-support/files-fakes';
import { S3ClientFactory, StorageSettings } from './s3-client.factory';
import { S3FileStorageAdapter } from './s3-file-storage.adapter';

const SETTINGS: StorageSettings = {
  driver: 's3',
  s3Region: 'us-east-1',
  s3Endpoint: 'http://storage-internal:8333',
  s3PublicEndpoint: 'http://storage-public:8333',
  s3ForcePathStyle: true,
  s3Bucket: 'files',
  s3BucketUploads: 'uploads',
  s3AccessKeyId: 'testaccesskey',
  s3SecretAccessKey: 'testsecretkey',
};
const KEY = 'files/abc/original';
const KEPT_KEY = 'files/abc/intento/original';

const missing = () => new NotFound({ message: 'no está', $metadata: { httpStatusCode: 404 } });
const forbidden = () =>
  new S3ServiceException({ name: 'AccessDenied', $fault: 'client', $metadata: { httpStatusCode: 403 } });

describe('S3FileStorageAdapter', () => {
  let send: jest.Mock<Promise<object>, [{ input: object }]>;
  let storage: S3FileStorageAdapter;

  /** Cada pedido enviado, con su tipo y sus datos. */
  const sent = () => send.mock.calls.map(([command]) => [command.constructor, command.input]);

  beforeEach(() => {
    const client = S3ClientFactory.forBackend(SETTINGS);
    send = jest.fn<Promise<object>, [{ input: object }]>().mockResolvedValue({});
    client.send = send;
    storage = new S3FileStorageAdapter(
      client,
      S3ClientFactory.forSigning(SETTINGS),
      { uploads: 'uploads', files: 'files' },
      new AdjustableClock(),
    );
  });

  it('firma una subida a subidas, con la dirección pública y sin suma de verificación', async () => {
    const ticket = await storage.createUploadUrl(KEY, 'application/pdf', 1800);
    const url = new URL(ticket.url);

    expect(url.host).toBe('storage-public:8333');
    expect(url.pathname).toBe(`/uploads/${KEY}`);
    expect(url.searchParams.get('X-Amz-Expires')).toBe('1800');
    expect(url.searchParams.get('X-Amz-Date')).toBe('20261120T120000Z');
    expect(url.searchParams.get('X-Amz-SignedHeaders')).toBe('content-type;host');
    expect(ticket.url.toLowerCase()).not.toContain('checksum');
    expect(ticket.url).not.toContain('testsecretkey');
    expect(ticket.headers).toEqual({ 'Content-Type': 'application/pdf' });
    expect(ticket.expiresAt).toEqual(new Date('2026-11-20T12:30:00.000Z'));
    expect(send).not.toHaveBeenCalled();
  });

  it('informa el tamaño de lo subido', async () => {
    send.mockResolvedValue({ ContentLength: 100 });

    await expect(storage.statObject(KEY)).resolves.toEqual({ sizeBytes: 100 });
    expect(sent()).toEqual([[HeadObjectCommand, { Bucket: 'uploads', Key: KEY }]]);
  });

  it('devuelve null si el objeto no está', async () => {
    send.mockRejectedValue(missing());

    await expect(storage.statObject(KEY)).resolves.toBeNull();
  });

  it('no confunde otra falla con un objeto que falta', async () => {
    send.mockRejectedValue(forbidden());

    await expect(storage.statObject(KEY)).rejects.toMatchObject({ name: 'AccessDenied' });
  });

  it('copia de subidas a la clave definitiva pedida e informa el tamaño de la copia', async () => {
    send.mockResolvedValueOnce({}).mockResolvedValueOnce({ ContentLength: 100 });

    await expect(storage.keepObject(KEY, KEPT_KEY)).resolves.toEqual({ bucket: 'files', sizeBytes: 100 });
    expect(sent()).toEqual([
      [CopyObjectCommand, { Bucket: 'files', Key: KEPT_KEY, CopySource: `uploads/${KEY}` }],
      [HeadObjectCommand, { Bucket: 'files', Key: KEPT_KEY }],
    ]);
  });

  it('falla si la copia no aparece', async () => {
    send.mockResolvedValueOnce({}).mockRejectedValueOnce(missing());

    await expect(storage.keepObject(KEY, KEPT_KEY)).rejects.toThrow('no aparece');
  });

  it('borra lo subido solo en subidas', async () => {
    await storage.deleteUpload(KEY);

    expect(sent()).toEqual([[DeleteObjectCommand, { Bucket: 'uploads', Key: KEY }]]);
  });

  it('borra una copia solo en el definitivo', async () => {
    await storage.deleteKept(KEPT_KEY);

    expect(sent()).toEqual([[DeleteObjectCommand, { Bucket: 'files', Key: KEPT_KEY }]]);
  });

  it('propaga la falla de un borrado', async () => {
    send.mockRejectedValue(forbidden());

    await expect(storage.deleteUpload(KEY)).rejects.toMatchObject({ name: 'AccessDenied' });
    await expect(storage.deleteKept(KEPT_KEY)).rejects.toMatchObject({ name: 'AccessDenied' });
  });
  // Lectura firmada, para las miniaturas (HU-14.1).
  it('firma la lectura del lugar definitivo con la dirección pública y la vigencia pedida', async () => {
    const url = new URL(await storage.signedReadUrl('files/abc/thumbnail.png', 3600));

    expect(url.origin).toBe('http://storage-public:8333');
    expect(url.pathname).toBe('/files/files/abc/thumbnail.png');
    expect(url.searchParams.get('X-Amz-Expires')).toBe('3600');
    expect(url.searchParams.get('X-Amz-Credential')).toContain('testaccesskey/');
    expect(url.searchParams.get('X-Amz-Signature')).toMatch(/^[0-9a-f]{64}$/);
    expect(send).not.toHaveBeenCalled();
  });

  // Descarga del original y URL internas del conversor (DTC-245).
  it('firma la descarga con el nombre original como adjunto y la vigencia pedida', async () => {
    const url = new URL(await storage.signedDownloadUrl(KEY, 300, 'Eje transmisión "A".pdf'));

    expect(url.origin).toBe('http://storage-public:8333');
    expect(url.pathname).toBe(`/files/${KEY}`);
    expect(url.searchParams.get('X-Amz-Expires')).toBe('300');
    expect(url.searchParams.get('response-content-disposition')).toBe(
      'attachment; filename="Eje transmisi_n _A_.pdf"; filename*=UTF-8\'\'Eje%20transmisi%C3%B3n%20%22A%22.pdf',
    );
    expect(send).not.toHaveBeenCalled();
  });

  it.each([
    ['lectura', 'signedInternalReadUrl'],
    ['escritura', 'signedInternalWriteUrl'],
  ] as const)('firma la %s para el conversor con la dirección interna', async (_operacion, method) => {
    const url = new URL(await storage[method]('derivatives/abc/thumbnail.png', 600));

    expect(url.origin).toBe('http://storage-internal:8333');
    expect(url.pathname).toBe('/files/derivatives/abc/thumbnail.png');
    expect(url.searchParams.get('X-Amz-Expires')).toBe('600');
    expect(send).not.toHaveBeenCalled();
  });

  it('usa el dominio del bucket de AWS cuando no hay endpoint propio', async () => {
    const aws: StorageSettings = {
      ...SETTINGS,
      s3Endpoint: undefined,
      s3PublicEndpoint: undefined,
      s3ForcePathStyle: false,
    };
    const onAws = new S3FileStorageAdapter(
      S3ClientFactory.forBackend(aws),
      S3ClientFactory.forSigning(aws),
      { uploads: 'uploads', files: 'torneria-archivos' },
      new AdjustableClock(),
    );

    const url = new URL(await onAws.signedReadUrl('files/abc/thumbnail.png', 3600));

    expect(url.host).toBe('torneria-archivos.s3.us-east-1.amazonaws.com');
  });
});

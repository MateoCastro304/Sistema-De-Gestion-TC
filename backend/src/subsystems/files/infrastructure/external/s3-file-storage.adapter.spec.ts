import { S3FileStorage } from './s3-file-storage.adapter';

const credentials = { accessKeyId: 'AKIATESTKEY', secretAccessKey: 'secret-de-prueba' };

describe('S3FileStorage', () => {
  it('firma la lectura con el endpoint público, el bucket y la vigencia pedida', async () => {
    const storage = new S3FileStorage({
      region: 'us-east-1',
      bucket: 'torneria-archivos',
      publicEndpoint: 'http://localhost:8333',
      forcePathStyle: true,
      credentials,
    });

    const url = new URL(await storage.signedReadUrl('files/abc/thumbnail.png', 3600));

    expect(url.origin).toBe('http://localhost:8333');
    expect(url.pathname).toBe('/torneria-archivos/files/abc/thumbnail.png');
    expect(url.searchParams.get('X-Amz-Expires')).toBe('3600');
    expect(url.searchParams.get('X-Amz-Credential')).toContain('AKIATESTKEY/');
    expect(url.searchParams.get('X-Amz-Signature')).toMatch(/^[0-9a-f]{64}$/);
  });

  it('usa el dominio del bucket de AWS cuando no hay endpoint propio', async () => {
    const storage = new S3FileStorage({
      region: 'us-east-1',
      bucket: 'torneria-archivos',
      forcePathStyle: false,
      credentials,
    });

    const url = new URL(await storage.signedReadUrl('files/abc/thumbnail.png', 3600));

    expect(url.host).toBe('torneria-archivos.s3.us-east-1.amazonaws.com');
  });
});

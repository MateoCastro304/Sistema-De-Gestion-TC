import { InMemoryFileStorage } from '../persistence/in-memory/in-memory-file-storage';
import { PreviewGenerationFailed } from '../../core/domain/errors/preview-generation-failed.error';
import { PreviewGeneratorUnavailable } from '../../core/domain/errors/preview-generator-unavailable.error';
import { PreviewRequest } from '../../core/domain/ports/preview-generator.port';
import { HttpPreviewGeneratorAdapter } from './http-preview-generator.adapter';

const REQUEST: PreviewRequest = {
  fileId: 'abc',
  extension: 'step',
  originalKey: 'files/abc/uno/original',
  thumbnailKey: 'derivatives/abc/thumbnail.png',
  previewKey: 'derivatives/abc/preview.glb',
};

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('HttpPreviewGeneratorAdapter', () => {
  let storage: InMemoryFileStorage;
  let fetchFn: jest.Mock<Promise<Response>, [string, RequestInit]>;
  let adapter: HttpPreviewGeneratorAdapter;

  beforeEach(() => {
    storage = new InMemoryFileStorage();
    fetchFn = jest.fn();
    adapter = new HttpPreviewGeneratorAdapter(
      storage,
      { url: 'http://file-converter:8090/', timeoutMs: 120_000 },
      fetchFn,
    );
  });

  it('informa que está configurado', () => {
    expect(adapter.isConfigured()).toBe(true);
  });

  it('llama a POST /convert con el original y las tres URL de escritura firmadas por 15 minutos', async () => {
    fetchFn.mockResolvedValue(json(200, { previewFormat: 'GLB', thumbnail: true, printable: true }));

    await adapter.generate(REQUEST);

    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('http://file-converter:8090/convert');
    expect(init.method).toBe('POST');
    expect(typeof init.body).toBe('string');
    expect(JSON.parse(init.body as string)).toEqual({
      fileId: 'abc',
      extension: 'step',
      originalUrl: 'http://storage.internal/files/abc/uno/original?ttl=900&op=read',
      thumbnailUploadUrl: 'http://storage.internal/derivatives/abc/thumbnail.png?ttl=900&op=write',
      previewUploadUrl: 'http://storage.internal/derivatives/abc/preview.glb?ttl=900&op=write',
      printableUploadUrl: 'http://storage.internal/derivatives/abc/printable.pdf?ttl=900&op=write',
    });
  });

  it.each([
    [
      { previewFormat: 'GLB', thumbnail: true, printable: true },
      'derivatives/abc/thumbnail.png',
      'derivatives/abc/printable.pdf',
    ],
    [{ previewFormat: 'GLB', thumbnail: true, printable: false }, 'derivatives/abc/thumbnail.png', null],
    [{ previewFormat: 'GLB', thumbnail: false, printable: false }, null, null],
  ])(
    'devuelve solo los derivados que el conversor dice haber escrito: %j',
    async (body, thumbnailKey, printableKey) => {
      fetchFn.mockResolvedValue(json(200, body));

      await expect(adapter.generate(REQUEST)).resolves.toEqual({
        previewFormat: 'GLB',
        thumbnailKey,
        previewKey: 'derivatives/abc/preview.glb',
        printableKey,
      });
    },
  );

  it('un 422 es una falla definitiva con el motivo del conversor', async () => {
    fetchFn.mockResolvedValue(json(422, { message: 'Archivo corrupto' }));

    await expect(adapter.generate(REQUEST)).rejects.toThrow(new PreviewGenerationFailed('Archivo corrupto'));
  });

  it('un 422 sin motivo usa uno genérico', async () => {
    fetchFn.mockResolvedValue(new Response('no es json', { status: 422 }));

    await expect(adapter.generate(REQUEST)).rejects.toBeInstanceOf(PreviewGenerationFailed);
  });

  it.each([500, 502, 503, 400, 404])('un %i es una falla de infraestructura', async (status) => {
    fetchFn.mockResolvedValue(json(status, {}));

    await expect(adapter.generate(REQUEST)).rejects.toBeInstanceOf(PreviewGeneratorUnavailable);
  });

  it('sin conexión es una falla de infraestructura', async () => {
    fetchFn.mockRejectedValue(new TypeError('fetch failed'));

    await expect(adapter.generate(REQUEST)).rejects.toThrow(/No se pudo llamar al conversor: fetch failed/);
  });

  it('un tiempo agotado es una falla de infraestructura', async () => {
    fetchFn.mockRejectedValue(new DOMException('timeout', 'TimeoutError'));

    await expect(adapter.generate(REQUEST)).rejects.toThrow(
      new PreviewGeneratorUnavailable('El conversor no respondió en 120000 ms.'),
    );
  });

  it.each([
    ['no es JSON', new Response('hola', { status: 200 })],
    ['trae un formato desconocido', json(200, { previewFormat: 'SVG', thumbnail: true, printable: false })],
    ['no dice si hay miniatura', json(200, { previewFormat: 'PDF', printable: false })],
  ])('una respuesta 200 que %s es una falla de infraestructura', async (_caso, response) => {
    fetchFn.mockResolvedValue(response);

    await expect(adapter.generate(REQUEST)).rejects.toBeInstanceOf(PreviewGeneratorUnavailable);
  });

  it('si no se pueden firmar las URL no llama al conversor', async () => {
    storage.failing.add('signedInternalReadUrl');

    await expect(adapter.generate(REQUEST)).rejects.toThrow('Falló el almacenamiento');

    expect(fetchFn).not.toHaveBeenCalled();
  });
});

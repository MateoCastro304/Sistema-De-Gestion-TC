import { PreviewGeneratorNotConfigured } from '../../core/domain/errors/preview-generator-not-configured.error';
import { UnconfiguredPreviewGeneratorAdapter } from './unconfigured-preview-generator.adapter';

describe('UnconfiguredPreviewGeneratorAdapter', () => {
  it('avisa que no hay conversor, para que el intento no se gaste', async () => {
    await expect(new UnconfiguredPreviewGeneratorAdapter().generate()).rejects.toBeInstanceOf(
      PreviewGeneratorNotConfigured,
    );
  });
});

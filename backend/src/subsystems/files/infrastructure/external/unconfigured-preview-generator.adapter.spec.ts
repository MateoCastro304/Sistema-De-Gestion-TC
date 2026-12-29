import { PreviewGeneratorNotConfigured } from '../../core/domain/errors/preview-generator-not-configured.error';
import { UnconfiguredPreviewGeneratorAdapter } from './unconfigured-preview-generator.adapter';

describe('UnconfiguredPreviewGeneratorAdapter', () => {
  it('informa que no está configurado', () => {
    expect(new UnconfiguredPreviewGeneratorAdapter().isConfigured()).toBe(false);
  });

  it('si igual se lo llama, avisa que no hay conversor', async () => {
    await expect(new UnconfiguredPreviewGeneratorAdapter().generate()).rejects.toBeInstanceOf(
      PreviewGeneratorNotConfigured,
    );
  });
});

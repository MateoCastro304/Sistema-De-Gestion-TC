import { Injectable, Logger } from '@nestjs/common';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import type { StoredFile } from '../../domain/entities/stored-file.entity';
import { PreviewGenerationFailed } from '../../domain/errors/preview-generation-failed.error';
import { PreviewGeneratorNotConfigured } from '../../domain/errors/preview-generator-not-configured.error';
import { FileRepository } from '../../domain/ports/file.repository';
import { PreviewGeneratorPort } from '../../domain/ports/preview-generator.port';

/**
 * Procesa la cola de vistas previas (ADR-017): toma de a un archivo confirmado con la vista en `PROCESSING`, le pide
 * al conversor sus derivados y guarda el resultado. Lo corre el scheduler cada pocos segundos y, de inmediato, quien
 * confirma una subida.
 *
 * Una sola ejecución a la vez por proceso: la que llega con otra en curso sale sin hacer nada, así hay una sola
 * conversión en marcha. Entre procesos (réplicas) la exclusión la da la base al tomar el archivo. El conversor se
 * llama sin transacción abierta.
 */
@Injectable()
export class ProcessPendingPreviews {
  private readonly logger = new Logger(ProcessPendingPreviews.name);
  private running = false;

  constructor(
    private readonly files: FileRepository,
    private readonly generator: PreviewGeneratorPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(): Promise<void> {
    if (this.running) {
      return;
    }
    this.running = true;
    try {
      let file = await this.files.claimNextPendingPreview(this.clock.now());
      while (file) {
        if (!(await this.process(file))) {
          return;
        }
        file = await this.files.claimNextPendingPreview(this.clock.now());
      }
    } finally {
      this.running = false;
    }
  }

  /** `false` si no se puede seguir con los demás (no hay conversor). */
  private async process(file: StoredFile): Promise<boolean> {
    if (!file.hasConverter()) {
      // Se guarda y se descarga, pero no tiene vista previa: no se llama al conversor.
      file.markWithoutConverter(this.clock.now());
      this.logger.warn(
        `El archivo ${file.getId()} (.${file.getExtension()}) no tiene conversor: queda sin vista previa.`,
      );
      await this.files.saveProcessing(file);
      return true;
    }

    try {
      const result = await this.generator.generate({
        fileId: file.getId(),
        extension: file.getExtension(),
        originalKey: file.getKey(),
        ...file.previewTargets(),
      });
      file.completePreview(this.clock.now(), result);
    } catch (error) {
      if (error instanceof PreviewGeneratorNotConfigured) {
        file.abandonPreviewAttempt();
        await this.files.saveProcessing(file);
        return false;
      }
      const definitive = error instanceof PreviewGenerationFailed;
      const reason = error instanceof Error ? error.message : String(error);
      this.logger.warn(
        `Falló la vista previa de ${file.getId()} (${definitive ? 'definitiva' : 'reintentable'}): ${reason}`,
      );
      file.failPreviewAttempt(this.clock.now(), reason, definitive ? 'DEFINITIVE' : 'INFRASTRUCTURE');
    }

    await this.files.saveProcessing(file);
    return true;
  }
}

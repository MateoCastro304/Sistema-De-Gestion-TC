import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ProcessPendingPreviews } from '../../core/application/use-cases/process-pending-previews.use-case';

/**
 * Dispara cada 5 segundos el procesamiento de la cola de vistas previas (ADR-017): la que no alcanzó a correr al
 * confirmar la subida, la que espera su reintento y la de un bloqueo vencido.
 */
@Injectable()
export class ProcessPendingPreviewsScheduler {
  private readonly logger = new Logger(ProcessPendingPreviewsScheduler.name);

  constructor(private readonly processPendingPreviews: ProcessPendingPreviews) {}

  /** `waitForCompletion`: no empieza una corrida mientras la anterior sigue. */
  @Cron(CronExpression.EVERY_5_SECONDS, { name: 'process-pending-previews', waitForCompletion: true })
  async run(): Promise<void> {
    try {
      await this.processPendingPreviews.execute();
    } catch (error) {
      // Sin esto, una base caída dejaría un rechazo sin manejar y cortaría las corridas siguientes.
      this.logger.error(`No se pudo procesar la cola de vistas previas: ${String(error)}`);
    }
  }
}

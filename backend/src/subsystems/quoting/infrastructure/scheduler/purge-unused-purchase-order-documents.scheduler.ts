import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PurgeUnusedPurchaseOrderDocuments } from '../../core/application/use-cases/quote/purge-unused-purchase-order-documents.use-case';

/**
 * Dispara cada hora la limpieza de documentos de orden de compra sin usar: se eliminan entre las 24 y las 25 horas de
 * confirmados. Depende solo del tiempo transcurrido, así que no lleva zona horaria (ADR-025, punto 5).
 */
@Injectable()
export class PurgeUnusedPurchaseOrderDocumentsScheduler {
  private readonly logger = new Logger(PurgeUnusedPurchaseOrderDocumentsScheduler.name);

  constructor(private readonly purgeUnusedDocuments: PurgeUnusedPurchaseOrderDocuments) {}

  /** `waitForCompletion`: no empieza una corrida mientras la anterior sigue. */
  @Cron(CronExpression.EVERY_HOUR, { name: 'purge-unused-purchase-order-documents', waitForCompletion: true })
  async run(): Promise<void> {
    try {
      const { purged, failed } = await this.purgeUnusedDocuments.execute();
      if (purged > 0 || failed > 0) {
        this.logger.log(
          `Limpieza de documentos de orden de compra sin usar: ${purged} eliminados, ${failed} con error`,
        );
      }
    } catch (error) {
      // Sin esto, una base caída dejaría un rechazo sin manejar.
      this.logger.error(`No se pudo correr la limpieza de documentos de orden de compra sin usar: ${String(error)}`);
    }
  }
}

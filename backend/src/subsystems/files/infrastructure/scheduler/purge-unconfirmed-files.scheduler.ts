import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PurgeUnconfirmedFiles } from '../../core/application/use-cases/purge-unconfirmed-files.use-case';

/**
 * Dispara cada hora la limpieza de subidas sin confirmar: un archivo se elimina
 * entre las 24 y las 25 horas de creado.
 */
@Injectable()
export class PurgeUnconfirmedFilesScheduler {
  private readonly logger = new Logger(PurgeUnconfirmedFilesScheduler.name);

  constructor(private readonly purgeUnconfirmedFiles: PurgeUnconfirmedFiles) {}

  /** `waitForCompletion`: no empieza una corrida mientras la anterior sigue. */
  @Cron(CronExpression.EVERY_HOUR, { name: 'purge-unconfirmed-files', waitForCompletion: true })
  async run(): Promise<void> {
    try {
      const { purged, failed } = await this.purgeUnconfirmedFiles.execute();
      if (purged > 0 || failed > 0) {
        this.logger.log(`Limpieza de subidas sin confirmar: ${purged} eliminadas, ${failed} con error`);
      }
    } catch (error) {
      // Sin esto, una base caída dejaría un rechazo sin manejar.
      this.logger.error(`No se pudo correr la limpieza de subidas sin confirmar: ${String(error)}`);
    }
  }
}

import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { DEFAULT_TIME_ZONE } from '../../../../shared/clock/system-clock';
import { ExpireOverdueQuotations } from '../../core/application/use-cases/quote/expire-overdue-quotations.use-case';

/** Todos los días a las 00:05 en la zona del negocio: "la fecha del día" es la del día que empieza (D-117). */
export const EXPIRE_OVERDUE_QUOTATIONS_CRON = '5 0 * * *';

/**
 * La zona del negocio para el disparo (ADR-025, punto 5). El decorador se evalúa al cargar la clase, antes de que
 * exista `ConfigService`: se lee de `process.env`, que en cada entorno carga el `env_file` de Docker Compose al
 * arrancar el proceso, con el mismo valor por defecto que `SystemClock`. Una zona inválida igual frena el arranque:
 * `SystemClock` la valida al construirse.
 */
const BUSINESS_TIME_ZONE = process.env.APP_TIMEZONE || DEFAULT_TIME_ZONE;

/**
 * Dispara una vez por día el vencimiento de ofertas (CU-22). Solo invoca el caso de uso y registra el resultado: la
 * fecha del día la decide el caso de uso con el reloj.
 */
@Injectable()
export class ExpireOverdueQuotationsScheduler {
  private readonly logger = new Logger(ExpireOverdueQuotationsScheduler.name);

  constructor(private readonly expireOverdueQuotations: ExpireOverdueQuotations) {}

  /** `waitForCompletion`: no empieza una corrida mientras la anterior sigue. */
  @Cron(EXPIRE_OVERDUE_QUOTATIONS_CRON, {
    name: 'expire-overdue-quotations',
    waitForCompletion: true,
    timeZone: BUSINESS_TIME_ZONE,
  })
  async run(): Promise<void> {
    try {
      const { expired, failed } = await this.expireOverdueQuotations.execute();
      if (expired > 0 || failed > 0) {
        this.logger.log(`Vencimiento de ofertas: ${expired} vencidas, ${failed} con error`);
      }
    } catch (error) {
      // Sin esto, una base caída dejaría un rechazo sin manejar.
      this.logger.error(`No se pudo correr el vencimiento de ofertas: ${String(error)}`);
    }
  }
}

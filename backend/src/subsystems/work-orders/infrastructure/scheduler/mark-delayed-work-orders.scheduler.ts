import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { BUSINESS_TIME_ZONE } from '../../../../shared/clock/system-clock';
import { MarkDelayedWorkOrders } from '../../core/application/use-cases/mark-delayed-work-orders.use-case';

/** Todos los días a las 00:05 en la zona del negocio: "la fecha del día" es la del día que empieza (D-117). */
export const MARK_DELAYED_WORK_ORDERS_CRON = '5 0 * * *';

/**
 * Dispara una vez por día el control de plazos de entrega (CU-29). Solo invoca el caso de uso y registra el resultado:
 * la fecha del día la decide el caso de uso con el reloj.
 */
@Injectable()
export class MarkDelayedWorkOrdersScheduler {
  private readonly logger = new Logger(MarkDelayedWorkOrdersScheduler.name);

  constructor(private readonly markDelayedWorkOrders: MarkDelayedWorkOrders) {}

  /** `waitForCompletion`: no empieza una corrida mientras la anterior sigue. */
  @Cron(MARK_DELAYED_WORK_ORDERS_CRON, {
    name: 'mark-delayed-work-orders',
    waitForCompletion: true,
    timeZone: BUSINESS_TIME_ZONE,
  })
  async run(): Promise<void> {
    try {
      const { marked, failed } = await this.markDelayedWorkOrders.execute();
      if (marked > 0 || failed > 0) {
        this.logger.log(`Control de plazos de entrega: ${marked} marcadas como demoradas, ${failed} con error`);
      }
    } catch (error) {
      // Sin esto, una base caída dejaría un rechazo sin manejar.
      this.logger.error(`No se pudo correr el control de plazos de entrega: ${String(error)}`);
    }
  }
}

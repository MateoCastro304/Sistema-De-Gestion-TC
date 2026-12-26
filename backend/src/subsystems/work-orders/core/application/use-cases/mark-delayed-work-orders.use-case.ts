import { Injectable, Logger } from '@nestjs/common';
import { ClockPort } from '../../../../../shared/clock/clock.port';
import { TransactionManagerPort } from '../../../../../shared/transaction/transaction-manager.port';
import { WorkOrderRepository } from '../../domain/ports/work-order.repository';

export type MarkDelayedWorkOrdersResult = {
  marked: number;
  failed: number;
};

/**
 * Caso de uso: el control diario de plazos de entrega (CU-29, RN38, ADR-025). Marca como demoradas las órdenes en un
 * estado abierto cuya entrega pactada es anterior al día, sin cambiar su estado ni escribir en su historial. Lo
 * dispara el sistema, sin usuario.
 *
 * - Idempotente: la marca es una escritura condicional; una orden ya marcada conserva su fecha.
 * - Se pone al día solo: busca todo lo pendiente, no solo lo que venció ayer.
 * - Aísla cada orden en su propia transacción: si una falla, queda como estaba, se registra en el log (RNF13) y se
 *   reintenta en la corrida siguiente.
 */
@Injectable()
export class MarkDelayedWorkOrders {
  private readonly logger = new Logger(MarkDelayedWorkOrders.name);

  constructor(
    private readonly orders: WorkOrderRepository,
    private readonly transactions: TransactionManagerPort,
    private readonly clock: ClockPort,
  ) {}

  async execute(): Promise<MarkDelayedWorkOrdersResult> {
    const today = this.clock.today();
    const result: MarkDelayedWorkOrdersResult = { marked: 0, failed: 0 };

    for (const workOrderId of await this.orders.findIdsToMarkDelayed(today)) {
      try {
        if (await this.transactions.runInTransaction(() => this.mark(workOrderId, today))) result.marked += 1;
      } catch (error) {
        result.failed += 1;
        this.logger.error(`No se pudo marcar como demorada la orden de trabajo ${workOrderId}: ${String(error)}`);
      }
    }
    return result;
  }

  /** Marca una orden. `false` si ya no había que marcarla. */
  private async mark(workOrderId: number, today: string): Promise<boolean> {
    const order = await this.orders.findById(workOrderId);
    if (!order?.markDelayed(today, this.clock.now())) {
      return false;
    }
    return this.orders.saveDelayMark(order);
  }
}

import { MarkDelayedWorkOrders } from '../../src/subsystems/work-orders/core/application/use-cases/mark-delayed-work-orders.use-case';
import type { WorkOrderStatusCode } from '../../src/subsystems/work-orders/core/domain/value-objects/work-order-status.vo';
import type { DemoApplication } from './demo-application';
import type { DemoClock } from './demo-clock';

/** Cada cambio y hace cuántos días ocurrió, en el orden de la máquina de estados (06-maquinas-de-estado, §3). */
type Step = [to: WorkOrderStatusCode, daysAgo: number];

type Progress = {
  /** La solicitud de la demo y la posición de la orden entre las suyas, desde 0. */
  reference: string;
  position?: number;
  steps: Step[];
  cancellationReason?: string;
};

const ordered = (daysAgo: number): Step => ['MATERIAL_ORDERED', daysAgo];
const received = (daysAgo: number): Step => ['PENDING_CONSTRUCTION', daysAgo];
const started = (daysAgo: number): Step => ['IN_CONSTRUCTION', daysAgo];
const finished = (daysAgo: number): Step => ['FINISHED', daysAgo];
const delivered = (daysAgo: number): Step => ['DELIVERED', daysAgo];
const invoiced = (daysAgo: number): Step => ['INVOICED', daysAgo];
const cancelled = (daysAgo: number): Step => ['CANCELLED', daysAgo];

/** Las órdenes que no figuran quedan como nacieron: pendientes de compra de material. */
const PROGRESS: Progress[] = [
  { reference: 'DEMO-01', steps: [ordered(190), received(186), started(184), finished(180), delivered(176), invoiced(170)] },
  { reference: 'DEMO-02', steps: [ordered(178), received(170), started(165), finished(155), delivered(152), invoiced(145)] },
  { reference: 'DEMO-03', steps: [ordered(142), received(138), started(136), finished(132), delivered(130), invoiced(125)] },
  { reference: 'DEMO-04', steps: [ordered(146), received(135), started(130), finished(118), delivered(115)] },
  { reference: 'DEMO-07', steps: [ordered(105), received(102), started(101), finished(98), delivered(95)] },
  { reference: 'DEMO-08', steps: [ordered(100), received(85), started(70), finished(60)] },
  {
    reference: 'DEMO-09',
    steps: [ordered(94), received(90), cancelled(85)],
    cancellationReason: 'El cliente reemplazó la picadora y anuló la reparación',
  },
  { reference: 'DEMO-10', steps: [ordered(86), received(82), started(80), finished(76), delivered(73), invoiced(70)] },
  { reference: 'DEMO-11', position: 0, steps: [ordered(78), received(70), started(40)] },
  { reference: 'DEMO-11', position: 1, steps: [ordered(78), received(72), started(71), finished(69)] },
  { reference: 'DEMO-13', steps: [ordered(50), received(20)] },
  { reference: 'DEMO-14', steps: [ordered(45)] },
  { reference: 'DEMO-15', steps: [ordered(33), received(28), started(25)] },
  { reference: 'DEMO-30', position: 0, steps: [ordered(6)] },
  { reference: 'DEMO-30', position: 1, steps: [ordered(7), received(5), started(2)] },
];

/**
 * Lleva las órdenes de trabajo de la demo a sus distintos estados. La aplicación todavía solo las crea (no hay casos
 * de uso para CU-24 a CU-32), así que el estado y su historial se escriben directo. La marca de demorada sí la pone el
 * control de la aplicación, corrido en cada fecha como lo haría el diario.
 */
export class DemoWorkOrders {
  constructor(
    private readonly app: DemoApplication,
    private readonly clock: DemoClock,
  ) {}

  /** Devuelve cuántas órdenes avanzó. Una que ya tiene cambios además del alta no se toca. */
  async load(): Promise<number> {
    const events: { workOrderId: number; step: Step; reason: string | null }[] = [];
    let advanced = 0;
    for (const progress of PROGRESS) {
      const workOrderId = await this.untouched(progress);
      if (workOrderId === null) continue;
      advanced++;
      for (const step of progress.steps) {
        const reason = step[0] === 'CANCELLED' ? progress.cancellationReason! : null;
        events.push({ workOrderId, step, reason });
      }
    }

    // De lo más antiguo a lo más nuevo: cada control de demora ve las órdenes como estaban ese día.
    events.sort((a, b) => b.step[1] - a.step[1]);
    const checks = await this.delayCheckDays();
    for (const { workOrderId, step, reason } of events) {
      const [to, daysAgo] = step;
      await this.checkDelays(checks, daysAgo);
      await this.change(workOrderId, to, this.clock.travelTo(daysAgo, 14), reason);
    }
    await this.checkDelays(checks, 0);
    return advanced;
  }

  /** Hace cuántos días fue el siguiente a cada entrega pactada ya pasada, de la más antigua a la más nueva. */
  private async delayCheckDays(): Promise<number[]> {
    const orders = await this.app.database.workOrder.findMany({ select: { agreedDeliveryDate: true } });
    const days = orders.map((order) => this.clock.daysSince(order.agreedDeliveryDate.toISOString().slice(0, 10)) - 1);
    return [...new Set(days.filter((daysAgo) => daysAgo >= 0))].sort((a, b) => b - a);
  }

  /** Corre el control diario de las fechas que quedan hasta `daysAgo` inclusive, y las saca de `checks`. */
  private async checkDelays(checks: number[], daysAgo: number): Promise<void> {
    while (checks.length > 0 && checks[0] >= daysAgo) {
      this.clock.travelTo(checks.shift()!, 1);
      await this.app.get(MarkDelayedWorkOrders).execute();
    }
  }

  private async untouched({ reference, position = 0 }: Progress): Promise<number | null> {
    const orders = await this.app.database.workOrder.findMany({
      where: { quoteItem: { quote: { quoteRequest: { customerReference: reference } } } },
      include: { statusChanges: true },
      orderBy: { quoteItemId: 'asc' },
    });
    const order = orders[position];
    return order && order.statusChanges.length === 1 ? order.id : null;
  }

  private async change(workOrderId: number, to: WorkOrderStatusCode, at: Date, reason: string | null): Promise<void> {
    const { database } = this.app;
    const { statusId: fromStatusId } = await database.workOrder.findUniqueOrThrow({ where: { id: workOrderId } });
    const { id: toStatusId } = await database.status.findUniqueOrThrow({
      where: { scope_name: { scope: 'WORK_ORDER', name: to } },
    });
    // Cancela, entrega y factura Recepción; el resto lo registra el Jefe de Taller.
    const actor = ['CANCELLED', 'DELIVERED', 'INVOICED'].includes(to) ? 'recepcion' : 'taller';
    await database.workOrder.update({ where: { id: workOrderId }, data: { statusId: toStatusId } });
    await database.workOrderStatusChange.create({
      data: {
        workOrderId,
        fromStatusId,
        toStatusId,
        changedByUserId: await this.app.userId(actor),
        reason,
        changedAt: at,
      },
    });
  }
}

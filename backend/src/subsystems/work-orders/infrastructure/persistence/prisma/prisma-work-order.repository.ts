import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../../generated/prisma/client';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { WorkOrder } from '../../../core/domain/entities/work-order.entity';
import {
  WorkOrderFilter,
  WorkOrderRepository,
  WorkOrderSortDirection,
} from '../../../core/domain/ports/work-order.repository';
import { WorkOrderStatusChange } from '../../../core/domain/value-objects/work-order-status-change.vo';
import { WorkOrderStatus, WorkOrderStatusCode } from '../../../core/domain/value-objects/work-order-status.vo';
import {
  STATUS_CHANGE_INCLUDE,
  WORK_ORDER_INCLUDE,
  WORK_ORDER_STATUS_SCOPE,
  WorkOrderPrismaMapper,
} from './work-order-prisma.mapper';

/**
 * Guarda y lee las órdenes de trabajo y su historial. El listado y los contadores filtran por el alcance de los estados en
 * la consulta; el detalle y el historial lo comprueban en el mapper, que falla si el dato no corresponde.
 */
@Injectable()
export class PrismaWorkOrderRepository implements WorkOrderRepository {
  /** Límites de una columna `integer` de PostgreSQL, como la de `work_order.id`. */
  private static readonly MIN_ID = -2_147_483_648;
  private static readonly MAX_ID = 2_147_483_647;

  constructor(private readonly clients: PrismaClientProvider) {}

  // Tiene que correr dentro de la transacción del caso de uso: la orden y su primer cambio de estado se guardan juntos.
  async add(order: WorkOrder): Promise<WorkOrder> {
    const client = this.clients.current();
    const initial = order.initialChange();
    const status = await client.status.findUniqueOrThrow({
      where: { scope_name: { scope: WORK_ORDER_STATUS_SCOPE, name: initial.getTo() } },
      select: { id: true },
    });

    const row = await client.workOrder.create({ data: WorkOrderPrismaMapper.toCreateData(order, status.id) });
    await client.workOrderStatusChange.create({
      data: {
        workOrderId: row.id,
        fromStatusId: null,
        toStatusId: status.id,
        changedByUserId: initial.getUserId(),
        changedAt: initial.getAt(),
      },
    });
    return order.withId(row.id);
  }

  async findByQuoteItemIds(quoteItemIds: number[]): Promise<WorkOrder[]> {
    const rows = await this.clients.current().workOrder.findMany({
      where: { quoteItemId: { in: quoteItemIds } },
      include: WORK_ORDER_INCLUDE,
      orderBy: { id: 'asc' },
    });
    return rows.map((row) => WorkOrderPrismaMapper.toDomain(row));
  }

  async search(
    filter: WorkOrderFilter,
    order: WorkOrderSortDirection,
    page: { page: number; limit: number },
  ): Promise<{ orders: WorkOrder[]; total: number }> {
    const client = this.clients.current();
    const from = PrismaWorkOrderRepository.fromWhere(filter);
    // El sentido sale de dos textos fijos: el valor recibido nunca entra en el SQL.
    const direction = order === 'asc' ? Prisma.sql`ASC` : Prisma.sql`DESC`;
    const [[{ total }], pageRows] = await Promise.all([
      client.$queryRaw<{ total: bigint }[]>`SELECT count(*) AS total ${from}`,
      // A igual alta, por número de OT, que es el `id` (BD4-08).
      client.$queryRaw<{ id: number }[]>`
        SELECT w."id" ${from}
        ORDER BY w."created_at" ${direction}, w."id" ${direction}
        LIMIT ${page.limit} OFFSET ${(page.page - 1) * page.limit}`,
    ]);

    // La página ya viene resuelta; acá solo se leen sus órdenes (como mucho, `limit`), en el mismo orden.
    const rows = await client.workOrder.findMany({
      where: { id: { in: pageRows.map((row) => row.id) } },
      include: WORK_ORDER_INCLUDE,
      orderBy: [{ createdAt: order }, { id: order }],
    });

    return { orders: rows.map((row) => WorkOrderPrismaMapper.toDomain(row)), total: Number(total) };
  }

  async countByStatus(): Promise<Map<WorkOrderStatusCode, number>> {
    const statuses = await this.clients.current().status.findMany({
      where: { scope: WORK_ORDER_STATUS_SCOPE },
      select: { name: true, _count: { select: { workOrders: true } } },
    });
    // Un estado con un nombre desconocido no corresponde a ningún indicador.
    const counts = new Map<WorkOrderStatusCode, number>();
    for (const { name, _count } of statuses) {
      if (WorkOrderPrismaMapper.isStatusCode(name)) counts.set(name, _count.workOrders);
    }
    return counts;
  }

  async findById(id: number): Promise<WorkOrder | null> {
    // Un entero que no entra en la columna no puede ser de ninguna orden: consultarlo haría fallar a Prisma.
    if (id < PrismaWorkOrderRepository.MIN_ID || id > PrismaWorkOrderRepository.MAX_ID) {
      return null;
    }
    const row = await this.clients.current().workOrder.findUnique({ where: { id }, include: WORK_ORDER_INCLUDE });
    return row ? WorkOrderPrismaMapper.toDomain(row) : null;
  }

  async findIdsToMarkDelayed(today: string): Promise<number[]> {
    const rows = await this.clients.current().workOrder.findMany({
      where: {
        delayedAt: null,
        agreedDeliveryDate: { lt: new Date(`${today}T00:00:00.000Z`) },
        status: { scope: WORK_ORDER_STATUS_SCOPE, name: { in: WorkOrderStatus.openCodes() } },
      },
      select: { id: true },
      orderBy: { id: 'asc' },
    });
    return rows.map((row) => row.id);
  }

  async saveDelayMark(order: WorkOrder): Promise<boolean> {
    const client = this.clients.current();
    const openStatuses = await client.status.findMany({
      where: { scope: WORK_ORDER_STATUS_SCOPE, name: { in: WorkOrderStatus.openCodes() } },
      select: { id: true },
    });
    // Por `status_id` y no por la relación: así las condiciones van enteras en el mismo `UPDATE`.
    const { count } = await client.workOrder.updateMany({
      where: { id: order.getId() as number, delayedAt: null, statusId: { in: openStatuses.map(({ id }) => id) } },
      data: { delayedAt: order.getDelayedAt() },
    });
    return count > 0;
  }

  async history(workOrderId: number): Promise<WorkOrderStatusChange[]> {
    const rows = await this.clients.current().workOrderStatusChange.findMany({
      where: { workOrderId },
      include: STATUS_CHANGE_INCLUDE,
      orderBy: [{ changedAt: 'asc' }, { id: 'asc' }],
    });
    return rows.map((row) => WorkOrderPrismaMapper.changeToDomain(row));
  }

  /**
   * El `FROM … WHERE` que comparten el total y la página. Va en SQL porque cada lista viaja como un arreglo, en un
   * solo parámetro: con `in` de Prisma cada id es un parámetro y las listas largas superan el máximo por consulta.
   */
  private static fromWhere(filter: WorkOrderFilter): Prisma.Sql {
    const conditions = [
      Prisma.sql`s."scope" = ${WORK_ORDER_STATUS_SCOPE}::"status_scope_enum"`,
      Prisma.sql`s."name" = ANY(${filter.statuses}::text[])`,
    ];
    if (filter.quoteItemIds) {
      conditions.push(Prisma.sql`w."quote_item_id" = ANY(${filter.quoteItemIds}::int[])`);
    }
    if (filter.delay) {
      const { countsAsDelayed, openStatuses } = filter.delay;
      // `false` es el complemento exacto: sin la marca, o con la marca en un estado que no es abierto.
      conditions.push(
        countsAsDelayed
          ? Prisma.sql`w."delayed_at" IS NOT NULL AND s."name" = ANY(${openStatuses}::text[])`
          : Prisma.sql`(w."delayed_at" IS NULL OR s."name" <> ALL(${openStatuses}::text[]))`,
      );
    }
    return Prisma.sql`FROM "work_order" w JOIN "status" s ON s."id" = w."status_id" WHERE ${Prisma.join(conditions, ' AND ')}`;
  }
}

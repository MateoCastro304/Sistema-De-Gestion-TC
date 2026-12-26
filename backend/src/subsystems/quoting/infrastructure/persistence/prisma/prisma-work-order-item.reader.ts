import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../../generated/prisma/client';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import {
  WorkOrderItemPlan,
  WorkOrderItemReader,
  WorkOrderItemRecord,
} from '../../../core/domain/ports/work-order-item-reader.port';

const RECORD_INCLUDE = {
  quote: {
    include: {
      quoteRequest: true,
      // Los ids de los ítems de primer nivel de la cotización, para numerar el ítem como lo hace ella.
      items: { where: { parentItemId: null }, select: { id: true }, orderBy: { id: 'asc' } },
    },
  },
} satisfies Prisma.QuoteItemInclude;

const PLAN_INCLUDE = {
  material: true,
  ownProcesses: { orderBy: { id: 'asc' } },
  outsourcedProcesses: { orderBy: { id: 'asc' } },
  painting: true,
  spareParts: { orderBy: { id: 'asc' } },
  files: { orderBy: { fileId: 'asc' } },
} satisfies Prisma.QuoteItemInclude;

type PlanRow = Prisma.QuoteItemGetPayload<{ include: typeof PLAN_INCLUDE }>;
type RecordRow = Prisma.QuoteItemGetPayload<{ include: typeof RECORD_INCLUDE }>;

/** Lee de solo lectura los ítems cotizados, que son de `quoting`. */
@Injectable()
export class PrismaWorkOrderItemReader implements WorkOrderItemReader {
  constructor(private readonly clients: PrismaClientProvider) {}

  async findIdsByDescription(descriptionKey: string): Promise<number[]> {
    const rows = await this.clients.current().quoteItem.findMany({
      where: { parentItemId: null, descriptionKey: { contains: descriptionKey } },
      select: { id: true },
      orderBy: { id: 'asc' },
    });
    return rows.map((row) => row.id);
  }

  async findByIds(itemIds: number[]): Promise<WorkOrderItemRecord[]> {
    const rows = await this.clients.current().quoteItem.findMany({
      where: { id: { in: itemIds }, parentItemId: null },
      include: RECORD_INCLUDE,
      orderBy: { id: 'asc' },
    });
    return rows.map((row) => PrismaWorkOrderItemReader.toRecord(row));
  }

  async findPlan(itemId: number): Promise<WorkOrderItemPlan | null> {
    const { quoteItem } = this.clients.current();
    const root = await quoteItem.findFirst({ where: { id: itemId, parentItemId: null }, include: PLAN_INCLUDE });
    if (!root) return null;

    // Una consulta por nivel del árbol, hasta el que no tiene componentes.
    const componentsOf = new Map<number, PlanRow[]>();
    let level = [root];
    while (level.length > 0) {
      level = await quoteItem.findMany({
        where: { parentItemId: { in: level.map((row) => row.id) } },
        include: PLAN_INCLUDE,
        orderBy: { id: 'asc' },
      });
      for (const row of level) {
        const parentId = row.parentItemId as number;
        componentsOf.set(parentId, [...(componentsOf.get(parentId) ?? []), row]);
      }
    }
    return PrismaWorkOrderItemReader.toPlan(root, componentsOf);
  }

  private static toPlan(row: PlanRow, componentsOf: Map<number, PlanRow[]>): WorkOrderItemPlan {
    const { material, painting } = row;
    // Se copian los campos uno a uno: los costos de las filas no salen de `quoting` por esta vía.
    return {
      material: material && {
        materialId: material.materialId,
        supplierId: material.supplierId,
        presentation: material.presentation,
        quantity: material.quantity.toNumber(),
        unit: material.unit,
      },
      ownProcesses: row.ownProcesses.map((process) => ({
        processTypeId: process.processTypeId,
        description: process.description,
        hoursPerUnit: process.hoursPerUnit.toNumber(),
      })),
      outsourcedProcesses: row.outsourcedProcesses.map((process) => ({
        name: process.name,
        description: process.description,
        supplierId: process.supplierId,
      })),
      painting: painting && {
        paintType: painting.paintType,
        supplierId: painting.supplierId,
        hoursPerUnit: painting.hoursPerUnit.toNumber(),
      },
      spareParts: row.spareParts.map((part) => ({
        description: part.description,
        supplierId: part.supplierId,
        quantityPerUnit: part.quantityPerUnit.toNumber(),
      })),
      documentIds: row.files.map((file) => file.fileId),
      components: (componentsOf.get(row.id) ?? []).map((component) => ({
        description: component.description,
        plan: PrismaWorkOrderItemReader.toPlan(component, componentsOf),
      })),
    };
  }

  private static toRecord(row: RecordRow): WorkOrderItemRecord {
    const { quote } = row;
    return {
      itemId: row.id,
      itemPosition: quote.items.findIndex((item) => item.id === row.id) + 1,
      itemType: row.itemType,
      description: row.description,
      quantity: row.quantity,
      // Todo ítem de primer nivel tiene plazo (ck_quote_item_root_or_component).
      deliveryDays: row.deliveryDays!,
      partId: row.partId,
      quotationId: row.quoteId,
      quotationCode: `COT-${quote.quoteRequest.number}-${quote.sequence}`,
      factoryId: quote.quoteRequest.managerFactoryId,
      managerId: quote.quoteRequest.managerCustomerId,
    };
  }
}

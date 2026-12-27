import { INestApplication } from '@nestjs/common';

import { PrismaClientProvider } from '../../../src/shared/infrastructure/prisma/prisma-client.provider';
import { WorkOrderRepository } from '../../../src/subsystems/work-orders/core/domain/ports/work-order.repository';
import { PrismaWorkOrderRepository } from '../../../src/subsystems/work-orders/infrastructure/persistence/prisma/prisma-work-order.repository';
import { ProviderOverride } from '../harness/test-app';

let appRef: INestApplication | undefined;

/**
 * Enlaza el repositorio con la app de prueba. Se llama después de `startTestApp`: el override se arma antes de
 * arrancarla, así que el `PrismaClientProvider` real se resuelve recién al usarse.
 */
export function bindFailingWorkOrderRepository(app: INestApplication): void {
  appRef = app;
}

const lazyClients = new Proxy(
  {},
  {
    get: (_target, prop) => {
      if (!appRef) throw new Error('Falta llamar a bindFailingWorkOrderRepository(app) después de startTestApp');
      const provider = appRef.get<Record<string | symbol, unknown>>(PrismaClientProvider);
      const value = provider[prop];
      return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(provider) : value;
    },
  },
) as PrismaClientProvider;

/** Repositorio real de órdenes de trabajo que lanza al guardar la marca de demora de los ids elegidos. */
export class FailingWorkOrderRepository extends PrismaWorkOrderRepository {
  readonly failingIds = new Set<number>();

  constructor() {
    super(lazyClients);
  }

  override async saveDelayMark(order: Parameters<PrismaWorkOrderRepository['saveDelayMark']>[0]): Promise<boolean> {
    const id = order.getId();
    if (id !== null && this.failingIds.has(id)) throw new Error(`Falla simulada al marcar la orden ${id}`);
    return super.saveDelayMark(order);
  }
}

export function failingWorkOrderRepositoryOverride(repository: FailingWorkOrderRepository): ProviderOverride {
  return { provide: WorkOrderRepository, useValue: repository };
}

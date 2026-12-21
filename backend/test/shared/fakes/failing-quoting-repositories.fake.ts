import { QuotationRepository } from '../../../src/subsystems/quoting/core/domain/ports/quotation.repository';
import { QuoteRequestRepository } from '../../../src/subsystems/quoting/core/domain/ports/quote-request.repository';
import { PrismaQuotationRepository } from '../../../src/subsystems/quoting/infrastructure/persistence/prisma/prisma-quotation.repository';
import { PrismaQuoteRequestRepository } from '../../../src/subsystems/quoting/infrastructure/persistence/prisma/prisma-quote-request.repository';
import { INestApplication } from '@nestjs/common';

import { PrismaClientProvider } from '../../../src/shared/infrastructure/prisma/prisma-client.provider';
import { ProviderOverride } from '../harness/test-app';

let appRef: INestApplication | undefined;

/**
 * Enlaza los repositorios con la app de prueba. Se llama después de `startTestApp`: los overrides se arman antes
 * de arrancarla, así que el `PrismaClientProvider` real (el que devuelve el cliente de la transacción activa)
 * se resuelve recién al usarse.
 */
export function bindFailingRepositories(app: INestApplication): void {
  appRef = app;
}

const lazyClients = new Proxy(
  {},
  {
    get: (_target, prop) => {
      if (!appRef) throw new Error('Falta llamar a bindFailingRepositories(app) después de startTestApp');
      const provider = appRef.get(PrismaClientProvider) as unknown as Record<string | symbol, unknown>;
      const value = provider[prop];
      return typeof value === 'function' ? (value as (...args: unknown[]) => unknown).bind(provider) : value;
    },
  },
) as PrismaClientProvider;

/** Repositorio real de cotizaciones que lanza al registrar el cambio de estado de los ids elegidos. */
export class FailingQuotationRepository extends PrismaQuotationRepository {
  readonly failingIds = new Set<number>();

  constructor() {
    super(lazyClients);
  }

  override async saveStatusChange(
    quotationId: number,
    change: Parameters<PrismaQuotationRepository['saveStatusChange']>[1],
  ): Promise<boolean> {
    if (this.failingIds.has(quotationId)) throw new Error(`Falla simulada al guardar la cotización ${quotationId}`);
    return super.saveStatusChange(quotationId, change);
  }
}

/** Repositorio real de solicitudes que lanza al registrar el cambio de estado de los ids elegidos. */
export class FailingQuoteRequestRepository extends PrismaQuoteRequestRepository {
  readonly failingIds = new Set<number>();

  constructor() {
    super(lazyClients);
  }

  override async saveStatusChange(
    requestId: number,
    change: Parameters<PrismaQuoteRequestRepository['saveStatusChange']>[1],
  ): Promise<boolean> {
    if (this.failingIds.has(requestId)) throw new Error(`Falla simulada al guardar la solicitud ${requestId}`);
    return super.saveStatusChange(requestId, change);
  }
}

export function failingRepositoriesOverrides(
  quotations: FailingQuotationRepository,
  requests: FailingQuoteRequestRepository,
): ProviderOverride[] {
  return [
    { provide: QuotationRepository, useValue: quotations },
    { provide: QuoteRequestRepository, useValue: requests },
  ];
}

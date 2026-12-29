import { RegisterQuoteItem } from '../../src/subsystems/quoting/core/application/use-cases/quote-item/register-quote-item.use-case';
import { ApplyCommercialConditions } from '../../src/subsystems/quoting/core/application/use-cases/quote/apply-commercial-conditions.use-case';
import { CreateQuotation } from '../../src/subsystems/quoting/core/application/use-cases/quote/create-quotation.use-case';
import { DeleteQuotation } from '../../src/subsystems/quoting/core/application/use-cases/quote/delete-quotation.use-case';
import { ExpireOverdueQuotations } from '../../src/subsystems/quoting/core/application/use-cases/quote/expire-overdue-quotations.use-case';
import { IssueQuotation } from '../../src/subsystems/quoting/core/application/use-cases/quote/issue-quotation.use-case';
import { RegisterPurchaseOrder } from '../../src/subsystems/quoting/core/application/use-cases/quote/register-purchase-order.use-case';
import { DismissQuoteRequest } from '../../src/subsystems/quoting/core/application/use-cases/quote-request/dismiss-quote-request.use-case';
import { RegisterQuoteRequest } from '../../src/subsystems/quoting/core/application/use-cases/quote-request/register-quote-request.use-case';
import type { QuotationCurrency } from '../../src/subsystems/quoting/core/domain/entities/quotation.entity';
import type { DemoApplication } from './demo-application';
import type { DemoClock } from './demo-clock';
import type { DemoHistory } from './demo-history';
import type { DemoItem, DemoItems } from './demo-items';

export type DemoUsers = {
  /** Registra las solicitudes. */
  receptionId: number;
  /** Los dos Encargados de Cotización entre los que se reparten. */
  quoterId: number;
  otherQuoterId: number;
};

export type DemoRequestSpec = {
  /** `DEMO-nn`: el N.º de pedido, con el que una segunda corrida sabe que ya está cargada. */
  reference: string;
  factory: string;
  daysAgo: number;
  description: string;
  /** La atiende el otro Encargado de Cotización. */
  otherQuoter?: boolean;
};

export type DemoQuotationSpec = {
  daysAgo: number;
  items?: DemoItem[];
  currency?: QuotationCurrency;
  /** Días hábiles. */
  validityDays?: number;
  notes?: string;
};

export type DemoAward = {
  daysAgo: number;
  /** Posiciones de los ítems que aprueba el cliente, desde 0. Sin valor, todos. */
  only?: number[];
  /** Lo que se rebaja al pactar (0.05 = 5 %). */
  discount?: number;
};

/** Lo que comparten las solicitudes y cotizaciones de la demo: la aplicación, el reloj y lo que no hace la app. */
export class DemoQuoting {
  constructor(
    readonly app: DemoApplication,
    readonly clock: DemoClock,
    readonly history: DemoHistory,
    readonly items: DemoItems,
    readonly users: DemoUsers,
  ) {}

  /** Registra la solicitud (CU-13). `null` si ya estaba cargada. */
  async request(spec: DemoRequestSpec): Promise<DemoRequest | null> {
    if (await this.app.database.quoteRequest.findFirst({ where: { customerReference: spec.reference } })) return null;

    const factory = await this.app.database.factory.findUnique({ where: { code: spec.factory } });
    const manager =
      factory &&
      (await this.app.database.customer.findFirst({
        where: { factoryId: factory.id, isActive: true },
        orderBy: { id: 'asc' },
      }));
    if (!factory?.isActive || !manager) throw new Error(`Falta la fábrica activa ${spec.factory} con un encargado.`);

    const at = this.clock.travelTo(spec.daysAgo, 9);
    const assigneeId = spec.otherQuoter ? this.users.otherQuoterId : this.users.quoterId;
    const { request } = await this.app.get(RegisterQuoteRequest).execute({
      factoryId: factory.id,
      managerId: manager.id,
      requestDate: this.clock.dateOf(at),
      customerReference: spec.reference,
      description: spec.description,
      assigneeId,
      createdByUserId: this.users.receptionId,
    });
    await this.history.request(request.getId(), { from: null, to: 'PENDING', userId: this.users.receptionId, at });
    return new DemoRequest(this, request.getId(), factory.id, assigneeId);
  }
}

export class DemoRequest {
  constructor(
    private readonly quoting: DemoQuoting,
    private readonly id: number,
    private readonly factoryId: number,
    private readonly quoterId: number,
  ) {}

  /** Crea un borrador con sus ítems (CU-14 y CU-14.1). */
  async quote(spec: DemoQuotationSpec): Promise<DemoQuotation> {
    const { app, clock, history, items } = this.quoting;
    const at = clock.travelTo(spec.daysAgo, 10);
    const currency = spec.currency ?? 'ARS';
    const exchangeRate = Math.round(1450 - spec.daysAgo * 1.3);
    const before = await app.database.quoteRequest.findUniqueOrThrow({
      where: { id: this.id },
      include: { status: true },
    });

    const { quotationId } = await app.get(CreateQuotation).execute({
      requestId: this.id,
      userId: this.quoterId,
      currency,
      exchangeRate,
      validityDays: spec.validityDays ?? 15,
      notes: spec.notes ?? null,
    });
    await history.quotation(quotationId, { from: null, to: 'DRAFT', userId: this.quoterId, at });
    if (before.status.name === 'PENDING') {
      await history.request(this.id, { from: 'PENDING', to: 'IN_QUOTATION', userId: this.quoterId, at });
    }

    for (const item of spec.items ?? []) {
      const input = await items.build(item, this.factoryId, { daysAgo: spec.daysAgo, currency, exchangeRate });
      await app.get(RegisterQuoteItem).execute({ ...input, quotationId, userId: this.quoterId });
    }
    return new DemoQuotation(this.quoting, this, quotationId, this.quoterId, spec.daysAgo);
  }

  /** Desestima la solicitud (CU-62). Los borradores que le queden se eliminan. */
  async dismiss(daysAgo: number, reason: string): Promise<void> {
    this.quoting.clock.travelTo(daysAgo, 16);
    await this.quoting.app.get(DismissQuoteRequest).execute({ requestId: this.id, reason, userId: this.quoterId });
  }

  /** Después de eliminar un borrador: si la solicitud volvió a pendiente, lo deja en su historial. */
  async recordReopening(at: Date): Promise<void> {
    const request = await this.quoting.app.database.quoteRequest.findUniqueOrThrow({
      where: { id: this.id },
      include: { status: true },
    });
    if (request.status.name !== 'PENDING') return;
    await this.quoting.history.request(this.id, { from: 'IN_QUOTATION', to: 'PENDING', userId: this.quoterId, at });
  }
}

export class DemoQuotation {
  constructor(
    private readonly quoting: DemoQuoting,
    private readonly request: DemoRequest,
    private readonly id: number,
    private readonly quoterId: number,
    private readonly daysAgo: number,
  ) {}

  /** Registra las condiciones comerciales y emite (CU-14.3 y CU-14). */
  async issue(extra: { generalDiscount?: number; downPayment?: number } = {}): Promise<this> {
    const { app, clock, history } = this.quoting;
    const at = clock.travelTo(this.daysAgo, 12);
    await app.get(ApplyCommercialConditions).execute({
      quotationId: this.id,
      conditions: {
        paymentTerms: 'Transferencia a 30 días de la entrega',
        generalDiscount: extra.generalDiscount
          ? { percentage: extra.generalDiscount, reason: 'Cliente frecuente' }
          : null,
        downPaymentPercentage: extra.downPayment ?? null,
      },
    });
    await app.get(IssueQuotation).execute({ quotationId: this.id });
    await history.quotation(this.id, { from: 'DRAFT', to: 'QUOTED', userId: this.quoterId, at });
    return this;
  }

  /** Registra una orden de compra informal (CU-23): adjudica y crea las órdenes de trabajo. */
  async award({ daysAgo, only, discount = 0 }: DemoAward): Promise<void> {
    const { app, clock } = this.quoting;
    const at = clock.travelTo(daysAgo, 11);
    const roots = await app.database.quoteItem.findMany({
      where: { quoteId: this.id, parentItemId: null },
      orderBy: { id: 'asc' },
    });
    await app.get(RegisterPurchaseOrder).execute({
      quotationId: this.id,
      userId: this.quoterId,
      order: {
        type: 'INFORMAL',
        number: null,
        date: clock.dateOf(at),
        documentId: null,
        notes: discount ? 'Se acordó una rebaja al confirmar el pedido' : 'Confirmado por WhatsApp',
      },
      items: roots
        .filter((_, position) => only === undefined || only.includes(position))
        .map((item) => ({
          itemId: item.id,
          agreedUnitPrice: Math.round(item.unitPrice!.toNumber() * (1 - discount) * 100) / 100,
        })),
    });
  }

  /** Deja pasar el plazo y corre el control de vencimiento (CU-22) al día siguiente del vencimiento. */
  async expire(): Promise<void> {
    const { app, clock } = this.quoting;
    const { expiresAt } = await app.database.quote.findUniqueOrThrow({ where: { id: this.id } });
    const daysAfter = clock.daysSince(expiresAt!.toISOString().slice(0, 10)) - 1;
    if (daysAfter < 0) throw new Error(`La cotización ${this.id} todavía está vigente: no se puede vencer.`);
    clock.travelTo(daysAfter, 0);
    await app.get(ExpireOverdueQuotations).execute();
  }

  /** Elimina el borrador (CU-14, A10). */
  async discard(daysAgo: number): Promise<void> {
    const at = this.quoting.clock.travelTo(daysAgo, 15);
    await this.quoting.app.get(DeleteQuotation).execute({ quotationId: this.id });
    await this.request.recordReopening(at);
  }
}

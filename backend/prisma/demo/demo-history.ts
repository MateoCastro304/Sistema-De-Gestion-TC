import type { PrismaService } from '../../src/shared/infrastructure/prisma/prisma.service';
import type { QuotationStatus } from '../../src/subsystems/quoting/core/domain/entities/quotation.entity';
import type { QuoteRequestStatus } from '../../src/subsystems/quoting/core/domain/entities/quote-request.entity';

type Change<S> = { from: S | null; to: S; userId: number; at: Date };

/**
 * Las filas de historial que el contrato pide (§4, "Qué se registra") y la aplicación todavía no escribe: el alta de
 * la solicitud, la primera cotización, la vuelta a pendiente, y la creación y la emisión de una cotización. Las demás
 * (vencimiento, adjudicación, cierre, desestimación y orden de trabajo) las escriben los casos de uso. Cuando HU-13 y
 * HU-14 las registren, esta clase sobra.
 */
export class DemoHistory {
  constructor(private readonly database: PrismaService) {}

  async request(quoteRequestId: number, { from, to, userId, at }: Change<QuoteRequestStatus>): Promise<void> {
    await this.database.quoteRequestStatusChange.create({
      data: {
        quoteRequestId,
        fromStatusId: await this.statusId('QUOTE_REQUEST', from),
        toStatusId: (await this.statusId('QUOTE_REQUEST', to))!,
        changedByUserId: userId,
        changedAt: at,
      },
    });
  }

  async quotation(quoteId: number, { from, to, userId, at }: Change<QuotationStatus>): Promise<void> {
    await this.database.quoteStatusChange.create({
      data: {
        quoteId,
        fromStatusId: await this.statusId('QUOTE', from),
        toStatusId: (await this.statusId('QUOTE', to))!,
        changedByUserId: userId,
        changedAt: at,
      },
    });
  }

  private async statusId(scope: 'QUOTE_REQUEST' | 'QUOTE', name: string | null): Promise<number | null> {
    if (name === null) return null;
    const status = await this.database.status.findUniqueOrThrow({ where: { scope_name: { scope, name } } });
    return status.id;
  }
}

import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../../generated/prisma/client';
import { TextKey } from '../../../../../shared/domain/text-key';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { QuoteRequest, QuoteRequestStatus } from '../../../core/domain/entities/quote-request.entity';
import { StatusChange } from '../../../core/domain/value-objects/status-change.vo';
import { QuoteRequestNotFound } from '../../../core/domain/errors/quote-request-not-found.error';
import {
  ListQuoteRequestsQuery,
  QuoteRequestPage,
  QuoteRequestRepository,
} from '../../../core/domain/ports/quote-request.repository';
import type { RequesterKey } from '../../../core/domain/ports/requester-directory.port';
import { QuoteRequestPrismaMapper } from './quote-request-prisma.mapper';

/** Solo lee y escribe `quote_request` (ADR-014). */
@Injectable()
export class PrismaQuoteRequestRepository extends QuoteRequestRepository {
  private static readonly NUMBER_INDEX = 'quote_request_number_key';

  /** Cada intento fallido implica que otra alta confirmó: alcanza para esa cantidad de altas simultáneas. */
  private static readonly MAX_NUMBER_ATTEMPTS = 20;

  /** El mayor valor de una columna entera de PostgreSQL. */
  private static readonly MAX_ID = 2_147_483_647;

  constructor(private readonly clients: PrismaClientProvider) {
    super();
  }

  /**
   * El número es `MAX + 1` y la garantía es el índice único: si otra alta lo
   * tomó, se reintenta (RN04). No se llama dentro de una transacción, que el
   * conflicto abortaría.
   */
  async add(request: QuoteRequest): Promise<QuoteRequest> {
    for (let attempt = 1; ; attempt++) {
      const client = this.clients.current();
      const { _max } = await client.quoteRequest.aggregate({ _max: { number: true } });
      try {
        const row = await client.quoteRequest.create({
          data: QuoteRequestPrismaMapper.toCreateData(request, (_max.number ?? 0) + 1),
          include: { status: true },
        });
        return QuoteRequestPrismaMapper.toDomain(row);
      } catch (error) {
        if (!PrismaQuoteRequestRepository.isNumberTaken(error)) throw error;
        if (attempt >= PrismaQuoteRequestRepository.MAX_NUMBER_ATTEMPTS) throw error;
      }
    }
  }

  async findById(id: number): Promise<QuoteRequest | null> {
    // Un id que no entra en la columna no existe; consultarlo haría fallar la base.
    if (Math.abs(id) > PrismaQuoteRequestRepository.MAX_ID) return null;

    const row = await this.clients.current().quoteRequest.findUnique({ where: { id }, include: { status: true } });
    return row ? QuoteRequestPrismaMapper.toDomain(row) : null;
  }

  /**
   * `search` mira el código, el N.º de pedido y la descripción, sin distinguir
   * mayúsculas ni acentos. El nombre del encargado y el de la fábrica son de
   * `customers` y no se leen desde acá: llegan resueltos en `matchingRequesters`.
   */
  async list({
    page,
    limit,
    search,
    assigneeId,
    matchingRequesters = [],
  }: ListQuoteRequestsQuery): Promise<QuoteRequestPage> {
    // Un id que no entra en la columna no es de ningún usuario; consultarlo haría fallar la base.
    if (assigneeId !== undefined && assigneeId > PrismaQuoteRequestRepository.MAX_ID) return { items: [], total: 0 };

    const where = PrismaQuoteRequestRepository.matching(search, matchingRequesters, assigneeId);
    const client = this.clients.current();

    const [keys, counts] = await Promise.all([
      client.$queryRaw<{ id: number }[]>`
        SELECT r."id" FROM "quote_request" r ${where}
        ORDER BY r."request_date" DESC, r."number" DESC
        LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      client.$queryRaw<{ total: bigint }[]>`SELECT count(*) AS total FROM "quote_request" r ${where}`,
    ]);

    const rows = keys.length
      ? await client.quoteRequest.findMany({
          where: { id: { in: keys.map((key) => key.id) } },
          include: { status: true },
          orderBy: [{ requestDate: 'desc' }, { number: 'desc' }],
        })
      : [];

    return {
      items: rows.map((row) => QuoteRequestPrismaMapper.toDomain(row)),
      total: Number(counts[0]?.total ?? 0),
    };
  }

  // `SELECT … FOR UPDATE` toma el bloqueo de la fila; el resto de la transacción la lee ya bloqueada.
  async findByIdForUpdate(id: number): Promise<QuoteRequest | null> {
    if (Math.abs(id) > PrismaQuoteRequestRepository.MAX_ID) return null;

    await this.clients.current().$queryRaw`SELECT id FROM quote_request WHERE id = ${id} FOR UPDATE`;
    return await this.findById(id);
  }

  // El incremento es un solo `UPDATE … SET last_quote_sequence = last_quote_sequence + 1 … RETURNING`: la base
  // bloquea la fila hasta que termina la transacción, así que dos pedidos simultáneos reciben números distintos (RN04).
  async reserveQuotationSequence(requestId: number): Promise<number> {
    try {
      const row = await this.clients.current().quoteRequest.update({
        where: { id: requestId },
        data: { lastQuoteSequence: { increment: 1 } },
        select: { lastQuoteSequence: true },
      });
      return row.lastQuoteSequence;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new QuoteRequestNotFound(requestId);
      }
      throw error;
    }
  }

  async save(request: QuoteRequest): Promise<void> {
    await this.clients.current().quoteRequest.update({
      where: { id: request.getId() },
      data: { status: QuoteRequestPrismaMapper.statusConnect(request.getStatus()) },
    });
  }

  // Escritura condicional sobre el estado de partida, con su fila de historial (`changed_by_user_id` NULL = el
  // sistema). Tiene que correr dentro de la transacción del caso de uso.
  async saveStatusChange(requestId: number, change: StatusChange<QuoteRequestStatus>): Promise<boolean> {
    const client = this.clients.current();
    const from = await this.statusId(change.getFrom());
    const to = await this.statusId(change.getTo());

    const { count } = await client.quoteRequest.updateMany({
      where: { id: requestId, statusId: from },
      data: { statusId: to },
    });
    if (count === 0) {
      return false;
    }
    await client.quoteRequestStatusChange.create({
      data: {
        quoteRequestId: requestId,
        fromStatusId: from,
        toStatusId: to,
        changedByUserId: change.getChangedByUserId(),
        changedAt: change.getAt(),
        reason: change.getReason(),
      },
    });
    return true;
  }

  /** El id del estado, buscado por (scope, name) como fija ADR-016. */
  private async statusId(name: QuoteRequestStatus): Promise<number> {
    const status = await this.clients.current().status.findUniqueOrThrow({
      where: { scope_name: { scope: 'QUOTE_REQUEST', name } },
      select: { id: true },
    });
    return status.id;
  }

  private static matching(search: string | undefined, requesters: RequesterKey[], assigneeId?: number): Prisma.Sql {
    const conditions: Prisma.Sql[] = [];

    const text = TextKey.create(search ?? '').getValue();
    if (text) {
      // `%`, `_` y `\` se buscan como texto, no como comodines.
      const pattern = `%${text.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
      conditions.push(Prisma.sql`(
        'cot-' || r."number" LIKE ${pattern}
        OR lower(immutable_unaccent(coalesce(r."customer_reference", ''))) LIKE ${pattern}
        OR r."description_key" LIKE ${pattern}
        OR (r."manager_factory_id", r."manager_customer_id") IN (
          SELECT * FROM unnest(
            ${requesters.map((key) => key.factoryId)}::int[],
            ${requesters.map((key) => key.managerId)}::int[]
          )
        )
      )`);
    }
    if (assigneeId !== undefined) {
      conditions.push(Prisma.sql`r."assigned_user_id" = ${assigneeId}`);
    }

    return conditions.length > 0 ? Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}` : Prisma.empty;
  }

  private static isNumberTaken(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002' &&
      JSON.stringify(error.meta ?? {}).includes(PrismaQuoteRequestRepository.NUMBER_INDEX)
    );
  }
}

import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../../generated/prisma/client';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { TransactionManagerPort } from '../../../../../shared/transaction/transaction-manager.port';
import { TextKey } from '../../../../../shared/domain/text-key';
import { Manager } from '../../../core/domain/entities/manager';
import { ManagerAlreadyExists } from '../../../core/domain/errors/manager-already-exists.error';
import { ManagerNotFound } from '../../../core/domain/errors/manager-not-found.error';
import {
  ManagerKey,
  ManagerListParams,
  ManagerListResult,
  ManagerRepository,
} from '../../../core/domain/ports/manager.repository';
import { ManagerPrismaMapper } from './manager-prisma.mapper';

const MAX_ID_ATTEMPTS = 3;
const UNACCENT_LOWER = (column: string) => Prisma.raw(`lower(immutable_unaccent(${column}))`);

@Injectable()
export class PrismaManagerRepository implements ManagerRepository {
  constructor(
    private readonly clients: PrismaClientProvider,
    private readonly transactions: TransactionManagerPort,
  ) {}

  // El id es correlativo por fábrica. Prisma exige el id en create(), así que se calcula max+1 de esa
  // fábrica. Si dos altas simultáneas chocan, la PK rechaza una (P2002) y se reintenta.
  async save(manager: Manager): Promise<Manager> {
    const factoryId = manager.getFactoryId();

    for (let attempt = 1; ; attempt++) {
      try {
        const row = await this.transactions.runInTransaction(async () => {
          const client = this.clients.current();
          const { _max } = await client.customer.aggregate({ where: { factoryId }, _max: { id: true } });
          return await client.customer.create({
            data: { id: (_max.id ?? 0) + 1, factoryId, ...ManagerPrismaMapper.toColumns(manager) },
          });
        });
        return ManagerPrismaMapper.toDomain(row);
      } catch (error) {
        if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') throw error;
        // Un mail repetido no es un choque de id: no se reintenta.
        if (
          JSON.stringify(error.meta?.target ?? '')
            .toLowerCase()
            .includes('mail')
        ) {
          throw new ManagerAlreadyExists(manager.getMail() ?? '');
        }
        if (attempt >= MAX_ID_ATTEMPTS) throw error;
      }
    }
  }

  async findById(factoryId: number, id: number): Promise<Manager | null> {
    const row = await this.clients.current().customer.findUnique({ where: { factoryId_id: { factoryId, id } } });
    return row ? ManagerPrismaMapper.toDomain(row) : null;
  }

  async findAll(): Promise<Manager[]> {
    const rows = await this.clients.current().customer.findMany({ orderBy: [{ factoryId: 'asc' }, { id: 'asc' }] });
    return rows.map((row) => ManagerPrismaMapper.toDomain(row));
  }

  async findByFactory(factoryId: number): Promise<Manager[]> {
    const rows = await this.clients.current().customer.findMany({ where: { factoryId }, orderBy: { id: 'asc' } });
    return rows.map((row) => ManagerPrismaMapper.toDomain(row));
  }

  async countActiveByFactories(factoryIds: readonly number[]): Promise<Map<number, number>> {
    const counts = new Map<number, number>(factoryIds.map((id) => [id, 0]));
    if (factoryIds.length === 0) return counts;
    const groups = await this.clients.current().customer.groupBy({
      by: ['factoryId'],
      where: { factoryId: { in: [...factoryIds] }, isActive: true },
      _count: { _all: true },
    });
    for (const group of groups) counts.set(group.factoryId, group._count._all);
    return counts;
  }

  async update(manager: Manager): Promise<void> {
    const id = manager.getId();
    const factoryId = manager.getFactoryId();
    if (id === null) throw new ManagerNotFound(factoryId, 0);

    try {
      await this.clients.current().customer.update({
        where: { factoryId_id: { factoryId, id } },
        data: ManagerPrismaMapper.toColumns(manager),
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new ManagerNotFound(factoryId, id);
      }
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ManagerAlreadyExists(manager.getMail() ?? '');
      }
      throw error;
    }
  }

  async existsByMail(mail: string, factoryId: number, excludeId?: number): Promise<boolean> {
    const count = await this.clients.current().customer.count({
      where: {
        factoryId,
        isActive: true,
        mail: { equals: mail, mode: 'insensitive' },
        ...(excludeId !== undefined ? { id: { not: excludeId } } : {}),
      },
    });
    return count > 0;
  }

  async findKeysByName(search: string): Promise<ManagerKey[]> {
    const text = PrismaManagerRepository.containing(search);
    const fullName = UNACCENT_LOWER('m."name" || \' \' || coalesce(m."last_name", \'\')');
    const rows = await this.clients.current().$queryRaw<{ factory_id: number; id: number }[]>`
      SELECT m."factory_id", m."id"
      FROM "manager_customer" m JOIN "factory_customer" f ON f."id" = m."factory_id"
      WHERE ${fullName} LIKE ${text} OR ${UNACCENT_LOWER('f."name"')} LIKE ${text}
      ORDER BY m."factory_id", m."id"`;
    return rows.map((row) => ({ factoryId: row.factory_id, managerId: row.id }));
  }

  /** Patrón de `LIKE` para "contiene": `%`, `_` y `\` se buscan como texto. */
  private static containing(search: string): string {
    return `%${TextKey.create(search)
      .getValue()
      .replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  }

  async list(params: ManagerListParams): Promise<ManagerListResult> {
    const { page, limit, factoryId, search, includeInactive } = params;
    const conditions: Prisma.Sql[] = [];
    if (!includeInactive) conditions.push(Prisma.sql`m."is_active" = true`);
    if (factoryId !== undefined) conditions.push(Prisma.sql`m."factory_id" = ${factoryId}`);
    if (search) {
      const text = PrismaManagerRepository.containing(search);
      const columns = ['m."name"', 'coalesce(m."last_name", \'\')', 'coalesce(m."mail", \'\')', 'f."name"'];
      conditions.push(
        Prisma.sql`(${Prisma.join(
          columns.map((column) => Prisma.sql`${UNACCENT_LOWER(column)} LIKE ${text}`),
          ' OR ',
        )})`,
      );
    }
    const where = conditions.length > 0 ? Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}` : Prisma.empty;
    const from = Prisma.sql`FROM "manager_customer" m JOIN "factory_customer" f ON f."id" = m."factory_id" ${where}`;

    const client = this.clients.current();
    const [keys, counts] = await Promise.all([
      client.$queryRaw<{ factory_id: number; id: number }[]>`
        SELECT m."factory_id", m."id" ${from}
        ORDER BY lower(immutable_unaccent(m."name")), lower(immutable_unaccent(coalesce(m."last_name", ''))), m."factory_id", m."id"
        LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      client.$queryRaw<{ total: bigint }[]>`SELECT count(*) AS total ${from}`,
    ]);

    const rows = keys.length
      ? await client.customer.findMany({ where: { OR: keys.map((k) => ({ factoryId: k.factory_id, id: k.id })) } })
      : [];
    const byKey = new Map(rows.map((row) => [`${row.factoryId}:${row.id}`, row]));
    return {
      items: keys.flatMap((k) => {
        const row = byKey.get(`${k.factory_id}:${k.id}`);
        return row ? [ManagerPrismaMapper.toDomain(row)] : [];
      }),
      total: Number(counts[0]?.total ?? 0),
    };
  }
}

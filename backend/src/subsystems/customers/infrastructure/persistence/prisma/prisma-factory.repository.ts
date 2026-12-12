import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../../generated/prisma/client';
import { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { TextKey } from '../../../../../shared/domain/text-key';
import { Factory } from '../../../core/domain/entities/factory';
import { FactoryCodeTaken } from '../../../core/domain/errors/factory-code-taken.error';
import { FactoryCuitTaken } from '../../../core/domain/errors/factory-cuit-taken.error';
import { FactoryNameTaken } from '../../../core/domain/errors/factory-name-taken.error';
import { FactoryNotFound } from '../../../core/domain/errors/factory-not-found.error';
import { FactoryRepository, FactoryListParams, FactoryListResult } from '../../../core/domain/ports/factory.repository';
import { FactoryPrismaMapper } from './factory-prisma.mapper';

/** Mismo criterio que el índice `factory_customer_name_active_key` y que `TextKey`: sin mayúsculas ni acentos. */
const NAME_KEY = Prisma.sql`lower(immutable_unaccent("name"))`;

@Injectable()
export class PrismaFactoryRepository implements FactoryRepository {
  constructor(private readonly clients: PrismaClientProvider) {}

  async save(factory: Factory): Promise<Factory> {
    try {
      const row = await this.clients.current().factory.create({
        data: { code: factory.getCode(), ...FactoryPrismaMapper.toColumns(factory) },
      });
      return FactoryPrismaMapper.toDomain(row);
    } catch (error) {
      throw this.translateUniqueViolation(error, factory);
    }
  }

  async findById(id: number): Promise<Factory | null> {
    const row = await this.clients.current().factory.findUnique({ where: { id } });
    return row ? FactoryPrismaMapper.toDomain(row) : null;
  }

  async findByCuit(cuit: string): Promise<Factory | null> {
    const row = await this.clients.current().factory.findUnique({ where: { cuit } });
    return row ? FactoryPrismaMapper.toDomain(row) : null;
  }

  async findAll(): Promise<Factory[]> {
    const rows = await this.clients.current().factory.findMany({ orderBy: { id: 'asc' } });
    return rows.map((row) => FactoryPrismaMapper.toDomain(row));
  }

  async update(factory: Factory): Promise<void> {
    const id = factory.getId();
    if (id === null) throw new FactoryNotFound(0);
    try {
      await this.clients.current().factory.update({ where: { id }, data: FactoryPrismaMapper.toColumns(factory) });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new FactoryNotFound(id);
      }
      throw this.translateUniqueViolation(error, factory);
    }
  }

  async existsByCode(code: string, excludeId?: number): Promise<boolean> {
    return (await this.clients.current().factory.count({ where: this.otherThan({ code }, excludeId) })) > 0;
  }

  async existsByCuit(cuit: string, excludeId?: number): Promise<boolean> {
    return (await this.clients.current().factory.count({ where: this.otherThan({ cuit }, excludeId) })) > 0;
  }

  async existsByName(name: string, excludeId?: number): Promise<boolean> {
    const key = TextKey.create(name).getValue();
    const exclude = excludeId === undefined ? Prisma.empty : Prisma.sql`AND "id" <> ${excludeId}`;
    const rows = await this.clients.current().$queryRaw<{ found: number }[]>`
      SELECT 1 AS found FROM "factory_customer"
      WHERE "is_active" = true AND ${NAME_KEY} = ${key} ${exclude}
      LIMIT 1`;
    return rows.length > 0;
  }

  async list(params: FactoryListParams): Promise<FactoryListResult> {
    const { page, limit, categoryId, search, includeInactive } = params;
    const conditions: Prisma.Sql[] = [];
    if (!includeInactive) conditions.push(Prisma.sql`"is_active" = true`);
    if (categoryId !== undefined) conditions.push(Prisma.sql`"category_id" = ${categoryId}`);
    if (search) {
      const text = `%${PrismaFactoryRepository.escapeLike(TextKey.create(search).getValue())}%`;
      const digits = search.replace(/\D/g, '');
      const alternatives = [Prisma.sql`${NAME_KEY} LIKE ${text}`, Prisma.sql`lower("code") LIKE ${text}`];
      if (digits !== '') alternatives.push(Prisma.sql`"cuit" LIKE ${`%${digits}%`}`);
      conditions.push(Prisma.sql`(${Prisma.join(alternatives, ' OR ')})`);
    }
    const where = conditions.length > 0 ? Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}` : Prisma.empty;

    const client = this.clients.current();
    const [ids, counts] = await Promise.all([
      client.$queryRaw<{ id: number }[]>`
        SELECT "id" FROM "factory_customer" ${where}
        ORDER BY ${NAME_KEY}, "id" LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
      client.$queryRaw<{ total: bigint }[]>`SELECT count(*) AS total FROM "factory_customer" ${where}`,
    ]);

    const rows = await client.factory.findMany({ where: { id: { in: ids.map((r) => r.id) } } });
    const byId = new Map(rows.map((row) => [row.id, row]));
    return {
      items: ids.flatMap(({ id }) => (byId.has(id) ? [FactoryPrismaMapper.toDomain(byId.get(id)!)] : [])),
      total: Number(counts[0]?.total ?? 0),
    };
  }

  private otherThan(where: Prisma.FactoryWhereInput, excludeId?: number): Prisma.FactoryWhereInput {
    return excludeId === undefined ? where : { ...where, id: { not: excludeId } };
  }

  private static escapeLike(text: string): string {
    return text.replace(/[\\%_]/g, (char) => `\\${char}`);
  }

  // Dos altas simultáneas pueden pasar el chequeo previo; la restricción de la base las frena y acá
  // se convierte en el mismo error de dominio que el chequeo.
  private translateUniqueViolation(error: unknown, factory: Factory): unknown {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') return error;
    const target = JSON.stringify(error.meta?.target ?? '').toLowerCase();
    if (target.includes('code')) return new FactoryCodeTaken();
    if (target.includes('cuit') && factory.getCuit() !== null) return new FactoryCuitTaken(factory.getCuit() as string);
    return new FactoryNameTaken();
  }
}

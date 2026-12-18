import { Prisma } from '../../../../../generated/prisma/client';
import type { PrismaClientProvider } from '../../../../../shared/infrastructure/prisma/prisma-client.provider';
import { PrismaQuoteRequestRepository } from './prisma-quote-request.repository';

describe('PrismaQuoteRequestRepository', () => {
  const clients = {
    current: () => {
      throw new Error('No se tenía que consultar la base');
    },
  } as unknown as PrismaClientProvider;

  describe('findById', () => {
    it.each([2_147_483_648, 1e20, -2_147_483_649])('no encuentra el id %p, sin consultar la base', async (id) => {
      await expect(new PrismaQuoteRequestRepository(clients).findById(id)).resolves.toBeNull();
    });
  });

  describe('list', () => {
    const recordingClient = () => {
      const queries: Prisma.Sql[] = [];
      const provider = {
        current: () => ({
          $queryRaw: (strings: TemplateStringsArray, ...values: unknown[]) => {
            queries.push(Prisma.sql(strings, ...values));
            return Promise.resolve(queries.length === 1 ? [] : [{ total: 0n }]);
          },
        }),
      } as unknown as PrismaClientProvider;
      return { queries, repository: new PrismaQuoteRequestRepository(provider) };
    };

    it('ordena por fecha de solicitud y número, descendentes, y sin filtros no pone WHERE', async () => {
      const { queries, repository } = recordingClient();

      await repository.list({ page: 2, limit: 10 });

      expect(queries[0].sql).toContain('ORDER BY r."request_date" DESC, r."number" DESC');
      expect(queries[0].sql).not.toContain('WHERE');
      expect(queries[0].values).toEqual([10, 10]);
      expect(queries[1].sql).not.toContain('WHERE');
    });

    it('filtra por asignado en el listado y en el total', async () => {
      const { queries, repository } = recordingClient();

      await repository.list({ page: 1, limit: 20, assigneeId: 7 });

      for (const query of queries) {
        expect(query.sql).toContain('WHERE r."assigned_user_id" = ?');
        expect(query.values[0]).toBe(7);
      }
    });

    it('combina la búsqueda y el asignado con AND', async () => {
      const { queries, repository } = recordingClient();

      await repository.list({ page: 1, limit: 20, search: 'Eje', assigneeId: 7 });

      expect(queries[0].sql).toMatch(/WHERE \([\s\S]*\) AND r\."assigned_user_id" = \?/);
      expect(queries[0].values).toContain(7);
      expect(queries[0].values).toContain('%eje%');
    });

    it('no pone WHERE si la búsqueda es solo espacios', async () => {
      const { queries, repository } = recordingClient();

      await repository.list({ page: 1, limit: 20, search: '   ' });

      expect(queries[0].sql).not.toContain('WHERE');
    });

    it.each([2_147_483_648, 1e20])(
      'responde vacío para un asignado %p que no entra en la columna, sin consultar la base',
      async (assigneeId) => {
        const repository = new PrismaQuoteRequestRepository(clients);

        await expect(repository.list({ page: 1, limit: 20, assigneeId })).resolves.toEqual({ items: [], total: 0 });
      },
    );
  });
});

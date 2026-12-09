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
});

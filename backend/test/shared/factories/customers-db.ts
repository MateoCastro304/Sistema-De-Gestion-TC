import { getPrisma } from '../harness/test-app';

/**
 * Limpieza de las tablas que tocan las pruebas de fábricas y encargados, hijas
 * primero. Hay que correrla también al cerrar la suite: las cotizaciones
 * apuntan a usuarios y `stopTestApp` borra las tablas de identidad.
 */
export async function clearCustomersTables(): Promise<void> {
  const prisma = getPrisma();
  await prisma.quote.deleteMany();
  await prisma.quoteRequest.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.factory.deleteMany();
  await prisma.category.deleteMany();
}

/** Foto completa de fábricas, encargados y cotizaciones, para comparar antes y después de un error. */
export async function snapshotCustomersDb() {
  const prisma = getPrisma();
  return {
    factories: await prisma.factory.findMany({ orderBy: { id: 'asc' } }),
    managers: await prisma.customer.findMany({ orderBy: [{ factoryId: 'asc' }, { id: 'asc' }] }),
    quotes: await prisma.quote.findMany({ orderBy: { id: 'asc' } }),
  };
}

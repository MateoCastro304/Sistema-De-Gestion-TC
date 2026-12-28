import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { ListWorkOrdersRequestDto } from './list-work-orders.request.dto';

// La misma configuración que app.setup.ts, para ver el 400 que ve el cliente.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) => ValidationExceptionFactory.create(errors),
});

const parse = (query: Record<string, string>): Promise<ListWorkOrdersRequestDto> =>
  pipe.transform(query, { type: 'query', metatype: ListWorkOrdersRequestDto });

async function fieldsOf(query: Record<string, string>): Promise<string[]> {
  try {
    await parse(query);
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { details: { field: string }[] }).details.map((detail) => detail.field);
    }
    throw error;
  }
  return [];
}

describe('ListWorkOrdersRequestDto', () => {
  it('sin parámetros usa la página 1, el límite 20 y ningún filtro', async () => {
    const dto = await parse({});

    expect(dto).toMatchObject({ page: 1, limit: 20 });
    expect([dto.status, dto.delayed, dto.search, dto.order]).toEqual([undefined, undefined, undefined, undefined]);
  });

  it('acepta todos los filtros bien formados y convierte los números y el booleano', async () => {
    const dto = await parse({
      page: '2',
      limit: '100',
      status: 'IN_CONSTRUCTION',
      delayed: 'true',
      search: 'eje',
      order: 'asc',
    });

    expect(dto).toMatchObject({
      page: 2,
      limit: 100,
      status: 'IN_CONSTRUCTION',
      delayed: true,
      search: 'eje',
      order: 'asc',
    });
  });

  it('convierte delayed=false en false, no en ausente', async () => {
    expect((await parse({ delayed: 'false' })).delayed).toBe(false);
  });

  it.each([
    ['page', { page: '0' }],
    ['page', { page: 'a' }],
    ['limit', { limit: '0' }],
    ['limit', { limit: '101' }],
    ['status', { status: 'DONE' }],
    ['delayed', { delayed: 'si' }],
    ['delayed', { delayed: 'yes' }],
    ['delayed', { delayed: '1' }],
    ['search', { search: 'a'.repeat(121) }],
    ['order', { order: 'up' }],
  ])('rechaza %s con un valor inválido', async (field, query) => {
    await expect(fieldsOf(query)).resolves.toEqual([field]);
  });

  it('rechaza un parámetro que el contrato no define', async () => {
    await expect(fieldsOf({ factoryId: '1' })).resolves.toEqual(['factoryId']);
  });

  it('acepta una descripción de exactamente 120 caracteres', async () => {
    await expect(fieldsOf({ search: 'a'.repeat(120) })).resolves.toEqual([]);
  });
});

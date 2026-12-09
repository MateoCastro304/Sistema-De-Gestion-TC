import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { ListQuotationsRequestDto } from './list-quotations.request.dto';

// La misma configuración que app.setup.ts, para ver el 400 que ve el cliente.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) => ValidationExceptionFactory.create(errors),
});

async function fieldsOf(query: Record<string, string>): Promise<string[]> {
  try {
    await pipe.transform(query, { type: 'query', metatype: ListQuotationsRequestDto });
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { details: { field: string }[] }).details.map((detail) => detail.field);
    }
    throw error;
  }
  return [];
}

describe('ListQuotationsRequestDto', () => {
  it('sin parámetros usa la página 1 y el límite 20', async () => {
    const dto = await pipe.transform({}, { type: 'query', metatype: ListQuotationsRequestDto });

    expect(dto).toMatchObject({ page: 1, limit: 20 });
  });

  it('acepta todos los filtros bien formados', async () => {
    expect(
      await fieldsOf({
        page: '2',
        limit: '100',
        factoryId: '2',
        managerId: '1',
        drawing: 'p45',
        status: 'QUOTED',
        responsibleId: '7',
        search: 'eje',
        requestDateFrom: '2026-11-01',
        requestDateTo: '2026-11-30',
      }),
    ).toEqual([]);
  });

  it.each([
    ['status', { status: 'ISSUED' }],
    ['page', { page: '0' }],
    ['limit', { limit: '0' }],
    ['limit', { limit: '101' }],
    ['drawing', { drawing: 'x'.repeat(61) }],
    ['search', { search: 'x'.repeat(121) }],
    ['requestDateFrom', { requestDateFrom: '30/11/2026' }],
    ['requestDateTo', { requestDateTo: '2026-13-45' }],
    ['unknown', { unknown: '1' }],
  ])('rechaza el parámetro %s inválido', async (field, query) => {
    expect(await fieldsOf(query)).toEqual([field]);
  });
});

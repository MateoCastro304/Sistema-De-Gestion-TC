import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { ListSuppliersQueryDto } from './list-suppliers-query.dto';

// La misma configuración que app.setup.ts, para ver el 400 que ve el cliente.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) => ValidationExceptionFactory.create(errors),
});

const parse = (query: Record<string, string>): Promise<ListSuppliersQueryDto> =>
  pipe.transform(query, { type: 'query', metatype: ListSuppliersQueryDto });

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

describe('ListSuppliersQueryDto', () => {
  it('sin parámetros usa la página 1 y el límite 20', async () => {
    await expect(parse({})).resolves.toMatchObject({ page: 1, limit: 20 });
  });

  it.each([
    ['page', '0'],
    ['limit', '1000'],
  ])('rechaza %s=%s', async (field, value) => {
    await expect(fieldsOf({ [field]: value })).resolves.toContain(field);
  });
});

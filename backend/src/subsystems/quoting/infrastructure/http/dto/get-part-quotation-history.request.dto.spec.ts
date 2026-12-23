import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { GetPartQuotationHistoryRequestDto } from './get-part-quotation-history.request.dto';

// La misma configuración que app.setup.ts, para ver el 400 que ve el cliente.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) => ValidationExceptionFactory.create(errors),
});

async function detailsOf(query: object): Promise<{ field: string; message: string }[] | null> {
  try {
    await pipe.transform(query, { type: 'query', metatype: GetPartQuotationHistoryRequestDto });
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { details: { field: string; message: string }[] }).details;
    }
    throw error;
  }
  return null;
}

describe('GetPartQuotationHistoryRequestDto (GET /factories/:factoryId/parts/history query)', () => {
  const missing = 'Ingresá el número de plano o el código interno.';
  const tooLong = 'El número de plano o código interno tiene como máximo 60 caracteres.';

  it.each([['P-450'], ['OXY-0001'], ['x'.repeat(60)]])('acepta drawing %p', async (drawing) => {
    expect(await detailsOf({ drawing })).toBeNull();
  });

  it.each([
    ['falta drawing', {}, missing],
    ['drawing vacío', { drawing: '' }, missing],
    ['drawing de solo espacios', { drawing: '   ' }, missing],
    ['drawing de solo espacios y guiones', { drawing: '- -' }, missing],
    ['drawing repetido', { drawing: ['P-450', 'P-451'] }, missing],
    ['drawing de más de 60 caracteres', { drawing: 'x'.repeat(61) }, tooLong],
  ])('rechaza cuando %s', async (_name, query, message) => {
    expect(await detailsOf(query)).toEqual([{ field: 'drawing', message }]);
  });

  it('rechaza un parámetro que el contrato no define', async () => {
    expect(await detailsOf({ drawing: 'P-450', revision: 'A' })).toEqual([
      { field: 'revision', message: expect.any(String) },
    ]);
  });
});

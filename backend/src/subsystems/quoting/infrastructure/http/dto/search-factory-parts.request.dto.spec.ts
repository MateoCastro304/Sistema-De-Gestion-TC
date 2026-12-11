import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { SearchFactoryPartsRequestDto } from './search-factory-parts.request.dto';

// La misma configuración que app.setup.ts, para ver el 400 que ve el cliente.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) => ValidationExceptionFactory.create(errors),
});

async function detailsOf(query: object): Promise<{ field: string; message: string }[] | null> {
  try {
    await pipe.transform(query, { type: 'query', metatype: SearchFactoryPartsRequestDto });
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { details: { field: string; message: string }[] }).details;
    }
    throw error;
  }
  return null;
}

describe('SearchFactoryPartsRequestDto (GET /factories/:factoryId/parts query)', () => {
  it.each([
    [{ drawingNumber: 'P-450' }],
    [{ drawingNumber: 'P-450', revision: 'B' }],
    [{ drawingNumber: 'P-450', revision: '' }],
  ])('acepta %j', async (query) => {
    expect(await detailsOf(query)).toBeNull();
  });

  it.each([
    ['falta drawingNumber', {}, 'drawingNumber'],
    ['drawingNumber vacío', { drawingNumber: '' }, 'drawingNumber'],
    ['drawingNumber de más de 60 caracteres', { drawingNumber: 'x'.repeat(61) }, 'drawingNumber'],
    ['revision de más de 20 caracteres', { drawingNumber: 'P-450', revision: 'x'.repeat(21) }, 'revision'],
    ['un parámetro que el contrato no define', { drawingNumber: 'P-450', otro: '1' }, 'otro'],
  ])('rechaza cuando %s', async (_name, query, field) => {
    expect(await detailsOf(query)).toEqual([{ field, message: expect.any(String) }]);
  });
});

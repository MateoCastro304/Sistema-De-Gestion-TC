import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { CreateFactoryDto } from './create-factory.dto';

// La misma configuración que app.setup.ts, para ver el 400 que ve el cliente.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) => ValidationExceptionFactory.create(errors),
});

const VALID_BODY = { legalName: 'Oxy Argentina', code: 'OXY', categoryId: 1 };

async function detailsOf(body: Record<string, unknown>): Promise<{ field: string; message: string }[]> {
  try {
    await pipe.transform(body, { type: 'body', metatype: CreateFactoryDto });
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { details: { field: string; message: string }[] }).details;
    }
    throw error;
  }
  return [];
}

describe('CreateFactoryDto', () => {
  it('acepta un alta con los datos obligatorios', async () => {
    await expect(detailsOf(VALID_BODY)).resolves.toEqual([]);
  });

  it('pide el código si falta', async () => {
    await expect(detailsOf({ ...VALID_BODY, code: undefined })).resolves.toEqual([
      { field: 'code', message: 'El código es obligatorio' },
    ]);
  });
});

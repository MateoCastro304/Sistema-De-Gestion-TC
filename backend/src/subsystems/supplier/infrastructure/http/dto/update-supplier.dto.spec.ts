import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { UpdateSupplierDto } from './update-supplier.dto';

// La misma configuración que app.setup.ts, para ver el 400 que ve el cliente.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) => ValidationExceptionFactory.create(errors),
});

async function fieldsOf(body: Record<string, unknown>): Promise<string[]> {
  try {
    await pipe.transform(body, { type: 'body', metatype: UpdateSupplierDto });
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { details: { field: string }[] }).details.map((detail) => detail.field);
    }
    throw error;
  }
  return [];
}

describe('UpdateSupplierDto', () => {
  it('acepta null para vaciar un campo opcional', async () => {
    await expect(fieldsOf({ cuit: null, contactEmail: null, observation: null })).resolves.toEqual([]);
  });

  it.each([
    ['el tipo, que no se modifica', 'supplierType', 'PAINT'],
    ['el estado, porque no hay reactivación', 'active', true],
    ['un campo que no existe', 'web', 'aceros.example'],
  ])('rechaza %s', async (_case, field, value) => {
    await expect(fieldsOf({ [field]: value })).resolves.toContain(field);
  });
});

import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { CreateSupplierDto } from './create-supplier.dto';

// La misma configuración que app.setup.ts, para ver el 400 que ve el cliente.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) => ValidationExceptionFactory.create(errors),
});

const VALID_BODY = { legalName: 'Aceros del Sur S.A.', supplierType: 'MATERIAL' };

async function fieldsOf(body: Record<string, unknown>): Promise<string[]> {
  try {
    await pipe.transform(body, { type: 'body', metatype: CreateSupplierDto });
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { details: { field: string }[] }).details.map((detail) => detail.field);
    }
    throw error;
  }
  return [];
}

describe('CreateSupplierDto', () => {
  it('acepta un alta con solo la razón social y el tipo', async () => {
    await expect(fieldsOf(VALID_BODY)).resolves.toEqual([]);
  });

  it.each([
    ['falta la razón social', { legalName: undefined }, 'legalName'],
    ['la razón social supera los 80 caracteres', { legalName: 'a'.repeat(81) }, 'legalName'],
    ['falta el tipo', { supplierType: undefined }, 'supplierType'],
    ['el tipo no existe', { supplierType: 'OTHER' }, 'supplierType'],
    ['el CUIT no tiene el formato', { cuit: '30709876569' }, 'cuit'],
    ['el CUIT no es un número', { cuit: 'no-es-un-cuit' }, 'cuit'],
    ['el email no tiene formato válido', { contactEmail: 'ventas' }, 'contactEmail'],
    ['llega un campo que no existe', { web: 'aceros.example' }, 'web'],
  ])('rechaza el cuerpo cuando %s', async (_case, change, field) => {
    await expect(fieldsOf({ ...VALID_BODY, ...change })).resolves.toContain(field);
  });
});

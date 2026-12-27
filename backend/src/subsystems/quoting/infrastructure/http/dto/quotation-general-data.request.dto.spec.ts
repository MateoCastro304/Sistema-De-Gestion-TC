import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { CreateQuotationRequestDto } from './create-quotation.request.dto';
import { ModifyQuotationRequestDto } from './modify-quotation.request.dto';

// La misma configuración que app.setup.ts, para ver el 400 que ve el cliente.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) => ValidationExceptionFactory.create(errors),
});

type Detail = { field: string; message: string };

async function detailsOf(metatype: new () => object, body: Record<string, unknown>): Promise<Detail[]> {
  try {
    await pipe.transform(body, { type: 'body', metatype });
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { details: Detail[] }).details;
    }
    throw error;
  }
  return [];
}

const aCreation = { requestId: 1, currency: 'ARS', exchangeRate: 1385.5, validityDays: 7, notes: null };

const INVALID_GENERAL_DATA: [string, unknown][] = [
  ['exchangeRate', 0],
  ['exchangeRate', 1.234],
  ['validityDays', 0],
  ['validityDays', 2.5],
  ['validityDays', 366],
  ['notes', 'a'.repeat(1001)],
];

describe('CreateQuotationRequestDto', () => {
  it('acepta un alta completa', async () => {
    await expect(detailsOf(CreateQuotationRequestDto, aCreation)).resolves.toEqual([]);
  });

  it('pide el valor del dólar y el plazo de validez si faltan', async () => {
    const body = { ...aCreation, exchangeRate: undefined, validityDays: undefined };

    await expect(detailsOf(CreateQuotationRequestDto, body)).resolves.toEqual([
      { field: 'exchangeRate', message: 'Ingresá el valor del dólar' },
      { field: 'validityDays', message: 'Ingresá el plazo de validez' },
    ]);
  });

  it.each(INVALID_GENERAL_DATA)('rechaza un %s inválido (%#)', async (field, value) => {
    const details = await detailsOf(CreateQuotationRequestDto, { ...aCreation, [field]: value });

    expect(details.map((detail) => detail.field)).toEqual([field]);
  });
});

describe('ModifyQuotationRequestDto', () => {
  it.each(INVALID_GENERAL_DATA)('rechaza un %s inválido (%#)', async (field, value) => {
    const details = await detailsOf(ModifyQuotationRequestDto, { [field]: value });

    expect(details.map((detail) => detail.field)).toEqual([field]);
  });
});

import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { ApplyCommercialConditionsRequestDto } from './apply-commercial-conditions.request.dto';

// La misma configuración que app.setup.ts, para ver el 400 que ve el cliente.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) => ValidationExceptionFactory.create(errors),
});

type Detail = { field: string; message: string };

async function detailsOf(body: Record<string, unknown>): Promise<Detail[]> {
  try {
    await pipe.transform(body, { type: 'body', metatype: ApplyCommercialConditionsRequestDto });
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { details: Detail[] }).details;
    }
    throw error;
  }
  return [];
}

const PERCENTAGE = 'El porcentaje tiene que ser mayor a 0 y menor a 100 (se aceptan de 0,01 a 99,99)';
const REASON = 'El motivo del descuento es obligatorio';

describe('ApplyCommercialConditionsRequestDto', () => {
  it('acepta solo la condición de pago', async () => {
    await expect(detailsOf({ paymentTerms: '30 días' })).resolves.toEqual([]);
  });

  it('informa juntos todos los datos inválidos, con la ruta de cada uno', async () => {
    const body = {
      paymentTerms: '',
      generalDiscount: { percentage: 3 },
      itemDiscounts: [{ itemId: 1, reason: 'Cliente frecuente' }],
      downPaymentPercentage: 150,
    };

    await expect(detailsOf(body)).resolves.toEqual([
      { field: 'paymentTerms', message: 'La condición de pago es obligatoria' },
      { field: 'generalDiscount.reason', message: REASON },
      { field: 'itemDiscounts[0].percentage', message: 'Ingresá el porcentaje del descuento' },
      { field: 'downPaymentPercentage', message: PERCENTAGE },
    ]);
  });

  it('pide el motivo del descuento de un ítem y limita el porcentaje general', async () => {
    const body = {
      paymentTerms: '30 días',
      generalDiscount: { percentage: 150, reason: 'Volumen' },
      itemDiscounts: [{ itemId: 1, percentage: 10 }],
    };

    await expect(detailsOf(body)).resolves.toEqual([
      { field: 'generalDiscount.percentage', message: PERCENTAGE },
      { field: 'itemDiscounts[0].reason', message: REASON },
    ]);
  });

  it('rechaza un campo que el contrato no define', async () => {
    const details = await detailsOf({ paymentTerms: '30 días', profitMargin: 10 });

    expect(details.map((detail) => detail.field)).toEqual(['profitMargin']);
  });
});

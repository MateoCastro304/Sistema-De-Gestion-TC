import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { DismissQuoteRequestRequestDto } from './dismiss-quote-request.request.dto';

/** El mismo ValidationPipe global de la aplicación. */
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) => ValidationExceptionFactory.create(errors),
});

const transform = (body: unknown): Promise<DismissQuoteRequestRequestDto> =>
  pipe.transform(body, { type: 'body', metatype: DismissQuoteRequestRequestDto });

const detailsOf = async (body: unknown) => {
  try {
    await transform(body);
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { details: unknown[] }).details;
    }
    throw error;
  }
  return [];
};

const MISSING = [{ field: 'reason', message: 'Ingresá el motivo de la desestimación' }];

describe('DismissQuoteRequestRequestDto', () => {
  it.each([
    ['sin motivo', {}],
    ['vacío', { reason: '' }],
    ['solo espacios', { reason: '   ' }],
    ['nulo', { reason: null }],
    ['un número', { reason: 5 }],
  ])('pide el motivo cuando llega %s', async (_case, body) => {
    await expect(detailsOf(body)).resolves.toEqual(MISSING);
  });

  it('rechaza un motivo de 501 caracteres', async () => {
    await expect(detailsOf({ reason: 'a'.repeat(501) })).resolves.toEqual([
      { field: 'reason', message: 'El motivo admite hasta 500 caracteres' },
    ]);
  });

  it('acepta 500 caracteres y recorta los espacios de los extremos', async () => {
    const reason = 'a'.repeat(500);

    await expect(transform({ reason: `  ${reason}  ` })).resolves.toEqual({ reason });
  });
});

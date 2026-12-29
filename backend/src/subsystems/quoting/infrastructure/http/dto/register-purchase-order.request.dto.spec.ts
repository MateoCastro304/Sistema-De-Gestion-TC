import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { RegisterPurchaseOrderRequestDto } from './register-purchase-order.request.dto';

// La misma configuración que app.setup.ts, para ver el 400 que ve el cliente.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) => ValidationExceptionFactory.create(errors),
});

const body = (overrides: Record<string, unknown> = {}) => ({
  type: 'FORMAL',
  number: '4587',
  date: '2026-12-14',
  documentId: '9d2e4f60-7a81-4b3c-9e5d-1f2a3b4c5d6e',
  notes: null,
  items: [{ itemId: 41, agreedUnitPrice: 87300 }],
  ...overrides,
});

async function detailsOf(payload: Record<string, unknown>): Promise<{ field: string; message: string }[]> {
  try {
    await pipe.transform(payload, { type: 'body', metatype: RegisterPurchaseOrderRequestDto });
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { details: { field: string; message: string }[] }).details;
    }
    throw error;
  }
  return [];
}

describe('RegisterPurchaseOrderRequestDto', () => {
  it('acepta una orden formal completa', async () => {
    expect(await detailsOf(body())).toEqual([]);
  });

  it('acepta una orden informal sin número ni documento, con observaciones', async () => {
    expect(
      await detailsOf(body({ type: 'INFORMAL', number: null, documentId: null, notes: 'Lo negoció por teléfono' })),
    ).toEqual([]);
  });

  it('acepta que el número, el documento y las observaciones no vengan', async () => {
    const { number: _number, documentId: _documentId, notes: _notes, ...minimal } = body();

    expect(await detailsOf(minimal)).toEqual([]);
  });

  it('un texto vacío cuenta como ausente: llega al dominio como null', async () => {
    const dto = (await pipe.transform(body({ number: '', notes: '   ' }), {
      type: 'body',
      metatype: RegisterPurchaseOrderRequestDto,
    })) as RegisterPurchaseOrderRequestDto;

    expect(dto).toMatchObject({ number: null, notes: null });
  });

  it('rechaza un tipo ausente', async () => {
    const { type: _type, ...withoutType } = body();

    expect((await detailsOf(withoutType)).map((detail) => detail.field)).toEqual(['type']);
  });

  it('rechaza un tipo que no es formal ni informal', async () => {
    expect((await detailsOf(body({ type: 'OTRO' }))).map((detail) => detail.field)).toEqual(['type']);
  });

  it('rechaza una fecha con otro formato y un documento que no es un UUID', async () => {
    expect((await detailsOf(body({ date: '14/12/2026', documentId: 'abc' }))).map((detail) => detail.field)).toEqual([
      'date',
      'documentId',
    ]);
  });

  it('rechaza un número de más de 60 caracteres y observaciones de más de 1000', async () => {
    expect(await detailsOf(body({ number: 'x'.repeat(61), notes: 'y'.repeat(1001) }))).toEqual([
      { field: 'number', message: 'Tiene que tener hasta 60 caracteres' },
      { field: 'notes', message: 'Tiene que tener hasta 1000 caracteres' },
    ]);
    expect(await detailsOf(body({ number: 'x'.repeat(60), notes: 'y'.repeat(1000) }))).toEqual([]);
  });

  it('informa la ruta completa del renglón inválido', async () => {
    expect(
      await detailsOf(
        body({
          items: [
            { itemId: 41, agreedUnitPrice: 100 },
            { itemId: 'x', agreedUnitPrice: 'barato' },
          ],
        }),
      ),
    ).toEqual([
      { field: 'items[1].itemId', message: 'El ítem no es de esta cotización' },
      { field: 'items[1].agreedUnitPrice', message: 'Tiene que ser un número mayor a 0 (hasta dos decimales)' },
    ]);
  });

  it('rechaza un renglón sin precio', async () => {
    expect(await detailsOf(body({ items: [{ itemId: 41 }] }))).toEqual([
      { field: 'items[0].agreedUnitPrice', message: 'Tiene que ser un número mayor a 0 (hasta dos decimales)' },
    ]);
  });

  it('exige que los ítems sean una lista, aunque esté vacía la resuelve el dominio', async () => {
    expect(await detailsOf(body({ items: [] }))).toEqual([]);
    expect(await detailsOf(body({ items: undefined }))).toEqual([
      { field: 'items', message: 'Tiene que adjudicarse al menos un ítem' },
    ]);
  });

  it('rechaza un campo que el contrato no define', async () => {
    expect((await detailsOf(body({ total: 1 }))).map((detail) => detail.field)).toEqual(['total']);
  });
});

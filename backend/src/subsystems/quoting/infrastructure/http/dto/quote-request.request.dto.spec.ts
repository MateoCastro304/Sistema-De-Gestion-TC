import { BadRequestException, Type, ValidationPipe } from '@nestjs/common';
import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { ListQuoteRequestsRequestDto } from './list-quote-requests.request.dto';
import { RegisterQuoteRequestRequestDto } from './register-quote-request.request.dto';
import { RequestDocumentUploadRequestDto } from './request-document-upload.request.dto';

type Detail = { field: string; message: string };

/** El mismo ValidationPipe global de la aplicación. */
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) => ValidationExceptionFactory.create(errors),
});

const detailsOf = async (metatype: Type<unknown>, value: unknown, type: 'body' | 'query' = 'body') => {
  try {
    await pipe.transform(value, { type, metatype });
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { details: Detail[] }).details;
    }
    throw error;
  }
  return [];
};

const aBody = (overrides: Record<string, unknown> = {}) => ({
  factoryId: '1',
  managerId: '2',
  requestDate: '2026-11-19',
  customerReference: '4512',
  description: 'Eje de transmisión',
  assigneeId: 3,
  ...overrides,
});

const REQUESTER = { field: 'managerId', message: 'Elegí el encargado cliente solicitante' };

describe('RegisterQuoteRequestRequestDto', () => {
  it('acepta un pedido completo y uno sin referencia del cliente', async () => {
    await expect(detailsOf(RegisterQuoteRequestRequestDto, aBody())).resolves.toEqual([]);
    await expect(detailsOf(RegisterQuoteRequestRequestDto, aBody({ customerReference: null }))).resolves.toEqual([]);
  });

  it('acepta los identificadores del encargado como enteros, como declara el contrato', async () => {
    await expect(detailsOf(RegisterQuoteRequestRequestDto, aBody({ factoryId: 1, managerId: 2 }))).resolves.toEqual([]);
  });

  it('informa un error por cada dato obligatorio que falta', async () => {
    await expect(detailsOf(RegisterQuoteRequestRequestDto, {})).resolves.toEqual([
      REQUESTER,
      { field: 'requestDate', message: 'Ingresá la fecha de solicitud' },
      { field: 'description', message: 'Describí el trabajo solicitado' },
      { field: 'assigneeId', message: 'Elegí el Encargado de Cotización al que se asigna' },
    ]);
  });

  it.each([
    { factoryId: undefined },
    { factoryId: 'abc' },
    { factoryId: 1.5 },
    { factoryId: true },
    { managerId: '' },
    { managerId: -1 },
    { managerId: 2147483648 },
    { managerId: '1.5' },
    { managerId: '2147483648' },
  ])('señala en managerId el identificador inválido %o', async (overrides) => {
    await expect(detailsOf(RegisterQuoteRequestRequestDto, aBody(overrides))).resolves.toEqual([REQUESTER]);
  });

  it('trata como faltante una descripción de solo espacios', async () => {
    await expect(detailsOf(RegisterQuoteRequestRequestDto, aBody({ description: '   ' }))).resolves.toEqual([
      { field: 'description', message: 'Describí el trabajo solicitado' },
    ]);
  });

  it.each([
    ['requestDate', 20261119],
    ['customerReference', 4512],
    ['description', 7],
    ['assigneeId', '3'],
  ])('rechaza %s con otro tipo', async (field, value) => {
    await expect(detailsOf(RegisterQuoteRequestRequestDto, aBody({ [field]: value }))).resolves.toEqual([
      { field, message: 'Valor inválido' },
    ]);
  });
});

describe('RequestDocumentUploadRequestDto', () => {
  const aDocument = (overrides: Record<string, unknown> = {}) => ({
    type: 'MODEL_3D',
    fileName: 'brida.step',
    mimeType: 'application/step',
    sizeBytes: 1024,
    ...overrides,
  });

  it('acepta un pedido completo', async () => {
    await expect(detailsOf(RequestDocumentUploadRequestDto, aDocument())).resolves.toEqual([]);
  });

  it.each(['type', 'fileName', 'mimeType', 'sizeBytes'])('pide %s si falta', async (field) => {
    await expect(detailsOf(RequestDocumentUploadRequestDto, aDocument({ [field]: undefined }))).resolves.toEqual([
      { field, message: 'Ingresá el dato' },
    ]);
  });

  it.each([
    ['type', 'FOTO'],
    ['type', 'PURCHASE_ORDER'],
    ['type', 'QUOTE_DOCUMENT'],
    ['mimeType', 'a'.repeat(101)],
    ['sizeBytes', 1.5],
  ])('rechaza un %s inválido', async (field, value) => {
    await expect(detailsOf(RequestDocumentUploadRequestDto, aDocument({ [field]: value }))).resolves.toEqual([
      { field, message: 'Valor inválido' },
    ]);
  });
});

describe('ListQuoteRequestsRequestDto', () => {
  it('usa la primera página de 20 si no se pide otra cosa', async () => {
    const query = (await pipe.transform({}, { type: 'query', metatype: ListQuoteRequestsRequestDto })) as unknown;

    expect(query).toMatchObject({ page: 1, limit: 20 });
  });

  it.each([
    ['page', '0'],
    ['page', '1e20'],
    ['page', 'abc'],
    ['limit', '0'],
    ['limit', '101'],
    ['limit', 'diez'],
    ['search', 'a'.repeat(121)],
  ])('rechaza %s = "%s" señalando el parámetro', async (field, value) => {
    const details = await detailsOf(ListQuoteRequestsRequestDto, { [field]: value }, 'query');

    expect(details.map((detail) => detail.field)).toEqual([field]);
  });
});

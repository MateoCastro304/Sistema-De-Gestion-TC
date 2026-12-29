import { ArgumentsHost, Logger } from '@nestjs/common';
import { DomainError } from '../../../../../shared/domain/errors/domain.error';
import { QuotingDomainErrorFilter } from './quoting-domain-error.filter';

class CodedError extends DomainError {
  constructor(
    readonly code: string,
    readonly field?: string,
  ) {
    super('mensaje en español');
  }
}

function respondTo(error: DomainError) {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({ getRequest: () => ({ url: '/quotations/1/items' }), getResponse: () => ({ status }) }),
  } as unknown as ArgumentsHost;

  new QuotingDomainErrorFilter().catch(error, host);

  return { status: status.mock.calls[0][0] as number, body: json.mock.calls[0][0] as Record<string, unknown> };
}

describe('QuotingDomainErrorFilter', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  it.each([
    ['VALIDATION_ERROR', 400, 'Bad Request'],
    ['QUOTATION_NOT_FOUND', 404, 'Not Found'],
    ['QUOTATION_ITEM_NOT_FOUND', 404, 'Not Found'],
    ['MATERIAL_NOT_FOUND', 404, 'Not Found'],
    ['PROCESS_TYPE_NOT_FOUND', 404, 'Not Found'],
    ['SUPPLIER_NOT_FOUND', 404, 'Not Found'],
    ['PART_NOT_FOUND', 404, 'Not Found'],
    ['FILE_NOT_FOUND', 404, 'Not Found'],
    ['FACTORY_NOT_FOUND', 404, 'Not Found'],
    ['QUOTATION_NOT_DRAFT', 409, 'Conflict'],
    ['PART_ALREADY_EXISTS', 409, 'Conflict'],
    ['PART_DRAWING_EXISTS', 409, 'Conflict'],
    ['FILE_BELONGS_TO_OTHER_PART', 409, 'Conflict'],
    ['QUOTATION_REQUEST_CLOSED', 409, 'Conflict'],
    ['QUOTATION_REQUEST_NOT_FOUND', 404, 'Not Found'],
    ['QUOTATION_REQUEST_NOT_DISMISSABLE', 409, 'Conflict'],
    ['QUOTATION_NOT_QUOTED', 409, 'Conflict'],
    ['QUOTATION_EXPIRED', 409, 'Conflict'],
    ['FILE_NOT_UPLOADED', 409, 'Conflict'],
    ['FILE_SIZE_MISMATCH', 422, 'Unprocessable Content'],
    ['QUOTATION_WITHOUT_ITEMS', 422, 'Unprocessable Content'],
    ['PAYMENT_TERMS_REQUIRED', 422, 'Unprocessable Content'],
    ['ASSEMBLY_WITHOUT_COMPONENTS', 422, 'Unprocessable Content'],
    ['ITEM_WITHOUT_COST', 422, 'Unprocessable Content'],
    ['QUOTATION_NOT_ISSUED', 409, 'Conflict'],
    ['REPORT_GENERATION_FAILED', 502, 'Bad Gateway'],
  ])('traduce %s a %i', (code, status, name) => {
    const response = respondTo(new CodedError(code));

    expect(response.status).toBe(status);
    expect(response.body).toMatchObject({ statusCode: status, error: name, code, path: '/quotations/1/items' });
  });

  it('informa el campo en `details` cuando el error lo trae, y no lo inventa cuando no', () => {
    expect(respondTo(new CodedError('PART_ALREADY_EXISTS', 'part.drawingNumber')).body.details).toEqual([
      { field: 'part.drawingNumber', message: 'mensaje en español' },
    ]);
    expect(respondTo(new CodedError('QUOTATION_NOT_DRAFT')).body).not.toHaveProperty('details');
  });

  it('informa todos los campos de una validación que trae varios', () => {
    const error = new (class extends DomainError {
      readonly code = 'VALIDATION_ERROR';
      readonly field = 'painting.liters';
      readonly details = [
        { field: 'painting.liters', message: 'uno' },
        { field: 'painting.hourlyRate', message: 'dos' },
      ];
    })('uno');

    expect(respondTo(error).body.details).toEqual(error.details);
  });

  it('informa en `details` todos los datos inválidos cuando el error los trae juntos', () => {
    const issues = [
      { field: 'number', message: 'Ingresá el número de la orden de compra' },
      { field: 'date', message: 'Ingresá la fecha de la orden de compra' },
    ];

    expect(respondTo(Object.assign(new CodedError('VALIDATION_ERROR', 'number'), { issues })).body.details).toEqual(
      issues,
    );
    expect(respondTo(Object.assign(new CodedError('VALIDATION_ERROR'), { details: issues })).body.details).toEqual(
      issues,
    );
  });

  it('informa las cotizaciones que impiden desestimar', () => {
    const blockingQuotations = [{ id: 1, code: 'COT-123-1', status: 'QUOTED', expiresAt: '2026-12-10' }];
    const error = Object.assign(new CodedError('QUOTATION_REQUEST_NOT_DISMISSABLE'), { blockingQuotations });

    expect(respondTo(error).body.blockingQuotations).toEqual(blockingQuotations);
  });

  it('un code que no figura sale como 500', () => {
    expect(respondTo(new CodedError('OTRO')).status).toBe(500);
  });
});

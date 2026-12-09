import { ArgumentsHost, BadRequestException, ForbiddenException, Logger } from '@nestjs/common';
import { BusinessRuleError } from '../../domain/errors/business-rule.error';
import { ConflictError } from '../../domain/errors/conflict.error';
import { DomainError } from '../../domain/errors/domain.error';
import { DomainValidationError } from '../../domain/errors/domain-validation.error';
import { NotFoundError } from '../../domain/errors/not-found.error';
import { ValidationError } from '../../domain/errors/validation.error';
import { AllExceptionsFilter } from './all-exceptions.filter';

class SampleValidation extends ValidationError {
  readonly code = 'VALIDATION_ERROR';
}
class SampleNotFound extends NotFoundError {
  readonly code = 'SAMPLE_NOT_FOUND';
}
class SampleConflict extends ConflictError {
  readonly code = 'SAMPLE_CLOSED';
}
class SampleRule extends BusinessRuleError {
  readonly code = 'SAMPLE_INACTIVE';
}
class LooseDomainError extends DomainError {}

describe('AllExceptionsFilter', () => {
  const status = jest.fn();
  const json = jest.fn();
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
      getRequest: () => ({ url: '/samples' }),
    }),
  } as unknown as ArgumentsHost;

  const bodyOf = (exception: unknown): Record<string, unknown> => {
    new AllExceptionsFilter().catch(exception, host);
    const [[body]] = json.mock.calls as [[Record<string, unknown>]];
    return body;
  };

  beforeEach(() => {
    status.mockReset().mockReturnValue({ json });
    json.mockReset();
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it.each([
    [new SampleNotFound('No existe.'), 404, 'Not Found', 'SAMPLE_NOT_FOUND'],
    [new SampleConflict('Está cerrada.'), 409, 'Conflict', 'SAMPLE_CLOSED'],
    [new SampleRule('Está dada de baja.'), 422, 'Unprocessable Content', 'SAMPLE_INACTIVE'],
  ])('traduce %o con su status y code', (exception, statusCode, error, code) => {
    const body = bodyOf(exception);

    expect(status).toHaveBeenCalledWith(statusCode);
    expect(body).toMatchObject({ statusCode, error, code, message: exception.message, path: '/samples' });
    expect(body).not.toHaveProperty('details');
  });

  it('traduce un error de validación a 400 con sus details', () => {
    const details = [{ field: 'requestDate', message: 'La fecha de solicitud no puede ser futura' }];

    const body = bodyOf(new SampleValidation('Los datos enviados no son válidos.', details));

    expect(body).toMatchObject({ statusCode: 400, error: 'Bad Request', code: 'VALIDATION_ERROR', details });
  });

  it.each([new LooseDomainError('x'), new DomainValidationError('x'), new Error('x')])(
    'mantiene el 500 sin detalle para %o, fuera de las familias',
    (exception) => {
      const body = bodyOf(exception);

      expect(body).toMatchObject({
        statusCode: 500,
        error: 'Internal Server Error',
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Unexpected error.',
      });
      expect(body).not.toHaveProperty('details');
    },
  );

  it('mantiene el cuerpo de una HttpException con code y details', () => {
    const details = [{ field: 'name', message: 'Ingresá el nombre' }];

    const body = bodyOf(
      new BadRequestException({ message: 'Los datos enviados no son válidos.', code: 'VALIDATION_ERROR', details }),
    );

    expect(body).toMatchObject({ statusCode: 400, code: 'VALIDATION_ERROR', details });
  });

  it('mantiene el formato de una HttpException simple', () => {
    const body = bodyOf(new ForbiddenException('No permitido'));

    expect(body).toMatchObject({ statusCode: 403, error: 'Forbidden', message: 'No permitido' });
    expect(body).not.toHaveProperty('code');
  });
});

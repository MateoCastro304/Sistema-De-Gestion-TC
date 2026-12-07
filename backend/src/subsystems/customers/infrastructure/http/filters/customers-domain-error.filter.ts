import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Request, Response } from 'express';
import { FactoryCodeTaken } from '../../../core/domain/errors/factory-code-taken.error';
import { FactoryCuitTaken } from '../../../core/domain/errors/factory-cuit-taken.error';
import { FactoryHasActiveQuotations } from '../../../core/domain/errors/factory-has-active-quotations.error';
import { FactoryInactive } from '../../../core/domain/errors/factory-inactive.error';
import { FactoryNameTaken } from '../../../core/domain/errors/factory-name-taken.error';
import { FactoryNotFound } from '../../../core/domain/errors/factory-not-found.error';
import { FactoryValidationError } from '../../../core/domain/errors/factory-validation.error';
import { ManagerAlreadyExists } from '../../../core/domain/errors/manager-already-exists.error';
import { ManagerInactive } from '../../../core/domain/errors/manager-inactive.error';
import { ManagerNotFound } from '../../../core/domain/errors/manager-not-found.error';
import { ManagerValidationError } from '../../../core/domain/errors/manager-validation.error';

type HandledError =
  | FactoryNotFound
  | ManagerNotFound
  | FactoryInactive
  | ManagerInactive
  | FactoryCodeTaken
  | FactoryCuitTaken
  | FactoryNameTaken
  | ManagerAlreadyExists
  | FactoryHasActiveQuotations
  | FactoryValidationError
  | ManagerValidationError;

/**
 * Traduce los errores de dominio de fábricas y encargados al cuerpo de error del contrato (§5.2):
 * `code`, `message`, `details` donde corresponde, `path` y `timestamp`. Solo atrapa estas clases.
 */
@Catch(
  FactoryNotFound,
  ManagerNotFound,
  FactoryInactive,
  ManagerInactive,
  FactoryCodeTaken,
  FactoryCuitTaken,
  FactoryNameTaken,
  ManagerAlreadyExists,
  FactoryHasActiveQuotations,
  FactoryValidationError,
  ManagerValidationError,
)
export class CustomersDomainErrorFilter implements ExceptionFilter {
  private static readonly NAMES: Record<number, string> = {
    [HttpStatus.BAD_REQUEST]: 'Bad Request',
    [HttpStatus.NOT_FOUND]: 'Not Found',
    [HttpStatus.CONFLICT]: 'Conflict',
  };

  catch(exception: HandledError, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const status = CustomersDomainErrorFilter.statusOf(exception);
    const field = 'field' in exception ? exception.field : undefined;

    ctx
      .getResponse<Response>()
      .status(status)
      .json({
        statusCode: status,
        error: CustomersDomainErrorFilter.NAMES[status],
        code: exception.code,
        message: exception.message,
        path: request.url,
        timestamp: new Date().toISOString(),
        ...(field ? { details: [{ field, message: exception.message }] } : {}),
        ...(exception instanceof FactoryHasActiveQuotations
          ? { blockingQuotations: exception.blockingQuotations }
          : {}),
      });
  }

  private static statusOf(exception: HandledError): HttpStatus {
    if (exception instanceof FactoryValidationError || exception instanceof ManagerValidationError) {
      return HttpStatus.BAD_REQUEST;
    }
    if (exception instanceof FactoryNotFound || exception instanceof ManagerNotFound) {
      return HttpStatus.NOT_FOUND;
    }
    return HttpStatus.CONFLICT;
  }
}

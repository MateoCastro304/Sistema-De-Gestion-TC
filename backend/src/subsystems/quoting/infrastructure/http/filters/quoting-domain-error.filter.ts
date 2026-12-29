import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus, Logger } from '@nestjs/common';
import { Request, Response } from 'express';
import { DomainError } from '../../../../../shared/domain/errors/domain.error';
import type { ErrorDetail } from '../../../../../shared/domain/errors/error-detail';

type CodedError = DomainError & {
  code?: string;
  field?: string;
  /** Varios datos inválidos juntos (la orden de compra, el archivo). */
  issues?: readonly ErrorDetail[];
  details?: readonly ErrorDetail[];
  /** Las cotizaciones que impiden desestimar una solicitud. */
  blockingQuotations?: readonly unknown[];
};

const NOT_FOUND = new Set([
  'QUOTATION_NOT_FOUND',
  'QUOTATION_ITEM_NOT_FOUND',
  'MATERIAL_NOT_FOUND',
  'PROCESS_TYPE_NOT_FOUND',
  'SUPPLIER_NOT_FOUND',
  'PART_NOT_FOUND',
  'FILE_NOT_FOUND',
  'FACTORY_NOT_FOUND',
  'QUOTATION_REQUEST_NOT_FOUND',
]);
const CONFLICT = new Set([
  'QUOTATION_NOT_DRAFT',
  'PART_ALREADY_EXISTS',
  'PART_DRAWING_EXISTS',
  'FILE_BELONGS_TO_OTHER_PART',
  'QUOTATION_REQUEST_CLOSED',
  'QUOTATION_REQUEST_NOT_DISMISSABLE',
  'QUOTATION_NOT_QUOTED',
  'QUOTATION_EXPIRED',
  'FILE_NOT_UPLOADED',
  'QUOTATION_NOT_ISSUED',
]);
/** Un servicio del que depende el pedido no pudo cumplirlo: se puede reintentar. */
const BAD_GATEWAY = new Set(['REPORT_GENERATION_FAILED']);
const UNPROCESSABLE = new Set([
  'QUOTATION_WITHOUT_ITEMS',
  'PAYMENT_TERMS_REQUIRED',
  'ASSEMBLY_WITHOUT_COMPONENTS',
  'ITEM_WITHOUT_COST',
  'FILE_SIZE_MISMATCH',
]);

const NAMES: Record<number, string> = {
  [HttpStatus.BAD_REQUEST]: 'Bad Request',
  [HttpStatus.NOT_FOUND]: 'Not Found',
  [HttpStatus.CONFLICT]: 'Conflict',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'Unprocessable Content',
  [HttpStatus.BAD_GATEWAY]: 'Bad Gateway',
};

/**
 * Traduce al cuerpo de error del contrato (§5.2) los errores de dominio que salen de los endpoints de cotizaciones.
 * Algunos nacen en otros subsistemas (piezas, archivos): se reconocen por su `code`, no por su clase, porque `quoting`
 * no importa errores ajenos. Un `code` que no figura acá se informa como 500 y queda en el log.
 */
@Catch(DomainError)
export class QuotingDomainErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger(QuotingDomainErrorFilter.name);

  catch(exception: CodedError, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const status = QuotingDomainErrorFilter.statusOf(exception);

    if (status === HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(`DomainError sin traducir: ${exception.name} - ${exception.message}`, exception.stack);
    }
    ctx
      .getResponse<Response>()
      .status(status)
      .json({
        statusCode: status,
        error: NAMES[status] ?? 'Internal Server Error',
        code: exception.code,
        message: exception.message,
        path: request.url,
        timestamp: new Date().toISOString(),
        ...QuotingDomainErrorFilter.detailsOf(exception),
        ...(exception.blockingQuotations ? { blockingQuotations: exception.blockingQuotations } : {}),
      });
  }

  /** Una validación puede informar varios campos; los demás errores, a lo sumo el suyo. */
  private static detailsOf(exception: CodedError): { details?: readonly ErrorDetail[] } {
    const listed = exception.issues ?? exception.details;
    if (listed && listed.length > 0) return { details: listed };
    return exception.field ? { details: [{ field: exception.field, message: exception.message }] } : {};
  }

  private static statusOf(exception: CodedError): HttpStatus {
    if (exception.code === 'VALIDATION_ERROR') return HttpStatus.BAD_REQUEST;
    if (exception.code && NOT_FOUND.has(exception.code)) return HttpStatus.NOT_FOUND;
    if (exception.code && CONFLICT.has(exception.code)) return HttpStatus.CONFLICT;
    if (exception.code && UNPROCESSABLE.has(exception.code)) return HttpStatus.UNPROCESSABLE_ENTITY;
    if (exception.code && BAD_GATEWAY.has(exception.code)) return HttpStatus.BAD_GATEWAY;
    return HttpStatus.INTERNAL_SERVER_ERROR;
  }
}

import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Request, Response } from 'express';
import { InvalidCurrentPassword } from '../../../core/domain/errors/invalid-current-password.error';
import { PasswordPolicyViolation } from '../../../core/domain/errors/password-policy-violation.error';
import { PasswordReused } from '../../../core/domain/errors/password-reused.error';

type HandledError = PasswordPolicyViolation | InvalidCurrentPassword | PasswordReused;

/**
 * Traduce los errores del cambio de contraseña al 400 del contrato (§3.1):
 * `VALIDATION_ERROR` para la política de la contraseña nueva, y
 * `INVALID_CURRENT_PASSWORD` y `PASSWORD_REUSED` con su propio `code`. Todos
 * llevan un `details` con el campo y el mensaje que el formulario marca debajo
 * de cada campo. Los errores de sesión (401) los traduce `IdentityDomainErrorFilter`.
 */
@Catch(PasswordPolicyViolation, InvalidCurrentPassword, PasswordReused)
export class ChangePasswordExceptionFilter implements ExceptionFilter {
  catch(exception: HandledError, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const isPolicy = exception instanceof PasswordPolicyViolation;

    response.status(HttpStatus.BAD_REQUEST).json({
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'Bad Request',
      code: exception.code,
      message: isPolicy ? 'Los datos enviados no son válidos.' : exception.message,
      path: request.url,
      timestamp: new Date().toISOString(),
      details: [{ field: exception.field, message: exception.message }],
    });
  }
}

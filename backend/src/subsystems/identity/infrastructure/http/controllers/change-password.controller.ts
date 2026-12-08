import { Body, Controller, HttpCode, HttpStatus, Post, UseFilters } from '@nestjs/common';
import type { AuthenticatedUser } from '../../../../../shared/domain/authenticated-user';
import { AnyAuthenticatedUser, CurrentUser } from '../../../../../shared/http/auth/auth.decorators';
import { ChangePassword } from '../../../core/application/use-cases/change-password.use-case';
import { ChangePasswordRequestDto } from '../dto/change-password.request.dto';
import { ChangePasswordExceptionFilter } from '../filters/change-password-exception.filter';
import { IdentityDomainErrorFilter } from '../filters/identity-domain-error.filter';

/**
 * Cambio de contraseña propia (CU-54, contrato §3.1). Lo puede hacer cualquier
 * usuario con sesión: no hay un permiso que lo habilite. Va en un controller
 * aparte de `AuthController`, que es `@Public()` entero.
 */
@Controller('auth')
@AnyAuthenticatedUser()
@UseFilters(IdentityDomainErrorFilter, ChangePasswordExceptionFilter)
export class ChangePasswordController {
  constructor(private readonly changePassword: ChangePassword) {}

  @Post('change-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  async change(@Body() body: ChangePasswordRequestDto, @CurrentUser() user: AuthenticatedUser): Promise<void> {
    await this.changePassword.execute({
      userId: user.userId,
      sessionId: user.sessionId,
      currentPassword: body.currentPassword,
      newPassword: body.newPassword,
    });
  }
}

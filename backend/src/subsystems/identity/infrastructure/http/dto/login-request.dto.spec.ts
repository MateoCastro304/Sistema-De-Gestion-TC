import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { LoginRequestDto } from './login-request.dto';

// La misma configuración que app.setup.ts, para ver el 400 que ve el cliente.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) => ValidationExceptionFactory.create(errors),
});

async function detailsOf(body: Record<string, unknown>): Promise<{ field: string; message: string }[]> {
  try {
    await pipe.transform(body, { type: 'body', metatype: LoginRequestDto });
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { details: { field: string; message: string }[] }).details;
    }
    throw error;
  }
  return [];
}

describe('LoginRequestDto', () => {
  it('pide el usuario y la contraseña si faltan', async () => {
    await expect(detailsOf({})).resolves.toEqual([
      { field: 'username', message: 'Ingresá tu nombre de usuario' },
      { field: 'password', message: 'Ingresá tu contraseña' },
    ]);
  });
});

import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ValidationExceptionFactory } from '../../../../../shared/http/validation-exception.factory';
import { ChangePasswordRequestDto } from './change-password.request.dto';

// La misma configuración que app.setup.ts, para ver el 400 que ve el cliente.
const pipe = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  exceptionFactory: (errors) => ValidationExceptionFactory.create(errors),
});

async function detailsOf(value: object) {
  try {
    await pipe.transform(value, { type: 'body', metatype: ChangePasswordRequestDto });
  } catch (error) {
    if (error instanceof BadRequestException) {
      return (error.getResponse() as { details: { field: string; message: string }[] }).details;
    }
    throw error;
  }
  return null;
}

const valid = { currentPassword: 'Castro1977', newPassword: 'Torno2026x' };
const CURRENT_REQUIRED = { field: 'currentPassword', message: 'Ingresá tu contraseña actual' };
const NEW_REQUIRED = { field: 'newPassword', message: 'Ingresá la nueva contraseña' };

describe('ChangePasswordRequestDto (POST /auth/change-password body)', () => {
  it('accepts the contract example', async () => {
    expect(await detailsOf(valid)).toBeNull();
  });

  it('accepts passwords made only of spaces: they are not empty', async () => {
    expect(await detailsOf({ currentPassword: '        ', newPassword: '   ' })).toBeNull();
  });

  it('reports an empty current password', async () => {
    expect(await detailsOf({ ...valid, currentPassword: '' })).toEqual([CURRENT_REQUIRED]);
  });

  it('reports an empty new password', async () => {
    expect(await detailsOf({ ...valid, newPassword: '' })).toEqual([NEW_REQUIRED]);
  });

  it('reports both fields when both are empty, in any order', async () => {
    expect(await detailsOf({ currentPassword: '', newPassword: '' })).toEqual(
      expect.arrayContaining([CURRENT_REQUIRED, NEW_REQUIRED]),
    );
  });

  it.each([
    ['missing', undefined],
    ['not a string', 123],
  ])('treats a current password that is %s as empty', async (_case, currentPassword) => {
    expect(await detailsOf({ ...valid, currentPassword })).toEqual([CURRENT_REQUIRED]);
  });

  it.each([
    ['missing', undefined],
    ['not a string', 12345678],
  ])('treats a new password that is %s as empty', async (_case, newPassword) => {
    expect(await detailsOf({ ...valid, newPassword })).toEqual([NEW_REQUIRED]);
  });

  it('rejects a field that is not part of the contract', async () => {
    const details = await detailsOf({ ...valid, confirmPassword: 'Torno2026x' });

    expect(details).toEqual([expect.objectContaining({ field: 'confirmPassword' })]);
  });
});

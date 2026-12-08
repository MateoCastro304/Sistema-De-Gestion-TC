import { IsNotEmpty, IsString } from 'class-validator';

/**
 * Body de `POST /auth/change-password` (CU-54). Solo se valida la forma: un
 * campo ausente, que no sea texto o que esté vacío es un 400 con el mensaje del
 * contrato. Las contraseñas no se recortan: una de solo espacios no está vacía,
 * la actual se compara tal cual y la nueva pasa por la política del dominio.
 * La política de la contraseña nueva (largo, número) vive en `NewPassword`.
 */
export class ChangePasswordRequestDto {
  @IsNotEmpty({ message: 'Ingresá tu contraseña actual' })
  @IsString({ message: 'Ingresá tu contraseña actual' })
  currentPassword!: string;

  @IsNotEmpty({ message: 'Ingresá la nueva contraseña' })
  @IsString({ message: 'Ingresá la nueva contraseña' })
  newPassword!: string;
}

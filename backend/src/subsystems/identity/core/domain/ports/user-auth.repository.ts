import { AuthUser } from '../entities/auth-user.entity';

/**
 * Usuarios para autenticar y autorizar: se leen con sus credenciales y, desde el
 * cambio de contraseña, la credencial también se escribe acá. El ABMC de
 * usuarios tiene su propio repositorio.
 */
export abstract class UserAuthRepository {
  /** Busca por username sin distinguir mayúsculas; `null` si no existe. */
  abstract findByUsername(username: string): Promise<AuthUser | null>;

  /** Busca por id con sus roles y permisos vigentes; `null` si no existe. */
  abstract findById(userId: number): Promise<AuthUser | null>;

  /** Reemplaza solo el hash de la contraseña del usuario: no toca sus roles ni sus demás datos. */
  abstract changePasswordHash(userId: number, passwordHash: string): Promise<void>;
}

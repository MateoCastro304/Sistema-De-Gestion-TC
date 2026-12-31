// Sin imports de otros archivos de src/: el Dockerfile copia este archivo a la imagen de
// producción, que no tiene src/, para que `migrate` (prisma.config.ts) lo use.
import { readFileSync } from 'node:fs';

export type SecretName = (typeof FileSecrets.NAMES)[number];

/** El entorno con los secretos ya leídos, y lo que no se pudo leer. */
export interface ResolvedSecrets {
  env: Record<string, unknown>;
  errors: string[];
  /** El error de cada secreto que falló: quien valida no repite "falta X" por un archivo que ya falló. */
  failures: Partial<Record<SecretName, string>>;
}

/**
 * Secretos que pueden llegar como archivo (convención `_FILE` de la imagen de Postgres).
 * En dev van como variable (`JWT_SECRET=...`); en prod, como ruta a un secreto de Compose
 * (`JWT_SECRET_FILE=/run/secrets/jwt_secret`): así no aparecen en `docker inspect`.
 */
export class FileSecrets {
  static readonly NAMES = ['POSTGRES_PASSWORD', 'JWT_SECRET', 'JWT_REFRESH_SECRET'] as const;

  /** Carga en `X` el contenido del archivo de `X_FILE`. No toca el entorno recibido. */
  static resolve(env: Record<string, unknown>): ResolvedSecrets {
    const resolved = { ...env };
    const failures: Partial<Record<SecretName, string>> = {};

    for (const name of FileSecrets.NAMES) {
      // Las variables de entorno siempre llegan como texto.
      const path = env[`${name}_FILE`];
      if (typeof path !== 'string' || path === '') continue;

      if (env[name] !== undefined && env[name] !== '') {
        failures[name] = `${name}, ${name}_FILE: va una sola de las dos`;
        continue;
      }

      const value = FileSecrets.read(path);
      if (value === null) {
        failures[name] = `${name}_FILE: no se puede leer el archivo ${path}`;
      } else if (value === '') {
        failures[name] = `${name}_FILE: el archivo ${path} está vacío`;
      } else {
        resolved[name] = value;
      }
    }

    return { env: resolved, errors: Object.values(failures), failures };
  }

  /** Sin el salto de línea final que deja `echo` o un editor: sería parte del secreto. */
  private static read(path: string): string | null {
    try {
      return readFileSync(path, 'utf8').replace(/\r?\n$/, '');
    } catch {
      return null;
    }
  }
}

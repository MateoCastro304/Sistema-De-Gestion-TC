// Sin imports de otros archivos de src/ salvo file-secrets.ts: el Dockerfile copia estos dos
// archivos a la imagen de producción, que no tiene src/, para que `migrate` (prisma.config.ts) los use.
import { FileSecrets } from './file-secrets';

/**
 * La URL de conexión a Postgres. La usan la app (PrismaService), la validación del entorno y la
 * CLI de Prisma (prisma.config.ts), así que se arma en un solo lugar.
 */
export class DatabaseUrl {
  static readonly PARTS = ['POSTGRES_USER', 'POSTGRES_PASSWORD', 'POSTGRES_HOST', 'POSTGRES_DB'] as const;

  /**
   * `DATABASE_URL` si viene (dev, test, CI). Si no (prod), la arma con las partes, con la
   * contraseña de `POSTGRES_PASSWORD` o de `POSTGRES_PASSWORD_FILE`. Cada parte se encodea:
   * una `@` o una `/` en la contraseña ya no rompen la URL. Lanza si faltan datos.
   */
  static from(env: Record<string, unknown>): string {
    const direct = env.DATABASE_URL;
    if (typeof direct === 'string' && direct !== '') return direct;

    // Solo importa la contraseña: si falla otro secreto (un JWT), la URL se puede armar igual.
    const secrets = FileSecrets.resolve(env);
    const passwordFailure = secrets.failures.POSTGRES_PASSWORD;
    if (passwordFailure) throw new Error(passwordFailure);

    const missing = DatabaseUrl.PARTS.filter((part) => !DatabaseUrl.isSet(secrets.env[part]));
    if (missing.length > 0) {
      throw new Error(`DATABASE_URL: falta, o faltan las partes para armarla (${missing.join(', ')})`);
    }

    const [user, password, host, database] = DatabaseUrl.PARTS.map((part) =>
      encodeURIComponent(secrets.env[part] as string),
    );
    return `postgresql://${user}:${password}@${host}:5432/${database}`;
  }

  private static isSet(value: unknown): value is string {
    return typeof value === 'string' && value !== '';
  }
}

import 'reflect-metadata';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validate } from './env.validation';

const baseEnv = {
  NODE_ENV: 'test',
  PORT: '3000',
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
  JWT_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
};

describe('validate (auth variables)', () => {
  it('accepts the base environment without any auth variable (all have defaults)', () => {
    expect(() => validate(baseEnv)).not.toThrow();
  });

  it('accepts a full, valid auth configuration', () => {
    expect(() =>
      validate({
        ...baseEnv,
        SESSION_INACTIVITY_TTL: '30m',
        BCRYPT_COST: '12',
        COOKIE_REFRESH_NAME: 'refresh_token',
        COOKIE_REFRESH_PATH: '/api/auth',
        COOKIE_REFRESH_SAMESITE: 'Strict',
        COOKIE_SECURE: 'true',
        TRUST_PROXY: 'true',
        LOGIN_LOCK_THRESHOLD: '5',
        LOGIN_LOCK_WINDOW: '15m',
        LOGIN_LOCK_LADDER: '1m,5m,15m,1h',
        LOGIN_LOCK_USER_THRESHOLD: '25',
        LOGIN_LOCK_USER_WINDOW: '1h',
        LOGIN_LOCK_USER_LADDER: '15m',
      }),
    ).not.toThrow();
  });

  it.each([
    ['SESSION_INACTIVITY_TTL', 'soon'],
    ['BCRYPT_COST', '3'],
    ['BCRYPT_COST', '16'],
    ['BCRYPT_COST', 'high'],
    ['COOKIE_REFRESH_PATH', 'api/auth'],
    ['COOKIE_REFRESH_SAMESITE', 'sometimes'],
    ['COOKIE_SECURE', 'yes'],
    ['TRUST_PROXY', '1'],
    ['LOGIN_LOCK_THRESHOLD', '0'],
    ['LOGIN_LOCK_WINDOW', 'long'],
    ['LOGIN_LOCK_LADDER', '1m,,5m'],
    ['LOGIN_LOCK_LADDER', ''],
    ['LOGIN_LOCK_USER_THRESHOLD', 'many'],
    ['LOGIN_LOCK_USER_WINDOW', '1 hour'],
    ['LOGIN_LOCK_USER_LADDER', 'forever'],
  ])('rejects %s=%p and names the variable in the error', (name, value) => {
    expect(() => validate({ ...baseEnv, [name]: value })).toThrow(new RegExp(name));
  });

  it('rejects SameSite=None without Secure, which browsers discard', () => {
    expect(() => validate({ ...baseEnv, COOKIE_REFRESH_SAMESITE: 'None', COOKIE_SECURE: 'false' })).toThrow(
      /COOKIE_SECURE/,
    );
  });

  it('keeps rejecting an environment where the two JWT secrets match', () => {
    expect(() => validate({ ...baseEnv, JWT_REFRESH_SECRET: baseEnv.JWT_SECRET })).toThrow(/JWT_REFRESH_SECRET/);
  });
});

describe('validate (secrets as files)', () => {
  let dir: string;
  const { JWT_SECRET: _direct, ...envWithoutJwtSecret } = baseEnv;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'env-validation-'));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  function jwtSecretFile(content: string): string {
    const path = join(dir, 'jwt_secret');
    writeFileSync(path, content);
    return path;
  }

  it('returns the secret read from the file under its plain name', () => {
    const config = validate({ ...envWithoutJwtSecret, JWT_SECRET_FILE: jwtSecretFile('c'.repeat(32)) });

    expect(config.JWT_SECRET).toBe('c'.repeat(32));
  });

  it('validates the content of the file like a direct value', () => {
    expect(() => validate({ ...envWithoutJwtSecret, JWT_SECRET_FILE: jwtSecretFile('short') })).toThrow(
      /JWT_SECRET: .*32/,
    );
  });

  it('builds DATABASE_URL from the parts and the password file when it is not set (prod)', () => {
    const { DATABASE_URL: _url, ...envWithoutUrl } = baseEnv;
    const passwordFile = join(dir, 'db_password');
    writeFileSync(passwordFile, 'p@ss/word\n');

    const config = validate({
      ...envWithoutUrl,
      POSTGRES_USER: 'torneria',
      POSTGRES_HOST: 'postgres',
      POSTGRES_DB: 'torneria',
      POSTGRES_PASSWORD_FILE: passwordFile,
    });

    expect(config.DATABASE_URL).toBe('postgresql://torneria:p%40ss%2Fword@postgres:5432/torneria');
  });

  it('rejects an environment without DATABASE_URL and without its parts', () => {
    const { DATABASE_URL: _url, ...envWithoutUrl } = baseEnv;

    expect(() => validate(envWithoutUrl)).toThrow(/DATABASE_URL: falta/);
  });

  describe('reports each cause once, without the errors it drags along', () => {
    const { DATABASE_URL: _url, JWT_SECRET: _jwt, ...prodLike } = baseEnv;
    const parts = { POSTGRES_USER: 'torneria', POSTGRES_HOST: 'postgres', POSTGRES_DB: 'torneria' };

    function errorsOf(env: Record<string, unknown>): string[] {
      try {
        validate(env);
        return [];
      } catch (error) {
        return (error as Error).message.split('\n');
      }
    }

    it('a missing JWT secret file: neither "JWT_SECRET is too short" nor a DATABASE_URL error', () => {
      const passwordFile = join(dir, 'db_password');
      writeFileSync(passwordFile, 'secret');
      const missing = join(dir, 'jwt_secret');

      expect(
        errorsOf({ ...prodLike, ...parts, POSTGRES_PASSWORD_FILE: passwordFile, JWT_SECRET_FILE: missing }),
      ).toEqual([`JWT_SECRET_FILE: no se puede leer el archivo ${missing}`]);
    });

    it('a missing database password file: no extra DATABASE_URL error', () => {
      const missing = join(dir, 'db_password');

      expect(errorsOf({ ...prodLike, ...parts, JWT_SECRET: 'c'.repeat(32), POSTGRES_PASSWORD_FILE: missing })).toEqual([
        `POSTGRES_PASSWORD_FILE: no se puede leer el archivo ${missing}`,
      ]);
    });

    it('no DATABASE_URL and no parts: only the message that says what to set', () => {
      expect(errorsOf({ ...prodLike, JWT_SECRET: 'c'.repeat(32) })).toEqual([
        'DATABASE_URL: falta, o faltan las partes para armarla (POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_HOST, POSTGRES_DB)',
      ]);
    });
  });

  it('reports an unreadable file together with the other errors', () => {
    const missing = join(dir, 'missing');

    expect(() => validate({ ...envWithoutJwtSecret, PORT: '0', JWT_SECRET_FILE: missing })).toThrow(
      new RegExp(`JWT_SECRET_FILE: no se puede leer[\\s\\S]*PORT`),
    );
  });
});

describe('validate (storage variables)', () => {
  const s3Env = {
    ...baseEnv,
    STORAGE_DRIVER: 's3',
    S3_REGION: 'us-east-1',
    S3_BUCKET: 'torneria-archivos',
    S3_BUCKET_UPLOADS: 'torneria-subidas',
  };

  it('accepts the s3 driver with its region and both buckets', () => {
    expect(() => validate(s3Env)).not.toThrow();
  });

  it.each(['S3_REGION', 'S3_BUCKET', 'S3_BUCKET_UPLOADS'])(
    'rejects the s3 driver without %s, saying it is required for that driver',
    (name) => {
      const { [name as keyof typeof s3Env]: _omitted, ...env } = s3Env;

      expect(() => validate(env)).toThrow(`${name} es obligatoria con STORAGE_DRIVER=s3`);
    },
  );

  it('rejects the s3 driver with an empty S3_BUCKET_UPLOADS', () => {
    expect(() => validate({ ...s3Env, S3_BUCKET_UPLOADS: '' })).toThrow(
      'S3_BUCKET_UPLOADS es obligatoria con STORAGE_DRIVER=s3',
    );
  });

  it.each(['development', 'test'])('accepts %s without STORAGE_DRIVER and without buckets', (environment) => {
    expect(() => validate({ ...baseEnv, NODE_ENV: environment })).not.toThrow();
  });

  it('rejects production without STORAGE_DRIVER: it does not start without storage', () => {
    expect(() => validate({ ...baseEnv, NODE_ENV: 'production' })).toThrow(
      'STORAGE_DRIVER tiene que ser s3 (en producción es obligatoria)',
    );
  });

  it('accepts production with the s3 driver', () => {
    expect(() => validate({ ...s3Env, NODE_ENV: 'production' })).not.toThrow();
  });

  it('rejects STORAGE_DRIVER=local, a driver that does not exist', () => {
    expect(() => validate({ ...baseEnv, STORAGE_DRIVER: 'local' })).toThrow(/STORAGE_DRIVER tiene que ser s3/);
  });
});

describe('validate (converter variables)', () => {
  it('accepts the environment without a converter: files wait in PROCESSING', () => {
    expect(() => validate(baseEnv)).not.toThrow();
  });

  it('accepts the converter URL with its timeout', () => {
    expect(() =>
      validate({ ...baseEnv, FILE_CONVERTER_URL: 'http://file-converter:8090', FILE_CONVERTER_TIMEOUT_MS: '120000' }),
    ).not.toThrow();
  });

  it.each([
    ['FILE_CONVERTER_URL', 'file-converter'],
    ['FILE_CONVERTER_URL', 'ftp://file-converter'],
    ['FILE_CONVERTER_TIMEOUT_MS', '500'],
    ['FILE_CONVERTER_TIMEOUT_MS', '700000'],
    ['FILE_CONVERTER_TIMEOUT_MS', 'soon'],
  ])('rejects %s=%s', (name, value) => {
    expect(() => validate({ ...baseEnv, [name]: value })).toThrow(name);
  });
});

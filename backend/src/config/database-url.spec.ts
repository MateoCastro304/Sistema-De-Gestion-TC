import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseUrl } from './database-url';

describe('DatabaseUrl.from', () => {
  const parts = {
    POSTGRES_USER: 'torneria',
    POSTGRES_PASSWORD: 'secret',
    POSTGRES_HOST: 'postgres',
    POSTGRES_DB: 'torneria',
  };

  it('uses DATABASE_URL as is when it is set (dev, test, CI)', () => {
    const url = 'postgresql://user:pass@localhost:5432/db';

    expect(DatabaseUrl.from({ ...parts, DATABASE_URL: url })).toBe(url);
  });

  it('builds the URL from the parts when DATABASE_URL is not set (prod)', () => {
    expect(DatabaseUrl.from(parts)).toBe('postgresql://torneria:secret@postgres:5432/torneria');
  });

  it('encodes a password with @, / and $ so the URL keeps its user, host and database', () => {
    const url = new URL(DatabaseUrl.from({ ...parts, POSTGRES_PASSWORD: 'Xk9@tq/Lp$2m' }));

    expect({
      user: url.username,
      password: decodeURIComponent(url.password),
      host: url.hostname,
      database: url.pathname,
    }).toEqual({ user: 'torneria', password: 'Xk9@tq/Lp$2m', host: 'postgres', database: '/torneria' });
  });

  it('reads the password from POSTGRES_PASSWORD_FILE', () => {
    const dir = mkdtempSync(join(tmpdir(), 'database-url-'));
    try {
      const path = join(dir, 'db_password');
      writeFileSync(path, 'from-file\n');
      const { POSTGRES_PASSWORD: _direct, ...withoutPassword } = parts;

      expect(DatabaseUrl.from({ ...withoutPassword, POSTGRES_PASSWORD_FILE: path })).toBe(
        'postgresql://torneria:from-file@postgres:5432/torneria',
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('rejects an unreadable POSTGRES_PASSWORD_FILE with its own message', () => {
    const { POSTGRES_PASSWORD: _direct, ...withoutPassword } = parts;

    expect(() => DatabaseUrl.from({ ...withoutPassword, POSTGRES_PASSWORD_FILE: '/no/such/file' })).toThrow(
      'POSTGRES_PASSWORD_FILE: no se puede leer el archivo /no/such/file',
    );
  });

  it('builds the URL even if another secret file fails: only the password matters here', () => {
    expect(DatabaseUrl.from({ ...parts, JWT_SECRET_FILE: '/no/such/file' })).toBe(
      'postgresql://torneria:secret@postgres:5432/torneria',
    );
  });

  it('names every missing part when there is no DATABASE_URL', () => {
    expect(() => DatabaseUrl.from({ POSTGRES_USER: 'torneria', POSTGRES_HOST: '' })).toThrow(
      'DATABASE_URL: falta, o faltan las partes para armarla (POSTGRES_PASSWORD, POSTGRES_HOST, POSTGRES_DB)',
    );
  });
});

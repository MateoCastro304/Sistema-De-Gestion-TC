import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FileSecrets } from './file-secrets';

describe('FileSecrets.resolve', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'file-secrets-'));
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  function secretFile(content: string): string {
    const path = join(dir, 'secret.txt');
    writeFileSync(path, content);
    return path;
  }

  it('leaves the environment as is when no _FILE variable is set (dev)', () => {
    const env = { JWT_SECRET: 'direct-value' };

    expect(FileSecrets.resolve(env)).toEqual({ env, errors: [], failures: {} });
  });

  it.each(FileSecrets.NAMES)('loads %s from the file named by its _FILE variable', (name) => {
    const { env, errors } = FileSecrets.resolve({ [`${name}_FILE`]: secretFile('from-file') });

    expect(errors).toEqual([]);
    expect(env[name]).toBe('from-file');
  });

  it.each([
    ['\n', 'Unix'],
    ['\r\n', 'Windows'],
  ])('drops the final line break (%j, %s): it is not part of the secret', (lineBreak) => {
    const { env } = FileSecrets.resolve({ JWT_SECRET_FILE: secretFile(`from-file${lineBreak}`) });

    expect(env.JWT_SECRET).toBe('from-file');
  });

  it('keeps characters that would break a URL, such as @, / and $', () => {
    const { env } = FileSecrets.resolve({ POSTGRES_PASSWORD_FILE: secretFile('Xk9@tq/Lp$2m') });

    expect(env.POSTGRES_PASSWORD).toBe('Xk9@tq/Lp$2m');
  });

  it('does not modify the environment it receives', () => {
    const received = { JWT_SECRET_FILE: secretFile('from-file') };

    FileSecrets.resolve(received);

    expect(received).toEqual({ JWT_SECRET_FILE: received.JWT_SECRET_FILE });
  });

  it('rejects a secret given both ways', () => {
    const { errors } = FileSecrets.resolve({ JWT_SECRET: 'direct', JWT_SECRET_FILE: secretFile('from-file') });

    expect(errors).toEqual(['JWT_SECRET, JWT_SECRET_FILE: va una sola de las dos']);
  });

  it('rejects a _FILE that points to a missing file', () => {
    const missing = join(dir, 'missing.txt');

    const { errors } = FileSecrets.resolve({ JWT_SECRET_FILE: missing });

    expect(errors).toEqual([`JWT_SECRET_FILE: no se puede leer el archivo ${missing}`]);
  });

  it('rejects an empty file, also one with only a line break', () => {
    const path = secretFile('\n');

    const { errors } = FileSecrets.resolve({ JWT_SECRET_FILE: path });

    expect(errors).toEqual([`JWT_SECRET_FILE: el archivo ${path} está vacío`]);
  });

  it('keeps each error under the name of the secret that failed', () => {
    const missing = join(dir, 'missing.txt');

    const { failures } = FileSecrets.resolve({ JWT_SECRET_FILE: missing, POSTGRES_PASSWORD_FILE: secretFile('ok') });

    expect(failures).toEqual({ JWT_SECRET: `JWT_SECRET_FILE: no se puede leer el archivo ${missing}` });
  });

  it('ignores _FILE variables of names that are not secrets', () => {
    const env = { PORT_FILE: secretFile('3000') };

    expect(FileSecrets.resolve(env)).toEqual({ env, errors: [], failures: {} });
  });
});

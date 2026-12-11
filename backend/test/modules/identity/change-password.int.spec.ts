import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';

import { BcryptPasswordHasher } from '../../../src/subsystems/identity/infrastructure/external/bcrypt-password-hasher';
import { expectData, expectError, expectNoContent } from '../../shared/contract/envelopes';
import { createEmployee } from '../../shared/factories/employee.factory';
import { clearIdentityTables } from '../../shared/factories/identity-cleanup';
import { Api, signInAs } from '../../shared/harness/auth';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

const PASSWORD = 'Castro1977';
const NEW_PASSWORD = 'Torno2026x';
const PATH = '/auth/change-password';

describe('POST /auth/change-password', () => {
  let app: INestApplication;
  let passwordHash: string;
  let dni = 50000000;

  beforeAll(async () => {
    app = await startTestApp();
    passwordHash = await new BcryptPasswordHasher(4).hash(PASSWORD);
  });

  afterAll(async () => {
    await clearIdentityTables(getPrisma());
    await stopTestApp();
  });

  beforeEach(async () => {
    await clearIdentityTables(getPrisma());
  });

  async function createUser(username: string, role = 'AT') {
    dni += 1;
    const employee = await getPrisma().employee.create({
      data: {
        firstName: 'Diego',
        lastName: 'Castro',
        dni: String(dni),
        position: 'EMPLOYEE',
        searchKey: 'diego castro',
      },
    });
    return getPrisma().user.create({
      data: {
        employeeId: employee.id,
        username,
        passwordHash,
        roles: { create: [{ role: { connect: { code: role } } }] },
      },
    });
  }

  const tokenOf = (res: request.Response): string => {
    const [cookie] = res.headers['set-cookie'] as unknown as string[];
    return cookie.split(';')[0].split('=')[1];
  };

  const loginRequest = (username: string, password: string) =>
    request(app.getHttpServer()).post('/auth/login').send({ username, password });

  /** Abre una sesión real y devuelve lo que guarda el cliente. */
  async function login(username = 'dcastro', password = PASSWORD) {
    const res = await loginRequest(username, password);
    expectData(res, 200);
    return { accessToken: res.body.accessToken as string, refreshToken: tokenOf(res) };
  }

  const changeWith = (accessToken: string | undefined, body: Record<string, unknown>) => {
    const req = request(app.getHttpServer()).post(PATH);
    if (accessToken) req.set('Authorization', `Bearer ${accessToken}`);
    return req.send(body);
  };

  const refreshWith = (refreshToken: string) =>
    request(app.getHttpServer()).post('/auth/refresh').set('Cookie', `refresh_token=${refreshToken}`);

  /** Todo lo que un cambio de contraseña podría tocar. */
  async function snapshot() {
    const prisma = getPrisma();
    return {
      users: await prisma.user.findMany({ orderBy: { id: 'asc' } }),
      sessions: await prisma.userSession.findMany({ orderBy: { id: 'asc' } }),
      refreshTokens: await prisma.refreshToken.findMany({ orderBy: { id: 'asc' } }),
      loginAttempts: await prisma.loginAttempt.findMany({ orderBy: { identifier: 'asc' } }),
    };
  }

  const storedHash = async (userId: number) =>
    (await getPrisma().user.findUniqueOrThrow({ where: { id: userId } })).passwordHash;

  describe('when the change succeeds', () => {
    it('204 with no body, and saves a new salted hash, never the plain password', async () => {
      const user = await createUser('dcastro');
      const { accessToken } = await login();

      const res = await changeWith(accessToken, { currentPassword: PASSWORD, newPassword: NEW_PASSWORD });

      expectNoContent(res);
      const hash = await storedHash(user.id);
      expect(hash).not.toBe(passwordHash);
      expect(hash).toMatch(/^\$2[aby]\$/);
      expect(hash).not.toContain(NEW_PASSWORD);
      expectData(await loginRequest('dcastro', NEW_PASSWORD), 200);
    });

    it.each(['JT', 'ERP', 'ER', 'EC', 'AT', 'AS'])('204 for a user with the role %s', async (role) => {
      const user = await createUser('dcastro', role);
      const { accessToken } = await login();

      const res = await changeWith(accessToken, { currentPassword: PASSWORD, newPassword: NEW_PASSWORD });

      expectNoContent(res);
      expect(await storedHash(user.id)).not.toBe(passwordHash);
      expectData(await loginRequest('dcastro', NEW_PASSWORD), 200);
    });

    it('keeps the spaces of the new password as they were sent', async () => {
      const user = await createUser('dcastro');
      const { accessToken } = await login();

      const res = await changeWith(accessToken, { currentPassword: PASSWORD, newPassword: ' Torno 2026 ' });

      expectNoContent(res);
      expect(await storedHash(user.id)).not.toBe(passwordHash);
      expectData(await loginRequest('dcastro', ' Torno 2026 '), 200);
      expectError(await loginRequest('dcastro', 'Torno 2026'), 401, 'Unauthorized');
    });
  });

  describe('effects on the old password and the sessions', () => {
    it('the old password no longer signs in: 401 INVALID_CREDENTIALS', async () => {
      await createUser('dcastro');
      const { accessToken } = await login();
      expectNoContent(await changeWith(accessToken, { currentPassword: PASSWORD, newPassword: NEW_PASSWORD }));

      const res = await loginRequest('dcastro', PASSWORD);

      expectError(res, 401, 'Unauthorized');
      expect(res.body.code).toBe('INVALID_CREDENTIALS');
    });

    it('closes the other sessions with PASSWORD_CHANGED and their next request answers 401 UNAUTHENTICATED', async () => {
      const user = await createUser('dcastro');
      const a = await login();
      const b = await login();
      const sessionsBefore = await getPrisma().userSession.findMany({ where: { userId: user.id } });
      expect(sessionsBefore).toHaveLength(2);
      expect(sessionsBefore.every((s) => s.endedAt === null)).toBe(true);

      expectNoContent(await changeWith(a.accessToken, { currentPassword: PASSWORD, newPassword: NEW_PASSWORD }));

      const res = await request(app.getHttpServer()).get('/suppliers').set('Authorization', `Bearer ${b.accessToken}`);
      expectError(res, 401, 'Unauthorized');
      expect(res.body.code).toBe('UNAUTHENTICATED');
      const sessions = await getPrisma().userSession.findMany({ where: { userId: user.id } });
      expect(sessions.filter((s) => s.endReason === 'PASSWORD_CHANGED')).toHaveLength(1);
      expect(sessions.filter((s) => s.endedAt === null)).toHaveLength(1);
    });

    it('the session the change was made from stays open with the same access token and refresh token', async () => {
      const user = await createUser('dcastro');
      const a = await login();
      const sessionBefore = await getPrisma().userSession.findFirstOrThrow({ where: { userId: user.id } });
      const tokensBefore = await getPrisma().refreshToken.findMany({ where: { sessionId: sessionBefore.id } });

      expectNoContent(await changeWith(a.accessToken, { currentPassword: PASSWORD, newPassword: NEW_PASSWORD }));

      const sessionAfter = await getPrisma().userSession.findUniqueOrThrow({ where: { id: sessionBefore.id } });
      expect(sessionAfter.endedAt).toBeNull();
      expect(sessionAfter.endReason).toBeNull();
      const tokensAfter = await getPrisma().refreshToken.findMany({ where: { sessionId: sessionBefore.id } });
      expect(tokensAfter.map((t) => [t.id, t.revokedAt])).toEqual(tokensBefore.map((t) => [t.id, t.revokedAt]));
      const withToken = await request(app.getHttpServer())
        .get('/suppliers')
        .set('Authorization', `Bearer ${a.accessToken}`);
      expect(withToken.status).toBe(200);
      expectData(await refreshWith(a.refreshToken), 200);
    });

    it('POST /users still accepts a password of 8 characters without a number', async () => {
      const as: Api = await signInAs(app, 'AS');
      const employee = await createEmployee();

      const res = await as
        .post('/users')
        .send({ employeeId: employee.id, username: 'zzu-nonumber', password: 'abcdefgh', roles: ['EC'] });

      expect(res.status).toBe(201);
      expectData(await loginRequest('zzu-nonumber', 'abcdefgh'), 200);
    });
  });

  describe('when the request is rejected', () => {
    it('400 INVALID_CURRENT_PASSWORD with a wrong current password, and nothing changes', async () => {
      await createUser('dcastro');
      const { accessToken } = await login();
      const before = await snapshot();

      const res = await changeWith(accessToken, { currentPassword: 'Incorrecta9', newPassword: NEW_PASSWORD });

      expectError(res, 400, 'Bad Request');
      expect(res.body.code).toBe('INVALID_CURRENT_PASSWORD');
      expect(res.body.details).toEqual([{ field: 'currentPassword', message: 'La contraseña actual es incorrecta' }]);
      expect(await snapshot()).toEqual(before);
      expectData(await loginRequest('dcastro', PASSWORD), 200);
    });

    it('a wrong current password does not count as a failed login attempt', async () => {
      await createUser('dcastro');
      const { accessToken } = await login();
      expectError(await loginRequest('dcastro', 'mal1'), 401, 'Unauthorized');
      expectError(await loginRequest('dcastro', 'mal2'), 401, 'Unauthorized');
      const attemptsBefore = await getPrisma().loginAttempt.findMany({ orderBy: { identifier: 'asc' } });
      expect(attemptsBefore.length).toBeGreaterThan(0);

      const res = await changeWith(accessToken, { currentPassword: 'Incorrecta9', newPassword: NEW_PASSWORD });

      expectError(res, 400, 'Bad Request');
      expect(res.body.code).toBe('INVALID_CURRENT_PASSWORD');
      expect(await getPrisma().loginAttempt.findMany({ orderBy: { identifier: 'asc' } })).toEqual(attemptsBefore);
    });

    it('400 VALIDATION_ERROR with the full error shape when the new password has no number', async () => {
      await createUser('dcastro');
      const { accessToken } = await login();
      const before = await snapshot();

      const res = await changeWith(accessToken, { currentPassword: PASSWORD, newPassword: 'SinNumeros' });

      expectError(res, 400, 'Bad Request');
      expect(Object.keys(res.body).sort()).toEqual([
        'code',
        'details',
        'error',
        'message',
        'path',
        'statusCode',
        'timestamp',
      ]);
      expect(res.body.statusCode).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
      expect(res.body.path).toBe(PATH);
      expect(res.body.details).toEqual([
        {
          field: 'newPassword',
          message: 'La contraseña no cumple con los requisitos establecidos. Falta: al menos un número.',
        },
      ]);
      expect(await snapshot()).toEqual(before);
    });

    it('400 PASSWORD_REUSED when the new password equals the current one, and nothing changes', async () => {
      await createUser('dcastro');
      const { accessToken } = await login();
      const before = await snapshot();

      const res = await changeWith(accessToken, { currentPassword: PASSWORD, newPassword: PASSWORD });

      expectError(res, 400, 'Bad Request');
      expect(res.body.code).toBe('PASSWORD_REUSED');
      expect(res.body.details).toEqual([
        { field: 'newPassword', message: 'La nueva contraseña tiene que ser distinta de la actual. Elegí otra.' },
      ]);
      expect(await snapshot()).toEqual(before);
    });
  });

  describe('without a valid session', () => {
    const body = { currentPassword: PASSWORD, newPassword: NEW_PASSWORD };

    it('401 UNAUTHENTICATED without the Authorization header', async () => {
      await createUser('dcastro');
      await login();
      const before = await snapshot();

      const res = await changeWith(undefined, body);

      expectError(res, 401, 'Unauthorized');
      expect(res.body.code).toBe('UNAUTHENTICATED');
      expect(await snapshot()).toEqual(before);
    });

    it('401 ACCESS_TOKEN_EXPIRED with an expired access token', async () => {
      await createUser('dcastro');
      await login();
      const session = await getPrisma().userSession.findFirstOrThrow();
      const expired = new JwtService({ secret: process.env.JWT_SECRET }).sign({
        sub: String(session.userId),
        sid: session.id,
        exp: Math.floor(Date.now() / 1000) - 10,
      });
      const before = await snapshot();

      const res = await changeWith(expired, body);

      expectError(res, 401, 'Unauthorized');
      expect(res.body.code).toBe('ACCESS_TOKEN_EXPIRED');
      expect(await snapshot()).toEqual(before);
    });

    it('401 SESSION_EXPIRED when the session expired by inactivity', async () => {
      const user = await createUser('dcastro');
      const { accessToken } = await login();
      const session = await getPrisma().userSession.findFirstOrThrow();
      await getPrisma().userSession.update({
        where: { id: session.id },
        data: {
          startedAt: new Date(Date.now() - 60 * 60 * 1000),
          lastActivityAt: new Date(Date.now() - 31 * 60 * 1000),
        },
      });

      const res = await changeWith(accessToken, body);

      expectError(res, 401, 'Unauthorized');
      expect(res.body.code).toBe('SESSION_EXPIRED');
      expect(await storedHash(user.id)).toBe(passwordHash);
    });
  });
});

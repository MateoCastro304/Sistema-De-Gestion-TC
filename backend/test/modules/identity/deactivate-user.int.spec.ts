import { INestApplication } from '@nestjs/common';

import { expectError, expectNoContent } from '../../shared/contract/envelopes';
import { createEmployee, deleteTestEmployees } from '../../shared/factories/employee.factory';
import { createUser, deleteTestUsers } from '../../shared/factories/user.factory';
import { Api, signInAs } from '../../shared/harness/auth';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

/** CU-08: solo AS (`user:manage`) da de baja un usuario. */
describe('PATCH /users/:userId/deactivate', () => {
  let app: INestApplication;
  let as: Api;

  beforeAll(async () => {
    app = await startTestApp();
    as = await signInAs(app, 'AS');
  });

  afterAll(async () => {
    await deleteTestUsers();
    await deleteTestEmployees();
    await stopTestApp();
  });

  beforeEach(async () => {
    await deleteTestUsers();
    await deleteTestEmployees();
  });

  const isActive = async (id: number) => (await getPrisma().user.findUniqueOrThrow({ where: { id } })).isActive;

  it('204: the user is inactive, its open sessions are revoked and the employee stays active', async () => {
    const employee = await createEmployee();
    const user = await createUser(employee.id, 'baja', ['AT']);
    const session = await getPrisma().userSession.create({
      data: {
        userId: user.id,
        expiresAt: new Date(Date.now() + 3_600_000),
        refreshTokens: { create: { tokenHash: 'a'.repeat(64) } },
      },
    });

    const res = await as.patch(`/users/${user.id}/deactivate`).send({ reason: 'Dejó la empresa' });

    expectNoContent(res);
    expect(await isActive(user.id)).toBe(false);
    expect((await getPrisma().employee.findUniqueOrThrow({ where: { id: employee.id } })).isActive).toBe(true);
    const closed = await getPrisma().userSession.findUniqueOrThrow({
      where: { id: session.id },
      include: { refreshTokens: true },
    });
    expect(closed.endReason).toBe('REVOKED');
    expect(closed.refreshTokens[0].revokedAt).not.toBeNull();
  });

  it('400: without a reason nothing changes', async () => {
    const employee = await createEmployee();
    const user = await createUser(employee.id, 'sinmotivo', ['AT']);

    const res = await as.patch(`/users/${user.id}/deactivate`).send({ reason: '   ' });

    expectError(res, 400, 'Bad Request', ['reason']);
    expect(await isActive(user.id)).toBe(true);
  });

  it('409 SELF_DEACTIVATION when another administrator exists', async () => {
    const employee = await createEmployee();
    await createUser(employee.id, 'otroadmin', ['AS']);

    const res = await as.patch(`/users/${as.userId}/deactivate`).send({ reason: 'x' });

    expectError(res, 409, 'Conflict');
    expect(res.body.code).toBe('SELF_DEACTIVATION');
    expect(await isActive(as.userId)).toBe(true);
  });

  it('keeps one administrator when two deactivate each other at once', async () => {
    const first = await signInAs(app, 'AS');
    const second = await signInAs(app, 'AS');
    // Solo estos dos quedan como administradores activos.
    await getPrisma().user.update({ where: { id: as.userId }, data: { isActive: false } });

    const results = await Promise.all([
      first.patch(`/users/${second.userId}/deactivate`).send({ reason: 'x' }),
      second.patch(`/users/${first.userId}/deactivate`).send({ reason: 'x' }),
    ]);

    await getPrisma().user.update({ where: { id: as.userId }, data: { isActive: true } });
    expect([await isActive(first.userId), await isActive(second.userId)].filter(Boolean)).toHaveLength(1);
    expect(results.filter((res) => res.status === 204)).toHaveLength(1);
  });
});

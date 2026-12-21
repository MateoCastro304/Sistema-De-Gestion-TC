import { INestApplication } from '@nestjs/common';
import request from 'supertest';

import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { CLOCK_OVERRIDE } from '../../shared/factories/clock.factory';
import {
  clearWorkOrderTables,
  createOrder,
  createWorkOrderContext,
  snapshotWorkOrderDb,
} from '../../shared/factories/work-order-db';
import { Api, signInAs } from '../../shared/harness/auth';
import { startTestApp, stopTestApp } from '../../shared/harness/test-app';

const ORDER_ID = 1_620_000_001;

const ENDPOINTS = [`/work-orders`, `/work-orders/${ORDER_ID}`];

/**
 * Los 401 por sesión vencida o cerrada (`ACCESS_TOKEN_EXPIRED`, `SESSION_EXPIRED`) los resuelve el guard
 * global, igual para todos los endpoints, y ya los prueba `test/modules/identity/authorization.int.spec.ts`:
 * `401 ACCESS_TOKEN_EXPIRED when the token already expired, so the client renews it`,
 * `401 SESSION_EXPIRED after 30 minutes without activity, and the session is closed as INACTIVITY` y
 * `401 SESSION_EXPIRED after 7 days even if it was used non-stop, closed as EXPIRED`. En ese archivo,
 * `401 UNAUTHENTICATED on every registered route except the public ones` recorre también las dos rutas de
 * órdenes de trabajo.
 */
describe('acceso a GET /work-orders y GET /work-orders/:workOrderId', () => {
  let app: INestApplication;
  const clients = new Map<string, Api>();

  beforeAll(async () => {
    app = await startTestApp([CLOCK_OVERRIDE]);
    for (const role of ['JT', 'ERP', 'EC', 'AT', 'ER', 'AS']) clients.set(role, await signInAs(app, role));
    await clearWorkOrderTables();
    const ctx = await createWorkOrderContext(clients.get('JT')!.userId);
    await createOrder(ctx, {
      id: ORDER_ID,
      status: 'PENDING_MATERIAL_PURCHASE',
      createdAt: new Date('2026-11-01T12:00:00.000Z'),
      agreedDeliveryDate: '2026-11-25',
    });
  });

  afterAll(async () => {
    await clearWorkOrderTables();
    await stopTestApp();
  });

  const as = (role: string) => clients.get(role) as Api;

  describe('con sesión', () => {
    it.each(ENDPOINTS)('401 UNAUTHENTICATED sin token en GET %s', async (path) => {
      const res = await request(app.getHttpServer()).get(path);

      expectErrorCode(res, 401, 'Unauthorized', 'UNAUTHENTICATED');
      expect(res.body.items).toBeUndefined();
      expect(res.body.id).toBeUndefined();
    });

    it.each<[string, string]>(['JT', 'ERP'].flatMap((role) => ENDPOINTS.map((path): [string, string] => [role, path])))(
      '%s accede a GET %s',
      async (role, path) => {
        const res = await as(role).get(path);

        expectData(res, 200);
      },
    );

    it.each<[string, string]>(
      ['EC', 'AT', 'ER', 'AS'].flatMap((role) => ENDPOINTS.map((path): [string, string] => [role, path])),
    )('403 FORBIDDEN para %s en GET %s, sin datos y sin cambios en la base', async (role, path) => {
      const before = await snapshotWorkOrderDb();

      const res = await as(role).get(path);

      expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
      expect(res.body.details).toBeUndefined();
      expect(res.body.items).toBeUndefined();
      expect(res.body.id).toBeUndefined();
      expect(await snapshotWorkOrderDb()).toEqual(before);
    });

    it.each<[string[], string]>([
      [['EC', 'JT'], '/work-orders'],
      [['AS', 'ERP'], `/work-orders/${ORDER_ID}`],
      [['AT', 'JT', 'ER'], '/work-orders'],
    ])('con los roles %j alcanza con uno para GET %s', async (roles, path) => {
      const user = await signInAs(app, ...roles);

      const res = await user.get(path);

      expectData(res, 200);
    });
  });
});

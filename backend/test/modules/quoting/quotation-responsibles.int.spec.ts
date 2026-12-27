import { INestApplication } from '@nestjs/common';

import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';
import { Api, signInAs } from '../../shared/harness/auth';
import { expectData } from '../../shared/contract/envelopes';
import { createFactory } from '../../shared/factories/factory.factory';
import { createManager } from '../../shared/factories/manager.factory';
import { createQuotationRecord, renameUser, userSummary } from '../../shared/factories/quotation-query.factory';
import { clearQuotingTables } from '../../shared/factories/quoting-db';

describe('GET /quotation-responsibles', () => {
  let app: INestApplication;
  let ec: Api;

  beforeAll(async () => {
    app = await startTestApp();
    ec = await signInAs(app, 'EC');
  });

  afterAll(async () => {
    await clearQuotingTables();
    await stopTestApp();
  });

  beforeEach(async () => {
    await clearQuotingTables();
  });

  describe('consulta', () => {
    it('devuelve vacía la lista sin cotizaciones y después cada responsable una vez, ordenados por nombre y apellido, incluidos los dados de baja o sin rol EC', async () => {
      const empty = expectData(await ec.get('/quotation-responsibles'), 200);

      const factory = await createFactory();
      const manager = await createManager({ factoryId: factory.id });
      const target = { factoryId: factory.id, id: manager.id };
      const active = await signInAs(app, 'EC');
      await renameUser(active.userId, 'Bruno', 'Zapata');
      const deactivated = await signInAs(app, 'EC');
      await renameUser(deactivated.userId, 'Bruno', 'Alfaro');
      await getPrisma().user.update({ where: { id: deactivated.userId }, data: { isActive: false } });
      const withoutEc = await signInAs(app, 'JT');
      await renameUser(withoutEc.userId, 'Alicia', 'Perez');
      // El asignado a las solicitudes no es responsable de ninguna cotización: no aparece.
      for (const responsible of [active, active, deactivated, withoutEc]) {
        await createQuotationRecord({
          manager: target,
          assignedUserId: ec.userId,
          responsibleUserId: responsible.userId,
        });
      }

      const res = await ec.get('/quotation-responsibles');

      expect(empty).toEqual({ items: [] });
      const body = expectData(res, 200);
      expect(Object.keys(body)).toEqual(['items']);
      body.items.forEach((item: object) => expect(Object.keys(item).sort()).toEqual(['firstName', 'id', 'lastName']));
      expect(body.items).toEqual([
        await userSummary(withoutEc.userId),
        await userSummary(deactivated.userId),
        await userSummary(active.userId),
      ]);
      expect(body.items.map((i: { firstName: string; lastName: string }) => `${i.firstName} ${i.lastName}`)).toEqual([
        'Alicia Perez',
        'Bruno Alfaro',
        'Bruno Zapata',
      ]);
    });

    it('devuelve la lista al ERP', async () => {
      const erp = await signInAs(app, 'ERP');

      const res = await erp.get('/quotation-responsibles');

      expect(expectData(res, 200)).toEqual({ items: [] });
    });
  });
});

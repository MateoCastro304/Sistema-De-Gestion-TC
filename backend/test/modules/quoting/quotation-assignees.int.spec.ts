import { INestApplication } from '@nestjs/common';

import { FileStoragePort } from '../../../src/subsystems/files/core/domain/ports/file-storage.port';
import { expectData } from '../../shared/contract/envelopes';
import { expectErrorCode } from '../../shared/contract/errors';
import { clearIdentityTables } from '../../shared/factories/identity-cleanup';
import {
  clearQuotingTables,
  createAssignee,
  createQuotationRequest,
} from '../../shared/factories/quotation-request.factory';
import { FakeFileStorage } from '../../shared/fakes/file-storage.fake';
import { signInAs } from '../../shared/harness/auth';
import { ROLES_WITHOUT_ACCESS } from '../../shared/harness/roles';
import { getPrisma, startTestApp, stopTestApp } from '../../shared/harness/test-app';

describe('Encargados de Cotización asignables', () => {
  let app: INestApplication;
  const storage = new FakeFileStorage();

  beforeAll(async () => {
    app = await startTestApp([{ provide: FileStoragePort, useValue: storage }]);
  });

  afterAll(async () => {
    await clearQuotingTables();
    await stopTestApp();
  });

  // La lista es de todos los EC activos: cada prueba parte sin usuarios y abre sus propias sesiones.
  beforeEach(async () => {
    await clearQuotingTables();
    await clearIdentityTables(getPrisma());
  });

  describe('GET /quotation-assignees', () => {
    it('lista solo los EC activos, ordenados por nombre y apellido', async () => {
      const api = await signInAs(app, 'ERP');
      const paz = await createAssignee({ firstName: 'Federico', lastName: 'Paz' });
      const castro = await createAssignee({ firstName: 'Daniel', lastName: 'Castro' });
      const alvarez = await createAssignee({ firstName: 'Daniel', lastName: 'Alvarez' });
      await createAssignee({ firstName: 'Beatriz', lastName: 'Baja', isActive: false });
      await createAssignee({ firstName: 'Carlos', lastName: 'Taller', roles: ['JT'] });

      const res = await api.get('/quotation-assignees');

      expect(expectData(res, 200)).toEqual({
        items: [
          { id: alvarez.id, firstName: 'Daniel', lastName: 'Alvarez' },
          { id: castro.id, firstName: 'Daniel', lastName: 'Castro' },
          { id: paz.id, firstName: 'Federico', lastName: 'Paz' },
        ],
      });
    });

    it('incluye al EC bloqueado temporalmente por intentos fallidos', async () => {
      const api = await signInAs(app, 'ERP');
      const locked = await createAssignee({ firstName: 'Daniel', lastName: 'Castro' });
      await getPrisma().loginAttempt.create({
        data: {
          identifier: `u:${locked.username}`,
          consecutiveFailures: 5,
          lastFailedAt: new Date(),
          lockedUntil: new Date(Date.now() + 15 * 60 * 1000),
        },
      });

      const res = await api.get('/quotation-assignees');

      expect(expectData(res, 200)).toEqual({ items: [{ id: locked.id, firstName: 'Daniel', lastName: 'Castro' }] });
    });

    it('devuelve la lista vacía si no hay ningún EC activo', async () => {
      const api = await signInAs(app, 'ERP');
      await createAssignee({ isActive: false });

      const res = await api.get('/quotation-assignees');

      expect(expectData(res, 200)).toEqual({ items: [] });
    });

    it.each(ROLES_WITHOUT_ACCESS)('responde 403 con la sesión de %s', async (role) => {
      const api = await signInAs(app, role);

      const res = await api.get('/quotation-assignees');

      expectErrorCode(res, 403, 'Forbidden', 'FORBIDDEN');
    });

    it('permite al EC consultar los asignables, el listado y el detalle de solicitudes', async () => {
      const api = await signInAs(app, 'EC');
      const quotationRequest = await createQuotationRequest({ userId: api.userId });

      const assignees = await api.get('/quotation-assignees');
      const list = await api.get('/quotation-requests');
      const one = await api.get(`/quotation-requests/${quotationRequest.id}`);

      expect(expectData(assignees, 200).items.map((item: { id: number }) => item.id)).toEqual([api.userId]);
      expect(expectData(list, 200).total).toBe(1);
      expect(expectData(one, 200).id).toBe(quotationRequest.id);
    });
  });
});

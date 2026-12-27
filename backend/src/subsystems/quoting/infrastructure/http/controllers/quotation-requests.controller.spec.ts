import { PERMISSIONS_KEY } from '../../../../../shared/http/auth/auth.decorators';
import type { DismissQuoteRequest } from '../../../core/application/use-cases/quote-request/dismiss-quote-request.use-case';
import type { RegisterQuoteRequest } from '../../../core/application/use-cases/quote-request/register-quote-request.use-case';
import { QuotationAssigneesController } from './quotation-assignees.controller';
import { QuotationRequestDocumentsController } from './quotation-request-documents.controller';
import { QuotationRequestsController } from './quotation-requests.controller';

const MANAGE = ['quote-request:manage'];
const READ = ['quote-request:read'];

/** Los permisos de la ruta, o los del controlador si la ruta no declara propios. */
const permissionsOf = (controller: { prototype: object }, method: string): unknown => {
  const handler = Reflect.get(controller.prototype, method) as object;
  return Reflect.getMetadata(PERMISSIONS_KEY, handler) ?? Reflect.getMetadata(PERMISSIONS_KEY, controller);
};

describe('Controladores de solicitudes de cotización', () => {
  it.each([
    [QuotationRequestsController, 'register', MANAGE],
    [QuotationRequestsController, 'list', READ],
    [QuotationRequestsController, 'get', READ],
    [QuotationRequestsController, 'dismiss', ['quote:manage']],
    [QuotationRequestDocumentsController, 'requestUpload', MANAGE],
    [QuotationRequestDocumentsController, 'confirm', MANAGE],
    [QuotationAssigneesController, 'list', READ],
  ])('%p.%s exige %p', (controller, method, permissions) => {
    expect(permissionsOf(controller, method)).toEqual(permissions);
  });

  it('registra con los ids numéricos y el usuario de la sesión', async () => {
    const execute = jest.fn().mockRejectedValue(new Error('corte'));
    const controller = new QuotationRequestsController(
      { execute } as unknown as RegisterQuoteRequest,
      null as never,
      null as never,
      null as never,
    );
    const body = {
      factoryId: '1',
      managerId: '2',
      requestDate: '2026-11-19',
      description: 'Eje',
      assigneeId: 3,
    };

    await expect(controller.register(body, { userId: 9 } as never)).rejects.toThrow('corte');

    expect(execute).toHaveBeenCalledWith({ ...body, factoryId: 1, managerId: 2, createdByUserId: 9 });
  });

  it('desestima con el usuario de la sesión', async () => {
    const execute = jest.fn().mockRejectedValue(new Error('corte'));
    const controller = new QuotationRequestsController(
      null as never,
      null as never,
      null as never,
      { execute } as unknown as DismissQuoteRequest,
    );

    await expect(controller.dismiss(7, { reason: 'Canceló' }, { userId: 9 } as never)).rejects.toThrow('corte');

    expect(execute).toHaveBeenCalledWith({ requestId: 7, reason: 'Canceló', userId: 9 });
  });
});

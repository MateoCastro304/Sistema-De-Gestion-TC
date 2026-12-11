import type { FindMatchingManagers } from '../../../customers/core/application/use-cases/find-matching-managers.use-case';
import type {
  FindRequester,
  RequesterData,
} from '../../../customers/core/application/use-cases/find-requester.use-case';
import type { GetFactoryById } from '../../../customers/core/application/use-cases/get-factory-by-id.use-case';
import type { GetManagerById } from '../../../customers/core/application/use-cases/get-manager-by-id.use-case';
import { CustomersRequesterDirectoryAdapter } from './customers-requester-directory.adapter';

const DATA: RequesterData = {
  factory: {
    id: 3,
    code: 'EDA',
    name: 'EDASA',
    cuit: '30712345671',
    categoryName: 'Autopartes',
    paymentTerms: '30 días',
    active: true,
  },
  manager: {
    id: 1,
    name: 'Laura',
    lastName: 'Gómez',
    mail: 'compras@edasa.com',
    phone: '+54 351 555-0001',
    active: false,
  },
};

describe('CustomersRequesterDirectoryAdapter', () => {
  const findRequester = jest.fn();
  const findMatching = jest.fn();
  const getManager = jest.fn();
  const getFactory = jest.fn();
  const directory = new CustomersRequesterDirectoryAdapter(
    { execute: findRequester } as unknown as FindRequester,
    { execute: findMatching } as unknown as FindMatchingManagers,
    { execute: getManager } as unknown as GetManagerById,
    { execute: getFactory } as unknown as GetFactoryById,
  );

  beforeEach(() => jest.resetAllMocks());

  it('traduce los datos del cliente, conservando el estado de cada uno', async () => {
    findRequester.mockResolvedValue(DATA);

    await expect(directory.find(3, 1)).resolves.toEqual({
      factory: {
        id: 3,
        legalName: 'EDASA',
        code: 'EDA',
        cuit: '30712345671',
        categoryName: 'Autopartes',
        paymentTerms: '30 días',
        active: true,
      },
      manager: {
        id: 1,
        firstName: 'Laura',
        lastName: 'Gómez',
        mail: 'compras@edasa.com',
        phone: '+54 351 555-0001',
        active: false,
      },
    });
    expect(findRequester).toHaveBeenCalledWith({ factoryId: 3, managerId: 1 });
  });

  it('distingue una fábrica inexistente de un encargado que no es suyo', async () => {
    findRequester.mockResolvedValueOnce(null).mockResolvedValueOnce({ ...DATA, manager: null });

    await expect(directory.find(99, 1)).resolves.toBeNull();
    await expect(directory.find(3, 99)).resolves.toMatchObject({ factory: { id: 3 }, manager: null });
  });

  it('pide las coincidencias con el texto buscado', async () => {
    findMatching.mockResolvedValue([{ factoryId: 3, managerId: 1 }]);

    await expect(directory.findMatching('góm')).resolves.toEqual([{ factoryId: 3, managerId: 1 }]);
    expect(findMatching).toHaveBeenCalledWith({ search: 'góm' });
  });

  it('traduce el encargado y la fábrica que usa el detalle de una cotización', async () => {
    getManager.mockResolvedValue({ getName: () => 'Laura', getLastName: () => 'Gómez' });
    getFactory.mockResolvedValue({
      factory: { getName: () => 'EDASA', getCode: () => 'EDA', getPaymentTerms: () => '30 días' },
    });

    await expect(directory.manager(3, 1)).resolves.toEqual({
      factoryId: 3,
      id: 1,
      firstName: 'Laura',
      lastName: 'Gómez',
    });
    await expect(directory.factory(3)).resolves.toEqual({
      id: 3,
      legalName: 'EDASA',
      code: 'EDA',
      paymentTerms: '30 días',
    });
    expect(getManager).toHaveBeenCalledWith(3, 1);
  });
});

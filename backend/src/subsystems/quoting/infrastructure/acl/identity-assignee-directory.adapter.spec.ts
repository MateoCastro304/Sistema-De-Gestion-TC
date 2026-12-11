import type { FindUserFullName } from '../../../identity/core/application/use-cases/find-user-full-name.use-case';
import type { ListActiveUsersByRole } from '../../../identity/core/application/use-cases/list-active-users-by-role.use-case';
import { IdentityAssigneeDirectoryAdapter } from './identity-assignee-directory.adapter';

const USER = { id: 7, firstName: 'Daniel', lastName: 'Castro' };

describe('IdentityAssigneeDirectoryAdapter', () => {
  const listByRole = jest.fn();
  const findFullName = jest.fn();
  const directory = new IdentityAssigneeDirectoryAdapter(
    { execute: listByRole } as unknown as ListActiveUsersByRole,
    { execute: findFullName } as unknown as FindUserFullName,
  );

  beforeEach(() => jest.resetAllMocks());

  it('lista los usuarios activos con rol Encargado de Cotización', async () => {
    listByRole.mockResolvedValue([USER]);

    await expect(directory.listActive()).resolves.toEqual([USER]);
    expect(listByRole).toHaveBeenCalledWith('EC');
  });

  it('busca un usuario por id sin exigir que siga siendo asignable', async () => {
    findFullName.mockResolvedValueOnce(USER).mockResolvedValueOnce(null);

    await expect(directory.find(7)).resolves.toEqual(USER);
    await expect(directory.find(99)).resolves.toBeNull();
    expect(findFullName).toHaveBeenNthCalledWith(1, 7);
    expect(listByRole).not.toHaveBeenCalled();
  });
});

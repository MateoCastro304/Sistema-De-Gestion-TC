import { FindUserFullName } from './find-user-full-name.use-case';
import { UserSeed } from '../../../infrastructure/persistence/in-memory/user-seed';

describe('FindUserFullName', () => {
  let seed: UserSeed;
  let useCase: FindUserFullName;

  beforeEach(() => {
    seed = new UserSeed();
    useCase = new FindUserFullName(seed.users, seed.employees);
  });

  it.each([{}, { userActive: false }, { employeeActive: false }])(
    'devuelve nombre y apellido, también de un usuario de baja (%p)',
    async (state) => {
      const id = await seed.add({ firstName: 'Federico', ...state });

      await expect(useCase.execute(id)).resolves.toEqual({ id, firstName: 'Federico', lastName: 'Paz' });
    },
  );

  it('devuelve null si el usuario no existe', async () => {
    await expect(useCase.execute(999)).resolves.toBeNull();
  });
});

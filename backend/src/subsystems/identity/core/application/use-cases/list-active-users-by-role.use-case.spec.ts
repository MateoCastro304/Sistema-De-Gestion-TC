import { ListActiveUsersByRole } from './list-active-users-by-role.use-case';
import { UserSeed } from '../../../infrastructure/persistence/in-memory/user-seed';

describe('ListActiveUsersByRole', () => {
  let seed: UserSeed;
  let useCase: ListActiveUsersByRole;

  beforeEach(() => {
    seed = new UserSeed();
    useCase = new ListActiveUsersByRole(seed.users, seed.employees);
  });

  const names = async () => (await useCase.execute('EC')).map((user) => user.firstName);

  it('devuelve id, nombre y apellido', async () => {
    const id = await seed.add({ firstName: 'Federico' });

    await expect(useCase.execute('EC')).resolves.toEqual([{ id, firstName: 'Federico', lastName: 'Paz' }]);
  });

  it('excluye otros roles, usuarios dados de baja y empleados dados de baja', async () => {
    await seed.add({ firstName: 'Activo', roles: ['ER', 'EC'] });
    await seed.add({ firstName: 'OtroRol', roles: ['ERP'] });
    await seed.add({ firstName: 'UsuarioBaja', userActive: false });
    await seed.add({ firstName: 'EmpleadoBaja', employeeActive: false });

    await expect(names()).resolves.toEqual(['Activo']);
  });

  it('incluye a un usuario bloqueado por intentos fallidos', async () => {
    await seed.add({ firstName: 'Bloqueado', locked: true });

    await expect(names()).resolves.toEqual(['Bloqueado']);
  });

  it('sin usuarios con el rol devuelve una lista vacía', async () => {
    await expect(useCase.execute('EC')).resolves.toEqual([]);
  });
});

import { SystemClock } from '../../../../../shared/clock/system-clock';
import { InMemoryTransactionManager } from '../../../../../shared/infrastructure/in-memory/in-memory-transaction-manager';
import { InMemoryUserRepository } from '../../../infrastructure/persistence/in-memory/in-memory-user.repository';
import { User } from '../../domain/entities/user.entity';
import { LastAdmin } from '../../domain/errors/last-admin.error';
import { SelfDeactivation } from '../../domain/errors/self-deactivation.error';
import { UserAlreadyInactive } from '../../domain/errors/user-already-inactive.error';
import { UserNotFound } from '../../domain/errors/user-not-found.error';
import { UserValidationError } from '../../domain/errors/user-validation.error';
import { Role } from '../../domain/value-objects/role.vo';
import { DeactivateEmployeeUser, EMPLOYEE_DEACTIVATION_REASON } from './deactivate-employee-user.use-case';
import { DeactivateUser } from './deactivate-user.use-case';

describe('baja de usuario (CU-08)', () => {
  let repo: InMemoryUserRepository;
  let deactivateUser: DeactivateUser;
  let deactivateEmployeeUser: DeactivateEmployeeUser;
  let nextEmployeeId: number;

  beforeEach(() => {
    repo = new InMemoryUserRepository();
    deactivateUser = new DeactivateUser(repo, new InMemoryTransactionManager(), new SystemClock());
    deactivateEmployeeUser = new DeactivateEmployeeUser(repo, deactivateUser);
    nextEmployeeId = 1;
  });

  const seed = async (roles: Role[] = ['EC']) => {
    const employeeId = nextEmployeeId++;
    return repo.save(User.create({ employeeId, username: `user${employeeId}`, passwordHash: 'hashed', roles }));
  };

  const idOf = (user: User) => user.getId() as number;

  describe('DeactivateUser', () => {
    it('deactivates the user, records the reason and the author, and closes the sessions', async () => {
      const admin = await seed(['AS']);
      const user = await seed();

      await deactivateUser.execute({ userId: idOf(user), reason: '  Dejó la empresa ', authorUserId: idOf(admin) });

      const stored = await repo.findById(idOf(user));
      expect(stored?.getStatus()).toBe('INACTIVE');
      expect(stored?.getDeactivation()).toMatchObject({ reason: 'Dejó la empresa', byUserId: idOf(admin) });
      expect(repo.revokedSessionsOf).toEqual([idOf(user)]);
    });

    it('deactivates an administrator when another one stays active', async () => {
      const admin = await seed(['AS']);
      const other = await seed(['AS']);

      await deactivateUser.execute({ userId: idOf(other), reason: 'x', authorUserId: idOf(admin) });

      expect((await repo.findById(idOf(other)))?.getActive()).toBe(false);
    });

    it('rejects the last active administrator and leaves it untouched', async () => {
      const admin = await seed(['AS']);

      const call = deactivateUser.execute({ userId: idOf(admin), reason: 'x', authorUserId: idOf(admin) });

      await expect(call).rejects.toBeInstanceOf(LastAdmin);
      expect((await repo.findById(idOf(admin)))?.getActive()).toBe(true);
    });

    it('rejects deactivating yourself', async () => {
      const admin = await seed(['AS']);
      await seed(['AS']);

      const call = deactivateUser.execute({ userId: idOf(admin), reason: 'x', authorUserId: idOf(admin) });

      await expect(call).rejects.toBeInstanceOf(SelfDeactivation);
      expect((await repo.findById(idOf(admin)))?.getActive()).toBe(true);
    });

    it.each(['', '   ', 'a'.repeat(201)])('rejects the invalid reason %j', async (reason) => {
      const admin = await seed(['AS']);
      const user = await seed();

      const call = deactivateUser.execute({ userId: idOf(user), reason, authorUserId: idOf(admin) });

      await expect(call).rejects.toBeInstanceOf(UserValidationError);
      expect(repo.revokedSessionsOf).toEqual([]);
    });

    it('rejects a user that is already inactive', async () => {
      const admin = await seed(['AS']);
      const user = await seed();
      const command = { userId: idOf(user), reason: 'x', authorUserId: idOf(admin) };
      await deactivateUser.execute(command);

      await expect(deactivateUser.execute(command)).rejects.toBeInstanceOf(UserAlreadyInactive);
    });

    it('throws UserNotFound when the id does not exist', async () => {
      const call = deactivateUser.execute({ userId: 999, reason: 'x', authorUserId: 1 });

      await expect(call).rejects.toBeInstanceOf(UserNotFound);
    });
  });

  describe('DeactivateEmployeeUser', () => {
    it("deactivates the employee's user with the employee deactivation as reason", async () => {
      const admin = await seed(['AS']);
      const user = await seed();

      await deactivateEmployeeUser.execute(user.getEmployeeId(), idOf(admin));

      const stored = await repo.findById(idOf(user));
      expect(stored?.getActive()).toBe(false);
      expect(stored?.getDeactivation()?.reason).toBe(EMPLOYEE_DEACTIVATION_REASON);
    });

    it('does nothing when the employee has no user or it is already inactive', async () => {
      const admin = await seed(['AS']);
      const user = await seed();
      await deactivateEmployeeUser.execute(user.getEmployeeId(), idOf(admin));

      await deactivateEmployeeUser.execute(user.getEmployeeId(), idOf(admin));
      await deactivateEmployeeUser.execute(999, idOf(admin));

      expect(repo.revokedSessionsOf).toEqual([idOf(user)]);
    });

    it('fails for the last active administrator, so the employee deactivation can roll back', async () => {
      const admin = await seed(['AS']);

      const call = deactivateEmployeeUser.execute(admin.getEmployeeId(), 999);

      await expect(call).rejects.toBeInstanceOf(LastAdmin);
    });
  });
});

import { InMemoryTransactionManager } from '../../../../../shared/infrastructure/in-memory/in-memory-transaction-manager';
import { InMemorySessionRepository } from '../../../infrastructure/persistence/in-memory/in-memory-session.repository';
import { InMemoryUserAuthRepository } from '../../../infrastructure/persistence/in-memory/in-memory-user-auth.repository';
import { InvalidCurrentPassword } from '../../domain/errors/invalid-current-password.error';
import { PasswordPolicyViolation } from '../../domain/errors/password-policy-violation.error';
import { PasswordReused } from '../../domain/errors/password-reused.error';
import { Unauthenticated } from '../../domain/errors/unauthenticated.error';
import { ChangePassword, ChangePasswordCommand } from './change-password.use-case';
import { FakePasswordHasher, FixedClock, anAuthUser } from './test-support/identity-fakes';

describe('ChangePassword', () => {
  let users: InMemoryUserAuthRepository;
  let sessions: InMemorySessionRepository;
  let transactions: InMemoryTransactionManager;
  let clock: FixedClock;
  let changePassword: ChangePassword;

  const SESSION_FROM_WHICH_IT_CHANGES = 'session-1';
  const OTHER_SESSION = 'session-2';

  beforeEach(async () => {
    users = new InMemoryUserAuthRepository();
    sessions = new InMemorySessionRepository();
    transactions = new InMemoryTransactionManager();
    clock = new FixedClock();
    users.add(anAuthUser());
    changePassword = new ChangePassword(users, sessions, new FakePasswordHasher(), transactions, clock);

    for (const refreshTokenHash of ['hash-1', 'hash-2']) {
      await sessions.open({
        userId: 1,
        refreshTokenHash,
        now: clock.now(),
        expiresAt: new Date(clock.now().getTime() + 7 * 24 * 3600 * 1000),
      });
    }
  });

  const command = (overrides: Partial<ChangePasswordCommand> = {}): ChangePasswordCommand => ({
    userId: 1,
    sessionId: SESSION_FROM_WHICH_IT_CHANGES,
    currentPassword: 'Castro1977',
    newPassword: 'Torno2026x',
    ...overrides,
  });
  const storedHash = async () => (await users.findById(1))?.getPasswordHash();
  const sessionById = (id: string) => sessions.openedSessions().find((session) => session.getId() === id)!;

  it('stores the hash of the new password', async () => {
    await changePassword.execute(command());

    expect(await storedHash()).toBe('hashed:Torno2026x');
  });

  it('closes the other sessions with PASSWORD_CHANGED and keeps the current one open', async () => {
    clock.advanceSeconds(60);

    await changePassword.execute(command());

    expect(sessionById(OTHER_SESSION).getEndReason()).toBe('PASSWORD_CHANGED');
    expect(sessionById(OTHER_SESSION).getEndedAt()).toEqual(clock.now());
    expect(sessionById(SESSION_FROM_WHICH_IT_CHANGES).getEndedAt()).toBeNull();
  });

  it('writes the hash and closes the sessions in a single transaction', async () => {
    await changePassword.execute(command());

    expect(transactions.runs).toBe(1);
  });

  it('rejects a current password made only of spaces as incorrect, not as empty', async () => {
    await expect(changePassword.execute(command({ currentPassword: '        ' }))).rejects.toBeInstanceOf(
      InvalidCurrentPassword,
    );
  });

  it('answers the new password policy before the current password being wrong', async () => {
    await expect(
      changePassword.execute(command({ currentPassword: 'Equivocada1', newPassword: 'corta' })),
    ).rejects.toBeInstanceOf(PasswordPolicyViolation);
  });

  it('answers the current password being wrong before the new one being the same', async () => {
    await expect(
      changePassword.execute(command({ currentPassword: 'Equivocada1', newPassword: 'Equivocada1' })),
    ).rejects.toBeInstanceOf(InvalidCurrentPassword);
  });

  it('answers the new password policy before it being the same as the current one', async () => {
    users.add(anAuthUser({ passwordHash: 'hashed:corta' }));

    await expect(
      changePassword.execute(command({ currentPassword: 'corta', newPassword: 'corta' })),
    ).rejects.toBeInstanceOf(PasswordPolicyViolation);
  });

  it('rejects a new password equal to the current one', async () => {
    await expect(changePassword.execute(command({ newPassword: 'Castro1977' }))).rejects.toBeInstanceOf(PasswordReused);
  });

  it.each([
    ['a new password out of policy', { newPassword: 'corta' }],
    ['a wrong current password', { currentPassword: 'Equivocada1' }],
    ['a new password equal to the current one', { newPassword: 'Castro1977' }],
  ])('writes nothing when it rejects %s', async (_case, overrides) => {
    await expect(changePassword.execute(command(overrides))).rejects.toThrow();

    expect(await storedHash()).toBe('hashed:Castro1977');
    expect(sessionById(OTHER_SESSION).getEndedAt()).toBeNull();
    expect(transactions.runs).toBe(0);
  });

  it('is unauthenticated when the user no longer exists', async () => {
    await expect(changePassword.execute(command({ userId: 99 }))).rejects.toBeInstanceOf(Unauthenticated);
  });
});

import { InMemoryQuoteRequestRepository } from '../../../../infrastructure/persistence/in-memory/in-memory-quote-request.repository';
import { AssigneeNotAvailable } from '../../../domain/errors/assignee-not-available.error';
import { FactoryNotFound } from '../../../domain/errors/factory-not-found.error';
import { InvalidQuoteRequestData } from '../../../domain/errors/invalid-quote-request-data.error';
import { ManagerNotInFactory } from '../../../domain/errors/manager-not-in-factory.error';
import { RequesterInactive } from '../../../domain/errors/requester-inactive.error';
import { RegisterQuoteRequest, RegisterQuoteRequestInput } from './register-quote-request.use-case';
import {
  FakeAssigneeDirectory,
  FakeRequesterDirectory,
  FixedClock,
  requesterProfile,
} from '../test-support/quoting-fakes';

const input = (overrides: Partial<RegisterQuoteRequestInput> = {}): RegisterQuoteRequestInput => ({
  factoryId: 1,
  managerId: 2,
  requestDate: '2026-11-20',
  description: 'Eje de transmisión',
  assigneeId: 3,
  createdByUserId: 4,
  ...overrides,
});

describe('RegisterQuoteRequest', () => {
  let requests: InMemoryQuoteRequestRepository;
  let requesters: FakeRequesterDirectory;
  let assignees: FakeAssigneeDirectory;
  let useCase: RegisterQuoteRequest;

  beforeEach(() => {
    requests = new InMemoryQuoteRequestRepository();
    requesters = new FakeRequesterDirectory();
    assignees = new FakeAssigneeDirectory();
    useCase = new RegisterQuoteRequest(requests, requesters, assignees, new FixedClock());
  });

  const rejects = async (
    error: new (...args: never[]) => Error,
    overrides: Partial<RegisterQuoteRequestInput> = {},
  ) => {
    await expect(useCase.execute(input(overrides))).rejects.toThrow(error);
    expect((await requests.list({ page: 1, limit: 10 })).total).toBe(0);
  };

  it('registra la solicitud y devuelve el cliente y el asignado', async () => {
    const result = await useCase.execute(input());

    expect(result.request.getCode()).toBe('COT-1');
    expect(result.request.getStatus()).toBe('PENDING');
    expect([result.factory.legalName, result.manager.id, result.assignee.id]).toEqual(['EDASA', 2, 3]);
  });

  it('toma como hoy la fecha del negocio, no la de UTC', async () => {
    await rejects(InvalidQuoteRequestData, { requestDate: '2026-11-21' });
    await expect(useCase.execute(input({ requestDate: '2026-11-20' }))).resolves.toBeDefined();
  });

  it('informa los datos inválidos antes que una fábrica inexistente', async () => {
    requesters.profile = null;

    await rejects(InvalidQuoteRequestData, { description: ' ' });
  });

  it('rechaza una fábrica inexistente', async () => {
    requesters.profile = null;

    await rejects(FactoryNotFound);
  });

  it('con encargado inexistente en la fábrica y EC no disponible gana ManagerNotInFactory', async () => {
    requesters.profile = { ...requesterProfile(), manager: null };

    await rejects(ManagerNotInFactory, { assigneeId: 99 });
  });

  it('con encargado dado de baja y EC no disponible gana RequesterInactive', async () => {
    requesters.profile = requesterProfile({ manager: false });

    await rejects(RequesterInactive, { assigneeId: 99 });
  });

  it('rechaza a un EC dado de baja', async () => {
    assignees.others = [{ id: 5, firstName: 'Ana', lastName: 'Baja' }];

    await rejects(AssigneeNotAvailable, { assigneeId: 5 });
  });

  it('rechaza a un usuario activo sin rol EC', async () => {
    assignees.others = [{ id: 6, firstName: 'Eva', lastName: 'Recepción' }];

    await rejects(AssigneeNotAvailable, { assigneeId: 6 });
  });

  it('rechaza cuando no hay ningún EC activo', async () => {
    assignees.active = [];

    await rejects(AssigneeNotAvailable);
  });
});

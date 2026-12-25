import { QuotationListRecord } from '../../../domain/ports/quotation-list-reader.port';
import { QuotingValidationError } from '../../../domain/errors/quoting-validation.error';
import { QuotingWorld } from '../../../../infrastructure/persistence/in-memory/quoting-world';
import { ListQuotations } from './list-quotations.use-case';

const record = (overrides: Partial<QuotationListRecord> = {}): QuotationListRecord => ({
  id: 1,
  code: 'COT-120-1',
  status: 'QUOTED',
  request: { id: 120, code: 'COT-120', requestDate: '2026-11-10', description: 'Bridas ciegas' },
  managerFactoryId: 2,
  managerId: 1,
  responsibleUserId: 7,
  currency: 'ARS',
  itemCount: 1,
  finalPrice: 218262,
  expiresAt: '2026-11-26',
  ...overrides,
});

describe('ListQuotations', () => {
  const setup = () => {
    const world = new QuotingWorld();
    return { world, useCase: new ListQuotations(world.list, world.parts, world.requesters, world.staff) };
  };

  it('devuelve la página con los nombres de la fábrica, el encargado y el responsable', async () => {
    const { world, useCase } = setup();
    world.list.records = [record()];
    world.list.total = 7;

    const result = await useCase.execute({ page: 2, limit: 5 });

    expect(world.list.searches[0].page).toEqual({ page: 2, limit: 5 });
    expect(result).toMatchObject({ total: 7, page: 2, limit: 5 });
    expect(result.items).toEqual([
      {
        id: 1,
        code: 'COT-120-1',
        status: 'QUOTED',
        request: { id: 120, code: 'COT-120', requestDate: '2026-11-10', description: 'Bridas ciegas' },
        manager: { factoryId: 2, id: 1, firstName: 'Martín', lastName: 'Pérez' },
        factory: { id: 2, legalName: 'OxyCAM', code: 'OXY' },
        responsible: { id: 7, firstName: 'Daniel', lastName: 'Castro' },
        currency: 'ARS',
        itemCount: 1,
        finalPrice: 218262,
        expiresAt: '2026-11-26',
      },
    ]);
  });

  it('pide una sola vez cada fábrica, encargado y usuario repetidos', async () => {
    const { world, useCase } = setup();
    world.list.records = [record({ id: 1 }), record({ id: 2 }), record({ id: 3 })];
    const factory = jest.spyOn(world.requesters, 'factory');
    const manager = jest.spyOn(world.requesters, 'manager');
    const user = jest.spyOn(world.staff, 'user');

    const result = await useCase.execute({ page: 1, limit: 20 });

    expect(result.items).toHaveLength(3);
    expect([factory.mock.calls.length, manager.mock.calls.length, user.mock.calls.length]).toEqual([1, 1, 1]);
  });

  it('traduce los filtros: clave de la descripción y piezas del plano', async () => {
    const { world, useCase } = setup();
    const part = world.parts.add(2, { drawingNumber: 'P-450' });
    world.parts.add(2, { drawingNumber: 'Z-900' });

    await useCase.execute({
      page: 1,
      limit: 20,
      drawing: 'p 45',
      search: '  EJE de Transmisión ',
      status: 'DRAFT',
      factoryId: 2,
      managerId: 1,
      responsibleId: 7,
    });

    expect(world.list.searches[0].filter).toEqual({
      factoryId: 2,
      managerId: 1,
      partIds: [part.id],
      status: 'DRAFT',
      responsibleId: 7,
      descriptionKey: 'eje de transmision',
      requestDateFrom: undefined,
      requestDateTo: undefined,
    });
  });

  it('si ninguna pieza coincide con el plano, responde vacío sin consultar la lista', async () => {
    const { world, useCase } = setup();
    world.parts.add(2, { drawingNumber: 'Z-900' });

    const result = await useCase.execute({ page: 1, limit: 20, drawing: 'p45' });

    expect(result).toEqual({ items: [], total: 0, page: 1, limit: 20 });
    expect(world.list.searches).toHaveLength(0);
  });

  it('rechaza el rango de fechas invertido sin consultar', async () => {
    const { world, useCase } = setup();

    const error = await useCase
      .execute({ page: 1, limit: 20, requestDateFrom: '2026-11-30', requestDateTo: '2026-11-15' })
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(QuotingValidationError);
    expect((error as QuotingValidationError).field).toBe('requestDateTo');
    expect(world.list.searches).toHaveLength(0);
  });

  it('acepta el rango con la misma fecha en los dos extremos', async () => {
    const { world, useCase } = setup();

    await useCase.execute({ page: 1, limit: 20, requestDateFrom: '2026-11-15', requestDateTo: '2026-11-15' });

    expect(world.list.searches[0].filter).toMatchObject({
      requestDateFrom: '2026-11-15',
      requestDateTo: '2026-11-15',
    });
  });

  it('rechaza el encargado sin la fábrica', async () => {
    const { world, useCase } = setup();

    const error = await useCase.execute({ page: 1, limit: 20, managerId: 1 }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(QuotingValidationError);
    expect((error as QuotingValidationError).field).toBe('managerId');
    expect(world.list.searches).toHaveLength(0);
  });
});

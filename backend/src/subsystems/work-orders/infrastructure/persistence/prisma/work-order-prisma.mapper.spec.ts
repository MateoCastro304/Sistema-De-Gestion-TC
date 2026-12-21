import { StatusChangeRow, WorkOrderPrismaMapper, WorkOrderRow } from './work-order-prisma.mapper';

const status = (name: string, scope: 'WORK_ORDER' | 'QUOTE' = 'WORK_ORDER') => ({ id: 1, name, scope });

const row = (overrides: Partial<WorkOrderRow> = {}): WorkOrderRow => ({
  id: 53,
  quoteItemId: 42,
  statusId: 1,
  status: status('IN_CONSTRUCTION'),
  agreedDeliveryDate: new Date('2026-12-21T00:00:00.000Z'),
  delayedAt: new Date('2026-12-22T03:05:00.000Z'),
  createdAt: new Date('2026-12-14T13:20:00.000Z'),
  statusChanges: [],
  ...overrides,
});

const change = (overrides: Partial<StatusChangeRow> = {}): StatusChangeRow => ({
  id: 1,
  workOrderId: 53,
  fromStatusId: null,
  fromStatus: null,
  toStatusId: 1,
  toStatus: status('PENDING_CONSTRUCTION'),
  changedByUserId: 2,
  reason: null,
  changedAt: new Date('2026-12-14T13:20:00.000Z'),
  ...overrides,
});

describe('WorkOrderPrismaMapper', () => {
  it('convierte la fila de una orden, con la entrega pactada como fecha sin hora', () => {
    const order = WorkOrderPrismaMapper.toDomain(row());

    expect(order.getId()).toBe(53);
    expect(order.getQuoteItemId()).toBe(42);
    expect(order.getStatus().code).toBe('IN_CONSTRUCTION');
    expect(order.getAgreedDeliveryDate()).toBe('2026-12-21');
    expect(order.getDelayedAt()).toEqual(new Date('2026-12-22T03:05:00.000Z'));
    expect(order.getCreatedAt()).toEqual(new Date('2026-12-14T13:20:00.000Z'));
  });

  it('deja sin marca de demora una orden que no la tiene', () => {
    expect(WorkOrderPrismaMapper.toDomain(row({ delayedAt: null })).isDelayed()).toBe(false);
  });

  it('toma como fecha de corte la del cambio que trae la consulta, o ninguna', () => {
    const changedAt = new Date('2026-12-23T15:00:00.000Z');

    expect(WorkOrderPrismaMapper.toDomain(row({ statusChanges: [{ changedAt }] })).getFrozenAt()).toEqual(changedAt);
    expect(WorkOrderPrismaMapper.toDomain(row()).getFrozenAt()).toBeNull();
  });

  it('convierte el alta del historial, sin estado anterior', () => {
    const result = WorkOrderPrismaMapper.changeToDomain(change());

    expect(result.getFrom()).toBeNull();
    expect(result.getTo()).toBe('PENDING_CONSTRUCTION');
    expect(result.getAt()).toEqual(new Date('2026-12-14T13:20:00.000Z'));
    expect(result.getUserId()).toBe(2);
    expect(result.actor()).toBe('USER');
  });

  it('convierte un cambio del sistema, con su estado anterior y su motivo', () => {
    const result = WorkOrderPrismaMapper.changeToDomain(
      change({
        fromStatusId: 1,
        fromStatus: status('PENDING_CONSTRUCTION'),
        toStatus: status('CANCELLED'),
        changedByUserId: null,
        reason: 'La pidió el cliente',
      }),
    );

    expect(result.getFrom()).toBe('PENDING_CONSTRUCTION');
    expect(result.getTo()).toBe('CANCELLED');
    expect(result.getReason()).toBe('La pidió el cliente');
    expect(result.actor()).toBe('SYSTEM');
  });

  it('rechaza un estado que no es de una orden de trabajo', () => {
    expect(() => WorkOrderPrismaMapper.toDomain(row({ status: status('DRAFT', 'QUOTE') }))).toThrow(
      'no es de una orden de trabajo',
    );
  });

  it.each([
    ['de origen', { fromStatus: status('DRAFT', 'QUOTE') }],
    ['de destino', { toStatus: status('DRAFT', 'QUOTE') }],
  ])('rechaza un cambio cuyo estado %s es de otra entidad', (_side, overrides) => {
    expect(() => WorkOrderPrismaMapper.changeToDomain(change(overrides))).toThrow('no es de una orden de trabajo');
  });

  it('rechaza una orden con un estado desconocido', () => {
    expect(() => WorkOrderPrismaMapper.toDomain(row({ status: status('PAUSED') }))).toThrow('no es un estado conocido');
  });

  it.each([
    ['de origen', { fromStatus: status('PAUSED') }],
    ['de destino', { toStatus: status('toString') }],
  ])('rechaza un cambio cuyo estado %s es desconocido', (_side, overrides) => {
    expect(() => WorkOrderPrismaMapper.changeToDomain(change(overrides))).toThrow('no es un estado conocido');
  });
});

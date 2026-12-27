import { StatusChange } from './status-change.vo';

describe('StatusChange', () => {
  const at = new Date('2026-12-02T03:05:00.000Z');

  describe('bySystem', () => {
    it('registra el estado de partida, el nuevo y el instante, sin usuario', () => {
      const change = StatusChange.bySystem('QUOTED', 'EXPIRED', at);

      expect(change.getFrom()).toBe('QUOTED');
      expect(change.getTo()).toBe('EXPIRED');
      expect(change.getAt()).toEqual(at);
      expect(change.getChangedByUserId()).toBeNull();
      expect(change.isBySystem()).toBe(true);
    });

    it('no queda atado al instante que recibe ni deja cambiar el que entrega', () => {
      const instant = new Date(at.getTime());
      const change = StatusChange.bySystem('QUOTED', 'EXPIRED', instant);

      instant.setUTCFullYear(2030);
      change.getAt().setUTCFullYear(2031);

      expect(change.getAt()).toEqual(at);
    });
  });

  describe('byUser', () => {
    it('registra el usuario y el motivo, que forma parte de su valor', () => {
      const change = StatusChange.byUser('PENDING', 'DISMISSED', at, 7, 'Sin presupuesto');

      expect(change.getChangedByUserId()).toBe(7);
      expect(change.getReason()).toBe('Sin presupuesto');
      expect(change.equals(StatusChange.byUser('PENDING', 'DISMISSED', at, 7, 'Otro'))).toBe(false);
    });

    it('sin motivo, queda en null', () => {
      expect(StatusChange.byUser('DRAFT', 'QUOTED', at, 7).getReason()).toBeNull();
      expect(StatusChange.bySystem('QUOTED', 'EXPIRED', at).getReason()).toBeNull();
    });
  });

  describe('equals', () => {
    it('compara por valor', () => {
      expect(
        StatusChange.bySystem('QUOTED', 'EXPIRED', at).equals(StatusChange.bySystem('QUOTED', 'EXPIRED', at)),
      ).toBe(true);
      expect(
        StatusChange.bySystem('QUOTED', 'EXPIRED', at).equals(
          StatusChange.bySystem('QUOTED', 'EXPIRED', new Date('2026-12-03T03:05:00.000Z')),
        ),
      ).toBe(false);
    });
  });
});

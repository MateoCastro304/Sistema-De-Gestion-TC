import { Deactivation, FACTORY_DEACTIVATED_REASON } from './deactivation.vo';
import { FactoryValidationError } from '../errors/factory-validation.error';

describe('Deactivation', () => {
  const at = new Date('2026-12-07T15:00:00.000Z');

  describe('create()', () => {
    it('guarda la fecha, el motivo sin espacios sobrantes y el responsable', () => {
      const deactivation = Deactivation.create({ at, reason: '  Dejó de operar ', userId: 4 });

      expect(deactivation.getAt()).toBe(at);
      expect(deactivation.getReason()).toBe('Dejó de operar');
      expect(deactivation.getUserId()).toBe(4);
    });

    it.each([[undefined], [null], [''], ['   ']])('toma %p como "sin motivo"', (reason) => {
      expect(Deactivation.create({ at, reason, userId: 4 }).getReason()).toBeNull();
    });

    it('acepta un motivo de 255 caracteres', () => {
      expect(Deactivation.create({ at, reason: 'a'.repeat(255), userId: 4 }).getReason()).toHaveLength(255);
    });

    it('rechaza un motivo de 256 caracteres', () => {
      expect(() => Deactivation.create({ at, reason: 'a'.repeat(256), userId: 4 })).toThrow(FactoryValidationError);
      expect(() => Deactivation.create({ at, reason: 'a'.repeat(256), userId: 4 })).toThrow(
        expect.objectContaining({ field: 'reason', message: 'Hasta 255 caracteres' }),
      );
    });
  });

  describe('cascadeOf()', () => {
    it('conserva el instante y el responsable de la baja de la fábrica, con el motivo fijo', () => {
      const factoryDeactivation = Deactivation.create({ at, reason: 'Cerró', userId: 4 });

      const cascade = Deactivation.cascadeOf(factoryDeactivation);

      expect(cascade.getAt()).toBe(at);
      expect(cascade.getUserId()).toBe(4);
      expect(cascade.getReason()).toBe(FACTORY_DEACTIVATED_REASON);
    });
  });

  describe('wasCausedBy()', () => {
    const factoryDeactivation = Deactivation.create({ at, reason: 'Cerró', userId: 4 });

    it('reconoce la baja en cascada de esa fábrica', () => {
      expect(Deactivation.cascadeOf(factoryDeactivation).wasCausedBy(factoryDeactivation)).toBe(true);
    });

    it('no reconoce la baja en cascada de otra baja anterior de la fábrica', () => {
      const earlier = Deactivation.reconstruct({
        at: new Date('2026-01-01T00:00:00.000Z'),
        reason: FACTORY_DEACTIVATED_REASON,
        userId: 4,
      });

      expect(earlier.wasCausedBy(factoryDeactivation)).toBe(false);
    });

    it('no reconoce una baja individual, aunque tenga el mismo instante', () => {
      const individual = Deactivation.reconstruct({ at, reason: 'Se fue', userId: 4 });

      expect(individual.wasCausedBy(factoryDeactivation)).toBe(false);
    });
  });
});

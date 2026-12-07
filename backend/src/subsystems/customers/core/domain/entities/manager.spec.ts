import { Manager } from './manager';
import { Deactivation, FACTORY_DEACTIVATED_REASON } from '../value-objects/deactivation.vo';
import { ManagerInactive } from '../errors/manager-inactive.error';

describe('Manager Entity', () => {
  const validName = 'Juan';
  const validLastName = 'Pérez';
  const validPhone = '+54 11 5555-5555';
  // El teléfono se guarda sin separadores.
  const normalizedPhone = '+541155555555';
  const validMail = 'Juan.Perez@Example.com';
  const validFactoryId = 1;

  describe('create()', () => {
    it('debería crear una instancia de Manager válida', () => {
      const manager = Manager.create(validName, validLastName, validPhone, validMail, validFactoryId);

      expect(manager).toBeDefined();
      expect(manager.getId()).toBeNull(); // Nace sin ID antes de persistir
      expect(manager.getName()).toBe(validName);
      expect(manager.getLastName()).toBe(validLastName);
      expect(manager.getPhone()).toBe(normalizedPhone);
      expect(manager.getMail()).toBe('juan.perez@example.com');
      expect(manager.getFactoryId()).toBe(validFactoryId);
      expect(manager.isActive()).toBe(true);
    });

    it('debería normalizar el mail a minúsculas y sin espacios', () => {
      const manager = Manager.create(
        validName,
        validLastName,
        validPhone,
        '  Juan.Perez@Example.com  ',
        validFactoryId,
      );
      expect(manager.getMail()).toBe('juan.perez@example.com');
    });

    it('debería recortar los espacios en blanco de los campos de texto', () => {
      const manager = Manager.create('  Juan  ', '  Pérez  ', '  11 5555-1234  ', validMail, validFactoryId);
      expect(manager.getName()).toBe('Juan');
      expect(manager.getLastName()).toBe('Pérez');
      expect(manager.getPhone()).toBe('1155551234');
    });

    it('debería rechazar un teléfono inválido', () => {
      expect(() => Manager.create(validName, validLastName, 'abc', validMail, validFactoryId)).toThrow(
        'Phone must contain only digits and separators',
      );
      expect(() => Manager.create(validName, validLastName, '123', validMail, validFactoryId)).toThrow(
        'Phone must have between 8 and 15 digits',
      );
    });

    it('debería lanzar un error si el nombre está vacío', () => {
      expect(() => Manager.create('   ', validLastName, validPhone, validMail, validFactoryId)).toThrow(
        'Manager name cannot be empty',
      );
    });

    it('debería permitir un apellido ausente (null o vacío)', () => {
      const withNull = Manager.create(validName, null, validPhone, validMail, validFactoryId);
      const withBlank = Manager.create(validName, '  ', validPhone, validMail, validFactoryId);

      expect(withNull.getLastName()).toBeNull();
      expect(withBlank.getLastName()).toBeNull();
    });

    it('debería permitir crear un cliente solo con mail', () => {
      const manager = Manager.create(validName, validLastName, null, validMail, validFactoryId);

      expect(manager.getPhone()).toBeNull();
      expect(manager.getMail()).toBe('juan.perez@example.com');
    });

    it('debería permitir crear un cliente solo con teléfono', () => {
      const manager = Manager.create(validName, validLastName, validPhone, null, validFactoryId);

      expect(manager.getPhone()).toBe(normalizedPhone);
      expect(manager.getMail()).toBeNull();
    });

    it('debería tratar un teléfono con solo espacios como ausente', () => {
      const manager = Manager.create(validName, validLastName, '   ', validMail, validFactoryId);
      expect(manager.getPhone()).toBeNull();
    });

    it('debería lanzar un error si no hay teléfono ni mail', () => {
      expect(() => Manager.create(validName, validLastName, null, null, validFactoryId)).toThrow(
        'Manager must have at least one contact: phone or mail',
      );
      expect(() => Manager.create(validName, validLastName, '   ', '   ', validFactoryId)).toThrow(
        'Manager must have at least one contact: phone or mail',
      );
    });

    it('debería lanzar un error si el mail tiene un formato inválido', () => {
      expect(() => Manager.create(validName, validLastName, validPhone, 'no-es-un-mail', validFactoryId)).toThrow(
        'Invalid email format',
      );
    });

    it('debería lanzar un error si el factoryId no es un entero positivo', () => {
      expect(() => Manager.create(validName, validLastName, validPhone, validMail, 0)).toThrow(
        'Factory id must be a positive integer',
      );
    });
  });

  describe('reconstruct()', () => {
    it('debería reconstruir una entidad Manager persistida previamente', () => {
      const manager = Manager.reconstruct(10, validName, validLastName, validPhone, validMail, validFactoryId, false);

      expect(manager.getId()).toBe(10);
      expect(manager.getName()).toBe(validName);
      expect(manager.isActive()).toBe(false);
    });

    it('debería reconstruir un cliente con apellido, teléfono y mail en null', () => {
      const manager = Manager.reconstruct(10, validName, null, null, null, validFactoryId, true);

      expect(manager.getLastName()).toBeNull();
      expect(manager.getPhone()).toBeNull();
      expect(manager.getMail()).toBeNull();
    });
  });

  describe('update()', () => {
    it('debería actualizar todas las propiedades correctamente', () => {
      const manager = Manager.create(validName, validLastName, validPhone, validMail, validFactoryId);

      manager.update('Ana', 'Gómez', '11 5555-9999', 'ana.gomez@example.com', 2);

      expect(manager.getName()).toBe('Ana');
      expect(manager.getLastName()).toBe('Gómez');
      expect(manager.getPhone()).toBe('1155559999');
      expect(manager.getMail()).toBe('ana.gomez@example.com');
      expect(manager.getFactoryId()).toBe(2);
    });

    it('debería permitir quitar apellido y teléfono si queda el mail', () => {
      const manager = Manager.create(validName, validLastName, validPhone, validMail, validFactoryId);

      manager.update(validName, null, null, validMail, validFactoryId);

      expect(manager.getLastName()).toBeNull();
      expect(manager.getPhone()).toBeNull();
      expect(manager.getMail()).toBe('juan.perez@example.com');
    });

    it('debería rechazar un update que deja al cliente sin contacto y no modificar nada', () => {
      const manager = Manager.create(validName, validLastName, validPhone, validMail, validFactoryId);

      expect(() => manager.update('Otro', 'Nombre', null, null, validFactoryId)).toThrow(
        'Manager must have at least one contact: phone or mail',
      );
      expect(manager.getName()).toBe(validName);
      expect(manager.getPhone()).toBe(normalizedPhone);
    });

    it('debería recortar los espacios en blanco en las modificaciones', () => {
      const manager = Manager.create(validName, validLastName, validPhone, validMail, validFactoryId);

      manager.setName('   Nombre Nuevo  ');
      manager.setLastName('   Apellido Nuevo  ');
      manager.setPhone('   11 5555-0000   ');

      expect(manager.getName()).toBe('Nombre Nuevo');
      expect(manager.getLastName()).toBe('Apellido Nuevo');
      expect(manager.getPhone()).toBe('1155550000');
    });
  });

  describe('deactivate()', () => {
    const at = new Date('2026-12-07T15:00:00.000Z');
    const deactivation = Deactivation.create({ at, reason: 'Ya no es contacto', userId: 4 });

    it('debería dar de baja a un encargado activo y guardar los datos de la baja', () => {
      const manager = Manager.create(validName, validLastName, validPhone, validMail, validFactoryId);

      manager.deactivate(deactivation);

      expect(manager.isActive()).toBe(false);
      expect(manager.getDeactivation()).toBe(deactivation);
      expect(manager.getUpdatedAt()).toBe(at);
    });

    it('debería rechazar dar de baja a un encargado ya inactivo', () => {
      const manager = Manager.reconstruct(1, validName, validLastName, validPhone, validMail, validFactoryId, false);
      expect(() => manager.deactivate(deactivation)).toThrow(ManagerInactive);
    });
  });

  describe('baja y reactivación junto con la fábrica', () => {
    const factoryAt = new Date('2026-12-07T15:00:00.000Z');
    const factoryDeactivation = Deactivation.create({ at: factoryAt, reason: 'Cerró', userId: 4 });
    const later = new Date('2026-12-09T10:00:00.000Z');

    const anInactiveManager = (deactivation: Deactivation | null) =>
      Manager.reconstruct(
        1,
        validName,
        validLastName,
        validPhone,
        validMail,
        validFactoryId,
        false,
        factoryAt,
        factoryAt,
        deactivation,
      );

    it('debería darse de baja con el instante y el responsable de la fábrica y el motivo fijo', () => {
      const manager = Manager.create(validName, validLastName, validPhone, validMail, validFactoryId);

      expect(manager.deactivateWithFactory(factoryDeactivation)).toBe(true);

      expect(manager.isActive()).toBe(false);
      expect(manager.getDeactivation()?.getAt()).toBe(factoryAt);
      expect(manager.getDeactivation()?.getUserId()).toBe(4);
      expect(manager.getDeactivation()?.getReason()).toBe(FACTORY_DEACTIVATED_REASON);
    });

    it('debería conservar los datos de una baja anterior en lugar de pisarlos', () => {
      const previous = Deactivation.create({ at: new Date('2026-01-01T00:00:00.000Z'), reason: 'Se fue', userId: 9 });
      const manager = anInactiveManager(previous);

      expect(manager.deactivateWithFactory(factoryDeactivation)).toBe(false);

      expect(manager.getDeactivation()).toBe(previous);
    });

    it('debería reactivarse si se dio de baja con esa baja de la fábrica', () => {
      const manager = anInactiveManager(Deactivation.cascadeOf(factoryDeactivation));

      expect(manager.reactivateWithFactory(factoryDeactivation, later)).toBe(true);

      expect(manager.isActive()).toBe(true);
      expect(manager.getDeactivation()).toBeNull();
      expect(manager.getUpdatedAt()).toBe(later);
    });

    it.each([
      ['de baja individual', Deactivation.create({ at: factoryAt, reason: 'Se fue', userId: 4 })],
      [
        'de una baja anterior de la fábrica',
        Deactivation.reconstruct({
          at: new Date('2026-01-01T00:00:00.000Z'),
          reason: FACTORY_DEACTIVATED_REASON,
          userId: 4,
        }),
      ],
      ['sin datos de baja', null],
    ])('no debería reactivarse si está %s', (_label, deactivation) => {
      const manager = anInactiveManager(deactivation);

      expect(manager.reactivateWithFactory(factoryDeactivation, later)).toBe(false);

      expect(manager.isActive()).toBe(false);
      expect(manager.getDeactivation()).toBe(deactivation);
    });

    it('no debería hacer nada si ya está activo', () => {
      const manager = Manager.create(validName, validLastName, validPhone, validMail, validFactoryId);

      expect(manager.reactivateWithFactory(factoryDeactivation, later)).toBe(false);

      expect(manager.isActive()).toBe(true);
    });
  });
});

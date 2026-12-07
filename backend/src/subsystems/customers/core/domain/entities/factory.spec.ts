import { Factory } from './factory';
import { Deactivation } from '../value-objects/deactivation.vo';
import { FactoryValidationError } from '../errors/factory-validation.error';
import { FactoryInactive } from '../errors/factory-inactive.error';
import { FactoryCodeTaken } from '../errors/factory-code-taken.error';

describe('Factory', () => {
  const now = new Date('2026-12-07T12:00:00.000Z');
  const later = new Date('2026-12-08T12:00:00.000Z');
  const validCuit = '20-12345678-6';
  const normalizedValidCuit = '20123456786';

  const validProps = {
    code: 'oxy',
    cuit: validCuit as string | null,
    name: 'OxyCAM',
    address: 'Av. Siempreviva 742' as string | null,
    paymentTerms: 'Transferencia a 30 días' as string | null,
    categoryId: 1,
    now,
  };

  const anActiveFactory = () => Factory.create(validProps);

  const anInactiveFactory = () =>
    Factory.reconstruct({
      id: 10,
      code: 'TDV',
      cuit: normalizedValidCuit,
      name: 'Tornería Del Valle',
      address: 'Calle 1',
      paymentTerms: 'Contado',
      categoryId: 1,
      active: false,
      deactivation: Deactivation.create({ at: now, reason: 'Cerró', userId: 7 }),
      createdAt: now,
      updatedAt: now,
    });

  describe('create()', () => {
    it('crea una fábrica activa, sin id, con el código en mayúsculas y el CUIT sin guiones', () => {
      const factory = anActiveFactory();

      expect(factory.getId()).toBeNull();
      expect(factory.getCode()).toBe('OXY');
      expect(factory.getCuit()).toBe(normalizedValidCuit);
      expect(factory.getName()).toBe('OxyCAM');
      expect(factory.getAddress()).toBe('Av. Siempreviva 742');
      expect(factory.getPaymentTerms()).toBe('Transferencia a 30 días');
      expect(factory.getCategoryId()).toBe(1);
      expect(factory.isActive()).toBe(true);
      expect(factory.getDeactivation()).toBeNull();
      expect(factory.getCreatedAt()).toBe(now);
      expect(factory.getUpdatedAt()).toBe(now);
    });

    it.each([[null], [''], ['   ']])('permite crearla sin CUIT cuando llega %p', (cuit) => {
      expect(Factory.create({ ...validProps, cuit }).getCuit()).toBeNull();
    });

    it('permite crearla sin dirección ni condición de pago', () => {
      const factory = Factory.create({ ...validProps, address: '   ', paymentTerms: null });

      expect(factory.getAddress()).toBeNull();
      expect(factory.getPaymentTerms()).toBeNull();
    });

    it('recorta los espacios del nombre, la dirección y la condición de pago', () => {
      const factory = Factory.create({ ...validProps, name: '  Nombre ', address: ' Calle ', paymentTerms: ' Pago ' });

      expect(factory.getName()).toBe('Nombre');
      expect(factory.getAddress()).toBe('Calle');
      expect(factory.getPaymentTerms()).toBe('Pago');
    });

    it.each([
      ['legalName', { name: '   ' }, 'Ingresá el nombre de la fábrica'],
      ['legalName', { name: 'a'.repeat(101) }, 'Hasta 100 caracteres'],
      ['address', { address: 'a'.repeat(201) }, 'Hasta 200 caracteres'],
      ['paymentTerms', { paymentTerms: 'a'.repeat(201) }, 'Hasta 200 caracteres'],
      ['code', { code: '' }, 'El código es obligatorio'],
      ['cuit', { cuit: '123' }, 'El formato debe ser XX-XXXXXXXX-X'],
      ['cuit', { cuit: '20-12345678-9' }, 'El formato debe ser XX-XXXXXXXX-X'],
    ])('rechaza el campo %s inválido', (field, override, message) => {
      expect(() => Factory.create({ ...validProps, ...override })).toThrow(expect.objectContaining({ field, message }));
    });

    it('acepta un nombre de 100 caracteres', () => {
      expect(Factory.create({ ...validProps, name: 'a'.repeat(100) }).getName()).toHaveLength(100);
    });
  });

  describe('rubro inválido', () => {
    it.each([0, -1, 1.5])('rechaza el rubro %s como dato inválido, no como error interno', (categoryId) => {
      expect(() => Factory.create({ ...validProps, categoryId })).toThrow(FactoryValidationError);
      expect(() => Factory.create({ ...validProps, categoryId })).toThrow('Elegí un rubro activo');
    });
  });

  describe('reconstruct()', () => {
    it('rehidrata una fábrica dada de baja con los datos de su baja', () => {
      const factory = anInactiveFactory();

      expect(factory.getId()).toBe(10);
      expect(factory.isActive()).toBe(false);
      expect(factory.getDeactivation()?.getReason()).toBe('Cerró');
      expect(factory.getDeactivation()?.getUserId()).toBe(7);
    });

    it('rehidrata una fábrica sin CUIT', () => {
      const factory = Factory.reconstruct({
        id: 10,
        code: 'OXY',
        cuit: null,
        name: 'OxyCAM',
        address: null,
        paymentTerms: null,
        categoryId: 1,
        active: true,
        deactivation: null,
        createdAt: now,
        updatedAt: now,
      });

      expect(factory.getCuit()).toBeNull();
    });
  });

  describe('modify()', () => {
    it('cambia solo lo que llega y deja el código como está', () => {
      const factory = anActiveFactory();

      factory.modify({ name: 'Nueva Fábrica', paymentTerms: 'Contado', categoryId: 2 }, later);

      expect(factory.getName()).toBe('Nueva Fábrica');
      expect(factory.getPaymentTerms()).toBe('Contado');
      expect(factory.getCategoryId()).toBe(2);
      expect(factory.getAddress()).toBe('Av. Siempreviva 742');
      expect(factory.getCuit()).toBe(normalizedValidCuit);
      expect(factory.getCode()).toBe('OXY');
      expect(factory.getUpdatedAt()).toBe(later);
    });

    it('permite cambiar el CUIT y borrarlo', () => {
      const factory = anActiveFactory();

      factory.modify({ cuit: '30-71234567-1' }, later);
      expect(factory.getCuit()).toBe('30712345671');

      factory.modify({ cuit: null }, later);
      expect(factory.getCuit()).toBeNull();
    });

    it('permite limpiar la dirección y la condición de pago', () => {
      const factory = anActiveFactory();

      factory.modify({ address: null, paymentTerms: '  ' }, later);

      expect(factory.getAddress()).toBeNull();
      expect(factory.getPaymentTerms()).toBeNull();
    });

    it('no deja la fábrica a medio modificar si un dato es inválido', () => {
      const factory = anActiveFactory();

      expect(() => factory.modify({ name: 'Otro nombre', cuit: '123' }, later)).toThrow(FactoryValidationError);

      expect(factory.getName()).toBe('OxyCAM');
      expect(factory.getUpdatedAt()).toBe(now);
    });

    it('rechaza modificar una fábrica dada de baja', () => {
      expect(() => anInactiveFactory().modify({ name: 'Otro' }, later)).toThrow(FactoryInactive);
    });
  });

  describe('deactivate()', () => {
    it('la da de baja y guarda los datos de la baja', () => {
      const factory = anActiveFactory();
      const deactivation = Deactivation.create({ at: later, reason: 'Dejó de operar', userId: 4 });

      factory.deactivate(deactivation);

      expect(factory.isActive()).toBe(false);
      expect(factory.getDeactivation()).toBe(deactivation);
      expect(factory.getUpdatedAt()).toBe(later);
    });

    it('rechaza darla de baja de nuevo', () => {
      const deactivation = Deactivation.create({ at: later, userId: 4 });

      expect(() => anInactiveFactory().deactivate(deactivation)).toThrow(FactoryInactive);
    });
  });

  describe('reactivate()', () => {
    const data = { code: 'tdv', name: 'Tornería Del Valle SRL', address: null, paymentTerms: 'Cheque', categoryId: 3 };

    it('la reactiva con los datos del alta, conservando el código y el CUIT', () => {
      const factory = anInactiveFactory();

      factory.reactivate(data, later);

      expect(factory.isActive()).toBe(true);
      expect(factory.getDeactivation()).toBeNull();
      expect(factory.getCode()).toBe('TDV');
      expect(factory.getCuit()).toBe(normalizedValidCuit);
      expect(factory.getName()).toBe('Tornería Del Valle SRL');
      expect(factory.getAddress()).toBeNull();
      expect(factory.getPaymentTerms()).toBe('Cheque');
      expect(factory.getCategoryId()).toBe(3);
      expect(factory.getUpdatedAt()).toBe(later);
    });

    it('rechaza un código distinto del suyo y no cambia nada', () => {
      const factory = anInactiveFactory();

      expect(() => factory.reactivate({ ...data, code: 'XYZ' }, later)).toThrow(FactoryCodeTaken);
      expect(() => factory.reactivate({ ...data, code: 'XYZ' }, later)).toThrow(
        'El código no coincide con el de la fábrica dada de baja',
      );
      expect(factory.isActive()).toBe(false);
    });

    it('rechaza datos inválidos y no cambia nada', () => {
      const factory = anInactiveFactory();

      expect(() => factory.reactivate({ ...data, name: '  ' }, later)).toThrow(FactoryValidationError);
      expect(factory.isActive()).toBe(false);
      expect(factory.getName()).toBe('Tornería Del Valle');
    });

    it('rechaza reactivar una fábrica que ya está activa', () => {
      expect(() => anActiveFactory().reactivate({ ...data, code: 'OXY' }, later)).toThrow('La fábrica ya está activa');
    });
  });
});

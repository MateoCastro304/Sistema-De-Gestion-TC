import { Part, PartRegistration, PartRegistrationContext } from './part.entity';
import { PartValidationError } from '../errors/part-validation.error';
import { PartAlreadyExists } from '../errors/part-already-exists.error';
import { PartDrawingExists } from '../errors/part-drawing-exists.error';
import { PartKey } from '../value-objects/part-key.vo';

describe('Part', () => {
  const now = new Date('2026-12-07T12:00:00.000Z');

  const aRegistration = (overrides: Partial<PartRegistration> = {}): PartRegistration => ({
    mode: 'NEW',
    factoryId: 2,
    factoryCode: 'OXY',
    drawingNumber: 'P-450',
    revision: 'B',
    name: 'Brida ciega 4"',
    createdByUserId: 7,
    now,
    ...overrides,
  });

  const emptyContext: PartRegistrationContext = { sameDrawing: [], nextInternalSequence: 1 };

  const anExistingPart = (revision: string | null, variant: string | null = null) =>
    Part.reconstruct({
      id: 1,
      factoryId: 2,
      drawingNumber: 'P-450',
      drawingKey: 'p450',
      revision,
      revisionKey: revision === null ? '' : revision.toLowerCase(),
      variant,
      variantKey: variant === null ? '' : variant.toLowerCase(),
      internalCode: null,
      internalSequence: null,
      name: 'Brida ciega 4"',
      createdByUserId: 7,
      createdAt: now,
    });

  describe('register() con plano', () => {
    it('registra una pieza nueva con sus claves normalizadas', () => {
      const part = Part.register(aRegistration({ drawingNumber: ' P 450 ' }), emptyContext);

      expect(part.getId()).toBeNull();
      expect(part.getDrawingNumber()).toBe('P 450');
      expect(part.getDrawingKey()).toBe('p450');
      expect(part.getRevision()).toBe('B');
      expect(part.getRevisionKey()).toBe('b');
      expect(part.getVariantKey()).toBe('');
      expect(part.getInternalCode()).toBeNull();
      expect(part.hasDrawing()).toBe(true);
    });

    it.each([[undefined], [null], ['  ']])('registra la pieza sin revisión cuando llega %p', (revision) => {
      const part = Part.register(aRegistration({ revision }), emptyContext);

      expect(part.getRevision()).toBeNull();
      expect(part.getRevisionKey()).toBe('');
    });

    it.each([[undefined], [null], ['  ']])('exige el nombre cuando llega %p', (name) => {
      expect(() => Part.register(aRegistration({ name }), emptyContext)).toThrow(
        expect.objectContaining({ field: 'part.name' }),
      );
    });

    it.each([[undefined], [null], ['  ']])('exige el número de plano cuando llega %p', (drawingNumber) => {
      expect(() => Part.register(aRegistration({ drawingNumber }), emptyContext)).toThrow(
        expect.objectContaining({ field: 'part.drawingNumber' }),
      );
    });

    it.each([
      ['part.drawingNumber', { drawingNumber: 'x'.repeat(61) }],
      ['part.revision', { revision: 'x'.repeat(21) }],
      ['part.name', { name: 'x'.repeat(121) }],
    ])('rechaza %s demasiado largo', (field, overrides) => {
      expect(() => Part.register(aRegistration(overrides), emptyContext)).toThrow(expect.objectContaining({ field }));
    });
  });

  describe('register() con modo NEW', () => {
    it('rechaza una pieza que ya existe con ese plano, revisión y variante', () => {
      const context = { ...emptyContext, sameDrawing: [anExistingPart('B')] };

      expect(() => Part.register(aRegistration({ drawingNumber: 'p450' }), context)).toThrow(PartAlreadyExists);
    });

    it('informa el conflicto de la pieza sobre part.drawingNumber y el del plano en otra revisión sobre part.mode', () => {
      const same = { ...emptyContext, sameDrawing: [anExistingPart('B')] };
      const otherRevision = { ...emptyContext, sameDrawing: [anExistingPart('A')] };

      expect(() => Part.register(aRegistration(), same)).toThrow(
        expect.objectContaining({ code: 'PART_ALREADY_EXISTS', field: 'part.drawingNumber' }),
      );
      expect(() => Part.register(aRegistration({ revision: 'B' }), otherRevision)).toThrow(
        expect.objectContaining({ code: 'PART_DRAWING_EXISTS', field: 'part.mode' }),
      );
    });

    it('exige confirmar la revisión nueva si el plano existe con otra revisión', () => {
      const context = { ...emptyContext, sameDrawing: [anExistingPart('A')] };

      expect(() => Part.register(aRegistration({ revision: 'B' }), context)).toThrow(PartDrawingExists);
    });
  });

  describe('register() con modo NEW_REVISION', () => {
    it('registra otra pieza con el mismo plano y otra revisión', () => {
      const context = { ...emptyContext, sameDrawing: [anExistingPart('A')] };

      const part = Part.register(aRegistration({ mode: 'NEW_REVISION', revision: 'B' }), context);

      expect(part.getDrawingKey()).toBe('p450');
      expect(part.getRevisionKey()).toBe('b');
    });

    it('equivale a NEW cuando el plano no existía', () => {
      const part = Part.register(aRegistration({ mode: 'NEW_REVISION' }), emptyContext);

      expect(part.getDrawingNumber()).toBe('P-450');
    });

    it('rechaza una revisión que ya existe', () => {
      const context = { ...emptyContext, sameDrawing: [anExistingPart('B')] };

      expect(() => Part.register(aRegistration({ mode: 'NEW_REVISION', revision: 'b' }), context)).toThrow(
        PartAlreadyExists,
      );
    });
  });

  describe('register() con modo NEW_VARIANT', () => {
    const variantRegistration = (overrides: Partial<PartRegistration> = {}) =>
      aRegistration({ mode: 'NEW_VARIANT', variant: 'Con rosca interior', ...overrides });

    it('registra otra pieza con el mismo plano y revisión y su variante', () => {
      const context = { ...emptyContext, sameDrawing: [anExistingPart('B')] };

      const part = Part.register(variantRegistration(), context);

      expect(part.getVariant()).toBe('Con rosca interior');
      expect(part.getVariantKey()).toBe('conroscainterior');
    });

    it.each([[undefined], [null], ['  ']])('exige describir la variante cuando llega %p', (variant) => {
      const context = { ...emptyContext, sameDrawing: [anExistingPart('B')] };

      expect(() => Part.register(variantRegistration({ variant }), context)).toThrow(
        expect.objectContaining({ field: 'part.variant' }),
      );
    });

    it('rechaza una variante si no hay pieza con ese plano y revisión', () => {
      const context = { ...emptyContext, sameDrawing: [anExistingPart('A')] };

      expect(() => Part.register(variantRegistration(), context)).toThrow(
        expect.objectContaining({ field: 'part.mode' }),
      );
      expect(() => Part.register(variantRegistration(), emptyContext)).toThrow(PartValidationError);
    });

    it('rechaza una variante que ya existe', () => {
      const context = {
        ...emptyContext,
        sameDrawing: [anExistingPart('B'), anExistingPart('B', 'Con rosca interior')],
      };

      expect(() => Part.register(variantRegistration({ variant: 'con ROSCA interior' }), context)).toThrow(
        PartAlreadyExists,
      );
    });
  });

  describe('register() con modo NEW_WITHOUT_DRAWING', () => {
    const withoutDrawing = (overrides: Partial<PartRegistration> = {}) =>
      aRegistration({ mode: 'NEW_WITHOUT_DRAWING', drawingNumber: null, revision: null, ...overrides });

    it('asigna el código interno siguiente de la fábrica', () => {
      const part = Part.register(withoutDrawing(), { sameDrawing: [], nextInternalSequence: 3 });

      expect(part.getInternalCode()).toBe('OXY-0003');
      expect(part.getInternalSequence()).toBe(3);
      expect(part.getDrawingNumber()).toBeNull();
      expect(part.getDrawingKey()).toBeNull();
      expect(part.hasDrawing()).toBe(false);
    });

    it('asigna el primer código cuando la fábrica no tiene piezas sin plano', () => {
      const part = Part.register(withoutDrawing(), emptyContext);

      expect(part.getInternalCode()).toBe('OXY-0001');
    });

    it('permite repetir el nombre de otra pieza sin plano', () => {
      const first = Part.register(withoutDrawing({ name: 'Tapa de inspección' }), emptyContext);
      const second = Part.register(withoutDrawing({ name: 'Tapa de inspección' }), {
        sameDrawing: [],
        nextInternalSequence: 2,
      });

      expect(first.getName()).toBe(second.getName());
      expect(second.getInternalCode()).toBe('OXY-0002');
    });

    it('exige el nombre', () => {
      expect(() => Part.register(withoutDrawing({ name: null }), emptyContext)).toThrow(
        expect.objectContaining({ field: 'part.name' }),
      );
    });
  });

  describe('hasInternalCode()', () => {
    const pieceWithoutDrawing = () =>
      Part.register(aRegistration({ mode: 'NEW_WITHOUT_DRAWING', drawingNumber: null, revision: null }), emptyContext);

    it.each([['OXY-0001'], ['oxy 0001'], ['oxy0001']])('reconoce su código escrito como %p', (text) => {
      expect(pieceWithoutDrawing().hasInternalCode(PartKey.of(text))).toBe(true);
    });

    it.each([['OXY-000'], ['OXY-00011'], ['OXY-0002']])('no reconoce %p', (text) => {
      expect(pieceWithoutDrawing().hasInternalCode(PartKey.of(text))).toBe(false);
    });

    it('una pieza con plano no tiene código interno', () => {
      expect(anExistingPart('B').hasInternalCode(PartKey.of('P-450'))).toBe(false);
    });
  });

  describe('reconstruct()', () => {
    it('rehidrata el código interno de una pieza sin plano', () => {
      const part = Part.reconstruct({
        id: 9,
        factoryId: 2,
        drawingNumber: null,
        drawingKey: null,
        revision: null,
        revisionKey: '',
        variant: null,
        variantKey: '',
        internalCode: 'OXY-0007',
        internalSequence: 7,
        name: 'Tapa',
        createdByUserId: 7,
        createdAt: now,
      });

      expect(part.getInternalCode()).toBe('OXY-0007');
      expect(part.belongsToFactory(2)).toBe(true);
      expect(part.belongsToFactory(3)).toBe(false);
    });
  });
});
